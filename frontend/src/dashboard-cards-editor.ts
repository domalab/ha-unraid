import { LitElement, css, html, type TemplateResult } from "lit";
import { type CardConfig } from "./config";
import {
  fireEvent,
  type DeviceRegistryEntry,
  type HassEntity,
  type HomeAssistant,
} from "./ha-types";

interface SelectOption {
  readonly value: string;
  readonly label: string;
}

const VIEW_MODE_OPTIONS: readonly SelectOption[] = [
  { value: "grid", label: "Grid (icons and status)" },
  { value: "list", label: "List (detailed table)" },
  { value: "compact", label: "Compact (dense rows)" },
];

const VALID_VIEW_MODES = new Set(VIEW_MODE_OPTIONS.map((option) => option.value));

type SortKind = "docker" | "storage" | "vm";

interface CardFields {
  systemInfo?: boolean;
  viewMode?: boolean;
  defaultViewMode?: "grid" | "list" | "compact";
  filter?: boolean;
  /** Workloads with pause/resume support can filter by paused state. */
  pausedFilter?: boolean;
  /** Docker workloads can also have container updates. */
  updates?: boolean;
  sort?: SortKind;
  showIcons?: boolean;
  readOnly?: boolean;
  protectedContainers?: boolean;
  protectedVms?: boolean;
  /** Unified dashboard spans all configured Unraid servers. */
  allServersWorkloads?: boolean;
}

const fieldsByType: Record<string, CardFields> = {
  "custom:unraid-server-card": { systemInfo: true },
  "custom:unraid-storage-card": { sort: "storage", readOnly: true },
  "custom:unraid-docker-card": {
    viewMode: true,
    filter: true,
    pausedFilter: true,
    updates: true,
    sort: "docker",
    showIcons: true,
    readOnly: true,
    protectedContainers: true,
  },
  "custom:unraid-vm-card": {
    viewMode: true,
    defaultViewMode: "list",
    filter: true,
    pausedFilter: true,
    sort: "vm",
    readOnly: true,
    protectedVms: true,
  },
  "custom:unraid-dashboard-card": {
    systemInfo: true,
    viewMode: true,
    filter: true,
    pausedFilter: true,
    updates: true,
    showIcons: true,
    readOnly: true,
    protectedContainers: true,
    protectedVms: true,
    allServersWorkloads: true,
  },
};

/** One field of Home Assistant's `ha-form` schema. */
export interface FormSchema {
  name: string;
  selector: Record<string, unknown>;
}

const LABELS: Record<string, string> = {
  server: "Unraid server",
  title: "Title",
  view_mode: "Default view",
  default_filter: "Default filter",
  default_sort: "Default sort",
  show_system_info: "Show system details",
  show_icons: "Show container icons",
  read_only: "Read-only mode",
  protected_containers: "Protected containers",
  protected_vms: "Protected virtual machines",
};

const HELPERS: Record<string, string> = {
  server: "Leave empty to use the first Unraid server.",
  title: "Leave empty for the default title.",
  show_icons:
    "Load external Docker container icon images. Turn off to use the built-in Docker icon only.",
  read_only: "Hide state-changing controls on this card while keeping details active.",
  protected_containers:
    "Hide power controls for selected containers. Type a name to protect an offline container.",
  protected_vms:
    "Hide power controls for selected virtual machines. Type a name to protect an offline VM.",
};

// The card shows these until the user picks something else.
const DEFAULTS: Partial<CardConfig> = {
  view_mode: "grid",
  default_filter: "all",
  show_system_info: true,
  show_icons: true,
  read_only: false,
  protected_containers: [],
  protected_vms: [],
};

// Home Assistant device registry IDs.
const DEVICE_ID = /^[0-9a-f]{32}$/;

function filterOptions(fields: CardFields): string[] {
  const options = ["all", "running"];
  if (fields.pausedFilter || fields.updates) options.push("paused");
  options.push("stopped");
  if (fields.updates) options.push("updates");
  return options;
}

const FILTER_LABELS: Record<string, string> = {
  all: "All",
  running: "Running",
  paused: "Paused",
  stopped: "Stopped",
  updates: "Updates",
};

const SORT_OPTIONS: Record<SortKind, readonly SelectOption[]> = {
  docker: [
    { value: "default", label: "Default (status, then name)" },
    { value: "name", label: "Name (A–Z)" },
    { value: "cpu", label: "CPU usage (high to low)" },
    { value: "ram", label: "RAM usage (high to low)" },
  ],
  storage: [
    { value: "slot", label: "Slot / Name" },
    { value: "usage", label: "Fullest %" },
    { value: "used", label: "Most data" },
  ],
  vm: [
    { value: "default", label: "Default (status, then name)" },
    { value: "name", label: "Name (A–Z)" },
  ],
};

const SORT_DEFAULTS: Record<SortKind, string> = {
  docker: "default",
  storage: "slot",
  vm: "default",
};

function getUnraidDevices(hass?: HomeAssistant): DeviceRegistryEntry[] {
  if (!hass?.devices) return [];
  return Object.values(hass.devices).filter((device) =>
    device.identifiers?.some(([domain]) => domain === "unraid")
  );
}

function resolveTargetDevices(
  hass: HomeAssistant | undefined,
  server: string | undefined,
  allServers: boolean
): DeviceRegistryEntry[] {
  const devices = getUnraidDevices(hass);
  if (devices.length === 0) return [];
  if (allServers) return devices;
  if (server) {
    const normalized = server.toLowerCase();
    const match = devices.find(
      (d) =>
        d.id === server ||
        d.name?.toLowerCase() === normalized ||
        d.name_by_user?.toLowerCase() === normalized
    );
    if (match) return [match];
  }
  return devices[0] ? [devices[0]] : [];
}

function extractWorkloadRawName(
  entity: HassEntity,
  attribute: "container_name" | "vm_name",
  hass: HomeAssistant
): string {
  const raw = entity.attributes[attribute];
  if (typeof raw === "string" && raw.trim()) return raw.trim();
  const friendly = hass.formatEntityName?.(entity) ?? entity.attributes.friendly_name;
  if (typeof friendly === "string" && friendly.trim()) return friendly.trim();
  const objectId = entity.entity_id.split(".")[1] || "";
  return (
    objectId.replace(
      /^.*?_(?:docker_container|container_switch|container|virtual_machine|vm)_/,
      ""
    ) || objectId
  );
}

function discoverWorkloadNames(
  hass: HomeAssistant | undefined,
  kind: "container" | "vm",
  server: string | undefined,
  allServers: boolean
): string[] {
  if (!hass?.states) return [];
  const translationKey = kind === "container" ? "docker_container" : "virtual_machine";
  const attribute = kind === "container" ? "container_name" : "vm_name";
  const devices = resolveTargetDevices(hass, server, allServers);
  const states = Object.values(hass.states);

  const matchesFallbackObjectId = (objectId: string): boolean => {
    const matchesKey = (key: string) =>
      objectId === key ||
      objectId.endsWith(`_${key}`) ||
      objectId.includes(`_${key}_`) ||
      objectId.startsWith(`${key}_`);
    if (kind === "vm") {
      return matchesKey("virtual_machine") || matchesKey("vm");
    }
    return matchesKey("docker_container") || matchesKey("container");
  };

  const collectFallback = (device?: DeviceRegistryEntry): HassEntity[] => {
    const cleanName = device?.name
      ? device.name.toLowerCase().replace(/[^a-z0-9]/g, "_")
      : undefined;
    return states.filter((s) => {
      if (!s.entity_id.startsWith("switch.")) return false;
      const reg = hass.entities?.[s.entity_id];
      if (reg?.platform && reg.platform !== "unraid") return false;
      if (device && reg?.device_id && reg.device_id !== device.id) return false;
      const objectId = s.entity_id.split(".")[1] || "";
      if (
        kind === "container" &&
        (reg?.translation_key === "docker_container_autostart" ||
          objectId.includes("autostart"))
      ) {
        return false;
      }
      if (cleanName && !s.entity_id.includes(cleanName)) return false;
      return matchesFallbackObjectId(objectId);
    });
  };

  const matched: HassEntity[] = [];
  if (devices.length === 0) {
    matched.push(...collectFallback());
  } else {
    for (const device of devices) {
      let deviceHasRegistryEntities = false;
      const fromRegistry: HassEntity[] = [];
      if (hass.entities) {
        for (const ent of Object.values(hass.entities)) {
          if (ent.device_id !== device.id) continue;
          deviceHasRegistryEntities = true;
          if (
            ent.translation_key === translationKey &&
            ent.entity_id.startsWith("switch.")
          ) {
            const stateObj = hass.states[ent.entity_id];
            if (stateObj) fromRegistry.push(stateObj);
          }
        }
      }
      if (fromRegistry.length > 0) {
        matched.push(...fromRegistry);
      } else if (!deviceHasRegistryEntities) {
        matched.push(...collectFallback(device));
      }
    }
  }

  const names = new Set<string>();
  for (const entity of matched) {
    const name = extractWorkloadRawName(entity, attribute, hass);
    if (name) names.add(name);
  }
  return Array.from(names).sort((a, b) => a.localeCompare(b));
}

function sameFormValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => item === b[index]);
  }
  return false;
}

function assertProtectedList(name: string, value: unknown): void {
  if (value === undefined) return;
  if (
    !Array.isArray(value) ||
    value.some((item) => typeof item !== "string" || !item.trim())
  ) {
    throw new Error(`'${name}' must be a list of non-empty names.`);
  }
}

interface DiscoveredWorkloads {
  containers?: readonly string[];
  vms?: readonly string[];
}

/** Return the form schema for a card type, with only the fields it uses. */
export function cardFormSchema(
  type: string,
  hass?: HomeAssistant,
  server?: string,
  discovered?: DiscoveredWorkloads
): FormSchema[] {
  const fields = fieldsByType[type] ?? {};
  const schema: FormSchema[] = [
    { name: "server", selector: { device: { filter: { integration: "unraid" } } } },
    { name: "title", selector: { text: {} } },
  ];
  if (fields.viewMode) {
    schema.push({
      name: "view_mode",
      selector: {
        select: {
          mode: "dropdown",
          options: [...VIEW_MODE_OPTIONS],
        },
      },
    });
  }
  if (fields.filter) {
    schema.push({
      name: "default_filter",
      selector: {
        select: {
          mode: "dropdown",
          options: filterOptions(fields).map((value) => ({
            value,
            label: FILTER_LABELS[value],
          })),
        },
      },
    });
  }
  if (fields.sort) {
    schema.push({
      name: "default_sort",
      selector: {
        select: {
          mode: "dropdown",
          options: SORT_OPTIONS[fields.sort].map((option) => ({ ...option })),
        },
      },
    });
  }
  if (fields.systemInfo) {
    schema.push({ name: "show_system_info", selector: { boolean: {} } });
  }
  if (fields.showIcons) {
    schema.push({ name: "show_icons", selector: { boolean: {} } });
  }
  if (fields.readOnly) {
    schema.push({ name: "read_only", selector: { boolean: {} } });
  }
  if (fields.protectedContainers) {
    const containerNames =
      discovered?.containers ??
      discoverWorkloadNames(
        hass,
        "container",
        server,
        Boolean(fields.allServersWorkloads)
      );
    const options = containerNames.map((value) => ({ value, label: value }));
    schema.push({
      name: "protected_containers",
      selector: {
        select: {
          mode: "dropdown",
          multiple: true,
          custom_value: true,
          options,
        },
      },
    });
  }
  if (fields.protectedVms) {
    const vmNames =
      discovered?.vms ??
      discoverWorkloadNames(
        hass,
        "vm",
        server,
        Boolean(fields.allServersWorkloads)
      );
    const options = vmNames.map((value) => ({ value, label: value }));
    schema.push({
      name: "protected_vms",
      selector: {
        select: {
          mode: "dropdown",
          multiple: true,
          custom_value: true,
          options,
        },
      },
    });
  }
  return schema;
}

/**
 * Throw when the form cannot show a config faithfully.
 *
 * Home Assistant then switches to the YAML editor instead of letting the form
 * drop or rewrite the value: a server given by name (YAML accepts names, the
 * device picker only IDs), or an option value this card doesn't offer.
 */
export function assertCardConfig(config: CardConfig): void {
  if (!config || typeof config !== "object" || typeof config.type !== "string") {
    throw new Error("Invalid card configuration");
  }
  const fields = fieldsByType[config.type] ?? {};
  const {
    server,
    title,
    view_mode,
    default_filter,
    default_sort,
    show_system_info,
    show_icons,
    read_only,
    protected_containers,
    protected_vms,
  } = config;
  if (server !== undefined && (typeof server !== "string" || !DEVICE_ID.test(server))) {
    throw new Error("'server' names the server; edit this card in YAML.");
  }
  if (title !== undefined && typeof title !== "string") {
    throw new Error("'title' must be text.");
  }
  // Options this card's form doesn't show are kept as they are.
  if (
    fields.viewMode &&
    view_mode !== undefined &&
    (typeof view_mode !== "string" || !VALID_VIEW_MODES.has(view_mode))
  ) {
    throw new Error(`'view_mode: ${String(view_mode)}' is not supported here.`);
  }
  if (
    fields.filter &&
    default_filter !== undefined &&
    !filterOptions(fields).includes(default_filter)
  ) {
    throw new Error(`'default_filter: ${String(default_filter)}' is not supported here.`);
  }
  if (fields.sort && default_sort !== undefined) {
    const allowedSortValues = SORT_OPTIONS[fields.sort].map((option) => option.value);
    if (typeof default_sort !== "string" || !allowedSortValues.includes(default_sort)) {
      throw new Error(`'default_sort: ${String(default_sort)}' is not supported here.`);
    }
  }
  if (
    fields.systemInfo &&
    show_system_info !== undefined &&
    typeof show_system_info !== "boolean"
  ) {
    throw new Error("'show_system_info' must be true or false.");
  }
  if (
    fields.showIcons &&
    show_icons !== undefined &&
    typeof show_icons !== "boolean"
  ) {
    throw new Error("'show_icons' must be true or false.");
  }
  if (fields.readOnly && read_only !== undefined && typeof read_only !== "boolean") {
    throw new Error("'read_only' must be true or false.");
  }
  if (fields.protectedContainers) {
    assertProtectedList("protected_containers", protected_containers);
  }
  if (fields.protectedVms) {
    assertProtectedList("protected_vms", protected_vms);
  }
}

let haFormLoading: Promise<void> | undefined;


/**
 * Make sure Home Assistant's `ha-form` is defined.
 *
 * Home Assistant loads it lazily. The always-loaded button card's editor
 * imports it, so asking for that editor loads it (the approach community
 * cards such as Mushroom use).
 */
export async function loadHaForm(): Promise<boolean> {
  if (customElements.get("ha-form")) return true;
  haFormLoading ??= (async () => {
    const buttonCard = customElements.get("hui-button-card") as
      | (CustomElementConstructor & { getConfigElement?: () => Promise<unknown> })
      | undefined;
    await buttonCard?.getConfigElement?.();
  })()
    .catch(() => undefined)
    .finally(() => {
      // A failed attempt (e.g. a dropped connection) is retried next time.
      if (!customElements.get("ha-form")) haFormLoading = undefined;
    });
  await haFormLoading;
  return Boolean(customElements.get("ha-form"));
}

export class UnraidCardEditor extends LitElement {
  static override properties = {
    hass: { attribute: false },
    _config: { state: true },
    _formState: { state: true },
  };

  declare hass?: HomeAssistant;
  declare _config?: CardConfig;
  declare _formState: "loading" | "ready" | "failed";
  /** What the form showed: the config plus the defaults the card applies. */
  private _shown: Record<string, unknown> = {};
  private _schemaKey?: string;
  private _cachedSchema?: FormSchema[];
  private _lastSchemaInputs?: {
    states: HomeAssistant["states"] | undefined;
    entities: HomeAssistant["entities"] | undefined;
    devices: HomeAssistant["devices"] | undefined;
    type: string;
    server: string | undefined;
  };

  static override styles = css`
    .unavailable {
      margin: 0;
      color: var(--secondary-text-color);
    }
  `;

  constructor() {
    super();
    this._formState = customElements.get("ha-form") ? "ready" : "loading";
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this._formState !== "ready") {
      this._formState = "loading";
      void loadHaForm().then((loaded) => {
        this._formState = loaded ? "ready" : "failed";
      });
    }
  }

  setConfig(config: CardConfig): void {
    assertCardConfig(config);
    this._config = { ...config };
  }

  private _getSchema(): FormSchema[] {
    const type = this._config!.type;
    const server = this._config!.server;
    const states = this.hass?.states;
    const entities = this.hass?.entities;
    const devices = this.hass?.devices;
    const prev = this._lastSchemaInputs;
    if (
      prev &&
      this._cachedSchema &&
      prev.states === states &&
      prev.entities === entities &&
      prev.devices === devices &&
      prev.type === type &&
      prev.server === server
    ) {
      return this._cachedSchema;
    }
    this._lastSchemaInputs = { states, entities, devices, type, server };
    const fields = fieldsByType[type] ?? {};
    const allServers = Boolean(fields.allServersWorkloads);
    const containers = fields.protectedContainers
      ? discoverWorkloadNames(this.hass, "container", server, allServers)
      : [];
    const vms = fields.protectedVms
      ? discoverWorkloadNames(this.hass, "vm", server, allServers)
      : [];
    const key = `${type}\0${server ?? ""}\0${containers.join("\x1f")}\0${vms.join("\x1f")}`;
    if (this._schemaKey === key && this._cachedSchema) {
      return this._cachedSchema;
    }
    const schema = cardFormSchema(type, this.hass, server, {
      containers,
      vms,
    });
    this._schemaKey = key;
    this._cachedSchema = schema;
    return schema;
  }

  private _valueChanged(ev: CustomEvent<{ value: Record<string, unknown> }>): void {
    ev.stopPropagation();
    if (!this._config) return;
    const config: Record<string, unknown> = { ...this._config };
    // ha-form reports all its data; keep only what the user changed, so the
    // defaults it was shown never end up in the card's YAML.
    for (const [key, rawValue] of Object.entries(ev.detail.value)) {
      const value = Array.isArray(rawValue)
        ? Array.from(
            new Set(
              rawValue
                .filter((item): item is string => typeof item === "string")
                .map((item) => item.trim())
                .filter(Boolean)
            )
          )
        : rawValue;
      if (sameFormValue(value, this._shown[key])) continue;
      if (
        value === "" ||
        value === null ||
        value === undefined ||
        (Array.isArray(value) && value.length === 0)
      ) {
        delete config[key]; // an emptied field goes back to the card's default
      } else {
        config[key] = value;
      }
    }
    this._config = config as unknown as CardConfig;
    fireEvent(this, "config-changed", { config: this._config });
  }

  private readonly _computeLabel = (schema: FormSchema): string =>
    LABELS[schema.name] ?? schema.name;

  private readonly _computeHelper = (schema: FormSchema): string | undefined =>
    HELPERS[schema.name];

  protected override render(): TemplateResult {
    if (!this._config) return html``;
    if (this._formState !== "ready") {
      return html`<p class="unavailable">
        ${this._formState === "loading"
          ? "Loading the editor…"
          : "The visual editor could not load. Use the code editor, or reopen this card's editor to try again."}
      </p>`;
    }
    const schema = this._getSchema();
    const fields = fieldsByType[this._config.type] ?? {};
    const data: Record<string, unknown> = { ...this._config };
    for (const { name } of schema) {
      if (data[name] !== undefined) continue;
      if (name === "view_mode" && fields.defaultViewMode) {
        data[name] = fields.defaultViewMode;
      } else if (name === "default_sort" && fields.sort) {
        data[name] = SORT_DEFAULTS[fields.sort];
      } else if (name in DEFAULTS) {
        const def = DEFAULTS[name];
        data[name] = Array.isArray(def) ? [...def] : def;
      }
    }
    this._shown = data;
    return html`
      <ha-form
        .hass=${this.hass}
        .data=${data}
        .schema=${schema}
        .computeLabel=${this._computeLabel}
        .computeHelper=${this._computeHelper}
        @value-changed=${this._valueChanged}
      ></ha-form>
    `;
  }
}

export class UnraidServerCardEditor extends UnraidCardEditor {}
export class UnraidStorageCardEditor extends UnraidCardEditor {}
export class UnraidSharesCardEditor extends UnraidCardEditor {}
export class UnraidNetworkCardEditor extends UnraidCardEditor {}
export class UnraidDockerCardEditor extends UnraidCardEditor {}
export class UnraidUpsCardEditor extends UnraidCardEditor {}
export class UnraidVmCardEditor extends UnraidCardEditor {}
export class UnraidDashboardCardEditor extends UnraidCardEditor {}

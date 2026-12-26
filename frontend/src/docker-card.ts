import { html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { DOCKER_CARD_TAG, DOCKER_EDITOR_TAG, type ViewMode } from "./config";
import { BaseUnraidCard } from "./dashboard-cards-base";
import { UnraidDockerCardEditor } from "./dashboard-cards-editor";
import {
  iconTemplate,
  mdiAlertCircle,
  mdiDocker,
  mdiLockOutline,
  mdiOpenInNew,
  mdiPause,
  mdiPlay,
  mdiPower,
  mdiRestart,
  mdiViewCompact,
  mdiViewGrid,
  mdiViewList,
} from "./icons";
import type { HassEntity } from "./ha-types";
import { registerDashboardCard } from "./register-dashboard-card";

type DockerSortMode = "default" | "name" | "cpu" | "ram";

interface ContainerItem {
  id: string;
  name: string;
  rawName: string;
  isRunning: boolean;
  isPaused: boolean;
  pause?: HassEntity;
  unpause?: HassEntity;
  isStopped: boolean;
  isAvailable: boolean;
  status: string;
  switchEntityId: string;
  restartEntityId?: string;
  autostartEntityId?: string;
  cpuPct?: number;
  cpuText?: string;
  memoryUsage?: string;
  memoryBytes?: number;
  memoryPct?: number;
  hasUpdate?: boolean;
  updateEntityId?: string;
  iconUrl?: string;
  webUiUrl?: string;
}

const BYTE_UNIT_MULTIPLIERS: Record<string, number> = {
  b: 1,
  byte: 1,
  bytes: 1,
  kb: 1_000,
  kib: 1024,
  mb: 1_000 ** 2,
  mib: 1024 ** 2,
  gb: 1_000 ** 3,
  gib: 1024 ** 3,
  tb: 1_000 ** 4,
  tib: 1024 ** 4,
  pb: 1_000 ** 5,
  pib: 1024 ** 5,
};

function parseByteSize(value: string): number | undefined {
  const match = value.trim().match(/^([0-9]+(?:\.[0-9]+)?)\s*([a-zA-Z]+)$/);
  if (!match?.[1] || !match[2]) return undefined;
  const amount = Number(match[1]);
  const multiplier = BYTE_UNIT_MULTIPLIERS[match[2].toLowerCase()];
  if (!Number.isFinite(amount) || amount < 0 || multiplier === undefined) {
    return undefined;
  }
  return amount * multiplier;
}

function parseContainerMemoryBytes(
  usedEntity?: HassEntity,
  usageEntity?: HassEntity
): number | undefined {
  if (usedEntity?.state) {
    const num = Number(usedEntity.state);
    if (Number.isFinite(num) && num >= 0) {
      const unit = usedEntity.attributes.unit_of_measurement;
      if (typeof unit === "string" && unit.trim()) {
        const multiplier = BYTE_UNIT_MULTIPLIERS[unit.trim().toLowerCase()];
        if (multiplier !== undefined) return num * multiplier;
      } else {
        return num;
      }
    }
  }
  if (
    usageEntity?.state &&
    !["unknown", "unavailable"].includes(usageEntity.state.toLowerCase())
  ) {
    const usedPart = usageEntity.state.split("/")[0]?.trim() ?? "";
    const parsed = parseByteSize(usedPart);
    if (parsed !== undefined) return parsed;
    const unit = usageEntity.attributes.unit_of_measurement;
    if (typeof unit === "string" && unit.trim()) {
      const withUnit = parseByteSize(`${usedPart} ${unit}`);
      if (withUnit !== undefined) return withUnit;
    }
  }
  return undefined;
}

function compareByName(a: ContainerItem, b: ContainerItem): number {
  return a.name.localeCompare(b.name, undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

const MAX_FAILED_ICON_URLS = 256;
const FAILED_ICON_RETRY_MS = 5 * 60 * 1000;

function validatedHttpUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed || /^https?:\/\/\//i.test(trimmed)) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (
      (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
      !parsed.hostname
    ) {
      return undefined;
    }
    return trimmed;
  } catch {
    return undefined;
  }
}

function extractEntityContainerSlug(entityId: string): string {
  const objectId = entityId.split(".")[1] || "";
  return (
    objectId
      .replace(/^.*?_container_restart_/, "")
      .replace(/^.*?_docker_container_restart_/, "")
      .replace(/^.*?_container_autostart_/, "")
      .replace(/^.*?_docker_container_autostart_/, "")
      .replace(/^.*?_container_update_/, "")
      .replace(/^.*?_docker_container_update_/, "")
      .replace(/^.*?_docker_container_/, "")
      .replace(/^.*?_container_switch_/, "")
      .replace(/^docker_container_/, "")
      .replace(/^container_switch_/, "")
      .replace(/_cpu$/, "")
      .replace(/_memory_usage$/, "")
      .replace(/_memory_used$/, "")
      .replace(/_memory_percent$/, "")
      .replace(/_memory$/, "")
      .replace(/_docker_container$/, "")
      .replace(/_container_switch$/, "")
      .replace(/^.*?_container_/, "") || objectId
  );
}

export class UnraidDockerCard extends BaseUnraidCard {
  static override editorTag = DOCKER_EDITOR_TAG;

  static override properties = {
    ...BaseUnraidCard.properties,
    _filter: { state: true },
    _viewMode: { state: true },
    _searchQuery: { state: true },
    _sortBy: { state: true },
    _failedIconUrls: { state: true },
  };

  declare _filter: "all" | "running" | "paused" | "stopped" | "updates";
  declare _viewMode: ViewMode;
  declare _searchQuery: string;
  declare _sortBy: DockerSortMode;
  declare _failedIconUrls: Map<string, number>;

  constructor() {
    super();
    this._filter = "all";
    this._viewMode = "grid";
    this._searchQuery = "";
    this._sortBy = "default";
    this._failedIconUrls = new Map();
  }

  private isIconFailed(url: string): boolean {
    const failedUntil = this._failedIconUrls.get(url);
    return failedUntil !== undefined && Date.now() < failedUntil;
  }

  private markIconFailed(url: string): void {
    const now = Date.now();
    const existing = this._failedIconUrls.get(url);
    if (existing !== undefined && now < existing) return;
    const next = new Map<string, number>();
    for (const [key, until] of this._failedIconUrls) {
      if (until > now) next.set(key, until);
    }
    if (next.size >= MAX_FAILED_ICON_URLS) {
      const oldest = next.keys().next().value;
      if (oldest !== undefined) next.delete(oldest);
    }
    next.set(url, now + FAILED_ICON_RETRY_MS);
    this._failedIconUrls = next;
  }

  private clearIconFailure(url: string): void {
    if (!this._failedIconUrls.has(url)) return;
    const next = new Map(this._failedIconUrls);
    next.delete(url);
    this._failedIconUrls = next;
  }

  private renderContainerIcon(c: ContainerItem): TemplateResult {
    const statusClass = c.isRunning
      ? "online"
      : c.isPaused
        ? "paused"
        : "offline";
    const showIcons = this.config.show_icons !== false;
    const showImage = Boolean(
      showIcons && c.iconUrl && !this.isIconFailed(c.iconUrl)
    );
    return html`
      <span
        aria-hidden="true"
        class="workload-avatar ${c.isStopped ? "stopped" : ""}"
      >
        ${
          showImage
            ? html`<img
                src=${c.iconUrl!}
                alt=""
                loading="lazy"
                decoding="async"
                referrerpolicy="no-referrer"
                @load=${() => this.clearIconFailure(c.iconUrl!)}
                @error=${() => this.markIconFailed(c.iconUrl!)}
              />`
            : iconTemplate(mdiDocker, 18)
        }
        <span class="status-dot ${statusClass}"></span>
      </span>
    `;
  }

  override willUpdate(changedProperties: PropertyValues<this>): void {
    super.willUpdate(changedProperties);
    if (changedProperties.has("config") && this.config.view_mode) {
      const previous = changedProperties.get("config") as
        { view_mode?: ViewMode } | undefined;
      if (previous?.view_mode !== this.config.view_mode) {
        const mode = this.config.view_mode;
        this._viewMode =
          mode === "grid" || mode === "list" || mode === "compact" ? mode : "grid";
      }
    }
    if (changedProperties.has("config")) {
      const previous = changedProperties.get("config") as
        { default_filter?: string } | undefined;
      if (previous?.default_filter !== this.config.default_filter) {
        const filter = this.config.default_filter;
        this._filter =
          filter && ["all", "running", "paused", "stopped", "updates"].includes(filter)
            ? filter
            : "all";
      }
      const previousSort = changedProperties.get("config") as
        { default_sort?: string } | undefined;
      if (previousSort?.default_sort !== this.config.default_sort) {
        const sort = this.config.default_sort;
        this._sortBy =
          sort === "default" || sort === "name" || sort === "cpu" || sort === "ram"
            ? sort
            : "default";
      }
    }
  }

  private async handleToggle(
    entityId: string,
    isRunning: boolean,
    name: string
  ): Promise<void> {
    if (isRunning) {
      const confirmed = await this.confirmAction({
        title: "Stop container",
        text: `Are you sure you want to stop container "${name}"?`,
        confirmText: "Stop",
        destructive: true,
      });
      if (!confirmed) {
        return;
      }
    }
    await this.toggleEntity(entityId);
  }

  private async handleRestart(entityId: string, name: string): Promise<void> {
    const confirmed = await this.confirmAction({
      title: "Restart container",
      text: `Are you sure you want to restart container "${name}"?`,
      confirmText: "Restart",
      destructive: true,
    });
    if (!confirmed) {
      return;
    }
    await this.pressButton(entityId);
  }

  private renderWebUiLink(c: ContainerItem, mode: ViewMode) {
    if (!c.isRunning || !c.webUiUrl) return nothing;
    const label = `Open WebUI for ${c.name}`;
    const linkClass =
      mode === "grid"
        ? "btn-icon webui-link"
        : mode === "compact"
          ? "compact-btn webui-link"
          : "btn webui-link";
    const iconSize = mode === "grid" ? 20 : mode === "compact" ? 18 : 13;
    return html`
      <a
        class=${linkClass}
        style=${mode === "list" ? "padding: 3px 8px;" : ""}
        href=${c.webUiUrl}
        target="_blank"
        rel="noopener noreferrer"
        title=${label}
        aria-label=${label}
        @click=${(event: Event) => event.stopPropagation()}
      >
        ${iconTemplate(mdiOpenInNew, iconSize)}
        ${mode === "list" ? html`<span>WebUI</span>` : nothing}
      </a>
    `;
  }

  private renderPauseControl(c: ContainerItem, mode: ViewMode) {
    const action = c.isPaused ? c.unpause : c.isRunning ? c.pause : undefined;
    if (!action) return nothing;
    const resume = c.isPaused;
    const label = `${resume ? "Resume" : "Pause"} ${c.name}`;
    const btnClass =
      mode === "grid" ? "btn-icon" : mode === "compact" ? "compact-btn" : "btn";
    const iconSize = mode === "grid" ? 20 : mode === "compact" ? 18 : 13;
    return html`
      <button
        type="button"
        class=${btnClass}
        title=${label}
        aria-label=${label}
        ?disabled=${!c.isAvailable || action.state === "unavailable"}
        @click=${async (event: Event) => {
          event.stopPropagation();
          if (!resume) {
            const confirmed = await this.confirmAction({
              title: "Pause container",
              text: `Are you sure you want to pause container "${c.name}"?`,
              confirmText: "Pause",
              destructive: true,
            });
            if (!confirmed) return;
          }
          await this.pressButton(action.entity_id);
        }}
      >
        ${iconTemplate(resume ? mdiPlay : mdiPause, iconSize)}
        ${mode === "list" ? html`<span>${resume ? "Resume" : "Pause"}</span>` : nothing}
      </button>
    `;
  }

  private getContainerMetricEntities(
    translationKey:
      | "container_cpu"
      | "container_memory_usage"
      | "container_memory_used"
      | "container_memory_percent",
    suffixPattern: RegExp
  ): HassEntity[] {
    const found = this.getEntities(translationKey, "sensor");
    if (found.length > 0 || !this.hass?.states) return found;
    const device = this.getActiveDevice();
    const cleanName = device?.name
      ? device.name.toLowerCase().replace(/[^a-z0-9]/g, "_")
      : undefined;
    return Object.values(this.hass.states).filter((s) => {
      if (!s.entity_id.startsWith("sensor.")) return false;
      const reg = this.hass?.entities?.[s.entity_id];
      if (reg?.platform && reg.platform !== "unraid") return false;
      if (device && reg?.device_id && reg.device_id !== device.id) return false;
      const objectId = s.entity_id.split(".")[1] || "";
      if (cleanName && !objectId.includes(cleanName)) return false;
      return objectId.includes("_container_") && suffixPattern.test(objectId);
    });
  }

  private getContainers(): ContainerItem[] {
    const autostarts = this.getEntities("docker_container_autostart", "switch");
    const autostartIds = new Set(autostarts.map((a) => a.entity_id));
    const switches = this.getEntities("docker_container", "switch").filter(
      (s) => !autostartIds.has(s.entity_id)
    );
    const restarts = this.getEntities("docker_container_restart", "button");
    const pauses = this.getEntities("docker_container_pause", "button");
    const unpauses = this.getEntities("docker_container_unpause", "button");
    const cpus = this.getContainerMetricEntities("container_cpu", /_cpu$/);
    const mems = this.getContainerMetricEntities(
      "container_memory_usage",
      /_(?:memory_usage|memory)$/
    );
    const memUseds = this.getContainerMetricEntities(
      "container_memory_used",
      /_memory_used$/
    );
    const memPcts = this.getContainerMetricEntities(
      "container_memory_percent",
      /_memory_percent$/
    );
    const updates = this.getEntities("docker_container_update", "update");

    const list: ContainerItem[] = [];

    for (const sw of switches) {
      const slug = extractEntityContainerSlug(sw.entity_id);
      const containerName =
        typeof sw.attributes.container_name === "string"
          ? sw.attributes.container_name
          : undefined;
      const matchContainer = (entities: HassEntity[]): HassEntity | undefined =>
        (containerName
          ? entities.find((e) => e.attributes.container_name === containerName)
          : undefined) ??
        entities.find((e) => extractEntityContainerSlug(e.entity_id) === slug);
      const label = this.getWorkloadLabel(
        sw,
        "container_name",
        slug,
        this.config.container_labels
      );
      const isAvailable = sw.state === "on" || sw.state === "off";
      const reported = sw.attributes.status;
      const isPaused = isAvailable && typeof reported === "string" && reported.toLowerCase() === "paused";
      const isRunning = !isPaused && sw.state === "on";
      const isStopped = !isPaused && sw.state === "off";

      const restart = restarts.find(
        (r) => extractEntityContainerSlug(r.entity_id) === slug
      );
      const autostart = autostarts.find(
        (a) => extractEntityContainerSlug(a.entity_id) === slug
      );
      const cpu = matchContainer(cpus);
      const mem = matchContainer(mems);
      const memUsed = matchContainer(memUseds);
      const memPctEntity = matchContainer(memPcts);
      const update = updates.find(
        (u) => extractEntityContainerSlug(u.entity_id) === slug
      );
      const parsedMemPct =
        memPctEntity?.state && Number.isFinite(Number(memPctEntity.state))
          ? Number(memPctEntity.state)
          : undefined;

      list.push({
        id: slug,
        ...label,
        isRunning,
        isPaused,
        isStopped,
        isAvailable,
        pause: pauses.find((entity) => entity.attributes.container_name === sw.attributes.container_name && typeof sw.attributes.container_name === "string"),
        unpause: unpauses.find((entity) => entity.attributes.container_name === sw.attributes.container_name && typeof sw.attributes.container_name === "string"),
        status: isPaused ? "Paused" : isRunning ? "Running" : isStopped ? "Stopped" : this.formatState(sw),
        switchEntityId: sw.entity_id,
        restartEntityId: restart?.entity_id,
        autostartEntityId: autostart?.entity_id,
        cpuPct:
          cpu?.state && Number.isFinite(parseFloat(cpu.state))
            ? parseFloat(cpu.state)
            : undefined,
        cpuText:
          cpu && Number.isFinite(Number(cpu.state))
            ? (this.hass?.formatEntityState?.(cpu) ?? `${cpu.state}%`)
            : undefined,
        memoryUsage:
          mem && !["unknown", "unavailable"].includes(mem.state)
            ? (this.hass?.formatEntityState?.(mem) ??
              `${mem.state}${mem.attributes.unit_of_measurement ? ` ${mem.attributes.unit_of_measurement}` : ""}`)
            : undefined,
        memoryBytes: parseContainerMemoryBytes(memUsed, mem),
        memoryPct:
          parsedMemPct !== undefined && parsedMemPct >= 0 ? parsedMemPct : undefined,
        hasUpdate: update?.state === "on",
        updateEntityId: update?.entity_id,
        iconUrl:
          validatedHttpUrl(sw.attributes.entity_picture) ??
          validatedHttpUrl(sw.attributes.icon_url) ??
          validatedHttpUrl(update?.attributes.entity_picture),
        webUiUrl: validatedHttpUrl(sw.attributes.web_ui_url),
      });
    }

    return list;
  }

  private sortContainers(
    items: ContainerItem[],
    sortMode: DockerSortMode,
    useMemoryBytes: boolean
  ): ContainerItem[] {
    const sorted = [...items];
    if (sortMode === "name") {
      return sorted.sort(compareByName);
    }
    if (sortMode === "cpu") {
      return sorted.sort((a, b) => {
        const aHas = a.cpuPct !== undefined;
        const bHas = b.cpuPct !== undefined;
        if (aHas && bHas) {
          return b.cpuPct! - a.cpuPct! || compareByName(a, b);
        }
        if (aHas !== bHas) return aHas ? -1 : 1;
        return compareByName(a, b);
      });
    }
    if (sortMode === "ram") {
      return sorted.sort((a, b) => {
        const aVal = useMemoryBytes ? a.memoryBytes : a.memoryPct;
        const bVal = useMemoryBytes ? b.memoryBytes : b.memoryPct;
        const aHas = aVal !== undefined;
        const bHas = bVal !== undefined;
        if (aHas && bHas) {
          return bVal - aVal || compareByName(a, b);
        }
        if (aHas !== bHas) return aHas ? -1 : 1;
        return compareByName(a, b);
      });
    }
    return sorted.sort((a, b) => {
      if (a.isRunning && !b.isRunning) return -1;
      if (!a.isRunning && b.isRunning) return 1;
      if (a.isPaused !== b.isPaused) return a.isPaused ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }

  protected override render(): TemplateResult {
    const readOnly = this.isReadOnly();
    const protectedContainers = this.getProtectedSet(this.config.protected_containers);
    const containers = this.getContainers();
    const runningCount = containers.filter((c) => c.isRunning).length;
    const stoppedCount = containers.filter((c) => c.isStopped).length;
    const pausedCount = containers.filter((c) => c.isPaused).length;
    const updateCount = containers.filter((c) => c.hasUpdate).length;

    const checkUpdatesBtn = this.getEntity("check_container_updates", "button");

    const showSearch = containers.length > 4;
    const query = showSearch ? this._searchQuery.trim().toLowerCase() : "";
    const hasCpuData = containers.some((c) => c.cpuPct !== undefined);
    const hasMemoryBytes = containers.some((c) => c.memoryBytes !== undefined);
    const hasRamData =
      hasMemoryBytes || containers.some((c) => c.memoryPct !== undefined);
    const availableSorts: Array<{ value: DockerSortMode; label: string }> = [
      { value: "default", label: "Sort: Default" },
      { value: "name", label: "Sort: Name (A–Z)" },
      ...(hasCpuData ? [{ value: "cpu" as const, label: "Sort: CPU (high–low)" }] : []),
      ...(hasRamData ? [{ value: "ram" as const, label: "Sort: RAM (high–low)" }] : []),
    ];
    const effectiveSort: DockerSortMode = availableSorts.some(
      (opt) => opt.value === this._sortBy
    )
      ? this._sortBy
      : "default";

    const filtered = this.sortContainers(
      containers.filter((c) => {
        if (this._filter === "running" && !c.isRunning) return false;
        if (this._filter === "stopped" && !c.isStopped) return false;
        if (this._filter === "paused" && !c.isPaused) return false;
        if (this._filter === "updates" && !c.hasUpdate) return false;
        if (
          query &&
          !c.name.toLowerCase().includes(query) &&
          !c.rawName.toLowerCase().includes(query)
        ) {
          return false;
        }
        return true;
      }),
      effectiveSort,
      hasMemoryBytes
    );

    const badge = html`
      <span class="badge ${runningCount > 0 ? "badge-online" : "badge-standby"}">
        ${runningCount} Running
      </span>
      ${
        updateCount > 0
          ? html`
              <span class="badge badge-warning">
                ${iconTemplate(mdiAlertCircle, 12)}
                <span>${updateCount} Updates</span>
              </span>
            `
          : nothing
      }
    `;

    return html`
      <ha-card>
        ${this.renderHeader(
          this.config.title || "Docker Containers",
          `${runningCount} running • ${pausedCount} paused • ${stoppedCount} stopped`,
          mdiDocker,
          badge
        )}
        <div
          style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;"
        >
          <div
            class="tab-strip ha-scrollbar"
            role="group"
            aria-label="Container status filter"
            @touchstart=${this.tabStripTouchListener}
            @touchmove=${this.tabStripTouchListener}
            @touchend=${this.tabStripTouchListener}
            @touchcancel=${this.tabStripTouchListener}
          >
            <button
              type="button"
              class="tab-btn ${this._filter === "all" ? "active" : ""}"
              aria-pressed=${this._filter === "all"}
              @click=${() => (this._filter = "all")}
            >
              All (${containers.length})
            </button>
            <button
              type="button"
              class="tab-btn ${this._filter === "running" ? "active" : ""}"
              aria-pressed=${this._filter === "running"}
              @click=${() => (this._filter = "running")}
            >
              Running (${runningCount})
            </button>
            <button
              type="button"
              class="tab-btn ${this._filter === "paused" ? "active" : ""}"
              aria-pressed=${this._filter === "paused"}
              @click=${() => (this._filter = "paused")}
            >
              Paused (${pausedCount})
            </button>
            <button
              type="button"
              class="tab-btn ${this._filter === "stopped" ? "active" : ""}"
              aria-pressed=${this._filter === "stopped"}
              @click=${() => (this._filter = "stopped")}
            >
              Stopped (${stoppedCount})
            </button>
            ${
              updateCount > 0 || this._filter === "updates"
                ? html`
                    <button
                      type="button"
                      class="tab-btn ${this._filter === "updates" ? "active" : ""}"
                      aria-pressed=${this._filter === "updates"}
                      @click=${() => (this._filter = "updates")}
                    >
                      Updates (${updateCount})
                    </button>
                  `
                : nothing
            }
          </div>

          <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
            ${
              !readOnly && checkUpdatesBtn
                ? html`
                    <button
                      type="button"
                      class="btn"
                      title="Check for updates"
                      @click=${() => this.pressButton(checkUpdatesBtn.entity_id)}
                    >
                      Check Updates
                    </button>
                  `
                : nothing
            }
            <div class="view-switcher" role="group" aria-label="View mode">
              <button
                type="button"
                class="view-mode-btn ${this._viewMode === "grid" ? "active" : ""}"
                title="Grid view"
                aria-label="Grid view"
                aria-pressed=${this._viewMode === "grid"}
                @click=${() => (this._viewMode = "grid")}
              >
                ${iconTemplate(mdiViewGrid, 18)}
              </button>
              <button
                type="button"
                class="view-mode-btn ${this._viewMode === "list" ? "active" : ""}"
                title="List view"
                aria-label="List view"
                aria-pressed=${this._viewMode === "list"}
                @click=${() => (this._viewMode = "list")}
              >
                ${iconTemplate(mdiViewList, 18)}
              </button>
              <button
                type="button"
                class="view-mode-btn ${this._viewMode === "compact" ? "active" : ""}"
                title="Compact view"
                aria-label="Compact view"
                aria-pressed=${this._viewMode === "compact"}
                @click=${() => (this._viewMode = "compact")}
              >
                ${iconTemplate(mdiViewCompact, 18)}
              </button>
            </div>
          </div>
        </div>
        ${
          showSearch || containers.length > 0
            ? html`
                <div class="workload-controls">
                  ${
                    showSearch
                      ? html`
                          <div class="workload-search">
                            <label for="docker-search" class="sr-only"
                              >Search Docker containers</label
                            >
                            <input
                              id="docker-search"
                              type="search"
                              class="search-input"
                              placeholder="Search containers..."
                              .value=${this._searchQuery}
                              @input=${(e: Event) => {
                                this._searchQuery = (
                                  e.target as HTMLInputElement
                                ).value;
                              }}
                            />
                          </div>
                        `
                      : nothing
                  }
                  ${
                    containers.length > 0
                      ? html`
                          <label for="docker-sort" class="sr-only"
                            >Sort containers</label
                          >
                          <select
                            id="docker-sort"
                            class="toolbar-select"
                            aria-label="Sort containers"
                            .value=${effectiveSort}
                            @change=${(e: Event) => {
                              this._sortBy = (e.target as HTMLSelectElement)
                                .value as DockerSortMode;
                            }}
                          >
                            ${availableSorts.map(
                              (opt) => html`
                                <option
                                  value=${opt.value}
                                  ?selected=${opt.value === effectiveSort}
                                >
                                  ${opt.label}
                                </option>
                              `
                            )}
                          </select>
                        `
                      : nothing
                  }
                </div>
              `
            : nothing
        }
        <div class="sr-only" role="status" aria-live="polite">
          Showing ${filtered.length} of ${containers.length} containers
        </div>
        ${
          filtered.length === 0
            ? html`<div class="empty-state">
                ${
                  containers.length === 0
                    ? "No Docker containers found. Docker monitoring can be off in the integration options."
                    : query
                      ? "No matching containers"
                      : this._filter === "updates"
                        ? "No container updates available"
                        : `No ${this._filter} containers`
                }
              </div>`
            : nothing
        }
        ${
          this._viewMode === "grid"
            ? html`
                <div class="container-grid">
                  ${filtered.map((c) => {
                    const isProtected = protectedContainers.has(c.rawName.trim());
                    return html`
                      <div class="container-tile">
                        <button
                          type="button"
                          class="tile-main"
                          title="${c.rawName}"
                          aria-label="Show details for ${c.name}, ${c.status}"
                          @click=${() => this.openMoreInfo(c.switchEntityId)}
                        >
                          ${this.renderContainerIcon(c)}
                          <span class="workload-label">
                            <span class="tile-name" title="${c.rawName}"
                              >${c.name}</span
                            >
                            <span class="workload-status">${c.status}</span>
                          </span>
                        </button>
                        <div style="display: flex; align-items: center; gap: 4px;">
                          ${
                            c.hasUpdate
                              ? html`<span style="color: var(--unraid-warning);"
                                  >${iconTemplate(mdiAlertCircle, 20)}</span
                                >`
                              : nothing
                          }
                          ${
                            isProtected
                              ? html`
                                  <span
                                    class="protected-indicator"
                                    title="Protected workload"
                                  >
                                    ${iconTemplate(mdiLockOutline, 16)}
                                    <span class="sr-only">Protected</span>
                                  </span>
                                `
                              : nothing
                          }
                          ${this.renderWebUiLink(c, "grid")}
                          ${
                            !readOnly && !isProtected
                              ? html`
                                  ${this.renderPauseControl(c, "grid")}
                                  ${
                                    c.restartEntityId
                                      ? html`
                                          <button
                                            type="button"
                                            class="btn-icon"
                                            style="padding: 2px;"
                                            title="Restart ${c.name}"
                                            aria-label="Restart ${c.name}"
                                            ?disabled=${!c.isAvailable || c.isPaused}
                                            @click=${(e: Event) => {
                                              e.stopPropagation();
                                              void this.handleRestart(c.restartEntityId!, c.name);
                                            }}
                                          >
                                            ${iconTemplate(mdiRestart, 20)}
                                          </button>
                                        `
                                      : nothing
                                  }
                                  <button
                                    type="button"
                                    class="btn-icon"
                                    style="padding: 4px;"
                                    title="${c.isRunning || c.isPaused ? "Stop" : "Start"} ${c.name}"
                                    aria-label="${c.isRunning || c.isPaused ? "Stop" : "Start"} ${c.name}"
                                    ?disabled=${!c.isAvailable}
                                    @click=${(e: Event) => {
                                      e.stopPropagation();
                                      void this.handleToggle(
                                        c.switchEntityId,
                                        c.isRunning || c.isPaused,
                                        c.name
                                      );
                                    }}
                                  >
                                    ${iconTemplate(mdiPower, 20)}
                                  </button>
                                `
                              : nothing
                          }
                        </div>
                      </div>
                    `;
                  })}
                </div>
              `
            : this._viewMode === "compact"
              ? html`
                  <div class="compact-list">
                    ${filtered.map((c) => {
                      const isProtected = protectedContainers.has(c.rawName.trim());
                      return html`
                        <div class="compact-row">
                          <button
                            type="button"
                            class="compact-name-button"
                            title="${c.rawName}"
                            aria-label="Show details for ${c.name}, ${c.status}"
                            @click=${() => this.openMoreInfo(c.switchEntityId)}
                          >
                            ${this.renderContainerIcon(c)}
                            <span class="tile-name" title="${c.rawName}"
                              >${c.name}</span
                            >
                            ${
                              c.cpuText
                                ? html`<span class="compact-meta">${c.cpuText}</span>`
                                : nothing
                            }
                            ${
                              c.memoryUsage
                                ? html`<span class="compact-meta">${c.memoryUsage}</span>`
                                : nothing
                            }
                          </button>
                          <div class="compact-actions">
                            ${
                              c.hasUpdate
                                ? html`<span
                                    style="color: var(--unraid-warning); display: inline-flex;"
                                    title="Update available"
                                    >${iconTemplate(mdiAlertCircle, 16)}<span
                                      class="sr-only"
                                      >Update available</span
                                    ></span
                                  >`
                                : nothing
                            }
                            ${
                              isProtected
                                ? html`
                                    <span
                                      class="protected-indicator"
                                      title="Protected workload"
                                    >
                                      ${iconTemplate(mdiLockOutline, 16)}
                                      <span class="sr-only">Protected</span>
                                    </span>
                                  `
                                : nothing
                            }
                            ${this.renderWebUiLink(c, "compact")}
                            ${
                              !readOnly && !isProtected
                                ? html`
                                    ${this.renderPauseControl(c, "compact")}
                                    ${
                                      c.restartEntityId
                                        ? html`
                                            <button
                                              type="button"
                                              class="compact-btn"
                                              title="Restart ${c.name}"
                                              aria-label="Restart ${c.name}"
                                              ?disabled=${!c.isAvailable || c.isPaused}
                                              @click=${(e: Event) => {
                                                e.stopPropagation();
                                                void this.handleRestart(
                                                  c.restartEntityId!,
                                                  c.name
                                                );
                                              }}
                                            >
                                              ${iconTemplate(mdiRestart, 18)}
                                            </button>
                                          `
                                        : nothing
                                    }
                                    <button
                                      type="button"
                                      class="compact-btn"
                                      title="${c.isRunning || c.isPaused ? "Stop" : "Start"} ${c.name}"
                                      aria-label="${c.isRunning || c.isPaused ? "Stop" : "Start"} ${c.name}"
                                      ?disabled=${!c.isAvailable}
                                      @click=${(e: Event) => {
                                        e.stopPropagation();
                                        void this.handleToggle(
                                          c.switchEntityId,
                                          c.isRunning || c.isPaused,
                                          c.name
                                        );
                                      }}
                                    >
                                      ${iconTemplate(mdiPower, 18)}
                                    </button>
                                  `
                                : nothing
                            }
                          </div>
                        </div>
                      `;
                    })}
                  </div>
                `
              : html`
                <div class="item-list">
                  ${filtered.map((c) => {
                    const isProtected = protectedContainers.has(c.rawName.trim());
                    return html`
                      <div class="list-row">
                        <div class="row-left">
                          <button
                            type="button"
                            class="workload-name-button"
                            title="${c.rawName}"
                            aria-label="Show details for ${c.name}, ${c.status}"
                            @click=${() => this.openMoreInfo(c.switchEntityId)}
                          >
                            ${this.renderContainerIcon(c)}
                            <span class="workload-label">
                              <span class="tile-name" title="${c.rawName}"
                                >${c.name}</span
                              >
                              <span class="workload-status">${c.status}</span>
                            </span>
                          </button>
                          ${
                            c.cpuPct !== undefined
                              ? html`<span
                                  style="font-size: var(--ha-font-size-s, 12px); color: var(--unraid-subtext);"
                                  >${c.cpuText} CPU</span
                                >`
                              : nothing
                          }
                          ${
                            c.memoryUsage
                              ? html`<span
                                  style="font-size: var(--ha-font-size-s, 12px); color: var(--unraid-subtext);"
                                  >${c.memoryUsage}</span
                                >`
                              : nothing
                          }
                        </div>
                        <div class="row-right">
                          ${
                            c.hasUpdate
                              ? html`
                                  <span class="badge badge-warning"
                                    >Update Available</span
                                  >
                                `
                              : nothing
                          }
                          ${
                            isProtected
                              ? html`
                                  <span
                                    class="badge protected-badge"
                                    title="Protected workload"
                                  >
                                    ${iconTemplate(mdiLockOutline, 14)}
                                    <span>Protected</span>
                                  </span>
                                `
                              : nothing
                          }
                          ${this.renderWebUiLink(c, "list")}
                          ${
                            !readOnly && !isProtected
                              ? html`
                                  ${this.renderPauseControl(c, "list")}
                                  ${
                                    c.restartEntityId
                                      ? html`
                                          <button
                                            type="button"
                                            class="btn"
                                            style="padding: 3px 8px;"
                                            aria-label="Restart ${c.name}"
                                            ?disabled=${!c.isAvailable || c.isPaused}
                                            @click=${() =>
                                              void this.handleRestart(c.restartEntityId!, c.name)}
                                          >
                                            ${iconTemplate(mdiRestart, 13)}
                                            <span>Restart</span>
                                          </button>
                                        `
                                      : nothing
                                  }
                                  <button
                                    type="button"
                                    class="btn ${c.isRunning || c.isPaused ? "btn" : "btn-primary"}"
                                    style="padding: 3px 8px;"
                                    aria-label="${c.isRunning || c.isPaused ? "Stop" : "Start"} ${c.name}"
                                    ?disabled=${!c.isAvailable}
                                    @click=${() =>
                                      void this.handleToggle(
                                        c.switchEntityId,
                                        c.isRunning || c.isPaused,
                                        c.name
                                      )}
                                  >
                                    ${iconTemplate(mdiPower, 13)}
                                    <span>${c.isRunning || c.isPaused ? "Stop" : "Start"}</span>
                                  </button>
                                `
                              : nothing
                          }
                        </div>
                      </div>
                    `;
                  })}
                </div>
              `
        }
      </ha-card>
    `;
  }
}

registerDashboardCard({
  tag: DOCKER_CARD_TAG,
  editorTag: DOCKER_EDITOR_TAG,
  card: UnraidDockerCard,
  editor: UnraidDockerCardEditor,
  name: "Unraid Docker Containers Card",
  description:
    "Monitor, start, pause, resume, stop, restart, and update Docker containers in grid, list, or compact view.",
});

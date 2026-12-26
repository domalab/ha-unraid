import { html, nothing, type PropertyValues, type TemplateResult } from "lit";
import {
  STORAGE_CARD_TAG,
  STORAGE_EDITOR_TAG,
  type StorageSortMode,
} from "./config";
import type { HassEntity } from "./ha-types";
import { BaseUnraidCard } from "./dashboard-cards-base";
import { UnraidStorageCardEditor } from "./dashboard-cards-editor";
import {
  iconTemplate,
  mdiAlertCircle,
  mdiCheckCircle,
  mdiHarddisk,
  mdiPause,
  mdiPlay,
  mdiShieldAlert,
  mdiShieldCheck,
  mdiUsbFlashDrive,
} from "./icons";
import { registerDashboardCard } from "./register-dashboard-card";

const ARRAY_OPERATION_LABELS = new Map<string, string>([
  ["parity_check", "Parity Check"],
  ["read_check", "Read Check"],
  ["parity_sync", "Parity Sync"],
  ["data_rebuild", "Data Rebuild"],
  ["disk_clear", "Disk Clear"],
  ["other", "Array Operation"],
]);

// Unraid default.cfg disk temperature thresholds (°C, strict > matching exceed()).
// Do not use ArrayDisk warning_temp/critical_temp attributes here: in Unraid's
// GraphQL schema, ArrayDisk.warning and ArrayDisk.critical are disk space %
// thresholds, not temperature thresholds.
const HDD_TEMP_WARNING_C = 45;
const HDD_TEMP_CRITICAL_C = 55;
const SSD_TEMP_WARNING_C = 60;
const SSD_TEMP_CRITICAL_C = 70;

export type DiskHealthLevel = "healthy" | "warning" | "error";

export type DiskRole = "parity" | "array" | "cache" | "boot";

export type TemperatureUnit = "°C" | "°F";

const DISK_SECTIONS: ReadonlyArray<{ role: DiskRole; label: string }> = [
  { role: "parity", label: "Parity" },
  { role: "array", label: "Array Disks" },
  { role: "cache", label: "Pools / Cache" },
  { role: "boot", label: "Flash (Boot)" },
];

const STORAGE_SORT_OPTIONS: ReadonlyArray<{ value: StorageSortMode; label: string }> = [
  { value: "slot", label: "Slot / Name" },
  { value: "usage", label: "Fullest %" },
  { value: "used", label: "Most data" },
];

const STORAGE_BYTE_MULTIPLIERS: Record<string, number> = {
  b: 1,
  kb: 1024,
  kib: 1024,
  mb: 1024 ** 2,
  mib: 1024 ** 2,
  gb: 1024 ** 3,
  gib: 1024 ** 3,
  tb: 1024 ** 4,
  tib: 1024 ** 4,
  pb: 1024 ** 5,
  pib: 1024 ** 5,
};

function isStorageSortMode(value: unknown): value is StorageSortMode {
  return value === "slot" || value === "usage" || value === "used";
}

export function parseStorageBytes(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const match = trimmed.match(
    /^(\d+(?:\.\d+)?|\.\d+)\s*(b|kib|kb|mib|mb|gib|gb|tib|tb|pib|pb)$/i
  );
  if (!match || !match[1] || !match[2]) return null;
  const amount = Number(match[1]);
  const multiplier = STORAGE_BYTE_MULTIPLIERS[match[2].toLowerCase()];
  if (!Number.isFinite(amount) || amount < 0 || multiplier === undefined) {
    return null;
  }
  const bytes = amount * multiplier;
  return Number.isFinite(bytes) ? bytes : null;
}

function parseNumericUsage(entity: HassEntity | undefined): number | null {
  if (!entity?.state.trim()) return null;
  const value = Number(entity.state);
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : null;
}

export interface DiskItem {
  id: string;
  name: string;
  role: DiskRole;
  diskType?: string;
  isParity: boolean;
  isCache: boolean;
  isBoot: boolean;
  usagePct: number | null;
  usageSortValue: number | null;
  temp: string;
  tempNum?: number;
  tempCelsius?: number;
  tempUnit?: TemperatureUnit;
  rotational?: boolean;
  transport?: string;
  errors: number;
  health: DiskHealthLevel;
  statusText?: string;
  isSpinning: boolean;
  spinEntityId?: string;
  usedSpace?: string;
  usedBytes: number | null;
  freeSpace?: string;
  totalSpace?: string;
}

interface TemperatureReading {
  displayValue: number;
  celsius: number;
  unit: TemperatureUnit;
}

function parseTemperatureAttribute(value: unknown): number | undefined {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function celsiusReading(value: unknown): TemperatureReading | undefined {
  const celsius = parseTemperatureAttribute(value);
  if (celsius === undefined) return undefined;
  return { displayValue: celsius, celsius, unit: "°C" };
}

function parseTemperatureReading(
  state: string,
  unitAttr: unknown
): TemperatureReading | undefined {
  const displayValue = parseTemperatureAttribute(state);
  if (displayValue === undefined) return undefined;
  const rawUnit = typeof unitAttr === "string" ? unitAttr.trim() : "";
  const isFahrenheit = rawUnit === "°F" || rawUnit.toUpperCase() === "F";
  const unit: TemperatureUnit = isFahrenheit ? "°F" : "°C";
  const celsius = isFahrenheit ? ((displayValue - 32) * 5) / 9 : displayValue;
  return { displayValue, celsius, unit };
}

function applyTemperature(
  disk: DiskItem,
  reading: TemperatureReading | undefined
): void {
  if (!reading) return;
  disk.temp = `${reading.displayValue}${reading.unit}`;
  disk.tempNum = reading.displayValue;
  disk.tempCelsius = reading.celsius;
  disk.tempUnit = reading.unit;
}

function isSolidStateDisk(
  rotational: boolean | undefined,
  transport: string | undefined
): boolean {
  return rotational === false || transport?.trim().toLowerCase() === "nvme";
}

function diskTempColor(tempCelsius: number, isSsd: boolean): string {
  const warning = isSsd ? SSD_TEMP_WARNING_C : HDD_TEMP_WARNING_C;
  const critical = isSsd ? SSD_TEMP_CRITICAL_C : HDD_TEMP_CRITICAL_C;
  if (tempCelsius > critical) return "var(--unraid-error)";
  if (tempCelsius > warning) return "var(--unraid-warning)";
  return "var(--unraid-online)";
}

function extractDiskTypeAttribute(entity: HassEntity): string | undefined {
  const value = entity.attributes.type;
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim().toUpperCase();
  return trimmed || undefined;
}

function classifyDiskRoleFromType(diskType: string | undefined): DiskRole | undefined {
  if (!diskType) return undefined;
  switch (diskType.trim().toUpperCase()) {
    case "PARITY":
      return "parity";
    case "DATA":
      return "array";
    case "CACHE":
      return "cache";
    case "FLASH":
    case "BOOT":
      return "boot";
    default:
      return undefined;
  }
}

function classifyDiskRoleFromName(cleanName: string): DiskRole {
  const lower = cleanName.toLowerCase();
  if (lower.includes("parity")) return "parity";
  if (lower.includes("boot") || lower.includes("flash")) return "boot";
  if (lower.includes("cache") || lower.includes("pool")) return "cache";
  return "array";
}

function resolveDiskRole(diskType: string | undefined, cleanName: string): DiskRole {
  return classifyDiskRoleFromType(diskType) ?? classifyDiskRoleFromName(cleanName);
}

function mergeDiskType(disk: DiskItem, entity: HassEntity): void {
  const incoming = extractDiskTypeAttribute(entity);
  if (!incoming) return;
  if (!disk.diskType || !classifyDiskRoleFromType(disk.diskType)) {
    disk.diskType = incoming;
  }
}

function compareDiskBySlotName(a: DiskItem, b: DiskItem): number {
  return a.name.localeCompare(b.name, undefined, { numeric: true });
}

function compareDiskByMetricDescending(
  aVal: number | null,
  bVal: number | null,
  a: DiskItem,
  b: DiskItem
): number {
  if (aVal !== null && bVal !== null) {
    if (aVal !== bVal) return bVal - aVal;
    return compareDiskBySlotName(a, b);
  }
  if (aVal !== null) return -1;
  if (bVal !== null) return 1;
  return compareDiskBySlotName(a, b);
}

function sortDisksInSection(
  disks: DiskItem[],
  role: DiskRole,
  sortMode: StorageSortMode
): DiskItem[] {
  const copy = [...disks];
  if (role === "parity" || role === "boot" || sortMode === "slot") {
    return copy.sort(compareDiskBySlotName);
  }
  if (sortMode === "usage") {
    return copy.sort((a, b) =>
      compareDiskByMetricDescending(a.usageSortValue, b.usageSortValue, a, b)
    );
  }
  return copy.sort((a, b) =>
    compareDiskByMetricDescending(a.usedBytes, b.usedBytes, a, b)
  );
}

function mergeDriveType(disk: DiskItem, entity: HassEntity): void {
  if (
    disk.rotational === undefined &&
    typeof entity.attributes.rotational === "boolean"
  ) {
    disk.rotational = entity.attributes.rotational;
  }
  if (
    disk.transport === undefined &&
    typeof entity.attributes.transport === "string" &&
    entity.attributes.transport.trim()
  ) {
    disk.transport = entity.attributes.transport.trim();
  }
}

export function formatDiskName(rawName: string, id: string): string {
  const name = rawName
    .trim()
    .replace(/_(usage|temperature|temp|errors|health|spin)(?:_\d+)?$/i, "");
  const match = name.match(
    /^(?:.*?\s+)?(?:Disk\s+)?([a-zA-Z0-9_-]+)(?:\s+(?:usage|health|temperature|temp|spin|errors))?$/i
  );
  if (match && match[1]) {
    const token = match[1];
    const diskNum = token.match(/^disk[_\s]?(\d+)$/i);
    if (diskNum) return `Disk ${diskNum[1]}`;
    if (/^\d+$/.test(token)) return `Disk ${token}`;
    if (token.toLowerCase() === "parity") return "Parity";
    const parityNum = token.match(/^parity[_\s]?(\d+)$/i);
    if (parityNum) return `Parity ${parityNum[1]}`;
    if (token.toLowerCase() === "cache") return "Cache";
    if (token.toLowerCase().startsWith("cache_"))
      return `Cache (${token.slice(6).toUpperCase()})`;
    if (token.toLowerCase() === "boot" || token.toLowerCase() === "flash")
      return "Flash (Boot)";
    return token.replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return name || id;
}

function extractDiskToken(entityId: string): string {
  const objectId = entityId.split(".")[1] || "";
  const token = objectId
    .replace(/^.*?_disk_/, "")
    .replace(/_(usage|temperature|temp|errors|health|spin)(?:_\d+)?$/i, "")
    .toLowerCase()
    .replace(/_/g, "");
  const numMatch = token.match(/^(?:disk)?(\d+)$/);
  if (numMatch) return `disk${numMatch[1]}`;
  return token;
}

export class UnraidStorageCard extends BaseUnraidCard {
  static override editorTag = STORAGE_EDITOR_TAG;

  static override properties = {
    ...BaseUnraidCard.properties,
    _sort: { state: true },
  };

  declare _sort: StorageSortMode;

  constructor() {
    super();
    this._sort = "slot";
  }

  override willUpdate(changedProperties: PropertyValues<this>): void {
    super.willUpdate(changedProperties);
    if (changedProperties.has("config")) {
      const previous = changedProperties.get("config") as
        | { default_sort?: unknown }
        | undefined;
      if (previous?.default_sort !== this.config.default_sort) {
        this._sort = isStorageSortMode(this.config.default_sort)
          ? this.config.default_sort
          : "slot";
      }
    }
  }

  private handleSortChange = (event: Event): void => {
    const select = event.currentTarget as HTMLSelectElement | null;
    if (!select) return;
    if (isStorageSortMode(select.value)) {
      this._sort = select.value;
    }
  };

  private getDisks(): DiskItem[] {
    const usageEntities = this.getEntities("disk_usage");
    const healthEntities = this.getEntities("disk_health", "binary_sensor").filter(
      (entity) => {
        const key = this.hass?.entities?.[entity.entity_id]?.translation_key;
        if (key === "parity_status" || key === "parity_valid") return false;
        if (key === "disk_health") return true;
        const objectId = entity.entity_id.split(".")[1] ?? "";
        const physical = [
          "device",
          "smart_status",
          "filesystem",
          "spinning",
          "standby",
        ].some((attribute) => {
          const value = entity.attributes[attribute];
          return (
            value !== undefined &&
            value !== null &&
            (typeof value !== "string" || Boolean(value.trim()))
          );
        });
        return (
          objectId.includes("_disk_") ||
          !/(?:^|_)parity_health(?:_\d+)?$/.test(objectId) ||
          physical
        );
      }
    );
    const tempEntities = this.getEntities("disk_temperature");
    const errorEntities = this.getEntities("disk_error_count");
    const spinEntities = this.getEntities("disk_spin", "switch");

    const diskMap = new Map<string, DiskItem>();
    const deviceName = (entity: HassEntity): string | undefined => {
      const value = entity.attributes.device;
      return typeof value === "string" && value.trim()
        ? value.trim().toLowerCase()
        : undefined;
    };
    const deviceRows = new Map<string, string>();
    const ambiguousDevices = new Set<string>();
    for (const family of [usageEntities, healthEntities]) {
      const familyTokens = new Map<string, string>();
      for (const entity of family) {
        const device = deviceName(entity);
        if (!device) continue;
        const token = extractDiskToken(entity.entity_id);
        const previous = familyTokens.get(device);
        if (previous !== undefined && previous !== token) ambiguousDevices.add(device);
        familyTokens.set(device, token);
        if (!deviceRows.has(device)) deviceRows.set(device, token);
      }
    }
    // Device identities distinguish physical disks even when their ID tokens collide.
    const deviceKey = (entity: HassEntity): string | undefined => {
      const device = deviceName(entity);
      return device && deviceRows.has(device) && !ambiguousDevices.has(device)
        ? `device:${device}`
        : undefined;
    };
    const tokenRows = new Map<string, Set<string>>();
    for (const entity of [...usageEntities, ...healthEntities]) {
      const key = deviceKey(entity);
      if (!key) continue;
      const token = extractDiskToken(entity.entity_id);
      const keys = tokenRows.get(token) ?? new Set<string>();
      keys.add(key);
      tokenRows.set(token, keys);
    }
    const rowKey = (entity: HassEntity): string => {
      const owned = deviceKey(entity);
      if (owned) return owned;
      const token = extractDiskToken(entity.entity_id);
      // A shared device or alias must never attach data to an arbitrary disk.
      const device = deviceName(entity);
      const aliases = tokenRows.get(token);
      if (!device && aliases?.size === 1) return aliases.values().next().value!;
      return `token:${token}`;
    };
    const selectedUsage = new Map<string, HassEntity>();
    for (const entity of usageEntities) {
      const key = rowKey(entity);
      const previous = selectedUsage.get(key);
      if (
        !previous ||
        (this.percentValue(previous) === null && this.percentValue(entity) !== null)
      )
        selectedUsage.set(key, entity);
    }

    // 1. Process usage entities (Data and Cache disks)
    for (const u of selectedUsage.values()) {
      const diskKey = rowKey(u);
      const cleanName = formatDiskName(
        (u.attributes.friendly_name as string) || extractDiskToken(u.entity_id),
        extractDiskToken(u.entity_id)
      );
      const role = resolveDiskRole(extractDiskTypeAttribute(u), cleanName);

      const attrSpin =
        u.attributes.spin_state === "active" || u.attributes.spinning === true;
      const attrTemp = celsiusReading(
        u.attributes.temperature_celsius ?? u.attributes.temperature
      );
      const attrErrors = Number(u.attributes.num_errors ?? 0);
      const attrStatus = (u.attributes.status as string) || "DISK_OK";

      const usedSpace = this.attributeText(u, ["used", "fs_used"]);
      const item: DiskItem = {
        id: diskKey,
        name: cleanName,
        role,
        isParity: role === "parity",
        isCache: role === "cache",
        isBoot: role === "boot",
        usagePct: this.percentValue(u),
        usageSortValue: parseNumericUsage(u),
        temp: "*",
        errors: attrErrors,
        health: "healthy",
        statusText: attrStatus,
        isSpinning: attrSpin,
        usedSpace,
        usedBytes: parseStorageBytes(usedSpace),
        freeSpace: this.attributeText(u, ["free", "fs_free"]),
        totalSpace: this.attributeText(u, ["total", "fs_size"]),
      };
      applyTemperature(item, attrTemp);
      mergeDriveType(item, u);
      mergeDiskType(item, u);
      diskMap.set(diskKey, item);
    }

    // 2. Add any disks from healthEntities not yet in diskMap (e.g. Parity disk)
    for (const h of healthEntities) {
      const diskKey = rowKey(h);
      if (diskMap.has(diskKey)) continue;
      const token = extractDiskToken(h.entity_id);
      if (
        token.includes("disabled") ||
        token.includes("missing") ||
        token.includes("invalid") ||
        (!deviceKey(h) && (tokenRows.get(token)?.size ?? 0) > 1)
      )
        continue;

      const cleanName = formatDiskName(
        (h.attributes.friendly_name as string) || extractDiskToken(h.entity_id),
        extractDiskToken(h.entity_id)
      );
      const role = resolveDiskRole(extractDiskTypeAttribute(h), cleanName);
      const attrSpin =
        h.attributes.spinning === true ||
        (h.attributes.standby !== undefined ? !h.attributes.standby : false);
      const attrTemp = celsiusReading(h.attributes.temperature);
      const attrStatus = (h.attributes.status as string) || "DISK_OK";

      const item: DiskItem = {
        id: diskKey,
        name: cleanName,
        role,
        isParity: role === "parity",
        isCache: role === "cache",
        isBoot: role === "boot",
        usagePct: null,
        usageSortValue: null,
        temp: "*",
        errors: 0,
        health: h.state === "on" ? "error" : "healthy",
        statusText: attrStatus,
        isSpinning: attrSpin,
        usedBytes: null,
      };
      applyTemperature(item, attrTemp);
      mergeDriveType(item, h);
      mergeDiskType(item, h);
      diskMap.set(diskKey, item);
    }

    // 3. Match dedicated temperature entities
    for (const t of tempEntities) {
      const key = rowKey(t);
      const disk = diskMap.get(key);
      if (disk) {
        mergeDriveType(disk, t);
        mergeDiskType(disk, t);
        if (t.state !== "unavailable" && t.state !== "unknown") {
          applyTemperature(
            disk,
            parseTemperatureReading(t.state, t.attributes.unit_of_measurement)
          );
        }
      }
    }

    // 4. Match error sensors
    for (const e of errorEntities) {
      const key = rowKey(e);
      const disk = diskMap.get(key);
      if (disk) {
        mergeDiskType(disk, e);
        const val = Number(e.state);
        if (!isNaN(val)) disk.errors = val;
      }
    }

    // 5. Match spin switches
    for (const s of spinEntities) {
      const key = rowKey(s);
      const disk = diskMap.get(key);
      if (disk) {
        mergeDiskType(disk, s);
        disk.isSpinning = s.state === "on";
        disk.spinEntityId = s.entity_id;
      }
    }

    // 6. Match health binary sensors & resolve health level
    for (const h of healthEntities) {
      const key = rowKey(h);
      const disk = diskMap.get(key);
      if (disk) {
        mergeDriveType(disk, h);
        mergeDiskType(disk, h);
        if (h.attributes.status) {
          disk.statusText = h.attributes.status as string;
        }
        if (h.attributes.spinning !== undefined) {
          disk.isSpinning = Boolean(h.attributes.spinning);
        } else if (h.attributes.standby !== undefined) {
          disk.isSpinning = !h.attributes.standby;
        }
        if (h.attributes.temperature !== undefined && disk.temp === "*") {
          applyTemperature(disk, celsiusReading(h.attributes.temperature));
        }
        if (h.state === "on") {
          disk.health = "error";
        }
      }
    }

    // 7. Resolve final disk role and overall health level (separate from temperature)
    for (const disk of diskMap.values()) {
      disk.role = resolveDiskRole(disk.diskType, disk.name);
      disk.isParity = disk.role === "parity";
      disk.isCache = disk.role === "cache";
      disk.isBoot = disk.role === "boot";

      const status = (disk.statusText || "").toUpperCase();
      const hasStatusError =
        status.includes("ERR") ||
        status.includes("WRONG") ||
        status.includes("INVALID") ||
        status.includes("DSBL") ||
        status.includes("FAIL");

      if (disk.health === "error" || hasStatusError || disk.errors >= 10) {
        disk.health = "error";
      } else if (disk.errors > 0) {
        disk.health = "warning";
      } else {
        disk.health = "healthy";
      }
    }

    const roleOrder: Record<DiskRole, number> = {
      parity: 0,
      array: 1,
      cache: 2,
      boot: 3,
    };

    return Array.from(diskMap.values()).sort((a, b) => {
      if (a.role !== b.role) {
        return roleOrder[a.role] - roleOrder[b.role];
      }
      return compareDiskBySlotName(a, b);
    });
  }

  private async handleParityToggle(entityId: string, isChecking: boolean): Promise<void> {
    if (isChecking) {
      const confirmed = await this.confirmAction({
        title: "Cancel parity check",
        text: "Are you sure you want to cancel the running parity check?",
        confirmText: "Cancel check",
        dismissText: "Keep running",
        destructive: true,
      });
      if (!confirmed) {
        return;
      }
    }
    await this.toggleEntity(entityId);
  }

  private isUsable(entity?: { state?: string } | null): boolean {
    if (!entity || !entity.state) return false;
    const s = entity.state.toLowerCase().trim();
    return s !== "unavailable" && s !== "unknown" && s !== "none" && s !== "--";
  }

  private getParityViewState(): {
    validity: "valid" | "invalid" | "unknown";
    activity: "idle" | "running" | "paused" | "unknown";
    progressPct: number | null;
  } {
    const parityValid = this.getEntity("parity_valid", "binary_sensor");
    const parityRunning = this.getEntity("parity_check_running", "binary_sensor");
    const legacyParityStatus =
      this.getEntity("parity_status", "binary_sensor") ??
      this.getEntity("parity_status");
    const parityProgress = this.getEntity("parity_progress");

    // Validity: binary_sensor.parity_valid has device_class problem (off = valid, on = invalid)
    let validity: "valid" | "invalid" | "unknown" = "unknown";
    if (this.isUsable(parityValid)) {
      const s = parityValid!.state.toLowerCase().trim();
      if (s === "off") {
        validity = "valid";
      } else if (s === "on") {
        validity = "invalid";
      }
    } else if (this.isUsable(legacyParityStatus)) {
      const s = legacyParityStatus!.state.toLowerCase().trim();
      if (s === "off") {
        validity = "valid";
      } else if (s === "on") {
        const st = String(legacyParityStatus!.attributes?.status ?? "")
          .toLowerCase()
          .trim();
        if (st !== "running" && st !== "paused") {
          validity = "invalid";
        }
      }
    }

    // Activity: binary_sensor.parity_check_running has device_class running (on = active, off = idle)
    let activity: "idle" | "running" | "paused" | "unknown" = "unknown";
    if (this.isUsable(parityRunning)) {
      const s = parityRunning!.state.toLowerCase().trim();
      if (s === "off") {
        activity = "idle";
      } else if (s === "on") {
        const st = String(parityRunning!.attributes?.status ?? "")
          .toLowerCase()
          .trim();
        activity = st === "paused" ? "paused" : "running";
      }
    } else if (this.isUsable(legacyParityStatus)) {
      const st = String(legacyParityStatus!.attributes?.status ?? "")
        .toLowerCase()
        .trim();
      if (st === "running") {
        activity = "running";
      } else if (st === "paused") {
        activity = "paused";
      } else if (legacyParityStatus!.state.toLowerCase().trim() === "off") {
        activity = "idle";
      }
    }

    return { validity, activity, progressPct: this.percentValue(parityProgress) };
  }

  private renderDiskRow(disk: DiskItem, readOnly: boolean): TemplateResult {
    const tempNum = disk.tempNum ?? parseFloat(disk.temp);
    const tempCelsius = disk.tempCelsius ?? tempNum;
    const tempUnit = disk.tempUnit ?? "°C";
    const hasValidTemp =
      disk.isSpinning &&
      Number.isFinite(tempNum) &&
      Number.isFinite(tempCelsius) &&
      disk.temp !== "*" &&
      disk.temp !== "unavailable";
    const isSsd = isSolidStateDisk(disk.rotational, disk.transport);
    const tempColor = hasValidTemp
      ? diskTempColor(tempCelsius, isSsd)
      : "var(--unraid-standby)";

    const tempDisplay = hasValidTemp ? `${Math.round(tempNum)}${tempUnit}` : "--";

    const healthBadge =
      disk.health === "healthy"
        ? html`
            <span
              class="badge badge-online"
              style="font-size: var(--ha-font-size-s, 12px); gap: 4px;"
            >
              ${iconTemplate(mdiCheckCircle, 11)}
              <span>Healthy</span>
            </span>
          `
        : disk.health === "warning"
          ? html`
              <span
                class="badge badge-warning"
                style="font-size: var(--ha-font-size-s, 12px); gap: 4px;"
              >
                ${iconTemplate(mdiAlertCircle, 11)}
                <span>Warning${disk.errors > 0 ? ` (${disk.errors})` : ""}</span>
              </span>
            `
          : html`
              <span
                class="badge badge-error"
                style="font-size: var(--ha-font-size-s, 12px); gap: 4px;"
              >
                ${iconTemplate(mdiAlertCircle, 11)}
                <span>Error${disk.errors > 0 ? ` (${disk.errors})` : ""}</span>
              </span>
            `;

    return html`
      <div class="list-row">
        <div class="row-left">
          ${
            disk.isBoot
              ? html`
                  <span
                    class="badge badge-online"
                    style="font-size: var(--ha-font-size-s, 12px); gap: 4px; min-width: 60px; justify-content: center;"
                    title="USB Flash Boot Drive"
                  >
                    ${iconTemplate(mdiUsbFlashDrive, 11)}
                    <span>Flash</span>
                  </span>
                `
              : !readOnly && disk.spinEntityId
                ? html`
                    <button
                      type="button"
                      class="badge ${disk.isSpinning ? "badge-online" : "badge-standby"}"
                      style="cursor: pointer; border: none;"
                      title="Spin ${disk.isSpinning ? "down" : "up"} ${disk.name}"
                      aria-label="Spin ${disk.isSpinning ? "down" : "up"} ${disk.name}"
                      @click=${() => this.toggleEntity(disk.spinEntityId!)}
                    >
                      <span
                        class="status-dot ${disk.isSpinning ? "online" : "offline"}"
                      ></span>
                      <span>${disk.isSpinning ? "Active" : "Standby"}</span>
                    </button>
                  `
                : html`
                    <span
                      class="badge ${disk.isSpinning ? "badge-online" : "badge-standby"}"
                    >
                      <span
                        class="status-dot ${disk.isSpinning ? "online" : "offline"}"
                      ></span>
                      <span>${disk.isSpinning ? "Active" : "Standby"}</span>
                    </span>
                  `
          }

          <span
            class="disk-name"
            style="font-weight: var(--ha-font-weight-medium, 500); min-width: 75px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"
          >
            ${disk.name}
          </span>
        </div>

        <div class="row-right">
          <span
            class="badge"
            style="color: var(--unraid-text); background: color-mix(in srgb, ${disk.isBoot ? "var(--unraid-subtext)" : tempColor} 12%, transparent); min-width: 44px; justify-content: center;"
            title="${disk.isBoot ? "USB Flash Drive" : disk.isSpinning ? `Temperature: ${tempDisplay}` : "Disk is in standby"}"
          >
            ${disk.isBoot ? "--" : tempDisplay}
          </span>
          ${healthBadge}
          <div style="display: flex; align-items: center; gap: 6px; width: 85px;">
            ${
              disk.isParity
                ? html`
                    <span
                      style="font-size: var(--ha-font-size-s, 12px); color: var(--unraid-text); font-weight: 500; font-family: var(--ha-font-family-code, monospace);"
                    >
                      Parity
                    </span>
                  `
                : html`
                    <div class="progress-bar" style="height: 4px; flex: 1;">
                      <div
                        class="progress-fill"
                        style="width: ${disk.usagePct ?? 0}%; background: ${disk.isBoot ? "var(--unraid-warning)" : disk.isCache ? "var(--unraid-info)" : "var(--unraid-accent)"};"
                      ></div>
                    </div>
                    <span
                      style="font-size: var(--ha-font-size-s, 12px); font-family: var(--ha-font-family-code, monospace); color: var(--unraid-subtext);"
                    >
                      ${disk.usagePct !== null ? `${disk.usagePct}%` : "—"}
                    </span>
                  `
            }
          </div>
        </div>
      </div>
    `;
  }

  private getDiskSections(
    disks: DiskItem[]
  ): Array<{ role: DiskRole; label: string; disks: DiskItem[] }> {
    const sections: Array<{ role: DiskRole; label: string; disks: DiskItem[] }> = [];
    for (const section of DISK_SECTIONS) {
      const grouped = disks.filter((disk) => disk.role === section.role);
      if (grouped.length > 0) {
        sections.push({
          ...section,
          disks: sortDisksInSection(grouped, section.role, this._sort),
        });
      }
    }
    return sections;
  }

  protected override render(): TemplateResult {
    const readOnly = this.isReadOnly();
    const arrayUsage = this.getEntity("array_usage");
    const paritySwitch = this.getEntity("parity_check", "switch");
    const lastCheckDate = this.getEntity("last_parity_check_date");
    const lastCheckErrors = this.getEntity("last_parity_check_errors");

    const arrayPct = this.percentValue(arrayUsage);
    const usedStr = this.attributeText(arrayUsage, ["used", "capacity_used"]);
    const totalStr = this.attributeText(arrayUsage, ["total", "capacity_total"]);
    const freeStr = this.attributeText(arrayUsage, ["free", "capacity_free"]);

    const parity = this.getParityViewState();
    const { validity } = parity;
    const operation = this.getEntity("array_operation", "sensor");
    const operationKind = operation?.state;
    const operationLabel = ARRAY_OPERATION_LABELS.get(operationKind ?? "");
    let { activity, progressPct } = parity;
    if (operationLabel) {
      activity = operation?.attributes.paused === true ? "paused" : "running";
      const operationProgress = this.getEntity("array_operation_progress", "sensor");
      if (operationProgress) progressPct = this.percentValue(operationProgress);
    } else if (operationKind === "idle") {
      activity = "idle";
    }
    const isChecking = activity === "running" || activity === "paused";
    // The switch uses the array snapshot. Hide it if the separate Vars read disagrees.
    const showParityControl =
      (!operationLabel && operationKind !== "idle") ||
      ((operationKind === "idle" || operationKind === "parity_check" || operationKind === "read_check") &&
        paritySwitch?.state === (isChecking ? "on" : "off"));

    let badgeClass = "badge-standby";
    let badgeText = "Parity Status Unknown";
    let badgeIcon = mdiShieldAlert;
    if (validity === "valid") {
      badgeClass = "badge-online";
      badgeText = "Parity Valid";
      badgeIcon = mdiShieldCheck;
    } else if (validity === "invalid") {
      badgeClass = "badge-warning";
      badgeText = "Parity Check Needed";
      badgeIcon = mdiShieldAlert;
    }

    const disks = this.getDisks();

    const badge = html`
      <span class="badge ${badgeClass}">
        ${iconTemplate(badgeIcon, 13)}
        <span>${badgeText}</span>
      </span>
    `;

    let parityTitle: string;
    if (isChecking) {
      const activityLabel = activity === "paused" ? "Paused" : "In Progress";
      const progressLabel = progressPct === null ? "" : ` (${progressPct}%)`;
      parityTitle = `${operationLabel ?? "Parity Check"} ${activityLabel}${progressLabel}`;
    } else if (validity === "valid") {
      parityTitle = "Parity Status: Valid";
    } else if (validity === "invalid") {
      parityTitle = "Parity Status: Check Needed";
    } else {
      parityTitle = "Parity Status: Unknown";
    }

    const rowIcon =
      validity === "valid" || isChecking ? mdiCheckCircle : mdiAlertCircle;
    const rowColor =
      validity === "valid" || isChecking
        ? "var(--unraid-online)"
        : "var(--unraid-warning)";

    const hasLastCheckDate = this.isUsable(lastCheckDate);
    const numErrors = Number(lastCheckErrors?.state);
    const hasErrors =
      this.isUsable(lastCheckErrors) && !isNaN(numErrors) && numErrors > 0;

    let historyText = "";
    if (hasLastCheckDate) {
      historyText = `Last check: ${lastCheckDate!.state}`;
    } else if (validity === "valid") {
      historyText = "Parity healthy";
    }
    const errorsText = hasErrors ? ` • ${lastCheckErrors!.state} errors` : "";
    const showHistoryLine = Boolean(historyText || errorsText);

    return html`
      <ha-card>
        ${this.renderHeader(
          this.config.title || "Storage Array & Disks",
          `${usedStr ?? (arrayPct !== null ? `${arrayPct}%` : "—")} used of ${totalStr ?? "Array"}${freeStr ? ` (${freeStr} Free)` : ""}`,
          mdiHarddisk,
          badge
        )}
        <div style="display: flex; flex-direction: column; gap: 4px;">
          <div
            style="display: flex; justify-content: space-between; font-size: var(--ha-font-size-s, 12px); font-weight: var(--ha-font-weight-medium, 500);"
          >
            <span>Array Capacity</span>
            <span>${arrayPct !== null ? `${arrayPct}%` : "—"}</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" style="width: ${arrayPct ?? 0}%;"></div>
          </div>
        </div>
        <div
          class="list-row"
          style="background: color-mix(in srgb, var(--unraid-text) 5%, transparent);"
        >
          <div class="row-left">
            <div style="color: ${rowColor}">${iconTemplate(rowIcon, 18)}</div>
            <div style="display: flex; flex-direction: column; min-width: 0;">
              <span
                style="font-weight: var(--ha-font-weight-medium, 500); font-size: var(--ha-font-size-s, 12px);"
              >
                ${parityTitle}
              </span>
              ${
                showHistoryLine
                  ? html`
                      <span
                        style="font-size: var(--ha-font-size-s, 12px); color: var(--unraid-subtext);"
                      >
                        ${historyText}${errorsText}
                      </span>
                    `
                  : nothing
              }
            </div>
          </div>
          <div class="row-right">
            ${
              !readOnly && paritySwitch && showParityControl
                ? html`
                    <button
                      type="button"
                      class="btn ${isChecking ? "btn" : "btn-primary"}"
                      aria-label="${isChecking ? "Cancel parity check" : "Check parity now"}"
                      @click=${() =>
                        void this.handleParityToggle(paritySwitch.entity_id, isChecking)}
                    >
                      ${iconTemplate(isChecking ? mdiPause : mdiPlay, 20)}
                      <span>${isChecking ? "Cancel" : "Check Now"}</span>
                    </button>
                  `
                : nothing
            }
          </div>
        </div>
        ${
          disks.length > 0
            ? html`
                <div class="storage-sort-bar">
                  <label class="storage-sort-label" for="storage-sort">Sort disks</label>
                  <select
                    id="storage-sort"
                    class="storage-sort-select"
                    .value=${this._sort}
                    @change=${this.handleSortChange}
                  >
                    ${STORAGE_SORT_OPTIONS.map(
                      (option) => html`
                        <option
                          value=${option.value}
                          ?selected=${this._sort === option.value}
                        >
                          ${option.label}
                        </option>
                      `
                    )}
                  </select>
                </div>
              `
            : nothing
        }
        <div class="item-list">
          ${
            disks.length > 0
              ? this.getDiskSections(disks).map(
                  (section) => html`
                    <div class="disk-section" data-role=${section.role}>
                      <h3 class="disk-section-heading">${section.label}</h3>
                      ${section.disks.map((disk) => this.renderDiskRow(disk, readOnly))}
                    </div>
                  `
                )
              : html`<div
                  style="text-align: center; color: var(--unraid-subtext); font-size: var(--ha-font-size-m, 14px); padding: 12px;"
                >
                  No disk devices found
                </div>`
          }
        </div>
      </ha-card>
    `;
  }
}

registerDashboardCard({
  tag: STORAGE_CARD_TAG,
  editorTag: STORAGE_EDITOR_TAG,
  card: UnraidStorageCard,
  editor: UnraidStorageCardEditor,
  name: "Unraid Storage & Disks Card",
  description:
    "Array capacity, parity checks, and interactive disk tray with spin state controls.",
});

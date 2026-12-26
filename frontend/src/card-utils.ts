import type { HassEntity } from "./ha-types";

const BINARY_BYTE_MULTIPLIERS: Record<string, number> = {
  b: 1,
  byte: 1,
  bytes: 1,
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

/** Return the binary byte multiplier for a unit string (B..PB/PiB), if supported. */
export function byteUnitMultiplier(unit: string): number | undefined {
  return BINARY_BYTE_MULTIPLIERS[unit.trim().toLowerCase()];
}

/** Parse a formatted byte size string (B..PB/PiB) into binary bytes. */
export function parseByteSize(value: unknown): number | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const match = trimmed.match(/^(\d+(?:\.\d+)?|\.\d+)\s*([a-zA-Z]+)$/);
  if (!match?.[1] || !match[2]) return undefined;
  const amount = Number(match[1]);
  const multiplier = BINARY_BYTE_MULTIPLIERS[match[2].toLowerCase()];
  if (!Number.isFinite(amount) || amount < 0 || multiplier === undefined) {
    return undefined;
  }
  const bytes = amount * multiplier;
  return Number.isFinite(bytes) ? bytes : undefined;
}

// Unraid default.cfg disk temperature thresholds (°C, strict > matching exceed()).
// Do not use ArrayDisk warning_temp/critical_temp attributes here: in Unraid's
// GraphQL schema, ArrayDisk.warning and ArrayDisk.critical are disk space %
// thresholds, not temperature thresholds.
export const HDD_TEMP_WARNING_C = 45;
export const HDD_TEMP_CRITICAL_C = 55;
export const SSD_TEMP_WARNING_C = 60;
export const SSD_TEMP_CRITICAL_C = 70;

export type TemperatureUnit = "°C" | "°F";
export type DiskThermalLevel = "normal" | "warning" | "critical";

export interface TemperatureReading {
  displayValue: number;
  celsius: number;
  unit: TemperatureUnit;
  display: string;
}

export function isSsdOrNvme(
  rotational: boolean | undefined,
  transport: string | undefined
): boolean {
  return rotational === false || transport?.trim().toLowerCase() === "nvme";
}

export function toCelsius(
  value: number,
  unitAttr?: unknown
): { celsius: number; unit: TemperatureUnit } {
  const rawUnit = typeof unitAttr === "string" ? unitAttr.trim() : "";
  const isFahrenheit = rawUnit === "°F" || rawUnit.toUpperCase() === "F";
  const unit: TemperatureUnit = isFahrenheit ? "°F" : "°C";
  const celsius = isFahrenheit ? ((value - 32) * 5) / 9 : value;
  return { celsius, unit };
}

export function parseTemperatureNumber(value: unknown): number | undefined {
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

export function parseTemperatureReading(
  state: unknown,
  unitAttr?: unknown
): TemperatureReading | undefined {
  const displayValue = parseTemperatureNumber(state);
  if (displayValue === undefined) return undefined;
  const { celsius, unit } = toCelsius(displayValue, unitAttr);
  return {
    displayValue,
    celsius,
    unit,
    display: `${displayValue}${unit}`,
  };
}

export function evaluateDiskTemperature(
  tempCelsius: number,
  isSsd: boolean
): DiskThermalLevel {
  const warning = isSsd ? SSD_TEMP_WARNING_C : HDD_TEMP_WARNING_C;
  const critical = isSsd ? SSD_TEMP_CRITICAL_C : HDD_TEMP_CRITICAL_C;
  if (tempCelsius > critical) return "critical";
  if (tempCelsius > warning) return "warning";
  return "normal";
}

const NON_PROBLEM_DISK_STATUSES = new Set([
  "DISK_OK",
  "DISK_NP",
  "DISK_NP_MISSING",
  "DISK_NEW",
  "OK",
]);

/** Return true when a disk status attribute indicates a disabled, missing, wrong, invalid, or failed disk. */
export function isProblemDiskStatus(status: unknown): boolean {
  if (typeof status !== "string") return false;
  const upper = status.trim().toUpperCase();
  if (!upper || NON_PROBLEM_DISK_STATUSES.has(upper)) return false;
  return (
    upper.includes("ERR") ||
    upper.includes("WRONG") ||
    upper.includes("INVALID") ||
    upper.includes("DSBL") ||
    upper.includes("FAIL") ||
    upper.includes("FAULT") ||
    upper.includes("MISSING")
  );
}

const HEALTHY_SMART_STATUSES = new Set([
  "OK",
  "PASSED",
  "PASS",
  "HEALTHY",
  "GOOD",
  "UNKNOWN",
  "UNAVAILABLE",
  "N/A",
]);

/** Return true when a disk smart_status attribute indicates an unhealthy SMART result. */
export function isProblemSmartStatus(smartStatus: unknown): boolean {
  if (typeof smartStatus !== "string") return false;
  const upper = smartStatus.trim().toUpperCase();
  if (!upper || HEALTHY_SMART_STATUSES.has(upper)) return false;
  return true;
}

export type VmEntityKind = "switch" | "status" | "pause" | "resume" | "reboot";

/** Convert a VM or server display name into a normalized slug. */
export function toVmSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function stripOnce(
  value: string,
  anchored: RegExp,
  unanchored: RegExp | undefined,
  allowUnanchored: boolean
): { value: string; matched: boolean } {
  if (anchored.test(value)) {
    return { value: value.replace(anchored, ""), matched: true };
  }
  if (allowUnanchored && unanchored && unanchored.test(value)) {
    return { value: value.replace(unanchored, ""), matched: true };
  }
  return { value, matched: false };
}

/**
 * Extract the VM workload slug from an entity ID by stripping the domain,
 * optional server slug prefix once, and ONLY the prefix/suffix for the given kind once.
 */
export function extractEntityVmSlug(
  entityId: string,
  serverSlug: string,
  kind: VmEntityKind
): string {
  const objectId = entityId.replace(/^[^.]+\./, "");
  const serverPrefix = toVmSlug(serverSlug);
  const hasServerPrefix = Boolean(
    serverPrefix && objectId.startsWith(`${serverPrefix}_`)
  );
  const remainder = hasServerPrefix
    ? objectId.slice(serverPrefix.length + 1)
    : objectId;
  const allowUnanchored = !hasServerPrefix;

  let slug = remainder;
  switch (kind) {
    case "switch": {
      const res = stripOnce(
        remainder,
        /^(?:virtual_machine|vm)_/,
        /^.*?_(?:virtual_machine|vm)_/,
        allowUnanchored
      );
      slug = res.matched
        ? res.value
        : remainder.replace(/_virtual_machine$/, "");
      break;
    }
    case "status": {
      const prefStatus = stripOnce(
        remainder,
        /^virtual_machine_status_/,
        /^.*?_virtual_machine_status_/,
        allowUnanchored
      );
      if (prefStatus.matched) {
        slug = prefStatus.value;
      } else {
        const prefVm = stripOnce(
          remainder,
          /^(?:virtual_machine|vm)_/,
          /^.*?_(?:virtual_machine|vm)_/,
          allowUnanchored
        );
        slug = prefVm.value.replace(/_status$/, "");
      }
      break;
    }
    case "pause": {
      slug = stripOnce(
        remainder,
        /^(?:vm_pause|pause_vm)_/,
        /^.*?_(?:vm_pause|pause_vm)_/,
        allowUnanchored
      ).value;
      break;
    }
    case "resume": {
      slug = stripOnce(
        remainder,
        /^(?:vm_resume|resume_vm)_/,
        /^.*?_(?:vm_resume|resume_vm)_/,
        allowUnanchored
      ).value;
      break;
    }
    case "reboot": {
      slug = stripOnce(
        remainder,
        /^(?:vm_reboot|reboot_vm)_/,
        /^.*?_(?:vm_reboot|reboot_vm)_/,
        allowUnanchored
      ).value;
      break;
    }
  }
  return slug || objectId;
}

export function findMatchingVmEntity(
  entities: readonly HassEntity[],
  vmName: string | undefined,
  switchSlug: string,
  serverSlug: string,
  kind: VmEntityKind
): HassEntity | undefined {
  const normalizedVmName =
    typeof vmName === "string" && vmName.trim()
      ? vmName.trim().toLowerCase()
      : undefined;

  // 1. Exact attributes.vm_name match (trimmed, case-insensitive)
  if (normalizedVmName) {
    const byAttr = entities.find(
      (entity) =>
        typeof entity.attributes.vm_name === "string" &&
        entity.attributes.vm_name.trim().toLowerCase() === normalizedVmName
    );
    if (byAttr) return byAttr;
  }

  const compatibleCandidate = (entity: HassEntity): boolean => {
    if (!normalizedVmName) return true;
    const candidateName =
      typeof entity.attributes.vm_name === "string" &&
      entity.attributes.vm_name.trim()
        ? entity.attributes.vm_name.trim().toLowerCase()
        : undefined;
    return !candidateName || candidateName === normalizedVmName;
  };

  // 2. Exact complete workload slug from vmName (falling back to switchSlug)
  const targetSlug = (normalizedVmName ? toVmSlug(normalizedVmName) : "") || switchSlug;
  if (targetSlug) {
    const byTargetSlug = entities.find(
      (entity) =>
        compatibleCandidate(entity) &&
        extractEntityVmSlug(entity.entity_id, serverSlug, kind) === targetSlug
    );
    if (byTargetSlug) return byTargetSlug;
  }

  // 3. Exact switchSlug fallback (when vm_name differs from entity ID slug)
  if (switchSlug && switchSlug !== targetSlug) {
    return entities.find(
      (entity) =>
        compatibleCandidate(entity) &&
        extractEntityVmSlug(entity.entity_id, serverSlug, kind) === switchSlug
    );
  }

  return undefined;
}

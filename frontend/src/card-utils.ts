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

const VM_ENTITY_PREFIXES = [
  /^.*?_vm_reboot_/,
  /^vm_reboot_/,
  /^.*?_reboot_vm_/,
  /^reboot_vm_/,
  /^.*?_vm_pause_/,
  /^vm_pause_/,
  /^.*?_pause_vm_/,
  /^pause_vm_/,
  /^.*?_vm_resume_/,
  /^vm_resume_/,
  /^.*?_resume_vm_/,
  /^resume_vm_/,
  /^.*?_virtual_machine_status_/,
  /^virtual_machine_status_/,
  /^.*?_virtual_machine_/,
  /^virtual_machine_/,
  /^.*?_vm_/,
  /^vm_/,
];

export function extractEntityVmSlug(entityId: string): string {
  const objectId = entityId.split(".")[1] || "";
  let slug = objectId;
  for (const prefix of VM_ENTITY_PREFIXES) {
    if (prefix.test(slug)) {
      slug = slug.replace(prefix, "");
      break;
    }
  }
  slug = slug.replace(/_status$/, "").replace(/_virtual_machine$/, "");
  return slug || objectId;
}

function slugifyVmName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

export function findMatchingVmEntity(
  entities: readonly HassEntity[],
  sw: HassEntity,
  slug: string
): HassEntity | undefined {
  const vmName =
    typeof sw.attributes.vm_name === "string" && sw.attributes.vm_name.trim()
      ? sw.attributes.vm_name.trim()
      : undefined;
  if (vmName) {
    const byAttr = entities.find(
      (entity) =>
        typeof entity.attributes.vm_name === "string" &&
        entity.attributes.vm_name.trim() === vmName
    );
    if (byAttr) return byAttr;
  }
  const bySlug = entities.find(
    (entity) => extractEntityVmSlug(entity.entity_id) === slug
  );
  if (bySlug) return bySlug;
  if (vmName) {
    const nameSlug = slugifyVmName(vmName);
    if (nameSlug && nameSlug !== slug) {
      return entities.find(
        (entity) => extractEntityVmSlug(entity.entity_id) === nameSlug
      );
    }
  }
  return undefined;
}

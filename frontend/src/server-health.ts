import {
  evaluateDiskTemperature,
  isProblemDiskStatus,
  isProblemSmartStatus,
  isSsdOrNvme,
  parseTemperatureReading,
  type TemperatureReading,
} from "./card-utils";
import type { EntityRegistryEntry, HassEntity } from "./ha-types";
import { formatDiskName } from "./storage-card";

export type HealthSeverity = "healthy" | "warning" | "error";

export type HealthCategory =
  | "array"
  | "parity"
  | "disks"
  | "notifications"
  | "ups";

export interface HealthCheckItem {
  id: string;
  category: HealthCategory;
  label: string;
  detail: string;
  severity: HealthSeverity;
  entityId: string;
}

export interface ServerHealthSummary {
  severity: HealthSeverity;
  errorCount: number;
  warningCount: number;
  summaryText: string;
  checks: HealthCheckItem[];
}

export interface ServerHealthInput {
  arrayState?: HassEntity;
  arrayStarted?: HassEntity;
  parityValid?: HassEntity;
  parityStatus?: HassEntity;
  lastParityCheckErrors?: HassEntity;
  diskHealthEntities: readonly HassEntity[];
  diskUsageEntities: readonly HassEntity[];
  diskTempEntities: readonly HassEntity[];
  diskErrorEntities: readonly HassEntity[];
  diskSpinEntities?: readonly HassEntity[];
  unreadAlerts?: HassEntity;
  unreadWarnings?: HassEntity;
  upsConnected?: HassEntity;
  upsStatus?: HassEntity;
  entityRegistry?: Record<string, EntityRegistryEntry>;
}

const UPS_ERROR_TOKENS = new Set([
  "LOWBATT",
  "LB",
  "FSD",
  "OVER",
  "OVERLOAD",
  "RB",
  "OFFLINE",
  "OFF",
  "FAULT",
  "COMMLOST",
  "REPLACEBATT",
  "NOBATT",
]);

const UPS_WARNING_TOKENS = new Set([
  "ONBATT",
  "OB",
  "DISCHRG",
  "DISCHARGING",
  "BATTERY",
]);

function isUnavailable(entity?: HassEntity): boolean {
  return entity?.state.trim().toLowerCase() === "unavailable";
}

function isUnknown(entity?: HassEntity): boolean {
  if (!entity) return false;
  const state = entity.state.trim().toLowerCase();
  return state === "unknown" || state === "";
}

function parseNonNegativeInt(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? Math.floor(value) : null;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : null;
  }
  return null;
}

function extractDiskToken(entityId: string): string {
  const objectId = entityId.split(".")[1] || "";
  const token = objectId
    .replace(/^.*?_disk_/, "")
    .replace(
      /_(usage|temperature|temp|errors|error_count|health|spin)(?:_\d+)?$/i,
      ""
    )
    .toLowerCase()
    .replace(/_/g, "");
  const numMatch = token.match(/^(?:disk)?(\d+)$/);
  if (numMatch) return `disk${numMatch[1]}`;
  return token;
}

function deviceAttribute(entity: HassEntity): string | undefined {
  const value = entity.attributes.device;
  return typeof value === "string" && value.trim()
    ? value.trim().toLowerCase()
    : undefined;
}

function isPhysicalDiskHealthEntity(
  entity: HassEntity,
  entityRegistry?: Record<string, EntityRegistryEntry>
): boolean {
  const key = entityRegistry?.[entity.entity_id]?.translation_key;
  if (key === "parity_status" || key === "parity_valid") return false;
  if (key === "disk_health") return true;
  const objectId = entity.entity_id.split(".")[1] ?? "";
  const token = extractDiskToken(entity.entity_id);
  if (
    token.includes("disabled") ||
    token.includes("missing") ||
    token.includes("invalid")
  ) {
    return false;
  }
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

function evaluateArrayCheck(
  arrayState?: HassEntity,
  arrayStarted?: HassEntity
): HealthCheckItem | null {
  if (!arrayState && !arrayStarted) return null;

  if (arrayState && !isUnavailable(arrayState) && !isUnknown(arrayState)) {
    const normalized = arrayState.state.trim().toLowerCase();
    if (normalized === "started" || normalized === "normal") {
      if (arrayStarted?.state.trim().toLowerCase() === "off") {
        return {
          id: "array",
          category: "array",
          label: "Array",
          detail: "Stopped",
          severity: "error",
          entityId: arrayStarted.entity_id,
        };
      }
      if (isUnavailable(arrayStarted)) {
        return {
          id: "array",
          category: "array",
          label: "Array",
          detail: "Unavailable",
          severity: "warning",
          entityId: arrayStarted!.entity_id,
        };
      }
      if (isUnknown(arrayStarted)) {
        return {
          id: "array",
          category: "array",
          label: "Array",
          detail: "Status unknown",
          severity: "warning",
          entityId: arrayStarted!.entity_id,
        };
      }
      return {
        id: "array",
        category: "array",
        label: "Array",
        detail: "Started",
        severity: "healthy",
        entityId: arrayState.entity_id,
      };
    }
    const label =
      normalized === "stopped"
        ? "Stopped"
        : arrayState.state.trim() || "Not started";
    return {
      id: "array",
      category: "array",
      label: "Array",
      detail: label,
      severity: "error",
      entityId: arrayState.entity_id,
    };
  }

  if (arrayStarted && !isUnavailable(arrayStarted) && !isUnknown(arrayStarted)) {
    const startedState = arrayStarted.state.trim().toLowerCase();
    if (startedState === "off") {
      return {
        id: "array",
        category: "array",
        label: "Array",
        detail: "Stopped",
        severity: "error",
        entityId: arrayStarted.entity_id,
      };
    }
    if (isUnavailable(arrayState)) {
      return {
        id: "array",
        category: "array",
        label: "Array",
        detail: "Unavailable",
        severity: "warning",
        entityId: arrayState!.entity_id,
      };
    }
    if (isUnknown(arrayState)) {
      return {
        id: "array",
        category: "array",
        label: "Array",
        detail: "Status unknown",
        severity: "warning",
        entityId: arrayState!.entity_id,
      };
    }
    if (startedState !== "on") {
      return {
        id: "array",
        category: "array",
        label: "Array",
        detail: "Status unknown",
        severity: "warning",
        entityId: arrayStarted.entity_id,
      };
    }
    return {
      id: "array",
      category: "array",
      label: "Array",
      detail: "Started",
      severity: "healthy",
      entityId: arrayStarted.entity_id,
    };
  }

  const unavailableEntity = isUnavailable(arrayState)
    ? arrayState!
    : isUnavailable(arrayStarted)
      ? arrayStarted!
      : (arrayState ?? arrayStarted)!;
  return {
    id: "array",
    category: "array",
    label: "Array",
    detail: isUnavailable(unavailableEntity) ? "Unavailable" : "Status unknown",
    severity: "warning",
    entityId: unavailableEntity.entity_id,
  };
}

function evaluateParityCheck(
  parityValid?: HassEntity,
  parityStatus?: HassEntity,
  lastParityCheckErrors?: HassEntity
): HealthCheckItem | null {
  const validEntity = parityValid ?? parityStatus;
  if (!validEntity && !lastParityCheckErrors) return null;

  const validState = validEntity?.state.trim().toLowerCase();
  const attrErrors = validEntity
    ? parseNonNegativeInt(validEntity.attributes?.errors)
    : null;
  const lastErrors = lastParityCheckErrors
    ? parseNonNegativeInt(lastParityCheckErrors.state)
    : null;

  if (validEntity && validState === "on") {
    const isLegacyRunningOrPaused =
      !parityValid &&
      ["running", "paused"].includes(
        String(parityStatus?.attributes?.status ?? "").trim().toLowerCase()
      );

    if (isLegacyRunningOrPaused && attrErrors === 0) {
      if (lastErrors !== null && lastErrors > 0) {
        return {
          id: "parity",
          category: "parity",
          label: "Parity",
          detail: `${lastErrors} ${lastErrors === 1 ? "error" : "errors"}`,
          severity: "warning",
          entityId: lastParityCheckErrors!.entity_id,
        };
      }
      return {
        id: "parity",
        category: "parity",
        label: "Parity",
        detail: "Status unknown",
        severity: "warning",
        entityId: validEntity.entity_id,
      };
    }

    const reportedErrors = attrErrors ?? lastErrors;
    return {
      id: "parity",
      category: "parity",
      label: "Parity",
      detail:
        reportedErrors !== null && reportedErrors > 0
          ? `${reportedErrors} ${reportedErrors === 1 ? "error" : "errors"}`
          : "Invalid",
      severity: "error",
      entityId: validEntity.entity_id,
    };
  }

  if (lastErrors !== null && lastErrors > 0) {
    return {
      id: "parity",
      category: "parity",
      label: "Parity",
      detail: `${lastErrors} ${lastErrors === 1 ? "error" : "errors"}`,
      severity: "warning",
      entityId: lastParityCheckErrors!.entity_id,
    };
  }

  if (attrErrors !== null && attrErrors > 0) {
    return {
      id: "parity",
      category: "parity",
      label: "Parity",
      detail: `${attrErrors} ${attrErrors === 1 ? "error" : "errors"}`,
      severity: "warning",
      entityId: validEntity!.entity_id,
    };
  }

  if (isUnavailable(validEntity)) {
    return {
      id: "parity",
      category: "parity",
      label: "Parity",
      detail: "Unavailable",
      severity: "warning",
      entityId: validEntity!.entity_id,
    };
  }

  if (isUnavailable(lastParityCheckErrors)) {
    return {
      id: "parity",
      category: "parity",
      label: "Parity",
      detail: "Unavailable",
      severity: "warning",
      entityId: lastParityCheckErrors!.entity_id,
    };
  }

  if (validEntity && (isUnknown(validEntity) || validState !== "off")) {
    return {
      id: "parity",
      category: "parity",
      label: "Parity",
      detail: "Status unknown",
      severity: "warning",
      entityId: validEntity.entity_id,
    };
  }

  if (
    lastParityCheckErrors &&
    (isUnknown(lastParityCheckErrors) || lastErrors === null)
  ) {
    return {
      id: "parity",
      category: "parity",
      label: "Parity",
      detail: "Status unknown",
      severity: "warning",
      entityId: lastParityCheckErrors.entity_id,
    };
  }

  return {
    id: "parity",
    category: "parity",
    label: "Parity",
    detail: "Valid",
    severity: "healthy",
    entityId: (validEntity ?? lastParityCheckErrors)!.entity_id,
  };
}

interface DiskRecord {
  key: string;
  name: string;
  healthEntity?: HassEntity;
  usageEntity?: HassEntity;
  tempEntity?: HassEntity;
  errorEntity?: HassEntity;
  spinEntity?: HassEntity;
  problemStatusEntity?: HassEntity;
  problemSmartEntity?: HassEntity;
  rotational?: boolean;
  transport?: string;
  standby?: boolean;
  temp?: TemperatureReading;
  errorCount: number;
}

function mergeDiskDriveMeta(record: DiskRecord, entity: HassEntity): void {
  if (
    record.rotational === undefined &&
    typeof entity.attributes.rotational === "boolean"
  ) {
    record.rotational = entity.attributes.rotational;
  }
  if (
    record.transport === undefined &&
    typeof entity.attributes.transport === "string" &&
    entity.attributes.transport.trim()
  ) {
    record.transport = entity.attributes.transport.trim();
  }
}

function mergeSpinState(record: DiskRecord, entity: HassEntity): void {
  const spinState =
    typeof entity.attributes.spin_state === "string"
      ? entity.attributes.spin_state.trim().toLowerCase()
      : undefined;
  if (spinState === "standby") {
    record.standby = true;
    return;
  }
  if (spinState === "active") {
    record.standby = false;
    return;
  }
  if (typeof entity.attributes.spinning === "boolean") {
    record.standby = !entity.attributes.spinning;
    return;
  }
  if (typeof entity.attributes.standby === "boolean") {
    record.standby = entity.attributes.standby;
  }
}

function mergeDiskProblemAttributes(
  record: DiskRecord,
  entity: HassEntity
): void {
  if (
    !record.problemStatusEntity &&
    isProblemDiskStatus(entity.attributes.status)
  ) {
    record.problemStatusEntity = entity;
  }
  if (
    !record.problemSmartEntity &&
    isProblemSmartStatus(entity.attributes.smart_status)
  ) {
    record.problemSmartEntity = entity;
  }
}

function evaluateDiskChecks(
  input: Pick<
    ServerHealthInput,
    | "diskHealthEntities"
    | "diskUsageEntities"
    | "diskTempEntities"
    | "diskErrorEntities"
    | "diskSpinEntities"
    | "entityRegistry"
  >
): HealthCheckItem[] {
  const healthEntities = input.diskHealthEntities.filter((entity) =>
    isPhysicalDiskHealthEntity(entity, input.entityRegistry)
  );
  const { diskUsageEntities, diskTempEntities, diskErrorEntities } = input;
  const diskSpinEntities = input.diskSpinEntities ?? [];
  if (
    healthEntities.length === 0 &&
    diskUsageEntities.length === 0 &&
    diskTempEntities.length === 0 &&
    diskErrorEntities.length === 0 &&
    diskSpinEntities.length === 0
  ) {
    return [];
  }

  const deviceRows = new Map<string, string>();
  const ambiguousDevices = new Set<string>();
  for (const family of [diskUsageEntities, healthEntities]) {
    const familyTokens = new Map<string, string>();
    for (const entity of family) {
      const device = deviceAttribute(entity);
      if (!device) continue;
      const token = extractDiskToken(entity.entity_id);
      const previous = familyTokens.get(device);
      if (previous !== undefined && previous !== token) {
        ambiguousDevices.add(device);
      }
      familyTokens.set(device, token);
      if (!deviceRows.has(device)) deviceRows.set(device, token);
    }
  }

  const deviceKey = (entity: HassEntity): string | undefined => {
    const device = deviceAttribute(entity);
    return device && deviceRows.has(device) && !ambiguousDevices.has(device)
      ? `device:${device}`
      : undefined;
  };

  const tokenRows = new Map<string, Set<string>>();
  for (const entity of [...diskUsageEntities, ...healthEntities]) {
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
    const device = deviceAttribute(entity);
    const aliases = tokenRows.get(token);
    if (!device && aliases?.size === 1) {
      return aliases.values().next().value!;
    }
    return `token:${token}`;
  };

  const disks = new Map<string, DiskRecord>();
  const ensureDisk = (entity: HassEntity): DiskRecord => {
    const key = rowKey(entity);
    let record = disks.get(key);
    if (!record) {
      const token = extractDiskToken(entity.entity_id);
      const name = formatDiskName(
        (typeof entity.attributes.friendly_name === "string" &&
          entity.attributes.friendly_name) ||
          token,
        token
      );
      record = { key, name, errorCount: 0 };
      disks.set(key, record);
    }
    return record;
  };

  for (const usage of diskUsageEntities) {
    const record = ensureDisk(usage);
    record.usageEntity ??= usage;
    mergeDiskDriveMeta(record, usage);
    mergeSpinState(record, usage);
    mergeDiskProblemAttributes(record, usage);
    const usageErrors = parseNonNegativeInt(usage.attributes.num_errors);
    if (usageErrors !== null && usageErrors > record.errorCount) {
      record.errorCount = usageErrors;
    }
    const usageTemp = parseTemperatureReading(
      usage.attributes.temperature_celsius ?? usage.attributes.temperature
    );
    if (usageTemp) record.temp ??= usageTemp;
  }

  for (const health of healthEntities) {
    const record = ensureDisk(health);
    record.healthEntity ??= health;
    mergeDiskDriveMeta(record, health);
    mergeSpinState(record, health);
    mergeDiskProblemAttributes(record, health);
    const healthTemp = parseTemperatureReading(health.attributes.temperature);
    if (healthTemp) record.temp ??= healthTemp;
  }

  for (const tempEntity of diskTempEntities) {
    const record = ensureDisk(tempEntity);
    record.tempEntity ??= tempEntity;
    mergeDiskDriveMeta(record, tempEntity);
    mergeSpinState(record, tempEntity);
    mergeDiskProblemAttributes(record, tempEntity);
    if (!isUnavailable(tempEntity) && !isUnknown(tempEntity)) {
      const reading = parseTemperatureReading(
        tempEntity.state,
        tempEntity.attributes.unit_of_measurement
      );
      if (reading) record.temp = reading;
    }
  }

  for (const errorEntity of diskErrorEntities) {
    const record = ensureDisk(errorEntity);
    record.errorEntity ??= errorEntity;
    mergeDiskProblemAttributes(record, errorEntity);
    const count = parseNonNegativeInt(errorEntity.state);
    if (count !== null && count > record.errorCount) {
      record.errorCount = count;
    }
  }

  for (const spinEntity of diskSpinEntities) {
    const record = ensureDisk(spinEntity);
    record.spinEntity ??= spinEntity;
    mergeDiskDriveMeta(record, spinEntity);
    mergeSpinState(record, spinEntity);
    mergeDiskProblemAttributes(record, spinEntity);
    const spinTemp = parseTemperatureReading(
      spinEntity.attributes.temperature_celsius ??
        spinEntity.attributes.temperature
    );
    if (spinTemp) record.temp ??= spinTemp;
    if (record.standby === undefined) {
      const spinState = spinEntity.state.trim().toLowerCase();
      if (spinState === "on") record.standby = false;
      else if (spinState === "off") record.standby = true;
    }
  }

  const degradedChecks: HealthCheckItem[] = [];
  let firstEntityId: string | undefined;

  for (const disk of disks.values()) {
    const primaryEntityId =
      disk.healthEntity?.entity_id ??
      disk.usageEntity?.entity_id ??
      disk.tempEntity?.entity_id ??
      disk.errorEntity?.entity_id ??
      disk.spinEntity?.entity_id;
    if (!primaryEntityId) continue;
    firstEntityId ??= primaryEntityId;

    const isSsd = isSsdOrNvme(disk.rotational, disk.transport);
    const isStandby = disk.standby === true;
    const thermal =
      !isStandby && disk.temp
        ? evaluateDiskTemperature(disk.temp.celsius, isSsd)
        : "normal";

    if (disk.healthEntity?.state.trim().toLowerCase() === "on") {
      degradedChecks.push({
        id: `disk:${disk.key}`,
        category: "disks",
        label: disk.name,
        detail: "Health problem",
        severity: "error",
        entityId: disk.healthEntity.entity_id,
      });
      continue;
    }

    if (disk.problemStatusEntity) {
      degradedChecks.push({
        id: `disk:${disk.key}`,
        category: "disks",
        label: disk.name,
        detail: "Health problem",
        severity: "error",
        entityId: disk.problemStatusEntity.entity_id,
      });
      continue;
    }

    if (disk.problemSmartEntity) {
      degradedChecks.push({
        id: `disk:${disk.key}`,
        category: "disks",
        label: disk.name,
        detail: "SMART error",
        severity: "error",
        entityId: disk.problemSmartEntity.entity_id,
      });
      continue;
    }

    if (thermal === "critical" && disk.temp) {
      degradedChecks.push({
        id: `disk:${disk.key}`,
        category: "disks",
        label: disk.name,
        detail: `${disk.temp.display} (critical)`,
        severity: "error",
        entityId:
          disk.tempEntity?.entity_id ??
          disk.usageEntity?.entity_id ??
          primaryEntityId,
      });
      continue;
    }

    if (disk.errorCount > 0) {
      degradedChecks.push({
        id: `disk:${disk.key}`,
        category: "disks",
        label: disk.name,
        detail: `${disk.errorCount} ${disk.errorCount === 1 ? "error" : "errors"}`,
        severity: "warning",
        entityId:
          disk.errorEntity?.entity_id ??
          disk.usageEntity?.entity_id ??
          primaryEntityId,
      });
      continue;
    }

    if (thermal === "warning" && disk.temp) {
      degradedChecks.push({
        id: `disk:${disk.key}`,
        category: "disks",
        label: disk.name,
        detail: `${disk.temp.display} (warm)`,
        severity: "warning",
        entityId:
          disk.tempEntity?.entity_id ??
          disk.usageEntity?.entity_id ??
          primaryEntityId,
      });
      continue;
    }

    if (isUnavailable(disk.healthEntity)) {
      degradedChecks.push({
        id: `disk:${disk.key}`,
        category: "disks",
        label: disk.name,
        detail: "Unavailable",
        severity: "warning",
        entityId: disk.healthEntity!.entity_id,
      });
      continue;
    }

    if (isUnknown(disk.healthEntity)) {
      degradedChecks.push({
        id: `disk:${disk.key}`,
        category: "disks",
        label: disk.name,
        detail: "Health status unknown",
        severity: "warning",
        entityId: disk.healthEntity!.entity_id,
      });
      continue;
    }

    if (isUnavailable(disk.errorEntity)) {
      degradedChecks.push({
        id: `disk:${disk.key}`,
        category: "disks",
        label: disk.name,
        detail: "Unavailable",
        severity: "warning",
        entityId: disk.errorEntity!.entity_id,
      });
      continue;
    }

    if (
      disk.errorEntity &&
      (isUnknown(disk.errorEntity) ||
        parseNonNegativeInt(disk.errorEntity.state) === null)
    ) {
      degradedChecks.push({
        id: `disk:${disk.key}`,
        category: "disks",
        label: disk.name,
        detail: "Status unknown",
        severity: "warning",
        entityId: disk.errorEntity.entity_id,
      });
      continue;
    }

    if (!isStandby && isUnavailable(disk.tempEntity)) {
      degradedChecks.push({
        id: `disk:${disk.key}`,
        category: "disks",
        label: disk.name,
        detail: "Unavailable",
        severity: "warning",
        entityId: disk.tempEntity!.entity_id,
      });
      continue;
    }

    if (!disk.healthEntity && isUnavailable(disk.usageEntity)) {
      degradedChecks.push({
        id: `disk:${disk.key}`,
        category: "disks",
        label: disk.name,
        detail: "Unavailable",
        severity: "warning",
        entityId: disk.usageEntity!.entity_id,
      });
      continue;
    }

    if (!disk.healthEntity && isUnknown(disk.usageEntity)) {
      degradedChecks.push({
        id: `disk:${disk.key}`,
        category: "disks",
        label: disk.name,
        detail: "Status unknown",
        severity: "warning",
        entityId: disk.usageEntity!.entity_id,
      });
    }
  }

  if (degradedChecks.length > 0) {
    return degradedChecks.sort((a, b) => {
      if (a.severity !== b.severity) {
        return a.severity === "error" ? -1 : 1;
      }
      return a.label.localeCompare(b.label, undefined, { numeric: true });
    });
  }

  if (!firstEntityId) return [];

  const count = disks.size;
  return [
    {
      id: "disks",
      category: "disks",
      label: "Disks",
      detail: count === 1 ? "1 disk healthy" : `All ${count} disks healthy`,
      severity: "healthy",
      entityId: firstEntityId,
    },
  ];
}

function evaluateNotificationsCheck(
  unreadAlerts?: HassEntity,
  unreadWarnings?: HassEntity
): HealthCheckItem | null {
  if (!unreadAlerts && !unreadWarnings) return null;

  const alertCount = unreadAlerts
    ? parseNonNegativeInt(unreadAlerts.state)
    : null;
  const warningCount = unreadWarnings
    ? parseNonNegativeInt(unreadWarnings.state)
    : null;

  if (alertCount !== null && alertCount > 0) {
    const alertText = `${alertCount} ${alertCount === 1 ? "alert" : "alerts"}`;
    const detail =
      warningCount !== null && warningCount > 0
        ? `${alertText}, ${warningCount} ${warningCount === 1 ? "warning" : "warnings"}`
        : alertText;
    return {
      id: "notifications",
      category: "notifications",
      label: "Notifications",
      detail,
      severity: "error",
      entityId: unreadAlerts!.entity_id,
    };
  }

  if (warningCount !== null && warningCount > 0) {
    return {
      id: "notifications",
      category: "notifications",
      label: "Notifications",
      detail: `${warningCount} ${warningCount === 1 ? "warning" : "warnings"}`,
      severity: "warning",
      entityId: unreadWarnings!.entity_id,
    };
  }

  if (isUnavailable(unreadAlerts)) {
    return {
      id: "notifications",
      category: "notifications",
      label: "Notifications",
      detail: "Unavailable",
      severity: "warning",
      entityId: unreadAlerts!.entity_id,
    };
  }

  if (isUnavailable(unreadWarnings)) {
    return {
      id: "notifications",
      category: "notifications",
      label: "Notifications",
      detail: "Unavailable",
      severity: "warning",
      entityId: unreadWarnings!.entity_id,
    };
  }

  if (unreadAlerts && (isUnknown(unreadAlerts) || alertCount === null)) {
    return {
      id: "notifications",
      category: "notifications",
      label: "Notifications",
      detail: "Status unknown",
      severity: "warning",
      entityId: unreadAlerts.entity_id,
    };
  }

  if (unreadWarnings && (isUnknown(unreadWarnings) || warningCount === null)) {
    return {
      id: "notifications",
      category: "notifications",
      label: "Notifications",
      detail: "Status unknown",
      severity: "warning",
      entityId: unreadWarnings.entity_id,
    };
  }

  return {
    id: "notifications",
    category: "notifications",
    label: "Notifications",
    detail: "No unread alerts",
    severity: "healthy",
    entityId: (unreadAlerts ?? unreadWarnings)!.entity_id,
  };
}

function classifyUpsStatus(
  rawState: string
): { severity: HealthSeverity; detail: string } {
  const trimmed = rawState.trim();
  const upper = trimmed.toUpperCase();
  const tokens = upper.split(/[\s,;_/-]+/).filter(Boolean);

  if (
    tokens.some((token) => UPS_ERROR_TOKENS.has(token)) ||
    /\bLOW\s+BATT/.test(upper) ||
    /\bCOMM\s*LOST\b/.test(upper) ||
    /\bREPLACE\s+BATT/.test(upper)
  ) {
    return { severity: "error", detail: trimmed };
  }

  if (
    tokens.some((token) => UPS_WARNING_TOKENS.has(token)) ||
    /\bON\s+BATT/.test(upper)
  ) {
    return { severity: "warning", detail: trimmed };
  }

  return { severity: "healthy", detail: trimmed || "Online" };
}

function evaluateUpsCheck(
  upsConnected?: HassEntity,
  upsStatus?: HassEntity
): HealthCheckItem | null {
  if (!upsConnected && !upsStatus) return null;

  if (upsConnected?.state.trim().toLowerCase() === "off") {
    return {
      id: "ups",
      category: "ups",
      label: "UPS",
      detail: "Disconnected",
      severity: "error",
      entityId: upsConnected.entity_id,
    };
  }

  if (upsStatus && !isUnavailable(upsStatus) && !isUnknown(upsStatus)) {
    const classified = classifyUpsStatus(upsStatus.state);
    if (classified.severity !== "healthy") {
      return {
        id: "ups",
        category: "ups",
        label: "UPS",
        detail: classified.detail,
        severity: classified.severity,
        entityId: upsStatus.entity_id,
      };
    }
  }

  if (isUnavailable(upsConnected)) {
    return {
      id: "ups",
      category: "ups",
      label: "UPS",
      detail: "Unavailable",
      severity: "warning",
      entityId: upsConnected!.entity_id,
    };
  }

  if (isUnavailable(upsStatus)) {
    return {
      id: "ups",
      category: "ups",
      label: "UPS",
      detail: "Unavailable",
      severity: "warning",
      entityId: upsStatus!.entity_id,
    };
  }

  if (
    upsConnected &&
    (isUnknown(upsConnected) ||
      upsConnected.state.trim().toLowerCase() !== "on")
  ) {
    return {
      id: "ups",
      category: "ups",
      label: "UPS",
      detail: "Status unknown",
      severity: "warning",
      entityId: upsConnected.entity_id,
    };
  }

  if (isUnknown(upsStatus)) {
    return {
      id: "ups",
      category: "ups",
      label: "UPS",
      detail: "Status unknown",
      severity: "warning",
      entityId: upsStatus!.entity_id,
    };
  }

  const healthyDetail =
    upsStatus && upsStatus.state.trim() ? upsStatus.state.trim() : "Online";
  return {
    id: "ups",
    category: "ups",
    label: "UPS",
    detail: healthyDetail,
    severity: "healthy",
    entityId: (upsStatus ?? upsConnected)!.entity_id,
  };
}

export function evaluateServerHealth(
  input: ServerHealthInput
): ServerHealthSummary {
  const checks: HealthCheckItem[] = [];

  const arrayCheck = evaluateArrayCheck(input.arrayState, input.arrayStarted);
  if (arrayCheck) checks.push(arrayCheck);

  const parityCheck = evaluateParityCheck(
    input.parityValid,
    input.parityStatus,
    input.lastParityCheckErrors
  );
  if (parityCheck) checks.push(parityCheck);

  checks.push(...evaluateDiskChecks(input));

  const notificationsCheck = evaluateNotificationsCheck(
    input.unreadAlerts,
    input.unreadWarnings
  );
  if (notificationsCheck) checks.push(notificationsCheck);

  const upsCheck = evaluateUpsCheck(input.upsConnected, input.upsStatus);
  if (upsCheck) checks.push(upsCheck);

  let errorCount = 0;
  let warningCount = 0;
  for (const check of checks) {
    if (check.severity === "error") errorCount++;
    else if (check.severity === "warning") warningCount++;
  }

  const severity: HealthSeverity =
    errorCount > 0 ? "error" : warningCount > 0 ? "warning" : "healthy";

  const parts: string[] = [];
  if (errorCount > 0) {
    parts.push(`${errorCount} ${errorCount === 1 ? "error" : "errors"}`);
  }
  if (warningCount > 0) {
    parts.push(`${warningCount} ${warningCount === 1 ? "warning" : "warnings"}`);
  }
  const summaryText =
    parts.length > 0 ? parts.join(", ") : "All systems healthy";

  return {
    severity,
    errorCount,
    warningCount,
    summaryText,
    checks,
  };
}

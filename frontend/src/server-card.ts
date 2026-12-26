import { html, nothing, type TemplateResult } from "lit";
import { extractEntityVmSlug, findMatchingVmEntity } from "./card-utils";
import { SERVER_CARD_TAG, SERVER_EDITOR_TAG } from "./config";
import { BaseUnraidCard } from "./dashboard-cards-base";
import { UnraidServerCardEditor } from "./dashboard-cards-editor";
import { fireEvent, type HassEntity } from "./ha-types";
import {
  iconTemplate,
  mdiAlert,
  mdiAlertCircle,
  mdiCheckCircle,
  mdiChevronDown,
  mdiChevronUp,
  mdiDocker,
  mdiMonitor,
  mdiServer,
} from "./icons";
import { registerDashboardCard } from "./register-dashboard-card";
import {
  evaluateServerHealth,
  type HealthSeverity,
  type ServerHealthSummary,
} from "./server-health";

export class UnraidServerCard extends BaseUnraidCard {
  static override editorTag = SERVER_EDITOR_TAG;

  static override properties = {
    ...BaseUnraidCard.properties,
    _healthExpanded: { state: true },
  };

  declare _healthExpanded: boolean;

  constructor() {
    super();
    this._healthExpanded = false;
  }

  private healthIcon(severity: HealthSeverity): string {
    if (severity === "error") return mdiAlertCircle;
    if (severity === "warning") return mdiAlert;
    return mdiCheckCircle;
  }

  private healthBadgeClass(severity: HealthSeverity): string {
    if (severity === "error") return "badge-error";
    if (severity === "warning") return "badge-warning";
    return "badge-online";
  }

  private getHealthSummary(): ServerHealthSummary {
    return evaluateServerHealth({
      arrayState: this.getEntity("array_state"),
      arrayStarted: this.getEntity("array_started", "binary_sensor"),
      parityValid: this.getEntity("parity_valid", "binary_sensor"),
      parityStatus: this.getEntity("parity_status", "binary_sensor"),
      lastParityCheckErrors: this.getEntity(
        "last_parity_check_errors",
        "sensor"
      ),
      diskHealthEntities: this.getEntities("disk_health", "binary_sensor"),
      diskUsageEntities: this.getEntities("disk_usage"),
      diskTempEntities: this.getEntities("disk_temperature"),
      diskErrorEntities: this.getEntities("disk_error_count"),
      diskSpinEntities: this.getEntities("disk_spin", "switch"),
      unreadAlerts: this.getEntity("notifications_unread_alert"),
      unreadWarnings: this.getEntity("notifications_unread_warning"),
      upsConnected: this.getEntity("ups_connected", "binary_sensor"),
      upsStatus: this.getEntity("ups_status", "sensor"),
      entityRegistry: this.hass?.entities,
    });
  }

  private getServiceChips(): Array<{
    tab: "docker" | "vms";
    label: string;
    icon: string;
    running: number;
    total: number;
  }> {
    const chips: Array<{
      tab: "docker" | "vms";
      label: string;
      icon: string;
      running: number;
      total: number;
    }> = [];

    const autostartIds = new Set(
      this.getEntities("docker_container_autostart", "switch").map(
        (entity) => entity.entity_id
      )
    );
    const dockerSwitches = this.getEntities(
      "docker_container",
      "switch"
    ).filter((entity) => !autostartIds.has(entity.entity_id));

    if (dockerSwitches.length > 0) {
      const running = dockerSwitches.filter((sw) => {
        const isPaused =
          typeof sw.attributes.status === "string" &&
          sw.attributes.status.trim().toLowerCase() === "paused";
        return sw.state === "on" && !isPaused;
      }).length;
      chips.push({
        tab: "docker",
        label: "Docker",
        icon: mdiDocker,
        running,
        total: dockerSwitches.length,
      });
    }

    const vmSwitches = this.getEntities("virtual_machine", "switch");
    if (vmSwitches.length > 0) {
      const serverSlug = this.getServerSlug();
      const vmStatuses = this.getEntities("virtual_machine_status", "sensor");
      const running = vmSwitches.filter((sw) => {
        const slug = extractEntityVmSlug(sw.entity_id, serverSlug, "switch");
        const vmName =
          typeof sw.attributes.vm_name === "string" && sw.attributes.vm_name.trim()
            ? sw.attributes.vm_name.trim()
            : undefined;
        const statusEntity = findMatchingVmEntity(
          vmStatuses,
          vmName,
          slug,
          serverSlug,
          "status"
        );
        const attrState =
          typeof sw.attributes.state === "string"
            ? sw.attributes.state.trim().toLowerCase()
            : "";
        const sensorState = statusEntity?.state.trim().toLowerCase() ?? "";
        const isPaused = attrState === "paused" || sensorState === "paused";
        return sw.state === "on" && !isPaused;
      }).length;
      chips.push({
        tab: "vms",
        label: "Virtual Machines",
        icon: mdiMonitor,
        running,
        total: vmSwitches.length,
      });
    }

    return chips;
  }

  private renderServiceChips(): TemplateResult | typeof nothing {
    const chips = this.getServiceChips();
    if (chips.length === 0) return nothing;

    return html`
      <div class="service-chips">
        ${chips.map((chip) => {
          const summary = `${chip.running} of ${chip.total} running`;
          const inner = html`
            <span class="service-chip-icon" aria-hidden="true">
              ${iconTemplate(chip.icon, 18)}
            </span>
            <span class="service-chip-text">
              <span class="service-chip-label">${chip.label}</span>
              <span class="service-chip-count">${summary}</span>
            </span>
          `;
          return this.config.embedded
            ? html`
                <button
                  type="button"
                  class="service-chip"
                  data-tab=${chip.tab}
                  @click=${() =>
                    fireEvent(this, "unraid-navigate-tab", { tab: chip.tab })}
                >
                  ${inner}
                </button>
              `
            : html`<div class="service-chip service-chip-static">${inner}</div>`;
        })}
      </div>
    `;
  }

  private renderHealthSummary(
    summary: ServerHealthSummary
  ): TemplateResult | typeof nothing {
    if (summary.checks.length === 0) return nothing;
    return html`
      <div class="health-summary">
        <button
          type="button"
          class="health-toggle health-${summary.severity}"
          aria-expanded=${this._healthExpanded ? "true" : "false"}
          aria-controls="health-summary-panel"
          @click=${() => {
            this._healthExpanded = !this._healthExpanded;
          }}
        >
          <span class="health-toggle-main">
            <span
              class="health-indicator health-indicator-${summary.severity}"
              aria-hidden="true"
            >
              ${iconTemplate(this.healthIcon(summary.severity), 18)}
            </span>
            <span class="health-toggle-text">${summary.summaryText}</span>
          </span>
          ${iconTemplate(
            this._healthExpanded ? mdiChevronUp : mdiChevronDown,
            20
          )}
        </button>
        <div
          id="health-summary-panel"
          class="health-panel"
          ?hidden=${!this._healthExpanded}
        >
          <ul class="health-list" role="list">
            ${summary.checks.map(
              (check) => html`
                <li>
                  <button
                    type="button"
                    class="list-row health-row health-row-${check.severity}"
                    @click=${() => this.openMoreInfo(check.entityId)}
                  >
                    <span class="row-left">
                      <span
                        class="health-indicator health-indicator-${check.severity}"
                        aria-hidden="true"
                      >
                        ${iconTemplate(this.healthIcon(check.severity), 18)}
                      </span>
                      <span class="health-check-label">${check.label}</span>
                    </span>
                    <span class="row-right">
                      <span class="badge ${this.healthBadgeClass(check.severity)}"
                        >${check.detail}</span
                      >
                    </span>
                  </button>
                </li>
              `
            )}
          </ul>
        </div>
      </div>
    `;
  }

  private getSystemHealthDetail(
    alertsState: HassEntity | undefined,
    alertCount: number | null,
    healthSummary: ServerHealthSummary
  ): { text: string; entityId: string | undefined; title: string } {
    if (alertsState) {
      if (alertCount !== null) {
        if (alertCount > 0) {
          return {
            text: `${alertCount} Active Alerts`,
            entityId: alertsState.entity_id,
            title: "Click to view Notifications",
          };
        }
        if (
          healthSummary.checks.length > 0 &&
          healthSummary.severity !== "healthy"
        ) {
          const degradedCheck = healthSummary.checks.find(
            (check) => check.severity === healthSummary.severity
          );
          return {
            text: healthSummary.summaryText,
            entityId: degradedCheck?.entityId ?? alertsState.entity_id,
            title: "Click to view System Health details",
          };
        }
        return {
          text: "Normal • Healthy",
          entityId: alertsState.entity_id,
          title: "Click to view Notifications",
        };
      }
      const trimmedState = alertsState.state.trim().toLowerCase();
      return {
        text:
          trimmedState === "unknown" || trimmedState === "unavailable"
            ? this.formatState(alertsState)
            : "No data",
        entityId: alertsState.entity_id,
        title: "Click to view Notifications",
      };
    }

    if (healthSummary.checks.length > 0) {
      if (healthSummary.severity !== "healthy") {
        const degradedCheck = healthSummary.checks.find(
          (check) => check.severity === healthSummary.severity
        );
        return {
          text: healthSummary.summaryText,
          entityId:
            degradedCheck?.entityId ?? healthSummary.checks[0]?.entityId,
          title: "Click to view System Health details",
        };
      }
      const activeNotifications = this.getEntity("active_notifications");
      return {
        text: "Normal • Healthy",
        entityId:
          activeNotifications?.entity_id ?? healthSummary.checks[0]?.entityId,
        title: activeNotifications
          ? "Click to view Notifications"
          : "Click to view System Health details",
      };
    }

    return {
      text: "No data",
      entityId: undefined,
      title: "Click to view Notifications",
    };
  }

  private formatUptime(secondsOrIso: string | undefined): string {
    if (!secondsOrIso) return "Unknown";
    const trimmed = secondsOrIso.trim();
    let totalSec = 0;
    if (/^\d+(\.\d+)?$/.test(trimmed)) {
      totalSec = Math.floor(Number(trimmed));
    } else {
      const date = new Date(secondsOrIso);
      if (!isNaN(date.getTime())) {
        totalSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
      } else {
        return secondsOrIso;
      }
    }

    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);

    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  }

  protected override render(): TemplateResult {
    const device = this.getActiveDevice();
    const serverName =
      this.config.title || device?.name_by_user || device?.name || "Unraid Server";

    // Entities
    const cpuState = this.getEntity("cpu_usage");
    const ramState = this.getEntity("ram_usage");
    const arrayUsage = this.getEntity("array_usage");
    const arrayState = this.getEntity("array_state");
    const tempState =
      this.getEntity("system_temperature") || this.getEntity("temperature_average");
    const powerState = this.getEntity("cpu_power");
    const uptimeState = this.getEntity("uptime");
    const alertsState = this.getEntity("notifications_unread_alert");
    const ipState = this.getEntity("network_interface_ip");

    const cpuPct = this.percentValue(cpuState);
    const ramPct = this.percentValue(ramState);
    const arrayPct = this.percentValue(arrayUsage);

    const isArrayStarted =
      arrayState?.state?.toLowerCase() === "started" || arrayState?.state === "Normal";
    const rawAlertCount = alertsState?.state.trim() ? Number(alertsState.state) : NaN;
    const alertCount =
      Number.isFinite(rawAlertCount) && rawAlertCount >= 0 ? rawAlertCount : null;

    const cpuModel =
      (cpuState?.attributes?.cpu_model as string) ||
      (device?.model ?? "Multi-Core CPU");
    const ramUsed = this.getEntity("ram_used");
    const ramUsedStr =
      ramUsed && Number(ramUsed.state) >= 0
        ? this.numericStateText(ramUsed)
        : undefined;
    // Legacy totals use ambiguous GB labels; keep the native HA unit on used RAM.
    const arrayUsedStr = this.attributeText(arrayUsage, ["used", "capacity_used"]);
    const arrayTotalStr = this.attributeText(arrayUsage, ["total", "capacity_total"]);

    // Network interfaces and primary interface
    const ifaces = this.getNetworkInterfaces();
    const primaryIface = ifaces.length > 0 ? ifaces[0] : undefined;
    const speedRaw =
      primaryIface?.speed?.state ||
      (primaryIface?.link?.attributes?.speed_mbps as string | number | undefined);
    const netSpeedNum = speedRaw != null ? Number(speedRaw) : undefined;
    const netSpeedText = netSpeedNum
      ? netSpeedNum >= 1000
        ? `${netSpeedNum / 1000} Gbps`
        : `${netSpeedNum} Mbps`
      : "";

    const rxText = this.rateText(primaryIface?.rx);
    const txText = this.rateText(primaryIface?.tx);
    const netTrafficText =
      rxText && txText ? `↓ ${rxText} • ↑ ${txText}` : netSpeedText || "Active";

    // Boot / Flash device
    const bootDisk = this.getBootDiskEntity();
    const bootAttrs = bootDisk?.attributes;
    const bootUsed = (bootAttrs?.used || bootAttrs?.fs_used) as string | undefined;
    const bootTotal = (bootAttrs?.total || bootAttrs?.fs_size) as string | undefined;
    const bootDevice = bootAttrs?.device as string | undefined;
    const bootText =
      bootUsed && bootTotal
        ? `Flash (${bootUsed} / ${bootTotal})`
        : bootDevice
          ? `Flash (${bootDevice})`
          : "Flash (USB)";
    const bootTooltip = bootAttrs?.filesystem
      ? `Device: ${bootDevice || "USB"} • FS: ${bootAttrs.filesystem}`
      : "USB Flash Boot Drive";

    const badge = html`
      <span class="badge ${isArrayStarted ? "badge-online" : "badge-standby"}">
        <span class="pulse-dot"></span>
        <span>Array ${this.formatState(arrayState)}</span>
      </span>
      ${
        alertCount !== null && alertCount > 0
          ? html`
              <span class="badge badge-error">
                ${iconTemplate(mdiAlertCircle, 13)}
                <span>${alertCount}</span>
              </span>
            `
          : nothing
      }
    `;

    const healthSummary = this.getHealthSummary();
    const systemHealthDetail = this.getSystemHealthDetail(
      alertsState,
      alertCount,
      healthSummary
    );

    return html`
      <ha-card>
        ${this.renderHeader(
          serverName,
          `${device?.model || "Unraid OS"} • Up ${this.formatUptime(uptimeState?.state)}`,
          mdiServer,
          badge
        )}
        ${this.renderHealthSummary(healthSummary)}
        <div class="rings-grid">
          <button
            type="button"
            class="ring-card"
            ?disabled=${!cpuState}
            style="${cpuState ? "cursor: pointer;" : ""}"
            @click=${() => cpuState && this.openMoreInfo(cpuState.entity_id)}
            title="Click to view CPU details"
          >
            <span
              class="ring-gauge"
              style="--pct: ${cpuPct ?? 0}; --ring-color: ${cpuPct === null ? "var(--unraid-border)" : cpuPct > 80 ? "var(--unraid-error)" : cpuPct > 50 ? "var(--unraid-warning)" : "var(--unraid-online)"}"
            >
              <span class="ring-content">${cpuPct !== null ? `${cpuPct}%` : "—"}</span>
            </span>
            <span class="ring-label">CPU Load</span>
            <span class="ring-subtext">
              ${tempState?.state ? `${tempState.state}°C` : ""}${powerState?.state ? ` • ${powerState.state}W` : ""}
            </span>
          </button>
          <button
            type="button"
            class="ring-card"
            ?disabled=${!ramState}
            style="${ramState ? "cursor: pointer;" : ""}"
            @click=${() => ramState && this.openMoreInfo(ramState.entity_id)}
            title="Click to view Memory details"
          >
            <span
              class="ring-gauge"
              style="--pct: ${ramPct ?? 0}; --ring-color: ${ramPct === null ? "var(--unraid-border)" : ramPct > 85 ? "var(--unraid-error)" : "var(--unraid-info)"}"
            >
              <span class="ring-content">${ramPct !== null ? `${ramPct}%` : "—"}</span>
            </span>
            <span class="ring-label">Memory</span>
            <span class="ring-subtext"
              >${ramUsedStr !== undefined ? `${ramUsedStr} used` : ramPct !== null ? `${ramPct}% used` : "No data"}</span
            >
          </button>
          <button
            type="button"
            class="ring-card"
            ?disabled=${!arrayUsage}
            style="${arrayUsage ? "cursor: pointer;" : ""}"
            @click=${() => arrayUsage && this.openMoreInfo(arrayUsage.entity_id)}
            title="Click to view Array storage details"
          >
            <span
              class="ring-gauge"
              style="--pct: ${arrayPct ?? 0}; --ring-color: var(--unraid-accent)"
            >
              <span class="ring-content"
                >${arrayPct !== null ? `${arrayPct}%` : "—"}</span
              >
            </span>
            <span class="ring-label">Array Storage</span>
            <span class="ring-subtext"
              >${arrayUsedStr && arrayTotalStr ? `${arrayUsedStr} / ${arrayTotalStr}` : arrayPct !== null ? `${arrayPct}% used` : "No data"}</span
            >
          </button>
        </div>

        ${this.renderServiceChips()}

        ${
          this.config.show_system_info !== false
            ? html`
                <div class="divider"></div>
                <div class="detail-grid">
                  <div class="detail-item">
                    <span class="detail-label">Processor</span>
                    <span class="detail-val" title="${cpuModel}">${cpuModel}</span>
                  </div>
                  <div class="detail-item">
                    <span class="detail-label">OS Version</span>
                    <span class="detail-val">${device?.sw_version || "Unraid OS"}</span>
                  </div>
                  <button
                    type="button"
                    class="detail-item"
                    ?disabled=${!uptimeState}
                    style="${uptimeState ? "cursor: pointer;" : ""}"
                    @click=${() => uptimeState && this.openMoreInfo(uptimeState.entity_id)}
                    title="Click to view Uptime details"
                  >
                    <span class="detail-label">System Uptime</span>
                    <span class="detail-val"
                      >${this.formatUptime(uptimeState?.state)}</span
                    >
                  </button>
                  <button
                    type="button"
                    class="detail-item"
                    ?disabled=${!(primaryIface?.rx || ipState)}
                    style="${primaryIface?.rx || ipState ? "cursor: pointer;" : ""}"
                    @click=${() => (primaryIface?.rx ? this.openMoreInfo(primaryIface.rx.entity_id) : ipState && this.openMoreInfo(ipState.entity_id))}
                    title="Click to view Network details"
                  >
                    <span class="detail-label">Primary Network</span>
                    <span
                      class="detail-val"
                      title="${primaryIface ? `${primaryIface.name} • ${netSpeedText}` : "Connected"}"
                    >
                      ${primaryIface ? `${primaryIface.name}: ` : ""}${primaryIface?.ip?.state || ipState?.state || "Connected"}
                    </span>
                  </button>
                  <button
                    type="button"
                    class="detail-item"
                    ?disabled=${!(primaryIface?.rx || primaryIface?.speed)}
                    style="${primaryIface?.rx || primaryIface?.speed ? "cursor: pointer;" : ""}"
                    @click=${() => (primaryIface?.rx ? this.openMoreInfo(primaryIface.rx.entity_id) : primaryIface?.speed && this.openMoreInfo(primaryIface.speed.entity_id))}
                    title="Click to view Network traffic details"
                  >
                    <span class="detail-label">Network Traffic</span>
                    <span
                      class="detail-val"
                      title="${netSpeedText ? `Link Speed: ${netSpeedText}` : "Network Speed"}"
                      >${netTrafficText}</span
                    >
                  </button>
                  <button
                    type="button"
                    class="detail-item"
                    ?disabled=${!bootDisk}
                    style="${bootDisk ? "cursor: pointer;" : ""}"
                    @click=${() => bootDisk && this.openMoreInfo(bootDisk.entity_id)}
                    title="Click to view Boot device details"
                  >
                    <span class="detail-label">Boot Device</span>
                    <span class="detail-val" title="${bootTooltip}">${bootText}</span>
                  </button>
                  <button
                    type="button"
                    class="detail-item"
                    ?disabled=${!systemHealthDetail.entityId}
                    style="${systemHealthDetail.entityId ? "cursor: pointer;" : ""}"
                    @click=${() =>
                      systemHealthDetail.entityId &&
                      this.openMoreInfo(systemHealthDetail.entityId)}
                    title="${systemHealthDetail.title}"
                  >
                    <span class="detail-label">System Health</span>
                    <span class="detail-val">${systemHealthDetail.text}</span>
                  </button>
                </div>
              `
            : nothing
        }
      </ha-card>
    `;
  }
}

registerDashboardCard({
  tag: SERVER_CARD_TAG,
  editorTag: SERVER_EDITOR_TAG,
  card: UnraidServerCard,
  editor: UnraidServerCardEditor,
  name: "Unraid Server Overview Card",
  description: "Server metrics, CPU/RAM ring gauges, and hardware health.",
});

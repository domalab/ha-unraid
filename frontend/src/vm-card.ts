import { html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { extractEntityVmSlug, findMatchingVmEntity } from "./card-utils";
import { VM_CARD_TAG, VM_EDITOR_TAG } from "./config";
import { BaseUnraidCard } from "./dashboard-cards-base";
import { UnraidVmCardEditor } from "./dashboard-cards-editor";
import type { HassEntity } from "./ha-types";
import {
  iconTemplate,
  mdiLockOutline,
  mdiMonitor,
  mdiPause,
  mdiPlay,
  mdiPower,
  mdiRestart,
  mdiViewCompact,
  mdiViewGrid,
  mdiViewList,
} from "./icons";
import { registerDashboardCard } from "./register-dashboard-card";

interface VmItem {
  id: string;
  name: string;
  rawName: string;
  isRunning: boolean;
  isPaused: boolean;
  isStopped: boolean;
  isAvailable: boolean;
  status: string;
  switchEntityId: string;
  pauseEntity?: HassEntity;
  resumeEntity?: HassEntity;
  rebootEntityId?: string;
}

export class UnraidVmCard extends BaseUnraidCard {
  static override editorTag = VM_EDITOR_TAG;

  static override properties = {
    ...BaseUnraidCard.properties,
    _filter: { state: true },
    _sort: { state: true },
    _viewMode: { state: true },
    _searchQuery: { state: true },
  };

  declare _filter: "all" | "running" | "paused" | "stopped";
  declare _sort: "default" | "name";
  declare _viewMode: "grid" | "list" | "compact";
  declare _searchQuery: string;

  constructor() {
    super();
    this._filter = "all";
    this._sort = "default";
    this._viewMode = "list";
    this._searchQuery = "";
  }

  override willUpdate(changedProperties: PropertyValues<this>): void {
    super.willUpdate(changedProperties);
    if (changedProperties.has("config")) {
      const previous = changedProperties.get("config") as
        | {
            server?: string;
            default_filter?: string;
            default_sort?: string;
            view_mode?: string;
          }
        | undefined;
      if (previous?.server !== this.config.server) {
        this._searchQuery = "";
      }
      if (previous?.default_filter !== this.config.default_filter) {
        const filter = this.config.default_filter;
        this._filter =
          filter === "running" || filter === "paused" || filter === "stopped"
            ? filter
            : "all";
      }
      if (previous?.default_sort !== this.config.default_sort) {
        this._sort = this.config.default_sort === "name" ? "name" : "default";
      }
      if (previous?.view_mode !== this.config.view_mode) {
        const mode = this.config.view_mode;
        this._viewMode =
          mode === "grid" || mode === "list" || mode === "compact"
            ? mode
            : "list";
      }
    }
  }

  private isVmActionBlocked(rawName: string): boolean {
    return (
      this.isReadOnly() ||
      this.getProtectedSet(this.config.protected_vms).has(rawName.trim())
    );
  }

  private async handleToggle(
    entityId: string,
    isRunning: boolean,
    name: string,
    rawName: string
  ): Promise<void> {
    if (this.isVmActionBlocked(rawName)) return;
    if (isRunning) {
      const confirmed = await this.confirmAction({
        title: "Shut down virtual machine",
        text: `Are you sure you want to shut down virtual machine "${name}"?`,
        confirmText: "Shut down",
        destructive: true,
      });
      if (!confirmed || this.isVmActionBlocked(rawName)) {
        return;
      }
      await this.setSwitchState(entityId, false);
      return;
    }
    await this.setSwitchState(entityId, true);
  }

  private async handlePause(
    entityId: string,
    name: string,
    rawName: string
  ): Promise<void> {
    if (this.isVmActionBlocked(rawName)) return;
    const confirmed = await this.confirmAction({
      title: "Pause virtual machine",
      text: `Are you sure you want to pause virtual machine "${name}"?`,
      confirmText: "Pause",
      destructive: true,
    });
    if (!confirmed || this.isVmActionBlocked(rawName)) {
      return;
    }
    await this.pressButton(entityId);
  }

  private async handleResume(entityId: string, rawName: string): Promise<void> {
    if (this.isVmActionBlocked(rawName)) return;
    await this.pressButton(entityId);
  }

  private async handleReboot(
    entityId: string,
    name: string,
    rawName: string
  ): Promise<void> {
    if (this.isVmActionBlocked(rawName)) return;
    const confirmed = await this.confirmAction({
      title: "Reboot virtual machine",
      text: `Are you sure you want to reboot virtual machine "${name}"?`,
      confirmText: "Reboot",
      destructive: true,
    });
    if (!confirmed || this.isVmActionBlocked(rawName)) {
      return;
    }
    await this.pressButton(entityId);
  }

  private renderPauseControl(
    v: VmItem,
    mode: "grid" | "list" | "compact"
  ): TemplateResult | typeof nothing {
    const action = v.isPaused ? v.resumeEntity : v.isRunning ? v.pauseEntity : undefined;
    if (!action) return nothing;
    const resume = v.isPaused;
    const label = `${resume ? "Resume" : "Pause"} ${v.name}`;
    const btnClass =
      mode === "grid" ? "btn-icon" : mode === "compact" ? "compact-btn" : "btn";
    const iconSize = mode === "grid" ? 20 : mode === "compact" ? 18 : 13;
    return html`
      <button
        type="button"
        class=${btnClass}
        style=${mode === "list" ? "padding: 3px 8px;" : ""}
        title=${label}
        aria-label=${label}
        ?disabled=${!v.isAvailable || action.state === "unavailable"}
        @click=${(event: Event) => {
          event.stopPropagation();
          if (resume) {
            void this.handleResume(action.entity_id, v.rawName);
          } else {
            void this.handlePause(action.entity_id, v.name, v.rawName);
          }
        }}
      >
        ${iconTemplate(resume ? mdiPlay : mdiPause, iconSize)}
        ${mode === "list" ? html`<span>${resume ? "Resume" : "Pause"}</span>` : nothing}
      </button>
    `;
  }

  private renderVmActions(
    v: VmItem,
    mode: "grid" | "list" | "compact",
    readOnly: boolean,
    isProtected: boolean
  ): TemplateResult {
    const btnClass =
      mode === "grid" ? "btn-icon" : mode === "compact" ? "compact-btn" : "btn";
    const iconSize = mode === "grid" ? 20 : mode === "compact" ? 18 : 13;
    const powerLabel = `${v.isRunning ? "Stop" : "Start"} ${v.name}`;
    return html`
      ${
        isProtected
          ? mode === "list"
            ? html`
                <span class="badge protected-badge" title="Protected workload">
                  ${iconTemplate(mdiLockOutline, 14)}
                  <span>Protected</span>
                </span>
              `
            : html`
                <span class="protected-indicator" title="Protected workload">
                  ${iconTemplate(mdiLockOutline, 16)}
                  <span class="sr-only">Protected</span>
                </span>
              `
          : nothing
      }
      ${
        !readOnly && !isProtected
          ? html`
              ${this.renderPauseControl(v, mode)}
              ${
                v.rebootEntityId
                  ? html`
                      <button
                        type="button"
                        class=${btnClass}
                        style=${mode === "list" ? "padding: 3px 8px;" : ""}
                        title="Reboot ${v.name}"
                        aria-label="Reboot ${v.name}"
                        ?disabled=${!v.isRunning}
                        @click=${(e: Event) => {
                          e.stopPropagation();
                          void this.handleReboot(v.rebootEntityId!, v.name, v.rawName);
                        }}
                      >
                        ${iconTemplate(mdiRestart, iconSize)}
                        ${mode === "list" ? html`<span>Reboot</span>` : nothing}
                      </button>
                    `
                  : nothing
              }
              <button
                type="button"
                class=${
                  mode === "list"
                    ? `btn ${v.isRunning ? "btn" : "btn-primary"}`
                    : btnClass
                }
                style=${mode === "list" ? "padding: 3px 8px;" : ""}
                title=${powerLabel}
                aria-label=${powerLabel}
                ?disabled=${!v.isRunning && !v.isStopped}
                @click=${(e: Event) => {
                  e.stopPropagation();
                  void this.handleToggle(
                    v.switchEntityId,
                    v.isRunning,
                    v.name,
                    v.rawName
                  );
                }}
              >
                ${iconTemplate(mdiPower, iconSize)}
                ${
                  mode === "list"
                    ? html`<span>${v.isRunning ? "Stop" : "Start"}</span>`
                    : nothing
                }
              </button>
            `
          : nothing
      }
    `;
  }

  private getVms(): VmItem[] {
    const switches = this.getEntities("virtual_machine", "switch");
    const statuses = this.getEntities("virtual_machine_status", "sensor");
    const pauses = this.getEntities("vm_pause", "button");
    const resumes = this.getEntities("vm_resume", "button");
    const reboots = this.getEntities("vm_reboot", "button");

    const list: VmItem[] = [];
    const serverSlug = this.getServerSlug();

    for (const sw of switches) {
      const slug = extractEntityVmSlug(sw.entity_id, serverSlug, "switch");
      const vmName =
        typeof sw.attributes.vm_name === "string" && sw.attributes.vm_name.trim()
          ? sw.attributes.vm_name.trim()
          : undefined;
      const label = this.getWorkloadLabel(sw, "vm_name", slug, this.config.vm_labels);
      const statusEntity = findMatchingVmEntity(
        statuses,
        vmName,
        slug,
        serverSlug,
        "status"
      );
      const isAvailable = sw.state === "on" || sw.state === "off";
      const statusState = statusEntity?.state?.toLowerCase();
      const attrState =
        typeof sw.attributes.state === "string"
          ? sw.attributes.state.toLowerCase()
          : undefined;
      const isPaused =
        isAvailable && (statusState === "paused" || attrState === "paused");
      const isRunning = !isPaused && sw.state === "on";
      const isStopped = !isPaused && sw.state === "off";

      const status = isPaused
        ? statusEntity && this.hass?.formatEntityState
          ? this.hass.formatEntityState(statusEntity)
          : "Paused"
        : statusEntity
          ? this.formatState(statusEntity)
          : isRunning
            ? "Running"
            : isStopped
              ? "Stopped"
              : this.formatState(sw);
      const pauseEntity = findMatchingVmEntity(
        pauses,
        vmName,
        slug,
        serverSlug,
        "pause"
      );
      const resumeEntity = findMatchingVmEntity(
        resumes,
        vmName,
        slug,
        serverSlug,
        "resume"
      );
      const reboot = findMatchingVmEntity(
        reboots,
        vmName,
        slug,
        serverSlug,
        "reboot"
      );

      list.push({
        id: slug,
        ...label,
        isRunning,
        isPaused,
        isStopped,
        isAvailable,
        status,
        switchEntityId: sw.entity_id,
        pauseEntity,
        resumeEntity,
        rebootEntityId: reboot?.entity_id,
      });
    }

    const statusRank = (vm: VmItem): number =>
      vm.isRunning ? 0 : vm.isPaused ? 1 : vm.isStopped ? 2 : 3;

    return list.sort((a, b) => {
      if (this._sort !== "name") {
        const rankDiff = statusRank(a) - statusRank(b);
        if (rankDiff !== 0) return rankDiff;
      }
      const nameDiff = a.name.localeCompare(b.name, undefined, {
        numeric: true,
        sensitivity: "base",
      });
      return nameDiff !== 0 ? nameDiff : a.id.localeCompare(b.id);
    });
  }

  protected override render(): TemplateResult {
    const readOnly = this.isReadOnly();
    const protectedVms = this.getProtectedSet(this.config.protected_vms);
    const vms = this.getVms();
    const runningCount = vms.filter((v) => v.isRunning).length;
    const pausedCount = vms.filter((v) => v.isPaused).length;
    const stoppedCount = vms.filter((v) => v.isStopped).length;
    const showSearch = vms.length > 4;
    const rawQuery = showSearch ? this._searchQuery.trim() : "";
    const queryLower = rawQuery.toLowerCase();
    const filtered = vms.filter((vm) => {
      const statusMatch =
        this._filter === "running"
          ? vm.isRunning
          : this._filter === "paused"
            ? vm.isPaused
            : this._filter === "stopped"
              ? vm.isStopped
              : true;
      if (!statusMatch) return false;
      if (!queryLower) return true;
      return (
        vm.name.toLowerCase().includes(queryLower) ||
        vm.rawName.toLowerCase().includes(queryLower)
      );
    });

    const badge = html`
      <span class="badge ${runningCount > 0 ? "badge-online" : "badge-standby"}">
        ${runningCount} Running
      </span>
    `;

    const subtitle =
      pausedCount > 0
        ? `${runningCount} running • ${pausedCount} paused • ${stoppedCount} stopped`
        : `${runningCount} running of ${vms.length} VMs`;

    return html`
      <ha-card>
        ${this.renderHeader(
          this.config.title || "Virtual Machines",
          subtitle,
          mdiMonitor,
          badge
        )}

        <div class="workload-toolbar">
          <div
            class="tab-strip ha-scrollbar"
            role="group"
            aria-label="Virtual machine status filter"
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
              All (${vms.length})
            </button>
            <button
              type="button"
              class="tab-btn ${this._filter === "running" ? "active" : ""}"
              aria-pressed=${this._filter === "running"}
              @click=${() => (this._filter = "running")}
            >
              Running (${runningCount})
            </button>
            ${
              pausedCount > 0 || this._filter === "paused"
                ? html`
                    <button
                      type="button"
                      class="tab-btn ${this._filter === "paused" ? "active" : ""}"
                      aria-pressed=${this._filter === "paused"}
                      @click=${() => (this._filter = "paused")}
                    >
                      Paused (${pausedCount})
                    </button>
                  `
                : nothing
            }
            <button
              type="button"
              class="tab-btn ${this._filter === "stopped" ? "active" : ""}"
              aria-pressed=${this._filter === "stopped"}
              @click=${() => (this._filter = "stopped")}
            >
              Stopped (${stoppedCount})
            </button>
          </div>

          <div class="toolbar-controls">
            <label for="vm-sort" class="sr-only">Sort virtual machines</label>
            <select
              id="vm-sort"
              class="toolbar-select"
              .value=${this._sort}
              @change=${(e: Event) => {
                const value = (e.target as HTMLSelectElement).value;
                this._sort = value === "name" ? "name" : "default";
              }}
            >
              <option value="default">Status</option>
              <option value="name">Name A–Z</option>
            </select>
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
          showSearch
            ? html`
                <div class="workload-search">
                  <label for="vm-search" class="sr-only">
                    Search virtual machines
                  </label>
                  <input
                    id="vm-search"
                    type="search"
                    placeholder="Search virtual machines"
                    .value=${this._searchQuery}
                    @input=${(e: Event) => {
                      this._searchQuery = (e.target as HTMLInputElement).value;
                    }}
                  />
                </div>
                <div class="sr-only" role="status" aria-live="polite" aria-atomic="true">
                  ${filtered.length} of ${vms.length} virtual machines shown
                </div>
              `
            : nothing
        }

        ${
          filtered.length === 0
            ? html`<div class="empty-state" role="status">
                ${vms.length === 0
                  ? "No virtual machines found. VM monitoring can be off in the integration options."
                  : rawQuery
                    ? `No virtual machines match "${rawQuery}"`
                    : `No ${this._filter} virtual machines`}
              </div>`
            : this._viewMode === "grid"
              ? html`
                  <div class="container-grid">
                    ${filtered.map((v) => {
                      const isProtected = protectedVms.has(v.rawName.trim());
                      const statusDotClass = v.isRunning
                        ? "online"
                        : v.isPaused
                          ? "paused"
                          : "offline";
                      return html`
                        <div class="container-tile">
                          <button
                            type="button"
                            class="tile-main"
                            title="${v.rawName}"
                            aria-label="Show details for ${v.name}, ${v.status}"
                            @click=${() => this.openMoreInfo(v.switchEntityId)}
                          >
                            <span
                              aria-hidden="true"
                              class="status-dot ${statusDotClass}"
                            ></span>
                            <span class="workload-label">
                              <span class="vm-name" title="${v.rawName}">${v.name}</span>
                              <span class="workload-status">${v.status}</span>
                            </span>
                          </button>
                          <div style="display: flex; align-items: center; gap: 4px;">
                            ${this.renderVmActions(v, "grid", readOnly, isProtected)}
                          </div>
                        </div>
                      `;
                    })}
                  </div>
                `
              : this._viewMode === "compact"
                ? html`
                    <div class="compact-list">
                      ${filtered.map((v) => {
                        const isProtected = protectedVms.has(v.rawName.trim());
                        const statusDotClass = v.isRunning
                          ? "online"
                          : v.isPaused
                            ? "paused"
                            : "offline";
                        return html`
                          <div class="compact-row">
                            <button
                              type="button"
                              class="compact-name-button"
                              title="${v.rawName}"
                              aria-label="Show details for ${v.name}, ${v.status}"
                              @click=${() => this.openMoreInfo(v.switchEntityId)}
                            >
                              <span
                                aria-hidden="true"
                                class="status-dot ${statusDotClass}"
                              ></span>
                              <span class="vm-name" title="${v.rawName}">${v.name}</span>
                              <span class="compact-status">${v.status}</span>
                            </button>
                            <div class="compact-actions">
                              ${this.renderVmActions(v, "compact", readOnly, isProtected)}
                            </div>
                          </div>
                        `;
                      })}
                    </div>
                  `
                : html`
                    <div class="item-list">
                      ${filtered.map((v) => {
                        const isProtected = protectedVms.has(v.rawName.trim());
                        const statusDotClass = v.isRunning
                          ? "online"
                          : v.isPaused
                            ? "paused"
                            : "offline";
                        return html`
                          <div class="list-row">
                            <div class="row-left">
                              <button
                                type="button"
                                class="workload-name-button"
                                title="${v.rawName}"
                                aria-label="Show details for ${v.name}, ${v.status}"
                                @click=${() => this.openMoreInfo(v.switchEntityId)}
                              >
                                <span
                                  aria-hidden="true"
                                  class="status-dot ${statusDotClass}"
                                ></span>
                                <span class="workload-label">
                                  <span class="vm-name" title="${v.rawName}"
                                    >${v.name}</span
                                  >
                                  <span class="workload-status">${v.status}</span>
                                </span>
                              </button>
                            </div>
                            <div class="row-right">
                              ${this.renderVmActions(v, "list", readOnly, isProtected)}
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
  tag: VM_CARD_TAG,
  editorTag: VM_EDITOR_TAG,
  card: UnraidVmCard,
  editor: UnraidVmCardEditor,
  name: "Unraid Virtual Machines Card",
  description:
    "Monitor, start, pause, resume, stop, and reboot Unraid virtual machines in grid, list, or compact view.",
});

import { html, nothing, type PropertyValues, type TemplateResult } from "lit";
import {
  DASHBOARD_CARD_TAG,
  DASHBOARD_EDITOR_TAG,
  type CardConfig,
} from "./config";
import { BaseUnraidCard } from "./dashboard-cards-base";
import { UnraidDashboardCardEditor } from "./dashboard-cards-editor";
import type { DeviceRegistryEntry } from "./ha-types";
import {
  iconTemplate,
  mdiDocker,
  mdiFlash,
  mdiFolder,
  mdiHarddisk,
  mdiLanConnect,
  mdiMonitor,
  mdiServer,
} from "./icons";
import { registerDashboardCard } from "./register-dashboard-card";

import "./server-card";
import "./storage-card";
import "./shares-card";
import "./network-card";
import "./docker-card";
import "./ups-card";
import "./vm-card";

const dashboardTabs = [
  { id: "overview", label: "Overview", icon: mdiServer },
  { id: "storage", label: "Storage & Disks", icon: mdiHarddisk },
  { id: "shares", label: "Shares", icon: mdiFolder },
  { id: "network", label: "Network", icon: mdiLanConnect },
  { id: "docker", label: "Docker", icon: mdiDocker },
  { id: "ups", label: "UPS Power", icon: mdiFlash },
  { id: "vms", label: "VMs", icon: mdiMonitor },
] as const;
type ActiveTab = (typeof dashboardTabs)[number]["id"];

const PANEL_CARD_TYPES: Record<ActiveTab, string> = {
  overview: "custom:unraid-server-card",
  storage: "custom:unraid-storage-card",
  shares: "custom:unraid-shares-card",
  network: "custom:unraid-network-card",
  docker: "custom:unraid-docker-card",
  ups: "custom:unraid-ups-card",
  vms: "custom:unraid-vm-card",
};

export class UnraidDashboardCard extends BaseUnraidCard {
  static override editorTag = DASHBOARD_EDITOR_TAG;

  static override properties = {
    ...BaseUnraidCard.properties,
    _activeTab: { state: true },
    _selectedServer: { state: true },
  };

  declare _activeTab: ActiveTab;
  declare _selectedServer: string | undefined;
  private _lastConfigServer: string | undefined;
  private _panelConfigCache?: {
    sourceConfig: CardConfig;
    serverId: string | undefined;
    tab: ActiveTab;
    config: CardConfig;
  };

  constructor() {
    super();
    this._activeTab = "overview";
    this._selectedServer = undefined;
    this._lastConfigServer = undefined;
  }

  override willUpdate(changedProperties: PropertyValues<this>): void {
    super.willUpdate(changedProperties);
    if (changedProperties.has("config")) {
      if (this.config.server !== this._lastConfigServer) {
        this._lastConfigServer = this.config.server;
        this._selectedServer = undefined;
      }
    }
  }

  private resolveSelectedDevice(
    devices: readonly DeviceRegistryEntry[]
  ): DeviceRegistryEntry | undefined {
    if (devices.length === 0) return undefined;
    if (this._selectedServer) {
      const selected = devices.find((d) => d.id === this._selectedServer);
      if (selected) return selected;
    }
    if (this.config.server) {
      const normalized = this.config.server.toLowerCase();
      const match = devices.find(
        (d) =>
          d.id === this.config.server ||
          d.name?.toLowerCase() === normalized ||
          d.name_by_user?.toLowerCase() === normalized
      );
      if (match) return match;
    }
    return devices[0];
  }

  private getPanelConfig(activeServerId: string | undefined): CardConfig {
    const cache = this._panelConfigCache;
    if (
      cache &&
      cache.sourceConfig === this.config &&
      cache.serverId === activeServerId &&
      cache.tab === this._activeTab
    ) {
      return cache.config;
    }
    const config: CardConfig = {
      ...this.config,
      embedded: true,
      ...(activeServerId ? { server: activeServerId } : {}),
      type: PANEL_CARD_TYPES[this._activeTab],
    };
    this._panelConfigCache = {
      sourceConfig: this.config,
      serverId: activeServerId,
      tab: this._activeTab,
      config,
    };
    return config;
  }

  private handleServerChange = (event: Event): void => {
    const select = event.currentTarget as HTMLSelectElement | null;
    if (!select) return;
    this._selectedServer = select.value || undefined;
  };

  private selectTab(tab: ActiveTab): void {
    this._activeTab = tab;
    const buttons = this.renderRoot.querySelectorAll<HTMLButtonElement>(
      'button[role="tab"]'
    );
    let activeButton: HTMLButtonElement | undefined;
    for (const button of buttons) {
      const isSelected = button.id === `tab-${tab}`;
      button.tabIndex = isSelected ? 0 : -1;
      if (isSelected) activeButton = button;
    }
    activeButton?.scrollIntoView?.({
      block: "nearest",
      inline: "nearest",
    });
  }

  private handleNavigateTab = (event: Event): void => {
    const requested = (event as CustomEvent<{ tab?: string }>).detail?.tab;
    if (
      requested &&
      dashboardTabs.some((tab) => tab.id === requested)
    ) {
      event.stopPropagation();
      this.selectTab(requested as ActiveTab);
    }
  };

  private renderActivePanel(
    activeServerId?: string
  ): TemplateResult | typeof nothing {
    const panelConfig = this.getPanelConfig(activeServerId);
    switch (this._activeTab) {
      case "overview":
        return html`<unraid-server-card
          .hass=${this.hass}
          .config=${panelConfig}
        ></unraid-server-card>`;
      case "storage":
        return html`<unraid-storage-card
          .hass=${this.hass}
          .config=${panelConfig}
        ></unraid-storage-card>`;
      case "shares":
        return html`<unraid-shares-card
          .hass=${this.hass}
          .config=${panelConfig}
        ></unraid-shares-card>`;
      case "network":
        return html`<unraid-network-card
          .hass=${this.hass}
          .config=${panelConfig}
        ></unraid-network-card>`;
      case "docker":
        return html`<unraid-docker-card
          .hass=${this.hass}
          .config=${panelConfig}
        ></unraid-docker-card>`;
      case "ups":
        return html`<unraid-ups-card
          .hass=${this.hass}
          .config=${panelConfig}
        ></unraid-ups-card>`;
      case "vms":
        return html`<unraid-vm-card
          .hass=${this.hass}
          .config=${panelConfig}
        ></unraid-vm-card>`;
    }
  }

  protected override render(): TemplateResult {
    const devices = this.getUnraidDevices();
    const device = this.resolveSelectedDevice(devices);
    const serverName =
      this.config.title || device?.name_by_user || device?.name || "Unraid Server";
    return html`
      <ha-card>
        <div class="header">
          <div class="header-main">
            <div class="header-icon">${iconTemplate(mdiServer, 22)}</div>
            <div class="header-titles">
              <h2 class="header-title">${serverName} Dashboard</h2>
              <span class="header-subtitle">Unified Unraid Control Center</span>
            </div>
          </div>
          ${
            devices.length >= 2
              ? html`
                  <div class="header-actions">
                    <label class="sr-only" for="server-switcher"
                      >Select Unraid server</label
                    >
                    <select
                      id="server-switcher"
                      class="server-switcher"
                      aria-label="Select Unraid server"
                      .value=${device?.id ?? ""}
                      @change=${this.handleServerChange}
                    >
                      ${devices.map(
                        (d) => html`
                          <option
                            value=${d.id}
                            ?selected=${d.id === device?.id}
                          >
                            ${d.name_by_user || d.name || d.id}
                          </option>
                        `
                      )}
                    </select>
                  </div>
                `
              : nothing
          }
        </div>
        <div
          class="tab-strip ha-scrollbar"
          role="tablist"
          aria-label="Unraid sections"
          @keydown=${this.handleTabKeydown}
          @touchstart=${this.tabStripTouchListener}
          @touchmove=${this.tabStripTouchListener}
          @touchend=${this.tabStripTouchListener}
          @touchcancel=${this.tabStripTouchListener}
        >
          ${dashboardTabs.map(
            (tab) =>
              html` <button
                type="button"
                role="tab"
                id="tab-${tab.id}"
                class="tab-btn ${this._activeTab === tab.id ? "active" : ""}"
                aria-selected=${this._activeTab === tab.id}
                aria-controls="panel-${tab.id}"
                .tabIndex=${this._activeTab === tab.id ? 0 : -1}
                @click=${() => this.selectTab(tab.id)}
              >
                ${iconTemplate(tab.icon, 20)} ${tab.label}
              </button>`
          )}
        </div>
        ${dashboardTabs.map(
          (tab) =>
            html` <div
              role="tabpanel"
              id="panel-${tab.id}"
              aria-labelledby="tab-${tab.id}"
              tabindex="0"
              ?hidden=${this._activeTab !== tab.id}
              @unraid-navigate-tab=${this.handleNavigateTab}
            >
              ${this._activeTab === tab.id ? this.renderActivePanel(device?.id) : nothing}
            </div>`
        )}
      </ha-card>
    `;
  }
}

registerDashboardCard({
  tag: DASHBOARD_CARD_TAG,
  editorTag: DASHBOARD_EDITOR_TAG,
  card: UnraidDashboardCard,
  editor: UnraidDashboardCardEditor,
  name: "Unraid Unified Dashboard Card",
  description:
    "All-in-one Unraid master card with tabbed overview, storage, docker, UPS, and VM monitoring.",
});

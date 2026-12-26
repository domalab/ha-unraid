import { afterEach, describe, expect, it, vi } from "vitest";
import "../src/index";
import { UnraidServerCard } from "../src/server-card";
import { UnraidStorageCard, formatDiskName } from "../src/storage-card";
import { UnraidSharesCard, formatShareName } from "../src/shares-card";
import { UnraidDockerCard, validatedHttpUrl } from "../src/docker-card";
import { UnraidUpsCard, formatRuntime } from "../src/ups-card";
import { UnraidVmCard } from "../src/vm-card";
import { UnraidDashboardCard } from "../src/dashboard-card";
import { UnraidNetworkCard } from "../src/network-card";
import { evaluateServerHealth } from "../src/server-health";
import {
  evaluateDiskTemperature,
  extractEntityVmSlug,
  findMatchingVmEntity,
  isProblemDiskStatus,
  isProblemSmartStatus,
  isSsdOrNvme,
  parseByteSize,
  toCelsius,
  toVmSlug,
} from "../src/card-utils";
import {
  assertCardConfig,
  UnraidDashboardCardEditor,
  UnraidDockerCardEditor,
  UnraidVmCardEditor,
  UnraidNetworkCardEditor,
  UnraidServerCardEditor,
  UnraidSharesCardEditor,
  UnraidStorageCardEditor,
  UnraidUpsCardEditor,
} from "../src/dashboard-cards-editor";

// Home Assistant's ha-form, as far as the editors use it.
class HaFormStub extends HTMLElement {
  data?: Record<string, unknown>;
  schema?: { name: string; selector: Record<string, unknown> }[];
  computeLabel?: (schema: { name: string }) => string;
  computeHelper?: (schema: { name: string }) => string | undefined;
}
customElements.define("ha-form", HaFormStub);

function haForm(editor: HTMLElement): HaFormStub {
  return editor.shadowRoot!.querySelector("ha-form") as HaFormStub;
}

function formFields(editor: HTMLElement): string[] {
  return haForm(editor).schema!.map((field) => field.name);
}

function selectOptions(editor: HTMLElement, name: string): string[] {
  const field = haForm(editor).schema!.find((f) => f.name === name)!;
  return (
    field.selector.select as { options: { value: string }[] }
  ).options.map((option) => option.value);
}

function editForm(editor: HTMLElement, changes: Record<string, unknown>): void {
  const form = haForm(editor);
  form.dispatchEvent(
    new CustomEvent("value-changed", { detail: { value: { ...form.data, ...changes } } })
  );
}
import workloadSnapshot from "./fixtures/workloads.json";
import storageSnapshot from "./fixtures/storage-suffixed.json";
import type { HomeAssistant } from "../src/ha-types";

function createMockHass(): HomeAssistant {
  return {
    states: {
      "sensor.cube_cpu_usage": {
        entity_id: "sensor.cube_cpu_usage",
        state: "15",
        attributes: {
          friendly_name: "CUBE CPU Usage",
          cpu_model: "Intel i7-8700K",
          cpu_cores: 6,
          cpu_threads: 12,
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_ram_usage": {
        entity_id: "sensor.cube_ram_usage",
        state: "25",
        attributes: {
          friendly_name: "CUBE RAM Usage",
          used: "8 GiB",
          total: "32 GiB",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_array_usage": {
        entity_id: "sensor.cube_array_usage",
        state: "10",
        attributes: {
          friendly_name: "CUBE Array Usage",
          capacity_used: "4 TB",
          capacity_total: "40 TB",
          capacity_free: "36 TB",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_array_state": {
        entity_id: "sensor.cube_array_state",
        state: "Started",
        attributes: {},
        last_changed: "",
        last_updated: "",
      },
      "binary_sensor.cube_parity_valid": {
        entity_id: "binary_sensor.cube_parity_valid",
        state: "off",
        attributes: { friendly_name: "Cube Parity Valid" },
        last_changed: "",
        last_updated: "",
      },
      "binary_sensor.cube_parity_check_running": {
        entity_id: "binary_sensor.cube_parity_check_running",
        state: "off",
        attributes: { friendly_name: "Cube Parity Check Running", status: "completed" },
        last_changed: "",
        last_updated: "",
      },
      "binary_sensor.cube_parity_status": {
        entity_id: "binary_sensor.cube_parity_status",
        state: "off",
        attributes: { status: "completed" },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_disk1_usage": {
        entity_id: "sensor.cube_disk_disk1_usage",
        state: "12",
        attributes: {
          friendly_name: "Cube Disk disk1 usage",
          status: "DISK_OK",
          num_errors: 0,
          spin_state: "active",
        },
        last_changed: "",
        last_updated: "",
      },
      "binary_sensor.cube_disk_disk1_health": {
        entity_id: "binary_sensor.cube_disk_disk1_health",
        state: "off",
        attributes: { status: "DISK_OK" },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_disk1_temperature": {
        entity_id: "sensor.cube_disk_disk1_temperature",
        state: "32",
        attributes: {},
        last_changed: "",
        last_updated: "",
      },
      "switch.cube_disk_disk1_spin": {
        entity_id: "switch.cube_disk_disk1_spin",
        state: "on",
        attributes: {},
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_share_appdata_usage": {
        entity_id: "sensor.cube_share_appdata_usage",
        state: "9.7",
        attributes: {
          friendly_name: "Cube Share appdata usage",
          used: "46.6 GB",
          total: "480.6 GB",
          free: "434.0 GB",
          color: "yellow-on",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_share_media_usage": {
        entity_id: "sensor.cube_share_media_usage",
        state: "45.0",
        attributes: {
          friendly_name: "Cube Share media usage",
          used: "18.0 TB",
          total: "40.0 TB",
          free: "22.0 TB",
          color: "green-on",
        },
        last_changed: "",
        last_updated: "",
      },
      "switch.cube_docker_container_plex": {
        entity_id: "switch.cube_docker_container_plex",
        state: "on",
        attributes: { friendly_name: "Unraid Container plex", container_name: "plex" },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_ups_battery": {
        entity_id: "sensor.cube_ups_battery",
        state: "100",
        attributes: {},
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_ups_load": {
        entity_id: "sensor.cube_ups_load",
        state: "15",
        attributes: {},
        last_changed: "",
        last_updated: "",
      },
      "switch.cube_virtual_machine_ha": {
        entity_id: "switch.cube_virtual_machine_ha",
        state: "on",
        attributes: {
          friendly_name: "Unraid VM Home Assistant",
          vm_name: "Home Assistant",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_flash_usage": {
        entity_id: "sensor.cube_disk_flash_usage",
        state: "8",
        attributes: {
          friendly_name: "Cube Disk flash usage",
          status: "DISK_OK",
          num_errors: 0,
          device: "sdb",
          fs_size: "31.4 GB",
          fs_used: "2.68 GB",
          fs_free: "28.7 GB",
        },
        last_changed: "",
        last_updated: "",
      },
      "binary_sensor.cube_disk_flash_health": {
        entity_id: "binary_sensor.cube_disk_flash_health",
        state: "off",
        attributes: { status: "DISK_OK" },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_network_eth0_ip_address": {
        entity_id: "sensor.cube_network_eth0_ip_address",
        state: "192.168.20.21",
        attributes: {
          friendly_name: "Cube Network eth0 IP",
          mac_address: "00:11:22:33:44:55",
          mtu: 1500,
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_network_eth0_speed": {
        entity_id: "sensor.cube_network_eth0_speed",
        state: "1000",
        attributes: { unit_of_measurement: "Mbps" },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_network_eth0_rx_throughput": {
        entity_id: "sensor.cube_network_eth0_rx_throughput",
        state: "12.4",
        attributes: { total_received: "1.2 GB" },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_network_eth0_tx_throughput": {
        entity_id: "sensor.cube_network_eth0_tx_throughput",
        state: "5.8",
        attributes: { total_sent: "650 MB" },
        last_changed: "",
        last_updated: "",
      },
      "binary_sensor.cube_network_eth0_link": {
        entity_id: "binary_sensor.cube_network_eth0_link",
        state: "on",
        attributes: {},
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_network_access": {
        entity_id: "sensor.cube_network_access",
        state: "http://192.168.20.21",
        attributes: {
          LAN_IPv4_ipv4: "http://192.168.20.21",
          FQDN_LAN_ipv4: "https://cube.myunraid.net",
        },
        last_changed: "",
        last_updated: "",
      },
    },
    devices: {
      dev_1: {
        id: "dev_1",
        name: "CUBE",
        identifiers: [["unraid", "uuid-1234"]],
        model: "Fractal Node 304",
        sw_version: "6.12.10",
      },
    },
    entities: {},
    callService: vi.fn().mockResolvedValue(undefined),
  };
}

describe("Unraid Custom Cards", () => {
  it("registers all cards in window.customCards", () => {
    expect(window.customCards).toBeDefined();
    const tags = window.customCards?.map((c) => c.type);
    expect(tags).toContain("unraid-server-card");
    expect(tags).toContain("unraid-storage-card");
    expect(tags).toContain("unraid-shares-card");
    expect(tags).toContain("unraid-docker-card");
    expect(tags).toContain("unraid-ups-card");
    expect(tags).toContain("unraid-vm-card");
    expect(tags).toContain("unraid-network-card");
    expect(tags).toContain("unraid-dashboard-card");
  });

  it("formats disk and share names cleanly", () => {
    expect(formatDiskName("Cube Disk disk1 usage", "disk1")).toBe("Disk 1");
    expect(formatDiskName("Tower Disk cache usage", "cache")).toBe("Cache");
    expect(formatDiskName("Cube Disk parity health", "parity")).toBe("Parity");
    expect(formatDiskName("Cube Disk flash usage", "flash")).toBe("Flash (Boot)");
    expect(formatDiskName("disk_2", "disk_2")).toBe("Disk 2");

    expect(formatShareName("Cube Share appdata usage", "appdata")).toBe("appdata");
    expect(formatShareName("Media Share", "media")).toBe("Media");
  });

  it("renders UnraidServerCard with mock hass data and formats numeric uptime", async () => {
    const card = new UnraidServerCard();
    card.setConfig({ type: "custom:unraid-server-card" });
    const hass = createMockHass();
    hass.states["sensor.cube_uptime"] = {
      entity_id: "sensor.cube_uptime",
      state: "90000",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    card.hass = hass;
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.getCardSize()).toBe(4);
    expect(card.getGridOptions().columns).toBe(12);
    expect(card.getGridOptions()).not.toHaveProperty("rows");
    expect(card.shadowRoot?.innerHTML).toContain("CUBE");
    expect(card.shadowRoot?.innerHTML).toContain("CPU Load");
    expect(card.shadowRoot?.innerHTML).toContain("15%");
    expect(card.shadowRoot?.innerHTML).toContain("1d 1h");
    expect(card.shadowRoot?.innerHTML).toContain("192.168.20.21");
    expect(card.shadowRoot?.innerHTML).toContain("Boot Device");
    expect(card.shadowRoot?.innerHTML).toContain("Flash");
    document.body.removeChild(card);
  });

  it("dispatches hass-more-info event when clicking server rings and supports navigation", async () => {
    const card = new UnraidServerCard();
    card.setConfig({ type: "custom:unraid-server-card" });
    card.hass = createMockHass();
    document.body.appendChild(card);
    await card.updateComplete;

    let moreInfoEvent: CustomEvent | null = null;
    card.addEventListener("hass-more-info", ((e: CustomEvent) => {
      moreInfoEvent = e;
    }) as EventListener);

    const cpuRing = card.shadowRoot?.querySelector(".ring-card") as HTMLElement;
    expect(cpuRing).not.toBeNull();
    cpuRing.click();

    expect(moreInfoEvent).not.toBeNull();
    expect((moreInfoEvent as any)?.detail?.entityId).toBe("sensor.cube_cpu_usage");

    // Test navigate helper on BaseUnraidCard
    let locationChanged = false;
    const locHandler = () => {
      locationChanged = true;
    };
    window.addEventListener("location-changed", locHandler);
    (card as any).navigate("/dashboard-unraid/storage");
    expect(locationChanged).toBe(true);
    window.removeEventListener("location-changed", locHandler);

    document.body.removeChild(card);
  });

  it("renders UnraidStorageCard with clean disk names and Healthy badge", async () => {
    const card = new UnraidStorageCard();
    card.setConfig({ type: "custom:unraid-storage-card" });
    card.hass = createMockHass();
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot?.innerHTML).toContain("Storage Array &amp; Disks");
    expect(card.shadowRoot?.innerHTML).toContain("Disk 1");
    expect(card.shadowRoot?.innerHTML).toContain("Flash (Boot)");
    expect(card.shadowRoot?.innerHTML).toContain("Healthy");
    expect(card.shadowRoot?.innerHTML).toContain("Active");
    expect(card.shadowRoot?.innerHTML).toContain("32°C");
    expect(card.shadowRoot?.innerHTML).toContain("Parity Valid");
    expect(card.shadowRoot?.innerHTML).toContain("Parity Status: Valid");
    document.body.removeChild(card);
  });

  it.each([
    ["data_rebuild", true, "40", "Data Rebuild Paused (40%)", false],
    ["parity_sync", false, "unknown", "Parity Sync In Progress", false],
    ["disk_clear", false, "0", "Disk Clear In Progress (0%)", false],
    ["other", false, "unknown", "Array Operation In Progress", false],
    ["read_check", false, "3", "Read Check In Progress (3%)", true],
    ["parity_check", false, "3", "Parity Check In Progress (3%)", true],
    ["parity_sync", false, undefined, "Parity Sync In Progress (50%)", false],
    ["unavailable", false, "unknown", "Parity Check In Progress (50%)", true],
    ["idle", false, "unknown", "Parity Status: Valid", false],
    ["idle", false, "unknown", "Parity Status: Valid", false, "off"],
    ["parity_check", false, "3", "Parity Check In Progress (3%)", false, "off"],
  ])("renders the array operation %s with the appropriate control", async (
    operation, paused, progress, title, showControl, switchState?: string
  ) => {
    const card = new UnraidStorageCard();
    card.setConfig({ type: "custom:unraid-storage-card" });
    const hass = createMockHass();
    for (const [id, state, attributes] of [
      ["sensor.cube_array_operation", operation, { paused }],
      ["sensor.cube_array_operation_progress", progress, {}],
      ["binary_sensor.cube_parity_check_running", "on", { status: "running" }],
      ["sensor.cube_parity_progress", "50", {}],
      ["switch.cube_parity_check", switchState ?? "on", {}],
    ] as const) {
      if (state !== undefined) {
        hass.states[id] = {
          entity_id: id, state, attributes, last_changed: "", last_updated: "",
        };
      }
    }
    card.hass = hass;
    document.body.appendChild(card);
    try {
      await card.updateComplete;
      expect(card.shadowRoot?.textContent).toContain(title);
      expect(card.shadowRoot?.textContent).toContain("Parity Valid");
      if (progress === "unknown" && operation !== "unavailable") {
        expect(card.shadowRoot?.textContent).not.toContain("In Progress (");
      }
      expect(Boolean(card.shadowRoot?.querySelector('[aria-label="Cancel parity check"]')))
        .toBe(showControl);
      if (operation === "idle") {
        expect(Boolean(card.shadowRoot?.querySelector('[aria-label="Check parity now"]')))
          .toBe(switchState === "off");
      }
    } finally {
      card.remove();
    }
  });

  it("renders UnraidStorageCard with Parity Valid when progress is 100 and check is not running", async () => {
    const card = new UnraidStorageCard();
    card.setConfig({ type: "custom:unraid-storage-card" });
    const mockHass = createMockHass();
    mockHass.states["sensor.cube_parity_progress"] = {
      entity_id: "sensor.cube_parity_progress",
      state: "100",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    mockHass.states["switch.cube_parity_check"] = {
      entity_id: "switch.cube_parity_check",
      state: "off",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    card.hass = mockHass;
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot?.innerHTML).toContain("Parity Valid");
    expect(card.shadowRoot?.innerHTML).toContain("Parity Status: Valid");
    expect(card.shadowRoot?.innerHTML).not.toContain("Parity Check In Progress");
    expect(card.shadowRoot?.innerHTML).not.toContain("Parity Check Needed");
    expect(card.shadowRoot?.innerHTML).toContain("Check Now");
    document.body.removeChild(card);
  });

  it("renders UnraidStorageCard with Parity Check Needed when validity sensor is on", async () => {
    const card = new UnraidStorageCard();
    card.setConfig({ type: "custom:unraid-storage-card" });
    const mockHass = createMockHass();
    mockHass.states["binary_sensor.cube_parity_valid"] = {
      entity_id: "binary_sensor.cube_parity_valid",
      state: "on",
      attributes: { friendly_name: "Cube Parity Valid" },
      last_changed: "",
      last_updated: "",
    };
    mockHass.states["sensor.cube_last_parity_check_errors"] = {
      entity_id: "sensor.cube_last_parity_check_errors",
      state: "5",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    card.hass = mockHass;
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot?.innerHTML).toContain("Parity Check Needed");
    expect(card.shadowRoot?.innerHTML).toContain("Parity Status: Check Needed");
    expect(card.shadowRoot?.innerHTML).toContain("5 errors");
    document.body.removeChild(card);
  });

  it("renders UnraidStorageCard with check in progress at 0% and Cancel button", async () => {
    const card = new UnraidStorageCard();
    card.setConfig({ type: "custom:unraid-storage-card" });
    const mockHass = createMockHass();
    mockHass.states["binary_sensor.cube_parity_check_running"] = {
      entity_id: "binary_sensor.cube_parity_check_running",
      state: "on",
      attributes: { friendly_name: "Cube Parity Check Running", status: "running" },
      last_changed: "",
      last_updated: "",
    };
    mockHass.states["sensor.cube_parity_progress"] = {
      entity_id: "sensor.cube_parity_progress",
      state: "0",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    mockHass.states["switch.cube_parity_check"] = {
      entity_id: "switch.cube_parity_check",
      state: "on",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    card.hass = mockHass;
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot?.innerHTML).toContain("Parity Check In Progress (0%)");
    expect(card.shadowRoot?.innerHTML).toContain("Cancel");
    document.body.removeChild(card);
  });

  it("renders UnraidStorageCard with Parity Check Paused", async () => {
    const card = new UnraidStorageCard();
    card.setConfig({ type: "custom:unraid-storage-card" });
    const mockHass = createMockHass();
    mockHass.states["binary_sensor.cube_parity_check_running"] = {
      entity_id: "binary_sensor.cube_parity_check_running",
      state: "on",
      attributes: { friendly_name: "Cube Parity Check Running", status: "paused" },
      last_changed: "",
      last_updated: "",
    };
    mockHass.states["sensor.cube_parity_progress"] = {
      entity_id: "sensor.cube_parity_progress",
      state: "42",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    card.hass = mockHass;
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot?.innerHTML).toContain("Parity Check Paused (42%)");
    document.body.removeChild(card);
  });

  it("renders UnraidStorageCard with Parity Status Unknown when validity is unknown or unavailable", async () => {
    const card = new UnraidStorageCard();
    card.setConfig({ type: "custom:unraid-storage-card" });
    const mockHass = createMockHass();
    mockHass.states["binary_sensor.cube_parity_valid"] = {
      entity_id: "binary_sensor.cube_parity_valid",
      state: "unknown",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    delete mockHass.states["binary_sensor.cube_parity_status"];
    card.hass = mockHass;
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot?.innerHTML).toContain("Parity Status Unknown");
    expect(card.shadowRoot?.innerHTML).toContain("Parity Status: Unknown");
    expect(card.shadowRoot?.innerHTML).not.toContain("Parity Check Needed");
    document.body.removeChild(card);
  });

  it("renders UnraidStorageCard using legacy sensor fallback when dedicated entities are absent", async () => {
    const card = new UnraidStorageCard();
    card.setConfig({ type: "custom:unraid-storage-card" });
    const mockHass = createMockHass();
    delete mockHass.states["binary_sensor.cube_parity_valid"];
    delete mockHass.states["binary_sensor.cube_parity_check_running"];

    // Legacy off -> Parity Valid
    mockHass.states["binary_sensor.cube_parity_status"] = {
      entity_id: "binary_sensor.cube_parity_status",
      state: "off",
      attributes: { status: "completed" },
      last_changed: "",
      last_updated: "",
    };
    card.hass = mockHass;
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot?.innerHTML).toContain("Parity Valid");
    expect(card.shadowRoot?.innerHTML).toContain("Parity Status: Valid");

    // Legacy on with status running -> In Progress
    mockHass.states["binary_sensor.cube_parity_status"] = {
      entity_id: "binary_sensor.cube_parity_status",
      state: "on",
      attributes: { status: "running" },
      last_changed: "",
      last_updated: "",
    };
    mockHass.states["sensor.cube_parity_progress"] = {
      entity_id: "sensor.cube_parity_progress",
      state: "65",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    card.hass = { ...mockHass };
    await card.updateComplete;

    expect(card.shadowRoot?.innerHTML).toContain("Parity Check In Progress (65%)");
    document.body.removeChild(card);
  });

  it("does not render unknown last check date text", async () => {
    const card = new UnraidStorageCard();
    card.setConfig({ type: "custom:unraid-storage-card" });
    const mockHass = createMockHass();
    mockHass.states["sensor.cube_last_parity_check_date"] = {
      entity_id: "sensor.cube_last_parity_check_date",
      state: "unknown",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    card.hass = mockHass;
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot?.innerHTML).not.toContain("Last check: unknown");
    expect(card.shadowRoot?.innerHTML).toContain("Parity healthy");
    document.body.removeChild(card);
  });

  it("renders UnraidSharesCard and handles protection states", async () => {
    const card = new UnraidSharesCard();
    card.setConfig({ type: "custom:unraid-shares-card" });
    card.hass = createMockHass();
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot?.innerHTML).toContain("User Shares");
    expect(card.shadowRoot?.innerHTML).toContain("appdata");
    expect(card.shadowRoot?.innerHTML).toContain("media");
    expect(card.shadowRoot?.innerHTML).toContain("Protected");
    expect(card.shadowRoot?.innerHTML).toContain("46.6 GB");
    expect(card.shadowRoot?.innerHTML).toContain("480.6 GB");
    document.body.removeChild(card);
  });

  it("renders UnraidDockerCard and container list excluding autostart switches", async () => {
    const card = new UnraidDockerCard();
    card.setConfig({ type: "custom:unraid-docker-card", view_mode: "list" });
    const hass = createMockHass();
    hass.states["switch.cube_docker_container_autostart_plex"] = {
      entity_id: "switch.cube_docker_container_autostart_plex",
      state: "on",
      attributes: { friendly_name: "plex Autostart" },
      last_changed: "",
      last_updated: "",
    };
    card.hass = hass;
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot?.innerHTML).toContain("Docker Containers");
    expect(card.shadowRoot?.innerHTML).toContain("plex");
    expect(card.shadowRoot?.innerHTML).not.toContain("plex Autostart");
    document.body.removeChild(card);
  });

  it("correctly formats UPS runtime for duration strings and numeric values", () => {
    expect(formatRuntime("1 hour 41 minutes")).toBe("1 hour 41 minutes");
    expect(formatRuntime("1 hour 41 minutes min")).toBe("1 hour 41 minutes");
    expect(formatRuntime("45 minutes min")).toBe("45 minutes");
    expect(formatRuntime("101")).toBe("1 hour 41 minutes");
    expect(formatRuntime("60")).toBe("1 hour");
    expect(formatRuntime("1")).toBe("1 minute");
    expect(formatRuntime("45")).toBe("45 minutes");
    expect(formatRuntime("3600", { unit_of_measurement: "s" })).toBe("1 hour");
    expect(formatRuntime("unavailable")).toBeNull();
    expect(formatRuntime("unknown")).toBeNull();
    expect(formatRuntime(null)).toBeNull();
  });

  it("renders UnraidUpsCard with battery, load, and properly formatted runtime", async () => {
    const card = new UnraidUpsCard();
    card.setConfig({ type: "custom:unraid-ups-card" });
    const hass = createMockHass();
    hass.states["sensor.cube_ups_runtime"] = {
      entity_id: "sensor.cube_ups_runtime",
      state: "1 hour 41 minutes",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    card.hass = hass;
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot?.innerHTML).toContain("UPS Power &amp; Battery");
    expect(card.shadowRoot?.innerHTML).toContain("100%");
    expect(card.shadowRoot?.innerHTML).toContain("1 hour 41 minutes");
    expect(card.shadowRoot?.innerHTML).not.toContain("1 hour 41 minutes min");
    document.body.removeChild(card);
  });

  it("renders UnraidVmCard with virtual machines", async () => {
    const card = new UnraidVmCard();
    card.setConfig({ type: "custom:unraid-vm-card" });
    card.hass = createMockHass();
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot?.innerHTML).toContain("Virtual Machines");
    expect(card.shadowRoot?.innerHTML).toContain("Home Assistant");
    document.body.removeChild(card);
  });

  it("renders UnraidDashboardCard with tabs", async () => {
    const card = new UnraidDashboardCard();
    card.setConfig({ type: "custom:unraid-dashboard-card" });
    card.hass = createMockHass();
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot?.innerHTML).toContain("Unified Unraid Control Center");
    expect(card.shadowRoot?.innerHTML).toContain("Shares");
    document.body.removeChild(card);
  });

  it("renders UnraidServerCardEditor and updates config", async () => {
    const editor = new UnraidServerCardEditor();
    editor.setConfig({ type: "custom:unraid-server-card", title: "My Tower" });
    editor.hass = createMockHass();
    document.body.appendChild(editor);
    await editor.updateComplete;

    expect(formFields(editor)).toEqual(
      ["server", "title", "show_system_info"]
    );
    expect(haForm(editor).data!.title).toBe("My Tower");
    expect(haForm(editor).computeLabel!({ name: "server" })).toBe("Unraid server");
    expect(haForm(editor).schema![0]!.selector).toEqual({
      device: { filter: { integration: "unraid" } },
    });
    document.body.removeChild(editor);
  });

  it("renders UnraidSharesCardEditor", async () => {
    const editor = new UnraidSharesCardEditor();
    editor.setConfig({ type: "custom:unraid-shares-card", title: "My Shares" });
    editor.hass = createMockHass();
    document.body.appendChild(editor);
    await editor.updateComplete;

    expect(formFields(editor)).toEqual(
      ["server", "title"]
    );
    expect(haForm(editor).data!.title).toBe("My Shares");
    expect(haForm(editor).computeLabel!({ name: "server" })).toBe("Unraid server");
    expect(haForm(editor).schema![0]!.selector).toEqual({
      device: { filter: { integration: "unraid" } },
    });
    document.body.removeChild(editor);
  });

  it("renders UnraidServerCard with ISO timestamp uptime", async () => {
    const card = new UnraidServerCard();
    card.setConfig({ type: "custom:unraid-server-card" });
    const hass = createMockHass();
    const threeHoursAgo = new Date(
      Date.now() - 3 * 3600 * 1000 - 15 * 60 * 1000
    ).toISOString();
    hass.states["sensor.cube_up_since"] = {
      entity_id: "sensor.cube_up_since",
      state: threeHoursAgo,
      attributes: { friendly_name: "Cube Up since" },
      last_changed: "",
      last_updated: "",
    };
    card.hass = hass;
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot?.innerHTML).toContain("3h 15m");
    document.body.removeChild(card);
  });

  it("renders UnraidNetworkCard with interface list and traffic metrics", async () => {
    const card = new UnraidNetworkCard();
    card.setConfig({ type: "custom:unraid-network-card" });
    card.hass = createMockHass();
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot?.innerHTML).toContain("Network");
    expect(card.shadowRoot?.innerHTML).toContain("eth0");
    expect(card.shadowRoot?.innerHTML).toContain("192.168.20.21");
    expect(card.shadowRoot?.innerHTML).toContain("1 Gbps");
    expect(card.shadowRoot?.innerHTML).toContain("12.40 MB/s");
    expect(card.shadowRoot?.innerHTML).toContain("5.80 MB/s");
    expect(card.shadowRoot?.innerHTML).toContain("1 Connected");
    document.body.removeChild(card);
  });

  it("handles shares with missing color attribute and clamps usage percentage", async () => {
    const card = new UnraidSharesCard();
    card.setConfig({ type: "custom:unraid-shares-card" });
    const hass = createMockHass();
    // Add a share with missing color and >100% usage
    hass.states["sensor.cube_share_unprotected_usage"] = {
      entity_id: "sensor.cube_share_unprotected_usage",
      state: "105.0",
      attributes: {
        friendly_name: "Cube Share unprotected usage",
        used: "10.5 TB",
        total: "10.0 TB",
        free: "0 TB",
      },
      last_changed: "",
      last_updated: "",
    };
    card.hass = hass;
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot?.innerHTML).toContain("unprotected");
    expect(card.shadowRoot?.innerHTML).toContain("Unprotected");
    // Verify width is clamped to 100%
    expect(card.shadowRoot?.innerHTML).toContain("width: 100%");
    document.body.removeChild(card);
  });

  it("filters placeholder IP states from connected count and formats small data rates", async () => {
    const card = new UnraidNetworkCard();
    card.setConfig({ type: "custom:unraid-network-card" });
    const hass = createMockHass();
    // Add an unavailable interface
    hass.states["sensor.cube_network_eth1_ip_address"] = {
      entity_id: "sensor.cube_network_eth1_ip_address",
      state: "unavailable",
      attributes: { friendly_name: "Cube Network eth1 IP" },
      last_changed: "",
      last_updated: "",
    };
    hass.states["binary_sensor.cube_network_eth1_link"] = {
      entity_id: "binary_sensor.cube_network_eth1_link",
      state: "off",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    hass.states["sensor.cube_network_eth1_rx_throughput"] = {
      entity_id: "sensor.cube_network_eth1_rx_throughput",
      state: "0.05", // 0.05 MB/s = 50.0 kB/s
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    card.hass = hass;
    document.body.appendChild(card);
    await card.updateComplete;

    // eth0 is connected, eth1 is unavailable/off -> still 1 connected
    expect(card.shadowRoot?.innerHTML).toContain("1 Connected");
    expect(card.shadowRoot?.innerHTML).toContain("50.0 kB/s");
    expect(card.shadowRoot?.innerHTML).not.toContain("unavailable");

    // When throughput reports 'unknown' or 'unavailable', placeholder '--' is shown
    hass.states["sensor.cube_network_eth1_rx_throughput"].state = "unavailable";
    card.requestUpdate();
    await card.updateComplete;
    expect(card.shadowRoot?.innerHTML).not.toContain("unavailable");
    document.body.removeChild(card);
  });

  it("renders UnraidNetworkCardEditor", async () => {
    const editor = new UnraidNetworkCardEditor();
    editor.setConfig({ type: "custom:unraid-network-card", title: "My Network" });
    editor.hass = createMockHass();
    document.body.appendChild(editor);
    await editor.updateComplete;

    expect(formFields(editor)).toEqual(
      ["server", "title"]
    );
    expect(haForm(editor).data!.title).toBe("My Network");
    expect(haForm(editor).computeLabel!({ name: "server" })).toBe("Unraid server");
    expect(haForm(editor).schema![0]!.selector).toEqual({
      device: { filter: { integration: "unraid" } },
    });
    document.body.removeChild(editor);
  });
});

for (const spec of [
  {
    Card: UnraidDockerCard,
    type: "custom:unraid-docker-card",
    entity: "switch.cube_docker_container_plex",
    attribute: "container_name",
    labels: "container_labels",
    raw: "plex",
    slug: "plex",
    selector: ".row-left span[title]",
  },
  {
    Card: UnraidVmCard,
    type: "custom:unraid-vm-card",
    entity: "switch.cube_virtual_machine_ha",
    attribute: "vm_name",
    labels: "vm_labels",
    raw: "Home Assistant",
    slug: "ha",
    selector: ".vm-name",
  },
]) {
  describe(`${spec.attribute} labels`, () => {
    afterEach(() => document.body.replaceChildren());
    const attributes = {
      friendly_name: `Unraid prefixed ${spec.raw}`,
      [spec.attribute]: spec.raw,
    };
    const scenarios: Array<{
      description: string;
      attributes: Record<string, unknown>;
      labels?: Record<string, unknown>;
      expected: string;
      tooltip: string;
    }> = [
      { description: "raw name", attributes, expected: spec.raw, tooltip: spec.raw },
      {
        description: "explicit override",
        attributes,
        labels: { [spec.raw]: "Short label" },
        expected: "Short label",
        tooltip: spec.raw,
      },
      {
        description: "friendly fallback",
        attributes: { friendly_name: "Friendly label" },
        expected: "Friendly label",
        tooltip: "Friendly label",
      },
      {
        description: "slug fallback",
        attributes: { friendly_name: "" },
        expected: spec.slug,
        tooltip: spec.slug,
      },
      {
        description: "blank raw name friendly fallback",
        attributes: { friendly_name: "Friendly label", [spec.attribute]: "   " },
        expected: "Friendly label",
        tooltip: "Friendly label",
      },
      {
        description: "blank raw name slug fallback",
        attributes: { [spec.attribute]: "   " },
        expected: spec.slug,
        tooltip: spec.slug,
      },
      {
        description: "legacy slug override",
        attributes: { friendly_name: "Long name" },
        labels: { [spec.slug]: "Legacy label" },
        expected: "Legacy label",
        tooltip: "Long name",
      },
      ...["", "   ", 42, null].map((value) => ({
        description: `invalid override ${String(value)}`,
        attributes,
        labels: { [spec.raw]: value },
        expected: spec.raw,
        tooltip: spec.raw,
      })),
    ];
    it.each(scenarios)(
      "renders $description with a full-name tooltip",
      async (scenario) => {
        const card = new spec.Card();
        card.setConfig({
          type: spec.type,
          view_mode: "list",
          [spec.labels]: scenario.labels,
        });
        const hass = createMockHass();
        hass.states[spec.entity]!.attributes = scenario.attributes;
        card.hass = hass;
        document.body.appendChild(card);
        await card.updateComplete;
        const name = card.shadowRoot!.querySelector(spec.selector)!;
        expect(name.textContent?.trim()).toBe(scenario.expected);
        expect(name.getAttribute("title")).toBe(scenario.tooltip);
      }
    );
  });
}

function mixedVmHass(): HomeAssistant {
  const hass = createMockHass();
  hass.states["switch.cube_virtual_machine_backup"] = {
    entity_id: "switch.cube_virtual_machine_backup",
    state: "off",
    attributes: { friendly_name: "Unraid VM Backup", vm_name: "Backup" },
    last_changed: "",
    last_updated: "",
  };
  return hass;
}

function vmNames(card: UnraidVmCard): string[] {
  return [...card.shadowRoot!.querySelectorAll(".vm-name")].map((name) =>
    name.textContent!.trim()
  );
}

describe("VM status filters", () => {
  afterEach(() => document.body.replaceChildren());
  it("filters all, running and stopped VMs using counted tabs", async () => {
    const card = new UnraidVmCard();
    card.setConfig({ type: "custom:unraid-vm-card" });
    card.hass = mixedVmHass();
    document.body.appendChild(card);
    await card.updateComplete;
    expect(vmNames(card)).toEqual(["Home Assistant", "Backup"]);
    const tabs = card.shadowRoot!.querySelectorAll<HTMLButtonElement>(".tab-btn");
    expect([...tabs].map((b) => b.textContent!.trim())).toEqual([
      "All (2)",
      "Running (1)",
      "Stopped (1)",
    ]);
    for (const [index, expected] of [
      [1, ["Home Assistant"]],
      [2, ["Backup"]],
      [0, ["Home Assistant", "Backup"]],
    ] as const) {
      tabs[index]!.click();
      await card.updateComplete;
      expect(vmNames(card)).toEqual(expected);
    }
  });
  it.each(["unknown", "unavailable"])(
    "keeps %s VMs out of running and stopped filters",
    async (state) => {
      const card = new UnraidVmCard();
      const hass = mixedVmHass();
      hass.states["switch.cube_virtual_machine_ha"]!.state = state;
      delete hass.states["sensor.cube_virtual_machine_status_ha"];
      card.setConfig({ type: "custom:unraid-vm-card" });
      card.hass = hass;
      document.body.appendChild(card);
      await card.updateComplete;
      expect(vmNames(card)).toEqual(["Backup", "Home Assistant"]);
      const tabs = card.shadowRoot!.querySelectorAll<HTMLButtonElement>(".tab-btn");
      expect([...tabs].map((b) => b.textContent!.trim())).toEqual([
        "All (2)",
        "Running (0)",
        "Stopped (1)",
      ]);
      tabs[2]!.click();
      await card.updateComplete;
      expect(vmNames(card)).toEqual(["Backup"]);
      tabs[1]!.click();
      await card.updateComplete;
      expect(vmNames(card)).toEqual([]);
    }
  );
  it("honors a configured default without overwriting runtime choices on refresh", async () => {
    const card = new UnraidVmCard();
    card.setConfig({ type: "custom:unraid-vm-card", default_filter: "running" });
    card.hass = mixedVmHass();
    document.body.appendChild(card);
    await card.updateComplete;
    expect(vmNames(card)).toEqual(["Home Assistant"]);
    [...card.shadowRoot!.querySelectorAll<HTMLButtonElement>(".tab-btn")].find(button => button.textContent!.includes("Stopped"))!.click();
    await card.updateComplete;
    card.hass = mixedVmHass();
    card.setConfig({
      type: "custom:unraid-vm-card",
      default_filter: "running",
      title: "VMs",
    });
    await card.updateComplete;
    expect(vmNames(card)).toEqual(["Backup"]);
    card.setConfig({ type: "custom:unraid-vm-card", default_filter: "all" });
    await card.updateComplete;
    expect(vmNames(card)).toEqual(["Home Assistant", "Backup"]);
  });
  it.each(["updates", "unknown"])(
    "treats unsupported default %s as all",
    async (value) => {
      const card = new UnraidVmCard();
      card.setConfig({
        type: "custom:unraid-vm-card",
        default_filter: value as "updates",
      });
      card.hass = mixedVmHass();
      document.body.appendChild(card);
      await card.updateComplete;
      expect(vmNames(card)).toEqual(["Home Assistant", "Backup"]);
    }
  );
  it("distinguishes an empty filter from an unconfigured VM list", async () => {
    const card = new UnraidVmCard();
    card.setConfig({ type: "custom:unraid-vm-card", default_filter: "stopped" });
    card.hass = createMockHass();
    document.body.appendChild(card);
    await card.updateComplete;
    expect(card.shadowRoot!.textContent).toContain("No stopped virtual machines");
    const hass = createMockHass();
    delete hass.states["switch.cube_virtual_machine_ha"];
    card.hass = hass;
    await card.updateComplete;
    expect(card.shadowRoot!.textContent).toContain(
      "No virtual machines found. VM monitoring can be off in the integration options."
    );
  });
});

describe("workload filter editors", () => {
  afterEach(() => document.body.replaceChildren());
  it.each([
    {
      Editor: UnraidDockerCardEditor,
      type: "custom:unraid-docker-card",
      updates: true,
    },
    { Editor: UnraidVmCardEditor, type: "custom:unraid-vm-card", updates: false },
  ])("persists Default Filter and label maps for $type", async (spec) => {
    const editor = new spec.Editor();
    editor.setConfig({
      type: spec.type,
      default_filter: "stopped",
      container_labels: { plex: "Media" },
      vm_labels: { "Home Assistant": "HA" },
    });
    editor.hass = createMockHass();
    document.body.appendChild(editor);
    await editor.updateComplete;
    expect(haForm(editor).data!.default_filter).toBe("stopped");
    expect(selectOptions(editor, "default_filter")).toEqual(
      spec.updates
        ? ["all", "running", "paused", "stopped", "updates"]
        : ["all", "running", "paused", "stopped"]
    );
    let saved: Record<string, unknown> = {};
    editor.addEventListener("config-changed", (event) => {
      saved = (event as CustomEvent).detail.config;
    });
    editForm(editor, { default_filter: "running" });
    expect(saved.default_filter).toBe("running");
    expect(saved.container_labels).toEqual({ plex: "Media" });
    expect(saved.vm_labels).toEqual({ "Home Assistant": "HA" });
  });
});

describe("Docker filter defaults", () => {
  afterEach(() => document.body.replaceChildren());
  it.each(["running", "stopped"] as const)(
    "applies default %s on initial render",
    async (filter) => {
      const card = new UnraidDockerCard();
      card.setConfig({
        type: "custom:unraid-docker-card",
        view_mode: "list",
        default_filter: filter,
      });
      const hass = createMockHass();
      hass.states["switch.cube_docker_container_backup"] = {
        entity_id: "switch.cube_docker_container_backup",
        state: "off",
        attributes: { container_name: "Backup" },
        last_changed: "",
        last_updated: "",
      };
      card.hass = hass;
      document.body.appendChild(card);
      await card.updateComplete;
      const labels = [
        ...card.shadowRoot!.querySelectorAll(".row-left span[title]"),
      ].map((name) => name.textContent!.trim());
      expect(labels).toEqual(filter === "running" ? ["plex"] : ["Backup"]);
    }
  );
});

describe("VM editor filter compatibility", () => {
  afterEach(() => document.body.replaceChildren());
  it.each(["updates", "unknown"])(
    "sends an unsupported default %s to the YAML editor",
    (filter) => {
      // Home Assistant shows the YAML editor when setConfig throws, rather
      // than letting the form silently rewrite the value.
      const editor = new UnraidVmCardEditor();
      expect(() =>
        editor.setConfig({
          type: "custom:unraid-vm-card",
          default_filter: filter as "updates",
        })
      ).toThrow("default_filter");
    }
  );
});

describe("removing workload filter defaults", () => {
  afterEach(() => document.body.replaceChildren());
  it.each([
    {
      Card: UnraidDockerCard,
      type: "custom:unraid-docker-card",
      key: "switch.cube_docker_container_backup",
      attribute: "container_name",
      selector: ".row-left span[title]",
    },
    {
      Card: UnraidVmCard,
      type: "custom:unraid-vm-card",
      key: "switch.cube_virtual_machine_backup",
      attribute: "vm_name",
      selector: ".vm-name",
    },
  ])("restores all workloads in $type when the default is removed", async (spec) => {
    const card = new spec.Card();
    card.setConfig({ type: spec.type, view_mode: "list", default_filter: "running" });
    const hass = createMockHass();
    hass.states[spec.key] = {
      entity_id: spec.key,
      state: "off",
      attributes: { [spec.attribute]: "Backup" },
      last_changed: "",
      last_updated: "",
    };
    card.hass = hass;
    document.body.appendChild(card);
    await card.updateComplete;
    expect(card.shadowRoot!.querySelectorAll(spec.selector)).toHaveLength(1);
    card.setConfig({ type: spec.type, view_mode: "list" });
    await card.updateComplete;
    expect(card.shadowRoot!.querySelectorAll(spec.selector)).toHaveLength(2);
    [...card.shadowRoot!.querySelectorAll<HTMLButtonElement>(".tab-btn")].find(button => button.textContent!.includes("Stopped"))!.click();
    await card.updateComplete;
    card.setConfig({ type: spec.type, view_mode: "list", title: "Renamed" });
    await card.updateComplete;
    expect(card.shadowRoot!.querySelectorAll(spec.selector)).toHaveLength(1);
    expect(card.shadowRoot!.querySelector(spec.selector)!.textContent?.trim()).toBe(
      "Backup"
    );
  });
});

describe("empty Docker update filters", () => {
  afterEach(() => document.body.replaceChildren());
  it.each(["grid", "list"] as const)(
    "keeps the selected Updates tab visible in %s mode",
    async (view_mode) => {
      const card = new UnraidDockerCard();
      card.setConfig({
        type: "custom:unraid-docker-card",
        view_mode,
        default_filter: "updates",
      });
      card.hass = createMockHass();
      document.body.appendChild(card);
      await card.updateComplete;
      const active = card.shadowRoot!.querySelector(".tab-btn.active")!;
      expect(active.textContent!.trim()).toBe("Updates (0)");
      expect(card.shadowRoot!.textContent).toContain("No container updates available");
      card.shadowRoot!.querySelectorAll<HTMLButtonElement>(".tab-btn")[0]!.click();
      await card.updateComplete;
      expect(card.shadowRoot!.textContent).not.toContain(
        "No container updates available"
      );
      expect(
        card.shadowRoot!.querySelectorAll(".container-tile, .list-row")
      ).toHaveLength(1);
    }
  );
});

describe("empty Docker inventory and status filters", () => {
  afterEach(() => document.body.replaceChildren());
  for (const view_mode of ["grid", "list"] as const) {
    it.each([
      {
        filter: "all",
        state: null,
        message:
          "No Docker containers found. Docker monitoring can be off in the integration options.",
      },
      { filter: "running", state: "off", message: "No running containers" },
      { filter: "stopped", state: "on", message: "No stopped containers" },
    ] as const)(
      `renders $message in ${view_mode} mode`,
      async ({ filter, state, message }) => {
        const card = new UnraidDockerCard();
        card.setConfig({
          type: "custom:unraid-docker-card",
          view_mode,
          default_filter: filter,
        });
        const hass = createMockHass();
        if (state === null) delete hass.states["switch.cube_docker_container_plex"];
        else hass.states["switch.cube_docker_container_plex"]!.state = state;
        card.hass = hass;
        document.body.appendChild(card);
        await card.updateComplete;
        expect(card.shadowRoot!.textContent).toContain(message);
      }
    );
  }
});

describe("dashboard accessibility and action safeguards", () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  function snapshotHass(): HomeAssistant {
    const hass = createMockHass();
    const snapshot = structuredClone(workloadSnapshot);
    return {
      ...hass,
      states: { ...hass.states, ...snapshot.states },
      entities: snapshot.entities,
    };
  }

  it("renders the shared 20-container snapshot and counted accessible filters", async () => {
    const card = new UnraidDockerCard();
    card.setConfig({ type: "custom:unraid-docker-card" });
    card.hass = snapshotHass();
    document.body.append(card);
    await card.updateComplete;
    expect(card.shadowRoot!.querySelectorAll(".container-tile")).toHaveLength(20);
    const group = card.shadowRoot!.querySelector('[role="group"]')!;
    expect(
      [...group.querySelectorAll("button")].map((b) => [
        b.textContent!.trim(),
        b.getAttribute("aria-pressed"),
      ])
    ).toEqual([
      ["All (20)", "true"],
      ["Running (12)", "false"],
      ["Paused (0)", "false"],
      ["Stopped (8)", "false"],
      ["Updates (1)", "false"],
    ]);
    expect(
      [...group.querySelectorAll("button")].map((b) => ({
        name: b.textContent!.trim(),
        pressed: b.getAttribute("aria-pressed"),
      }))
    ).toMatchSnapshot();
  });

  for (const spec of [
    {
      Card: UnraidDockerCard,
      type: "custom:unraid-docker-card",
      entity: "switch.cube_docker_container_plex",
      label: "plex",
    },
    {
      Card: UnraidVmCard,
      type: "custom:unraid-vm-card",
      entity: "switch.cube_virtual_machine_ha",
      label: "Home Assistant",
    },
  ]) {
    it.each([true, false])(
      `preserves stop confirmation acceptance=%s for ${spec.type}`,
      async (accept) => {
        const confirm = vi.spyOn(window, "confirm").mockReturnValue(accept);
        const hass = snapshotHass();
        const card = new spec.Card();
        card.setConfig({ type: spec.type, view_mode: "list" });
        card.hass = hass;
        document.body.append(card);
        await card.updateComplete;
        card
          .shadowRoot!.querySelector<HTMLButtonElement>(
            `button[aria-label="Stop ${spec.label}"]`
          )!
          .click();
        await Promise.resolve();
        expect(confirm).toHaveBeenCalledOnce();
        expect(hass.callService).toHaveBeenCalledTimes(accept ? 1 : 0);
        if (accept)
          expect(hass.callService).toHaveBeenCalledWith("switch", "turn_off", {
            entity_id: spec.entity,
          });
      }
    );
    it(`starts without confirmation and disables unknown workloads in ${spec.type}`, async () => {
      const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
      const hass = snapshotHass();
      hass.states[spec.entity]!.state = "off";
      const card = new spec.Card();
      card.setConfig({ type: spec.type, view_mode: "list" });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;
      card
        .shadowRoot!.querySelector<HTMLButtonElement>(
          `button[aria-label="Start ${spec.label}"]`
        )!
        .click();
      expect(confirm).not.toHaveBeenCalled();
      expect(hass.callService).toHaveBeenCalledWith("switch", "turn_on", {
        entity_id: spec.entity,
      });
      vi.mocked(hass.callService).mockClear();
      hass.states[spec.entity]!.state = "unknown";
      card.hass = { ...hass };
      await card.updateComplete;
      const control = card.shadowRoot!.querySelector<HTMLButtonElement>(
        `button[aria-label="Start ${spec.label}"]`
      )!;
      expect(control.disabled).toBe(true);
      control.click();
      expect(hass.callService).not.toHaveBeenCalled();
    });
  }

  it("confirms Restart and Reboot and runs Check Updates without confirmation", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    const hass = snapshotHass();
    for (const [Card, type, selectors] of [
      [
        UnraidDockerCard,
        "custom:unraid-docker-card",
        ['button[aria-label="Restart plex"]', 'button[title="Check for updates"]'],
      ],
      [
        UnraidVmCard,
        "custom:unraid-vm-card",
        ['button[aria-label="Reboot Home Assistant"]'],
      ],
    ] as const) {
      const card = new Card();
      card.setConfig({ type, view_mode: "list" });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;
      for (const selector of selectors) {
        card.shadowRoot!.querySelector<HTMLButtonElement>(selector)!.click();
        await Promise.resolve();
      }
    }
    expect(hass.callService).toHaveBeenCalledTimes(3);
    expect(hass.callService).toHaveBeenCalledWith("button", "press", {
      entity_id: "button.cube_docker_container_restart_plex",
    });
    expect(hass.callService).toHaveBeenCalledWith("button", "press", {
      entity_id: "button.cube_vm_reboot_ha",
    });
    expect(hass.callService).toHaveBeenCalledWith("button", "press", {
      entity_id: "button.cube_check_container_updates",
    });
    expect(confirm).toHaveBeenCalledTimes(2);
  });

  it.each(["unknown", "unavailable", "NaN", "Infinity", "", " "])(
    "does not present invalid %s gauges as zero",
    async (state) => {
      const hass = createMockHass();
      hass.states["sensor.cube_cpu_usage"]!.state = state;
      const card = new UnraidServerCard();
      card.setConfig({ type: "custom:unraid-server-card" });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;
      expect(card.shadowRoot!.querySelector(".ring-content")!.textContent).toBe("—");
    }
  );
  it.each([
    ["0", "0%"],
    ["101", "100%"],
    ["-1", "0%"],
  ])("bounds finite gauge %s as %s", async (state, expected) => {
    const hass = createMockHass();
    hass.states["sensor.cube_cpu_usage"]!.state = state!;
    const card = new UnraidServerCard();
    card.setConfig({ type: "custom:unraid-server-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;
    expect(card.shadowRoot!.querySelector(".ring-content")!.textContent).toBe(expected);
  });

  it("uses HA localized entity formatting when available", async () => {
    const hass = createMockHass();
    hass.formatEntityName = () => "Localized workload";
    hass.formatEntityState = () => "État localisé";
    hass.states["switch.cube_docker_container_plex"]!.state = "unknown";
    delete hass.states["switch.cube_docker_container_plex"]!.attributes.friendly_name;
    delete hass.states["switch.cube_docker_container_plex"]!.attributes.container_name;
    const card = new UnraidDockerCard();
    card.setConfig({ type: "custom:unraid-docker-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;
    expect(card.shadowRoot!.textContent).toContain("Localized workload");
    expect(card.shadowRoot!.textContent).toContain("État localisé");
  });

  it("exposes unified editor fields and preserves hidden config keys", async () => {
    const editor = new (customElements.get(
      "unraid-dashboard-card-editor"
    )!)() as UnraidDockerCardEditor;
    editor.setConfig({
      type: "custom:unraid-dashboard-card",
      view_mode: "list",
      default_filter: "updates",
      vm_labels: { Backup: "Spare" },
    });
    document.body.append(editor);
    await editor.updateComplete;
    expect(haForm(editor).data!.view_mode).toBe("list");
    expect(haForm(editor).data!.default_filter).toBe("updates");
    expect(formFields(editor)).toEqual([
      "server",
      "title",
      "view_mode",
      "default_filter",
      "show_system_info",
      "show_icons",
      "read_only",
      "protected_containers",
      "protected_vms",
    ]);
    editor.setConfig({ ...editor._config!, type: "custom:unraid-server-card" });
    await editor.updateComplete;
    expect(formFields(editor)).not.toContain("view_mode");
    expect(editor._config!.vm_labels).toEqual({ Backup: "Spare" });
    expect(editor._config!.view_mode).toBe("list");
  });
});

// Remove presentation-only nodes on a clone; snapshot formatting is not HTML sanitization.
function snapshotMarkup(element: Element, hideIcons = false): string {
  const clone = element.cloneNode(true) as Element;
  const comments = document.createTreeWalker(clone, NodeFilter.SHOW_COMMENT);
  const nodes: Node[] = [];
  while (comments.nextNode()) nodes.push(comments.currentNode);
  for (const node of nodes) node.parentNode!.removeChild(node);
  if (hideIcons)
    for (const icon of clone.querySelectorAll("svg"))
      icon.replaceWith(document.createTextNode("[icon]"));
  return clone.outerHTML.replace(/\s+/g, " ").trim();
}

describe("accessible filter and tab markup", () => {
  afterEach(() => document.body.replaceChildren());
  it("keeps VM filter labels and pressed states together", async () => {
    const card = new UnraidVmCard();
    card.setConfig({ type: "custom:unraid-vm-card" });
    card.hass = mixedVmHass();
    document.body.append(card);
    await card.updateComplete;
    const group = card.shadowRoot!.querySelector('[role="group"]')!;
    expect(snapshotMarkup(group)).toMatchSnapshot();
  });
  it("links every dashboard tab to its panel with one selected tab", async () => {
    const card = new UnraidDashboardCard();
    card.setConfig({ type: "custom:unraid-dashboard-card" });
    card.hass = createMockHass();
    document.body.append(card);
    await card.updateComplete;
    const tabs = card.shadowRoot!.querySelector('[role="tablist"]')!;
    expect(snapshotMarkup(tabs, true)).toMatchSnapshot();
    expect(tabs.querySelectorAll('[aria-selected="true"]')).toHaveLength(1);
    for (const tab of tabs.querySelectorAll('[role="tab"]')) {
      const panel = card.shadowRoot!.getElementById(
        tab.getAttribute("aria-controls")!
      )!;
      expect(panel.getAttribute("aria-labelledby")).toBe(tab.id);
    }
  });
});

describe("missing array storage readings", () => {
  afterEach(() => document.body.replaceChildren());
  it.each(["unknown", "unavailable", ""])(
    "keeps %s out of the array ring and subtext",
    async (state) => {
      const card = new UnraidServerCard();
      const hass = createMockHass();
      hass.states["sensor.cube_array_usage"]!.state = state;
      hass.states["sensor.cube_array_usage"]!.attributes = {};
      card.setConfig({ type: "custom:unraid-server-card" });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;
      const ring = [...card.shadowRoot!.querySelectorAll(".ring-card")].find((el) =>
        el.textContent!.includes("Array Storage")
      )!;
      expect(ring.querySelector(".ring-content")!.textContent!.trim()).toBe("—");
      expect(ring.querySelector(".ring-subtext")!.textContent!.trim()).toBe("No data");
    }
  );
});

describe("system health status", () => {
  afterEach(() => document.body.replaceChildren());
  it.each([
    ["0", "Normal • Healthy"],
    ["3", "3 Active Alerts"],
    ["unknown", "Unknown"],
    ["unavailable", "Unavailable"],
    ["", "No data"],
    ["-1", "No data"],
    ["NaN", "No data"],
    ["Infinity", "No data"],
  ])("renders %s without inventing healthy telemetry", async (state, expected) => {
    const card = new UnraidServerCard();
    const hass = createMockHass();
    hass.states["sensor.cube_notifications_unread_alert"] = {
      entity_id: "sensor.cube_notifications_unread_alert",
      state: state!,
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    card.setConfig({ type: "custom:unraid-server-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;
    const row = [...card.shadowRoot!.querySelectorAll(".detail-item")].find((el) =>
      el.textContent!.includes("System Health")
    )!;
    expect(row.querySelector(".detail-val")!.textContent!.trim()).toBe(expected);
    expect(row.querySelector(".detail-val")!.getAttribute("style")).toBeNull();
  });

  it("derives System Health from ServerHealthSummary when unread alert sensor is disabled (#518)", async () => {
    const card = new UnraidServerCard();
    const hass = createMockHass();
    hass.states["sensor.cube_active_notifications"] = {
      entity_id: "sensor.cube_active_notifications",
      state: "32",
      attributes: { friendly_name: "Cube Active notifications" },
      last_changed: "",
      last_updated: "",
    };
    card.setConfig({ type: "custom:unraid-server-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    const row = [...card.shadowRoot!.querySelectorAll<HTMLButtonElement>(".detail-item")].find(
      (el) => el.textContent!.includes("System Health")
    )!;
    expect(row.querySelector(".detail-val")!.textContent!.trim()).toBe(
      "Normal • Healthy"
    );
    expect(row.disabled).toBe(false);

    const opened: string[] = [];
    card.addEventListener("hass-more-info", (ev) => {
      opened.push((ev as CustomEvent<{ entityId: string }>).detail.entityId);
    });
    row.click();
    expect(opened).toEqual(["sensor.cube_active_notifications"]);
  });

  it("falls back to first health check entity when active_notifications and unread alerts are both absent (#518)", async () => {
    const card = new UnraidServerCard();
    const hass = createMockHass();
    card.setConfig({ type: "custom:unraid-server-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    const row = [...card.shadowRoot!.querySelectorAll<HTMLButtonElement>(".detail-item")].find(
      (el) => el.textContent!.includes("System Health")
    )!;
    expect(row.querySelector(".detail-val")!.textContent!.trim()).toBe(
      "Normal • Healthy"
    );
    expect(row.disabled).toBe(false);

    const opened: string[] = [];
    card.addEventListener("hass-more-info", (ev) => {
      opened.push((ev as CustomEvent<{ entityId: string }>).detail.entityId);
    });
    row.click();
    expect(opened).toEqual(["sensor.cube_array_state"]);
  });

  it("shows degraded summary and opens the highest-severity entity when health checks fail (#518)", async () => {
    const card = new UnraidServerCard();
    const hass = createMockHass();
    hass.states["binary_sensor.cube_parity_valid"] = {
      entity_id: "binary_sensor.cube_parity_valid",
      state: "on",
      attributes: { friendly_name: "Cube Parity valid" },
      last_changed: "",
      last_updated: "",
    };
    card.setConfig({ type: "custom:unraid-server-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    const row = [...card.shadowRoot!.querySelectorAll<HTMLButtonElement>(".detail-item")].find(
      (el) => el.textContent!.includes("System Health")
    )!;
    expect(row.querySelector(".detail-val")!.textContent!.trim()).toBe("1 error");
    expect(row.disabled).toBe(false);

    const opened: string[] = [];
    card.addEventListener("hass-more-info", (ev) => {
      opened.push((ev as CustomEvent<{ entityId: string }>).detail.entityId);
    });
    row.click();
    expect(opened).toEqual(["binary_sensor.cube_parity_valid"]);

    // Also applies when unread alert notifications is enabled at "0" while another check is degraded
    hass.states["sensor.cube_notifications_unread_alert"] = {
      entity_id: "sensor.cube_notifications_unread_alert",
      state: "0",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    card.hass = { ...hass };
    await card.updateComplete;
    expect(row.querySelector(".detail-val")!.textContent!.trim()).toBe("1 error");
    row.click();
    expect(opened).toEqual([
      "binary_sensor.cube_parity_valid",
      "binary_sensor.cube_parity_valid",
    ]);
  });

  it("shows No data and disables System Health when no alerts or health checks exist (#518)", async () => {
    const card = new UnraidServerCard();
    const hass = createMockHass();
    hass.states = {};
    card.setConfig({ type: "custom:unraid-server-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    const row = [...card.shadowRoot!.querySelectorAll<HTMLButtonElement>(".detail-item")].find(
      (el) => el.textContent!.includes("System Health")
    )!;
    expect(row.querySelector(".detail-val")!.textContent!.trim()).toBe("No data");
    expect(row.disabled).toBe(true);
  });
});

function storageFixture(registry = true): HomeAssistant {
  const snapshot = structuredClone(storageSnapshot);
  return {
    ...createMockHass(),
    states: snapshot.states,
    entities: registry ? snapshot.entities : {},
  };
}

async function renderMetricCard(
  Card: typeof UnraidServerCard | typeof UnraidStorageCard,
  hass: HomeAssistant
) {
  const card = new Card();
  card.setConfig({
    type:
      Card === UnraidServerCard
        ? "custom:unraid-server-card"
        : "custom:unraid-storage-card",
  });
  card.hass = hass;
  document.body.append(card);
  await card.updateComplete;
  return card;
}

function metricSubtitle(
  card: UnraidServerCard | UnraidStorageCard,
  label: string
): string {
  const ring = [...card.shadowRoot!.querySelectorAll(".ring-card")].find((el) =>
    el.textContent!.includes(label)
  )!;
  return ring.querySelector(".ring-subtext")!.textContent!.trim();
}

describe("native RAM and current array labels", () => {
  afterEach(() => document.body.replaceChildren());
  it.each([
    ["8", "GiB", "8 GiB used"],
    ["0", "GiB", "0 GiB used"],
    ["8", undefined, "8 used"],
    ["unknown", "GiB", "25% used"],
    ["unavailable", "GiB", "25% used"],
    ["", "GiB", "25% used"],
    ["NaN", "GiB", "25% used"],
    ["Infinity", "GiB", "25% used"],
    ["-1", "GiB", "25% used"],
  ])("uses native RAM %s %s as %s", async (state, unit, expected) => {
    const hass = storageFixture();
    hass.states["sensor.cube_ram_used"]!.state = state!;
    hass.states["sensor.cube_ram_used"]!.attributes.unit_of_measurement = unit;
    const card = await renderMetricCard(UnraidServerCard, hass);
    expect(metricSubtitle(card, "Memory")).toBe(expected);
    expect(metricSubtitle(card, "Memory")).not.toContain("30 GB");
  });
  it("uses HA localized measurement text without duplicating its unit", async () => {
    const hass = storageFixture();
    hass.formatEntityState = vi.fn(() => "8,0 Gio");
    const card = await renderMetricCard(UnraidServerCard, hass);
    expect(metricSubtitle(card, "Memory")).toBe("8,0 Gio used");
  });
  it("falls back to percentage when the RAM-used entity is absent", async () => {
    const hass = storageFixture();
    delete hass.states["sensor.cube_ram_used"];
    const card = await renderMetricCard(UnraidServerCard, hass);
    expect(metricSubtitle(card, "Memory")).toBe("25% used");
  });
  it.each([
    { used: "10 TB", total: "40 TB", free: "30 TB" },
    { capacity_used: "10 TB", capacity_total: "40 TB", capacity_free: "30 TB" },
    {
      used: "",
      total: "unknown",
      free: null,
      capacity_used: "10 TB",
      capacity_total: "40 TB",
      capacity_free: "30 TB",
    },
  ])("displays capacity using current or legacy attributes", async (attributes) => {
    const hass = storageFixture();
    hass.states["sensor.cube_array_usage_2"]!.attributes = attributes;
    const server = await renderMetricCard(UnraidServerCard, hass);
    expect(metricSubtitle(server, "Array Storage")).toBe("10 TB / 40 TB");
    const storage = await renderMetricCard(UnraidStorageCard, hass);
    expect(
      storage.shadowRoot!.querySelector(".header-subtitle")!.textContent!.trim()
    ).toBe("10 TB used of 40 TB (30 TB Free)");
  });
  it("preserves numeric zero capacities over legacy aliases", async () => {
    const hass = storageFixture();
    hass.states["sensor.cube_array_usage_2"]!.attributes = {
      used: 0,
      total: 0,
      free: 0,
      capacity_used: "wrong",
    };
    const server = await renderMetricCard(UnraidServerCard, hass);
    expect(metricSubtitle(server, "Array Storage")).toBe("0 / 0");
    const storage = await renderMetricCard(UnraidStorageCard, hass);
    expect(
      storage.shadowRoot!.querySelector(".header-subtitle")!.textContent
    ).toContain("0 used of 0 (0 Free)");
  });
  it.each(["unknown", "unavailable", "", " "])(
    "shows absent %s array readings without a fake zero",
    async (state) => {
      const hass = storageFixture();
      hass.states["sensor.cube_array_usage_2"]!.state = state;
      hass.states["sensor.cube_array_usage_2"]!.attributes = {};
      const card = await renderMetricCard(UnraidStorageCard, hass);
      expect(
        card.shadowRoot!.querySelector(".progress-fill")!.getAttribute("style")
      ).toContain("width: 0%");
      expect(card.shadowRoot!.textContent).toContain("—");
      expect(card.shadowRoot!.textContent).not.toContain("0% used");
    }
  );
});

for (const registry of [true, false])
  describe(`disk association with ${registry ? "registry" : "fallback"} discovery`, () => {
    afterEach(() => document.body.replaceChildren());
    it("joins collision-suffixed usage, health, zero temperature and spin into one row per device", async () => {
      const card = await renderMetricCard(UnraidStorageCard, storageFixture(registry));
      const rows = [...card.shadowRoot!.querySelectorAll(".item-list .list-row")];
      expect(rows).toHaveLength(6);
      const disk = rows.find((el) => el.textContent!.includes("Disk 1"))!;
      expect(disk.textContent).toContain("10%");
      expect(disk.textContent).toContain("0°C");
      expect(disk.textContent).toContain("Healthy");
      expect(disk.querySelector("button")!.getAttribute("aria-label")).toBe(
        "Spin down Disk 1"
      );
      expect(rows.some((el) => el.textContent!.includes("Cache (POOL_2)"))).toBe(true);
      expect(rows.filter((el) => /Parity 2/.test(el.textContent!))).toHaveLength(1);
      expect(rows.filter((el) => /Parity/.test(el.textContent!))).toHaveLength(2);
      expect(rows.filter((el) => /Flash/.test(el.textContent!))).toHaveLength(1);
      expect(rows.every((el) => !el.textContent!.includes("usage 2"))).toBe(true);
    });
    it("replaces an earlier unknown duplicate with its usable reading", async () => {
      const hass = storageFixture(registry);
      const stale = "sensor.cube_disk_disk1_usage";
      const fresh = "sensor.cube_disk_disk1_usage_2";
      hass.states = { [stale]: hass.states[stale]!, ...hass.states };
      if (registry)
        hass.entities = { [stale]: hass.entities![stale]!, ...hass.entities };
      expect(Object.keys(hass.states).indexOf(stale)).toBeLessThan(
        Object.keys(hass.states).indexOf(fresh)
      );
      const card = await renderMetricCard(UnraidStorageCard, hass);
      const rows = [...card.shadowRoot!.querySelectorAll(".item-list .list-row")];
      expect(rows).toHaveLength(6);
      expect(
        rows.find((row) => row.textContent!.includes("Disk 1"))!.textContent
      ).toContain("10%");
    });
    it.each(["health-only", "unknown usage-only"])(
      "keeps %s disks visibly unavailable rather than zero",
      async (kind) => {
        const hass = storageFixture(registry);
        const entity_id =
          kind === "health-only"
            ? "binary_sensor.cube_disk_disk3_health"
            : "sensor.cube_disk_disk3_usage_2";
        hass.states[entity_id] = {
          entity_id,
          state: kind === "health-only" ? "off" : "unknown",
          attributes: {
            friendly_name: `Cube Disk disk3 ${kind === "health-only" ? "health" : "usage"}`,
            device: "sdz",
            status: "DISK_OK",
          },
          last_changed: "",
          last_updated: "",
        };
        if (registry)
          hass.entities![entity_id] = {
            entity_id,
            device_id: "dev_1",
            platform: "unraid",
            translation_key: kind === "health-only" ? "disk_health" : "disk_usage",
          };
        const card = await renderMetricCard(UnraidStorageCard, hass);
        const rows = [...card.shadowRoot!.querySelectorAll(".item-list .list-row")];
        expect(rows).toHaveLength(7);
        const disk = rows.find((row) => row.textContent!.includes("Disk 3"))!;
        expect(disk.textContent).toContain("—");
        expect(disk.textContent).not.toContain("0%");
        expect(disk.querySelector(".progress-fill")!.getAttribute("style")).toContain(
          "width: 0%"
        );
      }
    );
    it("joins renamed metric IDs by their unambiguous device attribute", async () => {
      const hass = storageFixture(registry);
      const old = "binary_sensor.cube_disk_disk1_health";
      const next = "binary_sensor.cube_disk_renamed_health_2";
      hass.states[next] = { ...hass.states[old]!, entity_id: next };
      delete hass.states[old];
      if (registry) {
        hass.entities![next] = { ...hass.entities![old]!, entity_id: next };
        delete hass.entities![old];
      }
      const card = await renderMetricCard(UnraidStorageCard, hass);
      expect(card.shadowRoot!.querySelectorAll(".item-list .list-row")).toHaveLength(6);
    });
    it("keeps distinct devices even when collision suffixes hide the same resource token", async () => {
      const hass = storageFixture(registry);
      const id = "sensor.cube_disk_disk1_usage";
      hass.states[id]!.state = "25";
      hass.states[id]!.attributes.device = "sdz";
      const card = await renderMetricCard(UnraidStorageCard, hass);
      const rows = [...card.shadowRoot!.querySelectorAll(".item-list .list-row")];
      expect(rows).toHaveLength(7);
      const disks = rows.filter((row) => row.textContent!.includes("Disk 1"));
      expect(disks).toHaveLength(2);
      expect(disks.some((row) => row.textContent!.includes("25%"))).toBe(true);
      expect(disks.some((row) => row.textContent!.includes("10%"))).toBe(true);
    });
    if (registry)
      it("keeps errors associated through a uniquely renamed health token", async () => {
        const hass = storageFixture(registry);
        const old = "binary_sensor.cube_disk_disk1_health";
        const next = "binary_sensor.cube_disk_renamed_health_2";
        hass.states[next] = { ...hass.states[old]!, entity_id: next };
        delete hass.states[old];
        const error = "sensor.cube_disk_renamed_errors";
        hass.states[error] = {
          entity_id: error,
          state: "12",
          attributes: {},
          last_changed: "",
          last_updated: "",
        };
        if (registry) {
          hass.entities![next] = { ...hass.entities![old]!, entity_id: next };
          delete hass.entities![old];
          hass.entities![error] = {
            entity_id: error,
            device_id: "dev_1",
            platform: "unraid",
            translation_key: "disk_error_count",
          };
        }
        const card = await renderMetricCard(UnraidStorageCard, hass);
        const rows = [...card.shadowRoot!.querySelectorAll(".item-list .list-row")];
        expect(rows).toHaveLength(6);
        const disk = rows.find((row) => row.textContent!.includes("Disk 1"))!;
        expect(disk.textContent).toContain("12");
        expect(disk.textContent).not.toContain("Healthy");
      });
    it("uses tokens for a shared or blank device rather than merging different disks", async () => {
      const hass = storageFixture(registry);
      for (const [id, entity] of Object.entries(hass.states))
        if (id.includes("_disk1_") || id.includes("_disk2_"))
          entity.attributes.device = " shared ";
      const card = await renderMetricCard(UnraidStorageCard, hass);
      const rows = [...card.shadowRoot!.querySelectorAll(".item-list .list-row")];
      expect(rows).toHaveLength(6);
      expect(rows.filter((el) => el.textContent!.includes("Disk 1"))).toHaveLength(1);
      expect(rows.filter((el) => el.textContent!.includes("Disk 2"))).toHaveLength(1);
    });
  });

describe("network ownership and displayed rate units", () => {
  afterEach(() => document.body.replaceChildren());
  async function renderNetwork(hass: HomeAssistant) {
    const card = new UnraidNetworkCard();
    card.setConfig({ type: "custom:unraid-network-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;
    return card;
  }
  function addInterface(
    hass: HomeAssistant,
    name: string,
    ownership?: { platform?: string; device_id?: string | null }
  ) {
    for (const direction of ["rx", "tx"]) {
      const entity_id = `sensor.cube_network_${name}_${direction}`;
      hass.states[entity_id] = {
        entity_id,
        state: "999",
        attributes: { unit_of_measurement: "B/s" },
        last_changed: "",
        last_updated: "",
      };
      if (ownership) hass.entities![entity_id] = { entity_id, ...ownership };
    }
  }
  it("rejects foreign integration and server ownership while preserving legacy entries", async () => {
    const hass = createMockHass();
    addInterface(hass, "aaa_foreign", {
      platform: "unraid_management_agent",
      device_id: "dev_1",
    });
    addInterface(hass, "aab_other_server", { platform: "unraid", device_id: "other" });
    addInterface(hass, "legacy_missing");
    addInterface(hass, "legacy_platform", { device_id: "dev_1" });
    addInterface(hass, "legacy_device", { platform: "unraid", device_id: null });
    addInterface(hass, "owned", { platform: "unraid", device_id: "dev_1" });
    const card = await renderNetwork(hass);
    const names = [...card.shadowRoot!.querySelectorAll(".network-row")].map((row) =>
      row.getAttribute("title")
    );
    expect(names).toHaveLength(5);
    expect(names.join()).not.toContain("FOREIGN");
    expect(names.join()).not.toContain("OTHER_SERVER");
    for (const name of ["OWNED", "LEGACY_MISSING", "LEGACY_PLATFORM", "LEGACY_DEVICE"])
      expect(names.join()).toContain(name);
    const server = await renderMetricCard(UnraidServerCard, hass);
    expect(server.shadowRoot!.textContent).toContain("↓ 12.40 MB/s • ↑ 5.80 MB/s");
  });
  it("hints that network monitoring can be off when no interfaces exist", async () => {
    const hass = createMockHass();
    for (const entity_id of Object.keys(hass.states))
      if (entity_id.includes("_network_")) delete hass.states[entity_id];
    const card = await renderNetwork(hass);
    expect(card.shadowRoot!.querySelectorAll(".network-row")).toHaveLength(0);
    expect(card.shadowRoot!.textContent).toContain(
      "No network interfaces found. Network monitoring can be off in the integration options."
    );
  });
  it("applies platform filtering without a selected server device", async () => {
    const hass = createMockHass();
    hass.devices = {};
    addInterface(hass, "foreign", { platform: "other" });
    addInterface(hass, "owned", { platform: "unraid", device_id: "other" });
    const card = await renderNetwork(hass);
    expect(
      card.shadowRoot!.querySelector('[title="Show details for FOREIGN"]')
    ).toBeNull();
    expect(
      card.shadowRoot!.querySelector('[title="Show details for OWNED"]')
    ).not.toBeNull();
  });
  it.each([
    ["25000", "B/s", "25.00 kB/s"],
    ["25", "kB/s", "25.00 kB/s"],
    ["2048", "KiB/s", "2.00 MiB/s"],
    ["2.5", "MB/s", "2.50 MB/s"],
    ["2.5", "MiB/s", "2.50 MiB/s"],
    ["12.4", undefined, "12.40 MB/s"],
    ["0.05", undefined, "50.0 kB/s"],
    ["0", "B/s", "0.00 B/s"],
    ["-5", "B/s", "0.00 B/s"],
    ["12", "Mbit/s", "12 Mbit/s"],
  ])("formats %s %s as %s in both cards", async (state, unit, expected) => {
    const hass = createMockHass();
    for (const direction of ["rx", "tx"]) {
      const entity = hass.states[`sensor.cube_network_eth0_${direction}_throughput`]!;
      entity.state = state!;
      entity.attributes.unit_of_measurement = unit;
    }
    const network = await renderNetwork(hass);
    expect(network.shadowRoot!.textContent).toContain(expected);
    expect(network.shadowRoot!.textContent).toContain("1 Connected");
    expect(network.shadowRoot!.textContent).toContain("1 Gbps");
    expect(
      network.shadowRoot!.querySelector(".network-row")!.getAttribute("title")
    ).toBe("Show details for ETH0");
    const server = await renderMetricCard(UnraidServerCard, hass);
    expect(server.shadowRoot!.textContent).toContain(`↓ ${expected} • ↑ ${expected}`);
  });
  it("uses HA localized traffic text unchanged in both cards", async () => {
    const hass = createMockHass();
    hass.formatEntityState = vi.fn((entity) =>
      entity.entity_id.includes("_throughput") ? "12,4 Mo/s" : entity.state
    );
    const network = await renderNetwork(hass);
    const server = await renderMetricCard(UnraidServerCard, hass);
    expect(network.shadowRoot!.textContent).toContain("12,4 Mo/s");
    expect(server.shadowRoot!.textContent).toContain("↓ 12,4 Mo/s • ↑ 12,4 Mo/s");
    expect(server.shadowRoot!.textContent).not.toContain("Mo/s MB/s");
  });
  it("clamps negative rates before applying HA formatting without mutating states", async () => {
    const hass = createMockHass();
    const entity = hass.states["sensor.cube_network_eth0_rx_throughput"]!;
    entity.state = "-1";
    hass.formatEntityState = (reading) => `${reading.state} octets/s`;
    const network = await renderNetwork(hass);
    const server = await renderMetricCard(UnraidServerCard, hass);
    expect(network.shadowRoot!.textContent).toContain("0 octets/s");
    expect(server.shadowRoot!.textContent).toContain("↓ 0 octets/s");
    expect(entity.state).toBe("-1");
  });
  it.each(["unknown", "unavailable", "", "NaN", "Infinity", undefined])(
    "preserves absent %s traffic placeholders and link state",
    async (state) => {
      const hass = createMockHass();
      const id = "sensor.cube_network_eth0_rx_throughput";
      if (state === undefined) delete hass.states[id];
      else hass.states[id]!.state = state;
      hass.formatEntityState = vi.fn((entity) => entity.state);
      const network = await renderNetwork(hass);
      const server = await renderMetricCard(UnraidServerCard, hass);
      expect(network.shadowRoot!.textContent).toContain("--");
      expect(network.shadowRoot!.textContent).toContain("1 Connected");
      expect(server.shadowRoot!.textContent).not.toContain("↓");
      expect(server.shadowRoot!.textContent).toContain("1 Gbps");
      expect(hass.formatEntityState).not.toHaveBeenCalledWith(
        expect.objectContaining({ entity_id: id })
      );
      delete hass.states["sensor.cube_network_eth0_speed"];
      server.hass = { ...hass };
      await server.updateComplete;
      expect(server.shadowRoot!.textContent).toContain("Active");
    }
  );
});

describe("storage name suffixes and fallback parity metadata", () => {
  afterEach(() => document.body.replaceChildren());
  it.each([
    ["disk1_usage_2", "disk1", "Disk 1"],
    ["cache_pool_2_temperature_3", "cachepool2", "Cache (POOL_2)"],
    ["parity2_health_3", "parity2", "Parity 2"],
  ])("removes only the metric collision suffix from %s", (name, token, expected) => {
    expect(formatDiskName(name, token)).toBe(expected);
  });
  it.each(["parity_status", "parity_valid"])(
    "rejects fallback parity rows explicitly registered as %s",
    async (translation_key) => {
      const hass = storageFixture(false);
      // No disk_health registry matches: discovery reaches fallback with metadata intact.
      const entity_id = "binary_sensor.cube_disk_phantom_health";
      hass.states[entity_id] = {
        entity_id,
        state: "off",
        attributes: { friendly_name: "Phantom", device: "sdz" },
        last_changed: "",
        last_updated: "",
      };
      hass.entities![entity_id] = {
        entity_id,
        device_id: "dev_1",
        platform: "unraid",
        translation_key,
      };
      const card = await renderMetricCard(UnraidStorageCard, hass);
      expect(card.shadowRoot!.querySelectorAll(".item-list .list-row")).toHaveLength(6);
      expect(card.shadowRoot!.textContent).not.toContain("Phantom");
    }
  );
  it("retains a parity-health fallback with physical disk attributes", async () => {
    const hass = storageFixture(false);
    delete hass.states["binary_sensor.cube_disk_parity_health_3"];
    const entity_id = "binary_sensor.cube_parity_health";
    hass.states[entity_id]!.attributes = {
      friendly_name: "Cube Disk parity health",
      filesystem: "xfs",
    };
    const card = await renderMetricCard(UnraidStorageCard, hass);
    const rows = [...card.shadowRoot!.querySelectorAll(".item-list .list-row")];
    expect(rows).toHaveLength(6);
    expect(rows.filter((row) => /Parity/.test(row.textContent!))).toHaveLength(2);
  });
});

describe("UnraidStorageCard disk health and thermal thresholds (#485)", () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  function diskRow(card: HTMLElement, name: string): Element {
    const row = [...card.shadowRoot!.querySelectorAll(".item-list .list-row")].find(
      (r) => r.textContent!.includes(name)
    );
    expect(row).toBeDefined();
    return row!;
  }

  function tempBadge(row: Element): HTMLElement {
    const badge = row.querySelector<HTMLElement>(
      '.row-right .badge[title^="Temperature:"], .row-right .badge[title="Disk is in standby"]'
    );
    expect(badge).not.toBeNull();
    return badge!;
  }

  function healthBadgeText(row: Element): string {
    const badges = [...row.querySelectorAll<HTMLElement>(".row-right .badge")];
    const health = badges.find((b) =>
      /\b(Healthy|Warning|Error)\b/.test(b.textContent ?? "")
    );
    expect(health).toBeDefined();
    return health!.textContent!.trim().replace(/\s+/g, " ");
  }

  it("renders a healthy SSD at 50°C as Healthy with normal temperature pill", async () => {
    const hass = storageFixture(true);
    hass.states["sensor.cube_disk_cache_pool_2_usage_2"]!.attributes = {
      ...hass.states["sensor.cube_disk_cache_pool_2_usage_2"]!.attributes,
      rotational: false,
      transport: "nvme",
      temperature_celsius: 50,
      spin_state: "active",
      warning_temp: 30,
      critical_temp: 40,
    };
    hass.states["sensor.cube_disk_cache_pool_2_temperature_2"]!.state = "50";
    hass.states["sensor.cube_disk_cache_pool_2_temperature_2"]!.attributes = {
      device: "nvme0n1",
      unit_of_measurement: "°C",
      rotational: false,
      transport: "nvme",
      warning_temp: 30,
      critical_temp: 40,
    };

    const card = await renderMetricCard(UnraidStorageCard, hass);
    const row = diskRow(card, "Cache (POOL_2)");
    expect(healthBadgeText(row)).toBe("Healthy");
    expect(tempBadge(row).textContent!.trim()).toBe("50°C");
    expect(tempBadge(row).getAttribute("style")).toContain("--unraid-online");
  });

  it.each([
    [60, "--unraid-online"],
    [61, "--unraid-warning"],
    [70, "--unraid-warning"],
    [71, "--unraid-error"],
  ])(
    "applies SSD/NVMe strict > thresholds at %i°C (%s) without degrading Health",
    async (tempC, expectedVar) => {
      const hass = storageFixture(true);
      hass.states["sensor.cube_disk_cache_pool_2_usage_2"]!.attributes = {
        ...hass.states["sensor.cube_disk_cache_pool_2_usage_2"]!.attributes,
        rotational: false,
        spin_state: "active",
      };
      hass.states["sensor.cube_disk_cache_pool_2_temperature_2"]!.state = String(tempC);

      const card = await renderMetricCard(UnraidStorageCard, hass);
      const row = diskRow(card, "Cache (POOL_2)");
      expect(healthBadgeText(row)).toBe("Healthy");
      expect(tempBadge(row).textContent!.trim()).toBe(`${tempC}°C`);
      expect(tempBadge(row).getAttribute("style")).toContain(expectedVar);
    }
  );

  it("classifies transport 'NVMe' as SSD even when rotational is absent", async () => {
    const hass = storageFixture(true);
    hass.states["sensor.cube_disk_cache_pool_2_usage_2"]!.attributes = {
      ...hass.states["sensor.cube_disk_cache_pool_2_usage_2"]!.attributes,
      transport: "NVMe",
      spin_state: "active",
    };
    hass.states["sensor.cube_disk_cache_pool_2_temperature_2"]!.state = "60";

    const card = await renderMetricCard(UnraidStorageCard, hass);
    const row = diskRow(card, "Cache (POOL_2)");
    expect(healthBadgeText(row)).toBe("Healthy");
    expect(tempBadge(row).getAttribute("style")).toContain("--unraid-online");
  });

  it.each([
    [45, "--unraid-online"],
    [46, "--unraid-warning"],
    [55, "--unraid-warning"],
    [56, "--unraid-error"],
  ])(
    "applies HDD strict > thresholds at %i°C (%s) without degrading Health",
    async (tempC, expectedVar) => {
      const hass = storageFixture(true);
      hass.states["sensor.cube_disk_disk1_usage_2"]!.attributes = {
        ...hass.states["sensor.cube_disk_disk1_usage_2"]!.attributes,
        rotational: true,
        transport: "ata",
        spin_state: "active",
      };
      hass.states["sensor.cube_disk_disk1_temp_2"]!.state = String(tempC);

      const card = await renderMetricCard(UnraidStorageCard, hass);
      const row = diskRow(card, "Disk 1");
      expect(healthBadgeText(row)).toBe("Healthy");
      expect(tempBadge(row).textContent!.trim()).toBe(`${tempC}°C`);
      expect(tempBadge(row).getAttribute("style")).toContain(expectedVar);
    }
  );

  it("falls back to HDD thresholds when rotational and transport are absent", async () => {
    const hass = storageFixture(true);
    hass.states["sensor.cube_disk_disk1_temp_2"]!.state = "46";

    const card = await renderMetricCard(UnraidStorageCard, hass);
    const row = diskRow(card, "Disk 1");
    expect(healthBadgeText(row)).toBe("Healthy");
    expect(tempBadge(row).getAttribute("style")).toContain("--unraid-warning");
  });

  it("merges rotational and transport from health-only disk entities", async () => {
    const hass = storageFixture(true);
    hass.states["binary_sensor.cube_disk_parity_health_3"]!.attributes = {
      ...hass.states["binary_sensor.cube_disk_parity_health_3"]!.attributes,
      spinning: true,
      temperature: 50,
      rotational: false,
      transport: "nvme",
    };

    const card = await renderMetricCard(UnraidStorageCard, hass);
    const row = diskRow(card, "Parity");
    expect(healthBadgeText(row)).toBe("Healthy");
    expect(tempBadge(row).textContent!.trim()).toBe("50°C");
    expect(tempBadge(row).getAttribute("style")).toContain("--unraid-online");
  });

  it.each([
    ["122", false, "--unraid-online"],
    ["142", false, "--unraid-warning"],
    ["160", false, "--unraid-error"],
    ["115", true, "--unraid-warning"],
  ])(
    "displays %s°F and normalizes to °C for thresholds (rotational=%s → %s)",
    async (tempF, rotational, expectedVar) => {
      const hass = storageFixture(true);
      hass.states["sensor.cube_disk_cache_pool_2_usage_2"]!.attributes = {
        ...hass.states["sensor.cube_disk_cache_pool_2_usage_2"]!.attributes,
        rotational,
        spin_state: "active",
      };
      hass.states["sensor.cube_disk_cache_pool_2_temperature_2"]!.state = tempF;
      hass.states["sensor.cube_disk_cache_pool_2_temperature_2"]!.attributes = {
        device: "nvme0n1",
        unit_of_measurement: "°F",
      };

      const card = await renderMetricCard(UnraidStorageCard, hass);
      const row = diskRow(card, "Cache (POOL_2)");
      expect(healthBadgeText(row)).toBe("Healthy");
      expect(tempBadge(row).textContent!.trim()).toBe(`${tempF}°F`);
      expect(tempBadge(row).getAttribute("style")).toContain(expectedVar);
    }
  );

  it("preserves Health badge Warning and Error rules for errors, health sensor, and disk status", async () => {
    const hass = storageFixture(true);
    // 1..9 errors -> Warning (N)
    hass.states["sensor.cube_disk_disk1_errors_2"]!.state = "3";
    // disk_health on -> Error
    hass.states["binary_sensor.cube_disk_disk2_health"]!.state = "on";
    // error status string -> Error
    hass.states["binary_sensor.cube_disk_cache_pool_2_health"]!.attributes = {
      ...hass.states["binary_sensor.cube_disk_cache_pool_2_health"]!.attributes,
      status: "DISK_DSBL",
    };

    const card = await renderMetricCard(UnraidStorageCard, hass);
    expect(healthBadgeText(diskRow(card, "Disk 1"))).toBe("Warning (3)");
    expect(healthBadgeText(diskRow(card, "Disk 2"))).toBe("Error");
    expect(healthBadgeText(diskRow(card, "Cache (POOL_2)"))).toBe("Error");

    // errors >= 10 -> Error (N)
    hass.states["sensor.cube_disk_disk1_errors_2"]!.state = "10";
    const card2 = await renderMetricCard(UnraidStorageCard, hass);
    expect(healthBadgeText(diskRow(card2, "Disk 1"))).toBe("Error (10)");
  });
});

function dockerPauseHass(): HomeAssistant {
  const hass = createMockHass();
  hass.states["switch.cube_docker_container_plex"]!.attributes.container_name = "Web";
  const state = (entity_id: string, value: string, attributes = {}) => ({ entity_id, state: value, attributes, last_changed: "", last_updated: "" });
  hass.states["switch.cube_docker_container_sleeping"] = state("switch.cube_docker_container_sleeping", "on", { status: "PAUSED", container_name: "Paused app" });
  hass.states["switch.cube_docker_container_backup"] = state("switch.cube_docker_container_backup", "off", { status: "EXITED", container_name: "Backup" });
  for (const [action, slug] of [["pause", "plex"], ["unpause", "sleeping"], ["restart", "sleeping"]]) {
    const id = `button.cube_docker_container_${action}_${slug}`;
    hass.states[id] = state(id, "unknown", { container_name: slug === "plex" ? "Web" : "Paused app" });
  }
  const id = "update.cube_docker_container_update_sleeping";
  hass.states[id] = state(id, "on");
  return hass;
}

async function renderDockerPause(mode: "grid" | "list", hass = dockerPauseHass(), filter: "all" | "paused" | "updates" = "all") {
  const card = new UnraidDockerCard();
  card.setConfig({ type: "custom:unraid-docker-card", view_mode: mode, default_filter: filter });
  card.hass = hass;
  document.body.append(card);
  await card.updateComplete;
  return card;
}

describe("Docker paused lifecycle and controls", () => {
  afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });
  it.each([
    ["on", "RUNNING", "Running"], ["off", "EXITED", "Stopped"],
    ["on", "PAUSED", "Paused"], ["off", "paused", "Paused"],
    ["unknown", "PAUSED", "Unknown"], ["unavailable", "PAUSED", "Unavailable"],
  ])("renders %s / %s as %s", async (state, status, expected) => {
    const hass = dockerPauseHass();
    hass.states["switch.cube_docker_container_sleeping"]!.state = state;
    hass.states["switch.cube_docker_container_sleeping"]!.attributes.status = status;
    const card = await renderDockerPause("list", hass);
    const row = [...card.shadowRoot!.querySelectorAll(".list-row")].find(row => row.textContent!.includes("Paused app"))!;
    expect(row.querySelector(".workload-status")!.textContent!.trim()).toBe(expected);
    if (["unknown", "unavailable"].includes(state)) {
      expect(row.querySelector<HTMLButtonElement>('[aria-label="Start Paused app"]')!.disabled).toBe(true);
      expect(row.querySelector('[aria-label="Resume Paused app"]')).toBeNull();
    }
  });
  it("counts paused separately, sorts correctly, and retains overlap with Updates", async () => {
    const card = await renderDockerPause("list");
    expect([...card.shadowRoot!.querySelectorAll(".tab-btn")].map(button => button.textContent!.trim())).toEqual(["All (3)", "Running (1)", "Paused (1)", "Stopped (1)", "Updates (1)"]);
    expect([...card.shadowRoot!.querySelectorAll(".workload-status")].map(el => el.textContent!.trim())).toEqual(["Running", "Paused", "Stopped"]);
    const filter = [...card.shadowRoot!.querySelectorAll<HTMLButtonElement>(".tab-btn")].find(button => button.textContent!.includes("Paused"))!;
    filter.click(); await card.updateComplete;
    expect(card.shadowRoot!.querySelectorAll(".list-row")).toHaveLength(1);
    expect(card.shadowRoot!.querySelector(".list-row")!.textContent).toContain("Paused app");
    card.setConfig({ ...card.config, default_filter: "updates" }); await card.updateComplete;
    expect(card.shadowRoot!.querySelectorAll(".list-row")).toHaveLength(1);
    expect(card.shadowRoot!.querySelector(".list-row")!.textContent).toContain("Paused app");
  });
  it("applies paused defaults and omits removed entities", async () => {
    const hass = dockerPauseHass();
    const card = await renderDockerPause("grid", hass, "paused");
    expect(card.shadowRoot!.querySelectorAll(".container-tile")).toHaveLength(1);
    expect(card.shadowRoot!.querySelector(".tab-btn.active")!.textContent).toContain("Paused (1)");
    delete hass.states["switch.cube_docker_container_sleeping"];
    card.hass = { ...hass }; await card.updateComplete;
    expect(card.shadowRoot!.querySelectorAll(".container-tile")).toHaveLength(0);
    expect(card.shadowRoot!.textContent).toContain("No paused containers");
  });
  it.each(["grid", "list"] as const)("confirms Pause and awaits the exact mocked action in %s", async mode => {
    const hass = dockerPauseHass();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const card = await renderDockerPause(mode, hass);
    const button = card.shadowRoot!.querySelector<HTMLButtonElement>('[aria-label="Pause Web"]')!;
    expect(button.disabled).toBe(false); // HA button unknown means never pressed.
    button.click();
    expect(confirm).toHaveBeenCalledWith('Are you sure you want to pause container "Web"?');
    expect(hass.callService).not.toHaveBeenCalled();
    confirm.mockReturnValue(true); button.click(); await card.updateComplete;
    expect(hass.callService).toHaveBeenCalledExactlyOnceWith("button", "press", { entity_id: "button.cube_docker_container_pause_plex" });
    expect(card.shadowRoot!.textContent).toContain("Running");
  });
  it.each(["grid", "list"] as const)("resumes without confirmation and offers only Stop for paused items in %s", async mode => {
    const hass = dockerPauseHass();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    const card = await renderDockerPause(mode, hass);
    card.shadowRoot!.querySelector<HTMLButtonElement>('[aria-label="Resume Paused app"]')!.click();
    await card.updateComplete;
    expect(confirm).not.toHaveBeenCalled();
    expect(hass.callService).toHaveBeenCalledExactlyOnceWith("button", "press", { entity_id: "button.cube_docker_container_unpause_sleeping" });
    expect(card.shadowRoot!.querySelector('[aria-label="Start Paused app"]')).toBeNull();
    expect(card.shadowRoot!.querySelector<HTMLButtonElement>('[aria-label="Restart Paused app"]')!.disabled).toBe(true);
    card.shadowRoot!.querySelector<HTMLButtonElement>('[aria-label="Stop Paused app"]')!.click();
    await Promise.resolve();
    expect(confirm).toHaveBeenCalledWith('Are you sure you want to stop container "Paused app"?');
    expect(hass.callService).toHaveBeenLastCalledWith("switch", "turn_off", { entity_id: "switch.cube_docker_container_sleeping" });
  });
  it.each(["pause", "unpause"] as const)("disables unavailable %s buttons and hides absent ones", async action => {
    const hass = dockerPauseHass();
    const id = `button.cube_docker_container_${action}_${action === "pause" ? "plex" : "sleeping"}`;
    hass.states[id]!.state = "unavailable";
    const card = await renderDockerPause("list", hass);
    const label = action === "pause" ? "Pause Web" : "Resume Paused app";
    const button = card.shadowRoot!.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;
    expect(button.disabled).toBe(true); button.click(); expect(hass.callService).not.toHaveBeenCalled();
    delete hass.states[id]; card.hass = { ...hass }; await card.updateComplete;
    expect(card.shadowRoot!.querySelector(`[aria-label="${label}"]`)).toBeNull();
  });
  it.each(["button.cube_container_unpause_sleeping", "button.cube_unpause_container_sleeping", "button.cube_docker_container_unpause_sleeping", "button.completely_renamed_control"])("associates %s with its container", async id => {
    const hass = dockerPauseHass();
    const old = "button.cube_docker_container_unpause_sleeping";
    const entity = { ...hass.states[old]!, entity_id: id };
    delete hass.states[old]; hass.states[id] = entity;
    hass.entities![id] = { entity_id: id, device_id: "dev_1", platform: "unraid", translation_key: "docker_container_unpause" };
    const card = await renderDockerPause("list", hass);
    card.shadowRoot!.querySelector<HTMLButtonElement>('[aria-label="Resume Paused app"]')!.click();
    expect(hass.callService).toHaveBeenCalledWith("button", "press", { entity_id: id });
  });
  it.each([UnraidDockerCardEditor, customElements.get("unraid-dashboard-card-editor")!])("offers paused filters in Docker-capable editors", async Editor => {
    const editor = new Editor() as UnraidDockerCardEditor;
    editor.setConfig({ type: Editor === UnraidDockerCardEditor ? "custom:unraid-docker-card" : "custom:unraid-dashboard-card", default_filter: "paused" });
    document.body.append(editor); await editor.updateComplete;
    expect(haForm(editor).data!.default_filter).toBe("paused");
    expect(selectOptions(editor, "default_filter")).toContain("paused");
  });
});

it.each(["docker_container_pause", "pause_container"])("keeps pause-prefixed container names distinct with %s buttons", async prefix => {
  const hass = dockerPauseHass();
  for (const id of Object.keys(hass.states)) if (id.startsWith("switch.") || id.startsWith("button.")) delete hass.states[id];
  hass.entities = {};
  for (const name of ["media", "pause_media", "pause_container_media"]) {
    const sw = `switch.cube_docker_container_${name}`;
    hass.states[sw] = { entity_id: sw, state: "on", attributes: { container_name: name, status: "RUNNING" }, last_changed: "", last_updated: "" };
    const button = `button.cube_${prefix}_${name}`;
    hass.states[button] = { entity_id: button, state: "unknown", attributes: { container_name: name }, last_changed: "", last_updated: "" };
    hass.entities[button] = { entity_id: button, device_id: "dev_1", platform: "unraid", translation_key: "docker_container_pause" };
  }
  vi.spyOn(window, "confirm").mockReturnValue(true);
  const card = await renderDockerPause("list", hass);
  card.shadowRoot!.querySelector<HTMLButtonElement>('[aria-label="Pause pause_media"]')!.click();
  await card.updateComplete;
  expect(hass.callService).toHaveBeenCalledWith("button", "press", { entity_id: `button.cube_${prefix}_pause_media` });
  card.shadowRoot!.querySelector<HTMLButtonElement>('[aria-label="Pause pause_container_media"]')!.click();
  await card.updateComplete;
  expect(hass.callService).toHaveBeenLastCalledWith("button", "press", { entity_id: `button.cube_${prefix}_pause_container_media` });
  card.remove();
  vi.restoreAllMocks();
});

describe("card form editor", () => {
  afterEach(() => document.body.replaceChildren());

  async function openEditor(config: Record<string, unknown>) {
    const editor = new UnraidDockerCardEditor();
    editor.setConfig({ type: "custom:unraid-dashboard-card", ...config });
    document.body.append(editor);
    await editor.updateComplete;
    const saved: Record<string, unknown>[] = [];
    editor.addEventListener("config-changed", (event) =>
      saved.push((event as CustomEvent).detail.config)
    );
    return { editor, saved };
  }

  it("shows the card's defaults without writing them to the config", async () => {
    const { editor, saved } = await openEditor({ container_labels: { a: "A" } });
    expect(haForm(editor).data).toMatchObject({
      view_mode: "grid",
      default_filter: "all",
      show_system_info: true,
    });
    editForm(editor, { title: "Rack" });
    expect(saved.at(-1)).toEqual({
      type: "custom:unraid-dashboard-card",
      container_labels: { a: "A" },
      title: "Rack",
    });
  });

  it("stores a changed default and removes a cleared field", async () => {
    const { editor, saved } = await openEditor({
      title: "Rack",
      server: "0123456789abcdef0123456789abcdef",
    });
    editForm(editor, { show_system_info: false, title: "", server: undefined });
    expect(saved.at(-1)).toEqual({
      type: "custom:unraid-dashboard-card",
      show_system_info: false,
    });
  });

  it("labels fields and explains the optional ones", async () => {
    const { editor } = await openEditor({});
    const form = haForm(editor);
    expect(form.computeLabel!({ name: "show_system_info" })).toBe("Show system details");
    expect(form.computeLabel!({ name: "other" })).toBe("other");
    expect(form.computeHelper!({ name: "title" })).toContain("default title");
    expect(form.computeHelper!({ name: "view_mode" })).toBeUndefined();
  });

  it.each([
    [{ server: "Cube" }, "server"],
    [{ server: 7 }, "server"],
    [{ title: 3 }, "title"],
    [{ view_mode: "cards" }, "view_mode"],
    [{ show_system_info: "yes" }, "show_system_info"],
  ])("sends %j to the YAML editor", (config, message) => {
    const editor = new UnraidDockerCardEditor();
    expect(() =>
      editor.setConfig({ type: "custom:unraid-dashboard-card", ...config } as never)
    ).toThrow(message);
  });

  it("accepts a device ID and options other cards use", () => {
    const editor = new UnraidServerCardEditor();
    expect(() =>
      editor.setConfig({
        type: "custom:unraid-server-card",
        server: "0123456789abcdef0123456789abcdef",
        view_mode: "anything",
        default_filter: "anything",
      } as never)
    ).not.toThrow();
  });

  it("ignores value changes before it has a config", () => {
    const editor = new UnraidDockerCardEditor();
    const events: Event[] = [];
    editor.addEventListener("config-changed", (event) => events.push(event));
    (editor as unknown as { _valueChanged: (ev: CustomEvent) => void })._valueChanged(
      new CustomEvent("value-changed", { detail: { value: { title: "x" } } })
    );
    expect(events).toEqual([]);
  });

  it("renders nothing without a config", async () => {
    const editor = new UnraidDockerCardEditor();
    document.body.append(editor);
    await editor.updateComplete;
    expect(editor.shadowRoot!.querySelector("ha-form")).toBeNull();
  });
});

describe("Docker container icons (#487)", () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  it.each(["grid", "list"] as const)(
    "renders validated container icon with corner status dot in %s view and dims stopped icons",
    async (mode) => {
      const hass = dockerPauseHass();
      hass.states["switch.cube_docker_container_plex"]!.attributes.entity_picture =
        "https://cdn.example.com/plex.png";
      hass.states["switch.cube_docker_container_sleeping"]!.attributes.icon_url =
        "https://cdn.example.com/paused.png";
      hass.states["update.cube_docker_container_update_sleeping"]!.attributes.entity_picture =
        "https://cdn.example.com/update-fallback.png";
      // Stopped container falls back to update entity's entity_picture when switch has none
      hass.states["update.cube_docker_container_update_backup"] = {
        entity_id: "update.cube_docker_container_update_backup",
        state: "off",
        attributes: { entity_picture: "https://cdn.example.com/backup.png" },
        last_changed: "",
        last_updated: "",
      };

      const card = await renderDockerPause(mode, hass);
      const selector = mode === "grid" ? ".container-tile" : ".list-row";
      const items = [...card.shadowRoot!.querySelectorAll(selector)];

      const plex = items.find((el) => el.textContent!.includes("Web"))!;
      const plexImg = plex.querySelector<HTMLImageElement>(".workload-avatar img")!;
      expect(plexImg).not.toBeNull();
      expect(plexImg.getAttribute("src")).toBe("https://cdn.example.com/plex.png");
      expect(plexImg.getAttribute("alt")).toBe("");
      expect(plexImg.getAttribute("loading")).toBe("lazy");
      expect(plexImg.getAttribute("decoding")).toBe("async");
      expect(plexImg.getAttribute("referrerpolicy")).toBe("no-referrer");
      expect(plex.querySelector(".workload-avatar .status-dot.online")).not.toBeNull();
      expect(plex.querySelector(".workload-avatar")!.classList.contains("stopped")).toBe(false);

      const paused = items.find((el) => el.textContent!.includes("Paused app"))!;
      expect(
        paused.querySelector<HTMLImageElement>(".workload-avatar img")!.getAttribute("src")
      ).toBe("https://cdn.example.com/paused.png");
      expect(paused.querySelector(".workload-avatar .status-dot.paused")).not.toBeNull();
      expect(paused.querySelector(".workload-avatar")!.classList.contains("stopped")).toBe(false);

      const backup = items.find((el) => el.textContent!.includes("Backup"))!;
      expect(
        backup.querySelector<HTMLImageElement>(".workload-avatar img")!.getAttribute("src")
      ).toBe("https://cdn.example.com/backup.png");
      expect(backup.querySelector(".workload-avatar .status-dot.offline")).not.toBeNull();
      expect(backup.querySelector(".workload-avatar")!.classList.contains("stopped")).toBe(true);
    }
  );

  it.each([
    "/boot/config/plugins/compose.manager/projects/app/icon.svg",
    "javascript:alert(1)",
    "data:image/svg+xml,<svg/>",
    "ftp://cdn.example.com/icon.png",
    "",
  ])("rejects unsafe or non-HTTP(S) icon URL %j and renders fallback icon", async (badUrl) => {
    const hass = dockerPauseHass();
    hass.states["switch.cube_docker_container_plex"]!.attributes.icon_url = badUrl;
    hass.states["switch.cube_docker_container_plex"]!.attributes.entity_picture = badUrl;

    const card = await renderDockerPause("grid", hass);
    const tile = [...card.shadowRoot!.querySelectorAll(".container-tile")].find((el) =>
      el.textContent!.includes("Web")
    )!;
    expect(tile.querySelector(".workload-avatar img")).toBeNull();
    expect(tile.querySelector(".workload-avatar svg")).not.toBeNull();
    expect(tile.querySelector(".workload-avatar .status-dot.online")).not.toBeNull();
  });

  it("falls back to mdiDocker icon on load error and retries after cooldown", async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2026-12-18T00:00:00Z"));
      const hass = dockerPauseHass();
      hass.states["switch.cube_docker_container_plex"]!.attributes.entity_picture =
        "https://cdn.example.com/transient.png";

      const card = await renderDockerPause("grid", hass);
      const tile = () =>
        [...card.shadowRoot!.querySelectorAll(".container-tile")].find((el) =>
          el.textContent!.includes("Web")
        )!;
      const img = tile().querySelector<HTMLImageElement>(".workload-avatar img")!;
      expect(img).not.toBeNull();

      img.dispatchEvent(new Event("error"));
      await card.updateComplete;

      expect(tile().querySelector(".workload-avatar img")).toBeNull();
      expect(tile().querySelector(".workload-avatar svg")).not.toBeNull();
      expect(tile().querySelector(".workload-avatar .status-dot.online")).not.toBeNull();

      // Still suppressed during cooldown window
      vi.advanceTimersByTime(4 * 60 * 1000);
      card.hass = { ...hass };
      await card.updateComplete;
      expect(tile().querySelector(".workload-avatar img")).toBeNull();

      // Retries after cooldown expires and recovers on load
      vi.advanceTimersByTime(2 * 60 * 1000);
      card.hass = { ...hass };
      await card.updateComplete;
      const retriedImg = tile().querySelector<HTMLImageElement>(".workload-avatar img")!;
      expect(retriedImg).not.toBeNull();
      expect(retriedImg.getAttribute("src")).toBe("https://cdn.example.com/transient.png");

      retriedImg.dispatchEvent(new Event("load"));
      await card.updateComplete;
      expect(tile().querySelector(".workload-avatar img")).not.toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("tab-strip horizontal scroll isolation (#508)", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  const makeCard = async (
    kind: "dashboard" | "docker" | "vm"
  ): Promise<HTMLElement & { shadowRoot: ShadowRoot; updateComplete: Promise<unknown> }> => {
    const hass = dockerPauseHass();
    hass.states["switch.cube_vm_win"] = {
      entity_id: "switch.cube_vm_win",
      state: "on",
      attributes: { vm_name: "Windows", friendly_name: "Cube VM Windows" },
      last_changed: "",
      last_updated: "",
    };
    const card =
      kind === "dashboard"
        ? new UnraidDashboardCard()
        : kind === "docker"
          ? new UnraidDockerCard()
          : new UnraidVmCard();
    card.setConfig({ type: `custom:unraid-${kind}-card` });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;
    return card as HTMLElement & {
      shadowRoot: ShadowRoot;
      updateComplete: Promise<unknown>;
    };
  };

  it.each(["dashboard", "docker", "vm"] as const)(
    "adds ha-scrollbar and isolates bubble-phase touch events on %s card only while overflowing",
    async (kind) => {
      const card = await makeCard(kind);
      const strip = card.shadowRoot.querySelector<HTMLElement>(".tab-strip")!;
      expect(strip).not.toBeNull();
      expect(strip.classList.contains("ha-scrollbar")).toBe(true);

      const bubbled: string[] = [];
      for (const type of ["touchstart", "touchmove", "touchend", "touchcancel"]) {
        card.addEventListener(type, (e) => bubbled.push(e.type));
      }

      // Overflowing strip: touch events do not bubble past the strip and are not prevented
      Object.defineProperty(strip, "scrollWidth", { configurable: true, value: 600 });
      Object.defineProperty(strip, "clientWidth", { configurable: true, value: 300 });
      for (const type of ["touchstart", "touchmove", "touchend"]) {
        const ev = new Event(type, { bubbles: true, composed: true, cancelable: true });
        strip.dispatchEvent(ev);
        expect(ev.defaultPrevented).toBe(false);
      }
      expect(bubbled).toEqual([]);

      // Also keeps stopping until touchcancel resets gesture isolation even if width changes mid-gesture
      const startEv = new Event("touchstart", { bubbles: true, composed: true });
      strip.dispatchEvent(startEv);
      Object.defineProperty(strip, "scrollWidth", { configurable: true, value: 300 });
      strip.dispatchEvent(new Event("touchmove", { bubbles: true, composed: true }));
      strip.dispatchEvent(new Event("touchcancel", { bubbles: true, composed: true }));
      expect(bubbled).toEqual([]);

      // Non-overflowing strip: touch events bubble normally even if strip starts overflowing mid-gesture
      Object.defineProperty(strip, "scrollWidth", { configurable: true, value: 300 });
      strip.dispatchEvent(new Event("touchstart", { bubbles: true, composed: true }));
      Object.defineProperty(strip, "scrollWidth", { configurable: true, value: 600 });
      strip.dispatchEvent(new Event("touchmove", { bubbles: true, composed: true }));
      strip.dispatchEvent(new Event("touchend", { bubbles: true, composed: true }));
      expect(bubbled).toEqual(["touchstart", "touchmove", "touchend"]);

      // Multi-touch on the strip: tracks strip touch identifiers until all strip fingers lift
      const touchEvent = (type: string, ids: number[], pageTouchesCount = 0): Event => {
        const ev = new Event(type, { bubbles: true, composed: true, cancelable: true });
        Object.defineProperty(ev, "changedTouches", {
          value: ids.map((identifier) => ({ identifier })),
        });
        Object.defineProperty(ev, "touches", {
          value: Array.from({ length: pageTouchesCount }, (_, i) => ({ identifier: i })),
        });
        return ev;
      };

      bubbled.length = 0;
      Object.defineProperty(strip, "scrollWidth", { configurable: true, value: 600 });
      const btn = strip.querySelector<HTMLElement>(".tab-btn")!;
      btn.dispatchEvent(touchEvent("touchstart", [1], 1));
      btn.dispatchEvent(touchEvent("touchstart", [2], 2));
      btn.dispatchEvent(touchEvent("touchend", [1], 1));
      Object.defineProperty(strip, "scrollWidth", { configurable: true, value: 300 });
      btn.dispatchEvent(touchEvent("touchmove", [2], 1));
      btn.dispatchEvent(touchEvent("touchend", [2], 0));
      expect(bubbled).toEqual([]);

      // Finger on strip + second finger outside strip: lifting strip finger resets immediately
      // even though page-level `touches` still has the outside finger active
      Object.defineProperty(strip, "scrollWidth", { configurable: true, value: 600 });
      btn.dispatchEvent(touchEvent("touchstart", [10], 1));
      btn.dispatchEvent(touchEvent("touchend", [10], 1));
      expect(bubbled).toEqual([]);

      // Next gesture when strip fits must bubble (no stale latched state)
      Object.defineProperty(strip, "scrollWidth", { configurable: true, value: 300 });
      for (const type of ["touchstart", "touchmove", "touchend"]) {
        const ev = touchEvent(type, [20], type === "touchend" ? 0 : 1);
        btn.dispatchEvent(ev);
        expect(ev.defaultPrevented).toBe(false);
      }
      expect(bubbled).toEqual(["touchstart", "touchmove", "touchend"]);

      // Touching the card body outside .tab-strip always bubbles even when the strip overflows
      bubbled.length = 0;
      Object.defineProperty(strip, "scrollWidth", { configurable: true, value: 600 });
      const header = card.shadowRoot.querySelector<HTMLElement>(".header")!;
      for (const type of ["touchstart", "touchmove", "touchend"]) {
        header.dispatchEvent(new Event(type, { bubbles: true, composed: true }));
      }
      expect(bubbled).toEqual(["touchstart", "touchmove", "touchend"]);
    }
  );
});

describe("native HA confirmation dialogs (#512)", () => {
  afterEach(() => {
    document.body.replaceChildren();
    delete (window as { loadCardHelpers?: unknown }).loadCardHelpers;
    vi.restoreAllMocks();
  });

  function makeSafetyHass(): HomeAssistant {
    const hass = createMockHass();
    const state = (entity_id: string, value: string, attributes: Record<string, unknown> = {}) => ({
      entity_id,
      state: value,
      attributes,
      last_changed: "",
      last_updated: "",
    });
    hass.states["switch.cube_docker_container_plex"] = state("switch.cube_docker_container_plex", "on", {
      friendly_name: "Cube Container plex",
      container_name: "plex",
      status: "RUNNING",
    });
    hass.states["switch.cube_docker_container_sleeping"] = state("switch.cube_docker_container_sleeping", "on", {
      friendly_name: "Cube Container sleeping",
      container_name: "sleeping",
      status: "PAUSED",
    });
    hass.states["switch.cube_docker_container_backup"] = state("switch.cube_docker_container_backup", "off", {
      friendly_name: "Cube Container backup",
      container_name: "backup",
      status: "EXITED",
    });
    hass.states["button.cube_docker_container_pause_plex"] = state("button.cube_docker_container_pause_plex", "unknown", {
      container_name: "plex",
    });
    hass.states["button.cube_docker_container_unpause_sleeping"] = state("button.cube_docker_container_unpause_sleeping", "unknown", {
      container_name: "sleeping",
    });
    hass.states["button.cube_docker_container_restart_plex"] = state("button.cube_docker_container_restart_plex", "unknown", {
      container_name: "plex",
    });
    hass.states["button.cube_check_container_updates"] = state("button.cube_check_container_updates", "unknown");
    hass.states["button.cube_vm_reboot_ha"] = state("button.cube_vm_reboot_ha", "unknown");
    hass.states["switch.cube_virtual_machine_backup"] = state("switch.cube_virtual_machine_backup", "off", {
      friendly_name: "Cube VM Backup",
      vm_name: "Backup",
    });
    hass.states["switch.cube_parity_check"] = state("switch.cube_parity_check", "on");
    hass.states["binary_sensor.cube_parity_check_running"] = state("binary_sensor.cube_parity_check_running", "on", {
      status: "running",
    });
    return hass;
  }

  it.each([
    {
      name: "Docker Stop (grid)",
      makeCard: () => {
        const c = new UnraidDockerCard();
        c.setConfig({ type: "custom:unraid-docker-card", view_mode: "grid" });
        return c;
      },
      selector: 'button[aria-label="Stop plex"]',
      expectedService: ["switch", "turn_off", { entity_id: "switch.cube_docker_container_plex" }],
    },
    {
      name: "Docker Pause (list)",
      makeCard: () => {
        const c = new UnraidDockerCard();
        c.setConfig({ type: "custom:unraid-docker-card", view_mode: "list" });
        return c;
      },
      selector: 'button[aria-label="Pause plex"]',
      expectedService: ["button", "press", { entity_id: "button.cube_docker_container_pause_plex" }],
    },
    {
      name: "Docker Restart (grid)",
      makeCard: () => {
        const c = new UnraidDockerCard();
        c.setConfig({ type: "custom:unraid-docker-card", view_mode: "grid" });
        return c;
      },
      selector: 'button[aria-label="Restart plex"]',
      expectedService: ["button", "press", { entity_id: "button.cube_docker_container_restart_plex" }],
    },
    {
      name: "Docker Restart (list)",
      makeCard: () => {
        const c = new UnraidDockerCard();
        c.setConfig({ type: "custom:unraid-docker-card", view_mode: "list" });
        return c;
      },
      selector: 'button[aria-label="Restart plex"]',
      expectedService: ["button", "press", { entity_id: "button.cube_docker_container_restart_plex" }],
    },
    {
      name: "VM Shut down",
      makeCard: () => {
        const c = new UnraidVmCard();
        c.setConfig({ type: "custom:unraid-vm-card" });
        return c;
      },
      selector: 'button[aria-label="Stop Home Assistant"]',
      expectedService: ["switch", "turn_off", { entity_id: "switch.cube_virtual_machine_ha" }],
    },
    {
      name: "VM Reboot",
      makeCard: () => {
        const c = new UnraidVmCard();
        c.setConfig({ type: "custom:unraid-vm-card" });
        return c;
      },
      selector: 'button[aria-label="Reboot Home Assistant"]',
      expectedService: ["button", "press", { entity_id: "button.cube_vm_reboot_ha" }],
    },
    {
      name: "Storage Parity Check Cancel",
      makeCard: () => {
        const c = new UnraidStorageCard();
        c.setConfig({ type: "custom:unraid-storage-card" });
        return c;
      },
      selector: 'button[aria-label="Cancel parity check"]',
      expectedService: ["switch", "turn_off", { entity_id: "switch.cube_parity_check" }],
    },
  ])(
    "confirms $name via Home Assistant showConfirmationDialog and honors accept/dismiss",
    async ({ makeCard, selector, expectedService }) => {
      const showConfirmationDialog = vi.fn().mockResolvedValue(false);
      (window as unknown as { loadCardHelpers: () => Promise<unknown> }).loadCardHelpers =
        vi.fn().mockResolvedValue({ showConfirmationDialog });
      const browserConfirm = vi.spyOn(window, "confirm").mockReturnValue(true);

      const hass = makeSafetyHass();
      const card = makeCard();
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      const btn = card.shadowRoot!.querySelector<HTMLButtonElement>(selector)!;
      expect(btn).not.toBeNull();

      // Dismissed -> zero service calls, no browser confirm fallback
      btn.click();
      await vi.waitFor(() => expect(showConfirmationDialog).toHaveBeenCalledTimes(1));
      expect(showConfirmationDialog).toHaveBeenCalledWith(
        card,
        expect.objectContaining({
          title: expect.any(String),
          text: expect.any(String),
          confirmText: expect.any(String),
          dismissText: expect.any(String),
          destructive: true,
        })
      );
      expect(hass.callService).not.toHaveBeenCalled();
      expect(browserConfirm).not.toHaveBeenCalled();

      // Accepted -> calls expected service
      showConfirmationDialog.mockResolvedValueOnce(true);
      btn.click();
      await vi.waitFor(() => expect(hass.callService).toHaveBeenCalledTimes(1));
      expect(hass.callService).toHaveBeenCalledWith(...expectedService);
      expect(browserConfirm).not.toHaveBeenCalled();
    }
  );

  it.each([
    ["missing loadCardHelpers", undefined],
    ["rejecting loadCardHelpers", () => Promise.reject(new Error("unavailable"))],
    ["helper without showConfirmationDialog", () => Promise.resolve({})],
    [
      "rejecting showConfirmationDialog",
      () => Promise.resolve({ showConfirmationDialog: () => Promise.reject(new Error("boom")) }),
    ],
  ])(
    "falls back cleanly to window.confirm when %s",
    async (_label, loader) => {
      if (loader) {
        (window as unknown as { loadCardHelpers: unknown }).loadCardHelpers = loader;
      }
      const browserConfirm = vi.spyOn(window, "confirm").mockReturnValue(false);
      const hass = makeSafetyHass();
      const card = new UnraidStorageCard();
      card.setConfig({ type: "custom:unraid-storage-card" });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      const btn = card.shadowRoot!.querySelector<HTMLButtonElement>(
        'button[aria-label="Cancel parity check"]'
      )!;
      btn.click();
      await vi.waitFor(() => expect(browserConfirm).toHaveBeenCalledTimes(1));
      expect(hass.callService).not.toHaveBeenCalled();

      browserConfirm.mockReturnValueOnce(true);
      btn.click();
      await vi.waitFor(() => expect(hass.callService).toHaveBeenCalledTimes(1));
      expect(hass.callService).toHaveBeenCalledWith("switch", "turn_off", {
        entity_id: "switch.cube_parity_check",
      });
    }
  );

  it("executes non-destructive actions on a single tap without confirmation", async () => {
    const showConfirmationDialog = vi.fn().mockResolvedValue(false);
    (window as unknown as { loadCardHelpers: () => Promise<unknown> }).loadCardHelpers =
      vi.fn().mockResolvedValue({ showConfirmationDialog });
    const browserConfirm = vi.spyOn(window, "confirm").mockReturnValue(false);

    const hass = makeSafetyHass();
    hass.states["switch.cube_parity_check"]!.state = "off";
    hass.states["binary_sensor.cube_parity_check_running"]!.state = "off";

    const docker = new UnraidDockerCard();
    docker.setConfig({ type: "custom:unraid-docker-card", view_mode: "list" });
    docker.hass = hass;
    document.body.append(docker);
    await docker.updateComplete;

    docker.shadowRoot!.querySelector<HTMLButtonElement>('button[aria-label="Start backup"]')!.click();
    docker.shadowRoot!.querySelector<HTMLButtonElement>('button[aria-label="Resume sleeping"]')!.click();
    docker.shadowRoot!.querySelector<HTMLButtonElement>('button[title="Check for updates"]')!.click();

    const vm = new UnraidVmCard();
    vm.setConfig({ type: "custom:unraid-vm-card" });
    vm.hass = hass;
    document.body.append(vm);
    await vm.updateComplete;
    vm.shadowRoot!.querySelector<HTMLButtonElement>('button[aria-label="Start Backup"]')!.click();

    const storage = new UnraidStorageCard();
    storage.setConfig({ type: "custom:unraid-storage-card" });
    storage.hass = hass;
    document.body.append(storage);
    await storage.updateComplete;
    storage.shadowRoot!.querySelector<HTMLButtonElement>('button[aria-label="Check parity now"]')!.click();
    storage.shadowRoot!.querySelector<HTMLButtonElement>('button[aria-label="Spin down Disk 1"]')!.click();

    expect(showConfirmationDialog).not.toHaveBeenCalled();
    expect(browserConfirm).not.toHaveBeenCalled();
    expect(hass.callService).toHaveBeenCalledTimes(6);
    expect(hass.callService).toHaveBeenCalledWith("switch", "turn_on", { entity_id: "switch.cube_docker_container_backup" });
    expect(hass.callService).toHaveBeenCalledWith("button", "press", { entity_id: "button.cube_docker_container_unpause_sleeping" });
    expect(hass.callService).toHaveBeenCalledWith("button", "press", { entity_id: "button.cube_check_container_updates" });
    expect(hass.callService).toHaveBeenCalledWith("switch", "turn_on", { entity_id: "switch.cube_virtual_machine_backup" });
    expect(hass.callService).toHaveBeenCalledWith("switch", "turn_on", { entity_id: "switch.cube_parity_check" });
    expect(hass.callService).toHaveBeenCalledWith("switch", "toggle", { entity_id: "switch.cube_disk_disk1_spin" });
  });
});

describe("read-only mode (#512)", () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  function makeReadOnlyHass(): HomeAssistant {
    const hass = createMockHass();
    const state = (entity_id: string, value: string, attributes: Record<string, unknown> = {}) => ({
      entity_id,
      state: value,
      attributes,
      last_changed: "",
      last_updated: "",
    });
    hass.states["switch.cube_docker_container_plex"] = state("switch.cube_docker_container_plex", "on", {
      friendly_name: "Cube Container plex",
      container_name: "plex",
      status: "RUNNING",
    });
    hass.states["switch.cube_docker_container_sleeping"] = state("switch.cube_docker_container_sleeping", "on", {
      friendly_name: "Cube Container sleeping",
      container_name: "sleeping",
      status: "PAUSED",
    });
    hass.states["switch.cube_docker_container_backup"] = state("switch.cube_docker_container_backup", "off", {
      friendly_name: "Cube Container backup",
      container_name: "backup",
      status: "EXITED",
    });
    hass.states["button.cube_docker_container_pause_plex"] = state("button.cube_docker_container_pause_plex", "unknown", {
      container_name: "plex",
    });
    hass.states["button.cube_docker_container_unpause_sleeping"] = state("button.cube_docker_container_unpause_sleeping", "unknown", {
      container_name: "sleeping",
    });
    hass.states["button.cube_docker_container_restart_plex"] = state("button.cube_docker_container_restart_plex", "unknown", {
      container_name: "plex",
    });
    hass.states["button.cube_check_container_updates"] = state("button.cube_check_container_updates", "unknown");
    hass.states["button.cube_vm_reboot_ha"] = state("button.cube_vm_reboot_ha", "unknown");
    hass.states["switch.cube_virtual_machine_backup"] = state("switch.cube_virtual_machine_backup", "off", {
      friendly_name: "Cube VM Backup",
      vm_name: "Backup",
    });
    hass.states["switch.cube_parity_check"] = state("switch.cube_parity_check", "off");
    return hass;
  }

  it.each(["grid", "list"] as const)(
    "hides all Docker service controls in %s view while preserving more-info",
    async (view_mode) => {
      const hass = makeReadOnlyHass();
      const card = new UnraidDockerCard();
      card.setConfig({ type: "custom:unraid-docker-card", view_mode, read_only: true });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      for (const selector of [
        'button[aria-label="Stop plex"]',
        'button[aria-label="Pause plex"]',
        'button[aria-label="Restart plex"]',
        'button[aria-label="Resume sleeping"]',
        'button[aria-label="Stop sleeping"]',
        'button[aria-label="Start backup"]',
        'button[title="Check for updates"]',
      ]) {
        expect(card.shadowRoot!.querySelector(selector), selector).toBeNull();
      }

      const moreInfo: string[] = [];
      card.addEventListener("hass-more-info", (ev) =>
        moreInfo.push((ev as CustomEvent).detail.entityId)
      );
      card.shadowRoot!.querySelector<HTMLButtonElement>(
        'button[aria-label="Show details for plex, Running"]'
      )!.click();
      expect(moreInfo).toEqual(["switch.cube_docker_container_plex"]);

      for (const btn of card.shadowRoot!.querySelectorAll<HTMLButtonElement>("button")) {
        btn.click();
      }
      await Promise.resolve();
      expect(hass.callService).not.toHaveBeenCalled();
    }
  );

  it("hides all VM service controls while preserving more-info", async () => {
    const hass = makeReadOnlyHass();
    const card = new UnraidVmCard();
    card.setConfig({ type: "custom:unraid-vm-card", read_only: true });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    for (const selector of [
      'button[aria-label="Stop Home Assistant"]',
      'button[aria-label="Reboot Home Assistant"]',
      'button[aria-label="Start Backup"]',
    ]) {
      expect(card.shadowRoot!.querySelector(selector), selector).toBeNull();
    }

    const moreInfo: string[] = [];
    card.addEventListener("hass-more-info", (ev) =>
      moreInfo.push((ev as CustomEvent).detail.entityId)
    );
    card.shadowRoot!.querySelector<HTMLButtonElement>(
      'button[aria-label="Show details for Home Assistant, Running"]'
    )!.click();
    expect(moreInfo).toEqual(["switch.cube_virtual_machine_ha"]);

    for (const btn of card.shadowRoot!.querySelectorAll<HTMLButtonElement>("button")) {
      btn.click();
    }
    await Promise.resolve();
    expect(hass.callService).not.toHaveBeenCalled();
  });

  it("hides Storage parity controls and turns Disk Spin buttons into static badges", async () => {
    const hass = makeReadOnlyHass();
    const card = new UnraidStorageCard();
    card.setConfig({ type: "custom:unraid-storage-card", read_only: true });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    expect(card.shadowRoot!.querySelector('button[aria-label="Check parity now"]')).toBeNull();
    expect(card.shadowRoot!.querySelector('button[aria-label="Spin down Disk 1"]')).toBeNull();
    expect(card.shadowRoot!.querySelectorAll("button")).toHaveLength(0);
    expect(card.shadowRoot!.textContent).toContain("Active");

    // Also hides Cancel button when parity check is running
    hass.states["switch.cube_parity_check"]!.state = "on";
    hass.states["binary_sensor.cube_parity_check_running"]!.state = "on";
    card.hass = { ...hass };
    await card.updateComplete;
    expect(card.shadowRoot!.querySelector('button[aria-label="Cancel parity check"]')).toBeNull();
    expect(card.shadowRoot!.querySelectorAll("button")).toHaveLength(0);
    expect(hass.callService).not.toHaveBeenCalled();
  });

  it("propagates read_only from Unified Dashboard card to embedded Docker, VM, and Storage tabs", async () => {
    const hass = makeReadOnlyHass();
    const dashboard = new UnraidDashboardCard();
    dashboard.setConfig({ type: "custom:unraid-dashboard-card", read_only: true });
    dashboard.hass = hass;
    document.body.append(dashboard);
    await dashboard.updateComplete;

    for (const [tabLabel, tag, forbidden] of [
      ["Storage & Disks", "unraid-storage-card", 'button[aria-label="Check parity now"], button[aria-label="Spin down Disk 1"]'],
      ["Docker", "unraid-docker-card", 'button[aria-label="Stop plex"], button[title="Check for updates"]'],
      ["VMs", "unraid-vm-card", 'button[aria-label="Stop Home Assistant"], button[aria-label="Reboot Home Assistant"]'],
    ] as const) {
      const tab = [...dashboard.shadowRoot!.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
        .find((el) => el.textContent!.includes(tabLabel))!;
      tab.click();
      await dashboard.updateComplete;
      const child = dashboard.shadowRoot!.querySelector<HTMLElement & { updateComplete: Promise<unknown> }>(tag)!;
      await child.updateComplete;
      expect(child.shadowRoot!.querySelector(forbidden), `${tag} ${forbidden}`).toBeNull();
    }
    expect(hass.callService).not.toHaveBeenCalled();
  });
});

describe("protected workloads (#512)", () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  function makeProtectedHass(): HomeAssistant {
    const hass = createMockHass();
    const state = (entity_id: string, value: string, attributes: Record<string, unknown> = {}) => ({
      entity_id,
      state: value,
      attributes,
      last_changed: "",
      last_updated: "",
    });
    hass.states["switch.cube_docker_container_plex"] = state("switch.cube_docker_container_plex", "on", {
      friendly_name: "Cube Container plex",
      container_name: "plex",
      status: "RUNNING",
    });
    hass.states["switch.cube_docker_container_backup"] = state("switch.cube_docker_container_backup", "off", {
      friendly_name: "Cube Container backup",
      container_name: "backup",
      status: "EXITED",
    });
    hass.states["button.cube_docker_container_pause_plex"] = state("button.cube_docker_container_pause_plex", "unknown", {
      container_name: "plex",
    });
    hass.states["button.cube_docker_container_restart_plex"] = state("button.cube_docker_container_restart_plex", "unknown", {
      container_name: "plex",
    });
    hass.states["button.cube_check_container_updates"] = state("button.cube_check_container_updates", "unknown");
    hass.states["button.cube_vm_reboot_ha"] = state("button.cube_vm_reboot_ha", "unknown");
    hass.states["switch.cube_virtual_machine_backup"] = state("switch.cube_virtual_machine_backup", "off", {
      friendly_name: "Cube VM Backup",
      vm_name: "Backup",
    });
    return hass;
  }

  it.each(["grid", "list"] as const)(
    "hides power controls and shows a lock indicator for protected Docker containers in %s view",
    async (view_mode) => {
      const hass = makeProtectedHass();
      const card = new UnraidDockerCard();
      card.setConfig({
        type: "custom:unraid-docker-card",
        view_mode,
        container_labels: { plex: "Media" },
        protected_containers: ["  plex  ", "", 42 as unknown as string],
      });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      // Protected container: no power/lifecycle buttons, lock indicator shown, more-info still works
      expect(card.shadowRoot!.querySelector('button[aria-label="Stop Media"]')).toBeNull();
      expect(card.shadowRoot!.querySelector('button[aria-label="Pause Media"]')).toBeNull();
      expect(card.shadowRoot!.querySelector('button[aria-label="Restart Media"]')).toBeNull();

      const itemSelector = view_mode === "grid" ? ".container-tile" : ".list-row";
      const items = [...card.shadowRoot!.querySelectorAll(itemSelector)];
      const plexRow = items.find((el) => el.textContent!.includes("Media"))!;
      const backupRow = items.find((el) => el.textContent!.includes("backup"))!;

      const lock = plexRow.querySelector(".protected-indicator, .protected-badge");
      expect(lock).not.toBeNull();
      expect(lock!.textContent).toContain("Protected");
      expect(lock!.querySelector("svg")).not.toBeNull();
      expect(backupRow.querySelector(".protected-indicator, .protected-badge")).toBeNull();

      // Unprotected container & Check Updates stay active
      expect(backupRow.querySelector('button[aria-label="Start backup"]')).not.toBeNull();
      expect(card.shadowRoot!.querySelector('button[title="Check for updates"]')).not.toBeNull();

      const moreInfo: string[] = [];
      card.addEventListener("hass-more-info", (ev) =>
        moreInfo.push((ev as CustomEvent).detail.entityId)
      );
      plexRow
        .querySelector<HTMLButtonElement>('button[aria-label="Show details for Media, Running"]')!
        .click();
      expect(moreInfo).toEqual(["switch.cube_docker_container_plex"]);
    }
  );

  it("hides power controls and shows a lock indicator for protected VMs while keeping unprotected VMs controllable", async () => {
    const hass = makeProtectedHass();
    const card = new UnraidVmCard();
    card.setConfig({
      type: "custom:unraid-vm-card",
      vm_labels: { "Home Assistant": "Smart Home" },
      protected_vms: ["Home Assistant"],
    });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    expect(card.shadowRoot!.querySelector('button[aria-label="Stop Smart Home"]')).toBeNull();
    expect(card.shadowRoot!.querySelector('button[aria-label="Reboot Smart Home"]')).toBeNull();

    const rows = [...card.shadowRoot!.querySelectorAll(".list-row")];
    const haRow = rows.find((el) => el.textContent!.includes("Smart Home"))!;
    const backupRow = rows.find((el) => el.textContent!.includes("Backup"))!;

    const lock = haRow.querySelector(".protected-badge");
    expect(lock).not.toBeNull();
    expect(lock!.textContent).toContain("Protected");
    expect(lock!.querySelector("svg")).not.toBeNull();
    expect(backupRow.querySelector(".protected-badge")).toBeNull();
    expect(backupRow.querySelector('button[aria-label="Start Backup"]')).not.toBeNull();

    const moreInfo: string[] = [];
    card.addEventListener("hass-more-info", (ev) =>
      moreInfo.push((ev as CustomEvent).detail.entityId)
    );
    haRow
      .querySelector<HTMLButtonElement>('button[aria-label="Show details for Smart Home, Running"]')!
      .click();
    expect(moreInfo).toEqual(["switch.cube_virtual_machine_ha"]);
  });

  it("forwards protected_containers and protected_vms from Unified Dashboard card to embedded tabs", async () => {
    const hass = makeProtectedHass();
    const dashboard = new UnraidDashboardCard();
    dashboard.setConfig({
      type: "custom:unraid-dashboard-card",
      protected_containers: ["plex"],
      protected_vms: ["Home Assistant"],
    });
    dashboard.hass = hass;
    document.body.append(dashboard);
    await dashboard.updateComplete;

    const dockerTab = [...dashboard.shadowRoot!.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
      .find((el) => el.textContent!.includes("Docker"))!;
    dockerTab.click();
    await dashboard.updateComplete;
    const dockerCard = dashboard.shadowRoot!.querySelector<UnraidDockerCard>("unraid-docker-card")!;
    await dockerCard.updateComplete;
    expect(dockerCard.shadowRoot!.querySelector('button[aria-label="Stop plex"]')).toBeNull();
    expect(dockerCard.shadowRoot!.querySelector(".protected-indicator, .protected-badge")).not.toBeNull();
    expect(dockerCard.shadowRoot!.querySelector('button[aria-label="Start backup"]')).not.toBeNull();

    const vmTab = [...dashboard.shadowRoot!.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
      .find((el) => el.textContent!.includes("VMs"))!;
    vmTab.click();
    await dashboard.updateComplete;
    const vmCard = dashboard.shadowRoot!.querySelector<UnraidVmCard>("unraid-vm-card")!;
    await vmCard.updateComplete;
    expect(vmCard.shadowRoot!.querySelector('button[aria-label="Stop Home Assistant"]')).toBeNull();
    expect(vmCard.shadowRoot!.querySelector(".protected-badge")).not.toBeNull();
    expect(vmCard.shadowRoot!.querySelector('button[aria-label="Start Backup"]')).not.toBeNull();
  });
});

describe("safety and protection card editors (#512)", () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  const ALPHA_ID = "00000000000000000000000000000001";
  const BETA_ID = "00000000000000000000000000000002";

  function makeMultiServerHass(withRegistry = true): HomeAssistant {
    const state = (entity_id: string, value: string, attributes: Record<string, unknown> = {}) => ({
      entity_id,
      state: value,
      attributes,
      last_changed: "",
      last_updated: "",
    });
    const states: HomeAssistant["states"] = {
      "switch.alpha_docker_container_sonarr": state("switch.alpha_docker_container_sonarr", "on", {
        container_name: "sonarr",
      }),
      "switch.alpha_docker_container_plex": state("switch.alpha_docker_container_plex", "on", {
        container_name: "plex",
      }),
      "switch.alpha_docker_container_autostart_plex": state(
        "switch.alpha_docker_container_autostart_plex",
        "on",
        { container_name: "plex" }
      ),
      "switch.beta_docker_container_radarr": state("switch.beta_docker_container_radarr", "on", {
        container_name: "radarr",
      }),
      "switch.beta_docker_container_plex": state("switch.beta_docker_container_plex", "off", {
        container_name: "plex",
      }),
      "switch.alpha_virtual_machine_ubuntu": state("switch.alpha_virtual_machine_ubuntu", "on", {
        vm_name: "Ubuntu",
      }),
      "switch.alpha_virtual_machine_ha": state("switch.alpha_virtual_machine_ha", "on", {
        vm_name: "Home Assistant",
      }),
      "switch.beta_virtual_machine_windows": state("switch.beta_virtual_machine_windows", "off", {
        vm_name: "Windows",
      }),
      "switch.beta_virtual_machine_ha": state("switch.beta_virtual_machine_ha", "on", {
        vm_name: "Home Assistant",
      }),
      "switch.foreign_docker_container_other": state("switch.foreign_docker_container_other", "on", {
        container_name: "foreign-app",
      }),
    };
    const entities: NonNullable<HomeAssistant["entities"]> = withRegistry
      ? {
          "switch.alpha_docker_container_sonarr": {
            entity_id: "switch.alpha_docker_container_sonarr",
            device_id: ALPHA_ID,
            platform: "unraid",
            translation_key: "docker_container",
          },
          "switch.alpha_docker_container_plex": {
            entity_id: "switch.alpha_docker_container_plex",
            device_id: ALPHA_ID,
            platform: "unraid",
            translation_key: "docker_container",
          },
          "switch.alpha_docker_container_autostart_plex": {
            entity_id: "switch.alpha_docker_container_autostart_plex",
            device_id: ALPHA_ID,
            platform: "unraid",
            translation_key: "docker_container_autostart",
          },
          "switch.beta_docker_container_radarr": {
            entity_id: "switch.beta_docker_container_radarr",
            device_id: BETA_ID,
            platform: "unraid",
            translation_key: "docker_container",
          },
          "switch.beta_docker_container_plex": {
            entity_id: "switch.beta_docker_container_plex",
            device_id: BETA_ID,
            platform: "unraid",
            translation_key: "docker_container",
          },
          "switch.alpha_virtual_machine_ubuntu": {
            entity_id: "switch.alpha_virtual_machine_ubuntu",
            device_id: ALPHA_ID,
            platform: "unraid",
            translation_key: "virtual_machine",
          },
          "switch.alpha_virtual_machine_ha": {
            entity_id: "switch.alpha_virtual_machine_ha",
            device_id: ALPHA_ID,
            platform: "unraid",
            translation_key: "virtual_machine",
          },
          "switch.beta_virtual_machine_windows": {
            entity_id: "switch.beta_virtual_machine_windows",
            device_id: BETA_ID,
            platform: "unraid",
            translation_key: "virtual_machine",
          },
          "switch.beta_virtual_machine_ha": {
            entity_id: "switch.beta_virtual_machine_ha",
            device_id: BETA_ID,
            platform: "unraid",
            translation_key: "virtual_machine",
          },
          "switch.foreign_docker_container_other": {
            entity_id: "switch.foreign_docker_container_other",
            device_id: "00000000000000000000000000000099",
            platform: "other",
            translation_key: "docker_container",
          },
        }
      : {
          "switch.foreign_docker_container_other": {
            entity_id: "switch.foreign_docker_container_other",
            device_id: "00000000000000000000000000000099",
            platform: "other",
            translation_key: "docker_container",
          },
        };

    return {
      states,
      entities,
      devices: {
        [ALPHA_ID]: {
          id: ALPHA_ID,
          name: "Alpha",
          identifiers: [["unraid", "uuid-alpha"]],
        },
        [BETA_ID]: {
          id: BETA_ID,
          name: "Beta",
          identifiers: [["unraid", "uuid-beta"]],
        },
      },
      callService: vi.fn().mockResolvedValue(undefined),
    };
  }

  it.each([
    [
      UnraidStorageCardEditor,
      "custom:unraid-storage-card",
      ["server", "title", "default_sort", "read_only"],
    ],
    [
      UnraidDockerCardEditor,
      "custom:unraid-docker-card",
      [
        "server",
        "title",
        "view_mode",
        "default_filter",
        "default_sort",
        "show_icons",
        "read_only",
        "protected_containers",
      ],
    ],
    [
      UnraidVmCardEditor,
      "custom:unraid-vm-card",
      [
        "server",
        "title",
        "view_mode",
        "default_filter",
        "default_sort",
        "read_only",
        "protected_vms",
      ],
    ],
    [
      UnraidDashboardCardEditor,
      "custom:unraid-dashboard-card",
      [
        "server",
        "title",
        "view_mode",
        "default_filter",
        "show_system_info",
        "show_icons",
        "read_only",
        "protected_containers",
        "protected_vms",
      ],
    ],
    [UnraidServerCardEditor, "custom:unraid-server-card", ["server", "title", "show_system_info"]],
    [UnraidSharesCardEditor, "custom:unraid-shares-card", ["server", "title"]],
    [UnraidNetworkCardEditor, "custom:unraid-network-card", ["server", "title"]],
    [UnraidUpsCardEditor, "custom:unraid-ups-card", ["server", "title"]],
  ])("exposes exact schema fields for %s", async (Editor, type, expectedFields) => {
    const editor = new Editor();
    editor.setConfig({ type });
    editor.hass = makeMultiServerHass();
    document.body.append(editor);
    await editor.updateComplete;
    expect(formFields(editor)).toEqual(expectedFields);
  });

  it.each([true, false])(
    "scopes standalone protected pickers to the selected server and unions dashboard pickers (registry=%s)",
    async (withRegistry) => {
      const hass = makeMultiServerHass(withRegistry);

      const dockerBeta = new UnraidDockerCardEditor();
      dockerBeta.setConfig({ type: "custom:unraid-docker-card", server: BETA_ID });
      dockerBeta.hass = hass;
      document.body.append(dockerBeta);
      await dockerBeta.updateComplete;
      const dockerField = haForm(dockerBeta).schema!.find((f) => f.name === "protected_containers")!;
      expect(dockerField.selector).toEqual({
        select: {
          mode: "dropdown",
          multiple: true,
          custom_value: true,
          options: [
            { value: "plex", label: "plex" },
            { value: "radarr", label: "radarr" },
          ],
        },
      });

      // Default server (none configured) scopes to first server (Alpha)
      const dockerDefault = new UnraidDockerCardEditor();
      dockerDefault.setConfig({ type: "custom:unraid-docker-card" });
      dockerDefault.hass = hass;
      document.body.append(dockerDefault);
      await dockerDefault.updateComplete;
      expect(selectOptions(dockerDefault, "protected_containers")).toEqual(["plex", "sonarr"]);

      const vmBeta = new UnraidVmCardEditor();
      vmBeta.setConfig({ type: "custom:unraid-vm-card", server: BETA_ID });
      vmBeta.hass = hass;
      document.body.append(vmBeta);
      await vmBeta.updateComplete;
      const vmField = haForm(vmBeta).schema!.find((f) => f.name === "protected_vms")!;
      expect(vmField.selector).toEqual({
        select: {
          mode: "dropdown",
          multiple: true,
          custom_value: true,
          options: [
            { value: "Home Assistant", label: "Home Assistant" },
            { value: "Windows", label: "Windows" },
          ],
        },
      });

      const dashboard = new UnraidDashboardCardEditor();
      dashboard.setConfig({ type: "custom:unraid-dashboard-card", server: ALPHA_ID });
      dashboard.hass = hass;
      document.body.append(dashboard);
      await dashboard.updateComplete;
      expect(selectOptions(dashboard, "protected_containers")).toEqual([
        "plex",
        "radarr",
        "sonarr",
      ]);
      expect(selectOptions(dashboard, "protected_vms")).toEqual([
        "Home Assistant",
        "Ubuntu",
        "Windows",
      ]);
    }
  );

  it("saves safety fields cleanly without polluting YAML defaults and keeps schema reference stable", async () => {
    const hass = makeMultiServerHass();
    const editor = new UnraidDashboardCardEditor();
    editor.setConfig({ type: "custom:unraid-dashboard-card" });
    editor.hass = hass;
    document.body.append(editor);
    await editor.updateComplete;

    const form = haForm(editor);
    expect(form.computeLabel!({ name: "read_only" })).toBe("Read-only mode");
    expect(form.computeLabel!({ name: "protected_containers" })).toBe("Protected containers");
    expect(form.computeLabel!({ name: "protected_vms" })).toBe("Protected virtual machines");
    expect(form.computeHelper!({ name: "read_only" })).toBeTruthy();
    expect(form.computeHelper!({ name: "protected_containers" })).toBeTruthy();
    expect(form.computeHelper!({ name: "protected_vms" })).toBeTruthy();

    const initialSchema = form.schema;
    editor.hass = { ...hass };
    await editor.updateComplete;
    expect(haForm(editor).schema).toBe(initialSchema);

    const saved: Record<string, unknown>[] = [];
    editor.addEventListener("config-changed", (ev) =>
      saved.push((ev as CustomEvent).detail.config)
    );

    // Editing title with cloned default arrays must not pollute YAML
    editForm(editor, {
      title: "Rack",
      protected_containers: [],
      protected_vms: [],
    });
    expect(saved.at(-1)).toEqual({
      type: "custom:unraid-dashboard-card",
      title: "Rack",
    });

    // Setting read_only and protected lists normalizes whitespace & deduplicates
    editForm(editor, {
      read_only: true,
      protected_containers: ["plex", "  offline-app  ", "plex", ""],
      protected_vms: ["Home Assistant"],
    });
    expect(saved.at(-1)).toEqual({
      type: "custom:unraid-dashboard-card",
      title: "Rack",
      read_only: true,
      protected_containers: ["plex", "offline-app"],
      protected_vms: ["Home Assistant"],
    });

    // Clearing protected_containers removes the key
    await editor.updateComplete;
    editForm(editor, { protected_containers: [] });
    expect(saved.at(-1)).toEqual({
      type: "custom:unraid-dashboard-card",
      title: "Rack",
      read_only: true,
      protected_vms: ["Home Assistant"],
    });
  });

  it.each([
    ["custom:unraid-storage-card", { read_only: "yes" }, "read_only"],
    ["custom:unraid-docker-card", { read_only: 1 }, "read_only"],
    ["custom:unraid-docker-card", { protected_containers: "plex" }, "protected_containers"],
    ["custom:unraid-docker-card", { protected_containers: [123] }, "protected_containers"],
    ["custom:unraid-docker-card", { protected_containers: ["  "] }, "protected_containers"],
    ["custom:unraid-vm-card", { protected_vms: "HA" }, "protected_vms"],
    ["custom:unraid-vm-card", { protected_vms: [""] }, "protected_vms"],
    ["custom:unraid-dashboard-card", { read_only: "true" }, "read_only"],
    ["custom:unraid-dashboard-card", { protected_containers: [null] }, "protected_containers"],
    ["custom:unraid-dashboard-card", { protected_vms: {} }, "protected_vms"],
  ])(
    "assertCardConfig rejects invalid %s config %j",
    (type, badFields, expectedMessage) => {
      const editor = new UnraidDashboardCardEditor();
      expect(() => editor.setConfig({ type, ...badFields } as never)).toThrow(expectedMessage);
    }
  );

  it("assertCardConfig accepts valid safety fields and ignores unowned fields on other cards", () => {
    const dashboardEditor = new UnraidDashboardCardEditor();
    expect(() =>
      dashboardEditor.setConfig({
        type: "custom:unraid-dashboard-card",
        read_only: true,
        protected_containers: ["plex"],
        protected_vms: ["Home Assistant"],
      })
    ).not.toThrow();

    const storageEditor = new UnraidStorageCardEditor();
    expect(() =>
      storageEditor.setConfig({
        type: "custom:unraid-storage-card",
        read_only: false,
        protected_containers: "ignored-here" as never,
      })
    ).not.toThrow();
  });

  it("discovers workloads without registered devices and falls back to friendly name or slug", async () => {
    const hass = createMockHass();
    hass.devices = {};
    hass.states["switch.cube_docker_container_plex"]!.attributes = {
      friendly_name: "Friendly Plex",
    };
    hass.states["switch.cube_docker_container_rawslug"] = {
      entity_id: "switch.cube_docker_container_rawslug",
      state: "off",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };

    const editor = new UnraidDockerCardEditor();
    editor.setConfig({ type: "custom:unraid-docker-card" });
    editor.hass = hass;
    document.body.append(editor);
    await editor.updateComplete;
    expect(selectOptions(editor, "protected_containers")).toEqual([
      "Friendly Plex",
      "rawslug",
    ]);
  });
});

describe("server overview health summary banner (#513)", () => {
  afterEach(() => document.body.replaceChildren());

  it("renders collapsed by default with healthy summary and expands into clickable more-info rows", async () => {
    const card = new UnraidServerCard();
    const hass = createMockHass();
    card.setConfig({ type: "custom:unraid-server-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    const toggle = card.shadowRoot!.querySelector<HTMLButtonElement>(".health-toggle");
    expect(toggle).not.toBeNull();
    expect(toggle!.getAttribute("aria-expanded")).toBe("false");
    expect(toggle!.getAttribute("aria-controls")).toBe("health-summary-panel");
    expect(toggle!.textContent).toContain("All systems healthy");

    const panel = card.shadowRoot!.querySelector<HTMLElement>("#health-summary-panel");
    expect(panel).not.toBeNull();
    expect(panel!.hidden).toBe(true);

    toggle!.click();
    await card.updateComplete;

    expect(toggle!.getAttribute("aria-expanded")).toBe("true");
    expect(panel!.hidden).toBe(false);

    const rows = [...panel!.querySelectorAll<HTMLButtonElement>("button.health-row")];
    expect(rows.length).toBeGreaterThanOrEqual(3);

    const moreInfo: string[] = [];
    card.addEventListener("hass-more-info", (event) => {
      moreInfo.push((event as CustomEvent<{ entityId: string }>).detail.entityId);
    });
    const arrayRow = rows.find((row) => row.textContent!.includes("Array"))!;
    arrayRow.click();
    expect(moreInfo).toEqual(["sensor.cube_array_state"]);
  });

  it("stays collapsed by default even when degraded and reports error and warning counts", async () => {
    const card = new UnraidServerCard();
    const hass = createMockHass();
    hass.states["sensor.cube_array_state"]!.state = "stopped";
    hass.states["sensor.cube_notifications_unread_warning"] = {
      entity_id: "sensor.cube_notifications_unread_warning",
      state: "2",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    hass.states["sensor.cube_last_parity_check_errors"] = {
      entity_id: "sensor.cube_last_parity_check_errors",
      state: "4",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    card.setConfig({ type: "custom:unraid-server-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    const toggle = card.shadowRoot!.querySelector<HTMLButtonElement>(".health-toggle")!;
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.classList.contains("health-error")).toBe(true);
    expect(toggle.textContent).toContain("1 error, 2 warnings");
    expect(
      card.shadowRoot!.querySelector<HTMLElement>("#health-summary-panel")!.hidden
    ).toBe(true);
  });

  it("omits the health summary banner completely when no health entities exist", async () => {
    const card = new UnraidServerCard();
    const hass = createMockHass();
    hass.states = {};
    card.setConfig({ type: "custom:unraid-server-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    expect(card.shadowRoot!.querySelector(".health-summary")).toBeNull();
  });

  it("omits categories whose monitoring entities are absent and flags unavailable health entities as warnings", async () => {
    const card = new UnraidServerCard();
    const hass = createMockHass();
    hass.states = {
      "sensor.cube_array_state": {
        entity_id: "sensor.cube_array_state",
        state: "unavailable",
        attributes: {},
        last_changed: "",
        last_updated: "",
      },
      "binary_sensor.cube_parity_valid": {
        entity_id: "binary_sensor.cube_parity_valid",
        state: "unavailable",
        attributes: {},
        last_changed: "",
        last_updated: "",
      },
    };
    card.setConfig({ type: "custom:unraid-server-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    const toggle = card.shadowRoot!.querySelector<HTMLButtonElement>(".health-toggle")!;
    expect(toggle.classList.contains("health-warning")).toBe(true);
    expect(toggle.textContent).toContain("2 warnings");

    toggle.click();
    await card.updateComplete;
    const labels = [
      ...card.shadowRoot!.querySelectorAll(".health-check-label"),
    ].map((el) => el.textContent!.trim());
    // Disks, Notifications, and UPS are omitted because none of their entities exist
    expect(labels).toEqual(["Array", "Parity"]);
  });

  it("classifies array_started binary sensor, parity_valid errors, and notification alerts/warnings", async () => {
    const card = new UnraidServerCard();
    const hass = createMockHass();
    delete hass.states["sensor.cube_array_state"];
    hass.states["binary_sensor.cube_array_started"] = {
      entity_id: "binary_sensor.cube_array_started",
      state: "off",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    hass.states["binary_sensor.cube_parity_valid"]!.state = "on";
    hass.states["sensor.cube_notifications_unread_alert"] = {
      entity_id: "sensor.cube_notifications_unread_alert",
      state: "2",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    hass.states["sensor.cube_notifications_unread_warning"] = {
      entity_id: "sensor.cube_notifications_unread_warning",
      state: "1",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    card.setConfig({ type: "custom:unraid-server-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    const toggle = card.shadowRoot!.querySelector<HTMLButtonElement>(".health-toggle")!;
    expect(toggle.textContent).toContain("3 errors");
    toggle.click();
    await card.updateComplete;

    const rows = [
      ...card.shadowRoot!.querySelectorAll<HTMLButtonElement>("button.health-row"),
    ];
    const details: string[] = [];
    card.addEventListener("hass-more-info", (e) =>
      details.push((e as CustomEvent<{ entityId: string }>).detail.entityId)
    );

    const arrayRow = rows.find((r) => r.textContent!.includes("Array"))!;
    expect(arrayRow.classList.contains("health-row-error")).toBe(true);
    expect(arrayRow.textContent).toContain("Stopped");
    arrayRow.click();

    const parityRow = rows.find((r) => r.textContent!.includes("Parity"))!;
    expect(parityRow.classList.contains("health-row-error")).toBe(true);
    expect(parityRow.textContent).toContain("Invalid");
    parityRow.click();

    const notifRow = rows.find((r) => r.textContent!.includes("Notifications"))!;
    expect(notifRow.classList.contains("health-row-error")).toBe(true);
    expect(notifRow.textContent).toContain("2 alerts, 1 warning");
    notifRow.click();

    expect(details).toEqual([
      "binary_sensor.cube_array_started",
      "binary_sensor.cube_parity_valid",
      "sensor.cube_notifications_unread_alert",
    ]);
  });

  it("classifies disk health problems, disk error counts, unavailable disks, and HDD vs SSD/NVMe thermal thresholds (including °F)", async () => {
    const card = new UnraidServerCard();
    const hass = storageFixture();
    hass.states["binary_sensor.cube_parity_valid"]!.state = "off";
    // Disk 1 (HDD, spinning, device sdc): 135°F (~57.2°C > 55°C HDD critical) -> Error
    hass.states["sensor.cube_disk_disk1_temp_2"]!.state = "135";
    hass.states["sensor.cube_disk_disk1_temp_2"]!.attributes = {
      unit_of_measurement: "°F",
      device: "sdc",
      rotational: true,
      spinning: true,
    };

    // Disk 2 (HDD, spinning): 2 errors via num_errors -> Warning
    hass.states["sensor.cube_disk_disk2_usage_2"]!.attributes.num_errors = 2;
    hass.states["sensor.cube_disk_disk2_usage_2"]!.attributes.spin_state = "active";

    // Cache NVMe (SSD, spinning): 58°C (<= 60°C SSD warning -> Healthy!)
    hass.states["sensor.cube_disk_cache_pool_2_temperature_2"]!.state = "58";
    hass.states["sensor.cube_disk_cache_pool_2_temperature_2"]!.attributes.rotational = false;
    hass.states["sensor.cube_disk_cache_pool_2_temperature_2"]!.attributes.transport = "nvme";

    // Standby HDD with stale high temp attribute -> ignored (Healthy!)
    hass.states["sensor.cube_disk_disk3_usage"] = {
      entity_id: "sensor.cube_disk_disk3_usage",
      state: "10",
      attributes: {
        friendly_name: "Cube Disk disk3 usage",
        device: "sdj",
        spin_state: "standby",
        temperature_celsius: 65,
        rotational: true,
      },
      last_changed: "",
      last_updated: "",
    };
    hass.entities!["sensor.cube_disk_disk3_usage"] = {
      entity_id: "sensor.cube_disk_disk3_usage",
      device_id: "dev_1",
      platform: "unraid",
      translation_key: "disk_usage",
    };

    // Disk 4 health problem -> Error
    hass.states["binary_sensor.cube_disk_disk4_health"] = {
      entity_id: "binary_sensor.cube_disk_disk4_health",
      state: "on",
      attributes: {
        friendly_name: "Cube Disk disk4 health",
        device: "sdg",
        status: "DISK_DSBL",
      },
      last_changed: "",
      last_updated: "",
    };
    hass.entities!["binary_sensor.cube_disk_disk4_health"] = {
      entity_id: "binary_sensor.cube_disk_disk4_health",
      device_id: "dev_1",
      platform: "unraid",
      translation_key: "disk_health",
    };

    // Disk 5 health unavailable -> Warning
    hass.states["binary_sensor.cube_disk_disk5_health"] = {
      entity_id: "binary_sensor.cube_disk_disk5_health",
      state: "unavailable",
      attributes: {
        friendly_name: "Cube Disk disk5 health",
        device: "sdh",
      },
      last_changed: "",
      last_updated: "",
    };
    hass.entities!["binary_sensor.cube_disk_disk5_health"] = {
      entity_id: "binary_sensor.cube_disk_disk5_health",
      device_id: "dev_1",
      platform: "unraid",
      translation_key: "disk_health",
    };

    card.setConfig({ type: "custom:unraid-server-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    const toggle = card.shadowRoot!.querySelector<HTMLButtonElement>(".health-toggle")!;
    expect(toggle.textContent).toContain("2 errors, 2 warnings");

    toggle.click();
    await card.updateComplete;

    const diskRows = [
      ...card.shadowRoot!.querySelectorAll<HTMLButtonElement>("button.health-row"),
    ].filter((r) => r.textContent!.includes("Disk "));
    expect(diskRows.map((r) => r.textContent!.replace(/\s+/g, " ").trim())).toEqual([
      "Disk 1 135°F (critical)",
      "Disk 4 Health problem",
      "Disk 2 2 errors",
      "Disk 5 Unavailable",
    ]);

    const moreInfo: string[] = [];
    card.addEventListener("hass-more-info", (e) =>
      moreInfo.push((e as CustomEvent<{ entityId: string }>).detail.entityId)
    );
    diskRows[0]!.click();
    diskRows[1]!.click();
    expect(moreInfo).toEqual([
      "sensor.cube_disk_disk1_temp_2",
      "binary_sensor.cube_disk_disk4_health",
    ]);
  });

  it("classifies SSD/NVMe warning (>60°C) and critical (>70°C) temperatures accurately", async () => {
    const card = new UnraidServerCard();
    const hass = createMockHass();
    hass.states["sensor.cube_disk_disk1_usage"]!.attributes.rotational = false;
    hass.states["sensor.cube_disk_disk1_temperature"]!.state = "61";
    card.setConfig({ type: "custom:unraid-server-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    let toggle = card.shadowRoot!.querySelector<HTMLButtonElement>(".health-toggle")!;
    expect(toggle.classList.contains("health-warning")).toBe(true);
    expect(toggle.textContent).toContain("1 warning");

    hass.states["sensor.cube_disk_disk1_temperature"]!.state = "71";
    card.hass = { ...hass };
    await card.updateComplete;

    toggle = card.shadowRoot!.querySelector<HTMLButtonElement>(".health-toggle")!;
    expect(toggle.classList.contains("health-error")).toBe(true);
    expect(toggle.textContent).toContain("1 error");
  });

  it.each([
    ["ONLINE", "healthy", "All systems healthy"],
    ["OL", "healthy", "All systems healthy"],
    ["OL CHRG", "healthy", "All systems healthy"],
    ["OL TRIM", "healthy", "All systems healthy"],
    ["ONBATT", "warning", "1 warning"],
    ["OB", "warning", "1 warning"],
    ["OB DISCHRG", "warning", "1 warning"],
    ["DISCHRG", "warning", "1 warning"],
    ["LOWBATT", "error", "1 error"],
    ["OB LB", "error", "1 error"],
    ["FSD", "error", "1 error"],
    ["OVERLOAD", "error", "1 error"],
    ["RB", "error", "1 error"],
    ["OFFLINE", "error", "1 error"],
    ["FAULT", "error", "1 error"],
    ["COMMLOST", "error", "1 error"],
    ["unavailable", "warning", "1 warning"],
  ])(
    "classifies UPS status %s as %s (%s)",
    async (upsStatus, expectedSeverity, expectedSummary) => {
      const card = new UnraidServerCard();
      const hass = createMockHass();
      hass.states["sensor.cube_ups_status"] = {
        entity_id: "sensor.cube_ups_status",
        state: upsStatus!,
        attributes: {},
        last_changed: "",
        last_updated: "",
      };
      card.setConfig({ type: "custom:unraid-server-card" });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      const toggle =
        card.shadowRoot!.querySelector<HTMLButtonElement>(".health-toggle")!;
      expect(toggle.classList.contains(`health-${expectedSeverity}`)).toBe(true);
      expect(toggle.textContent).toContain(expectedSummary);
    }
  );

  it("classifies ups_connected off as an error and omits UPS when neither UPS health entity exists", async () => {
    const card = new UnraidServerCard();
    const hass = createMockHass();
    card.setConfig({ type: "custom:unraid-server-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    // Default createMockHass has ups_battery & ups_load, but NO ups_connected/ups_status
    card.shadowRoot!.querySelector<HTMLButtonElement>(".health-toggle")!.click();
    await card.updateComplete;
    expect(card.shadowRoot!.querySelector("#health-summary-panel")!.textContent).not.toContain(
      "UPS"
    );

    hass.states["binary_sensor.cube_ups_connected"] = {
      entity_id: "binary_sensor.cube_ups_connected",
      state: "off",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    card.hass = { ...hass };
    await card.updateComplete;

    const toggle = card.shadowRoot!.querySelector<HTMLButtonElement>(".health-toggle")!;
    expect(toggle.classList.contains("health-error")).toBe(true);
    expect(toggle.textContent).toContain("1 error");
    const upsRow = [
      ...card.shadowRoot!.querySelectorAll<HTMLButtonElement>("button.health-row"),
    ].find((r) => r.textContent!.includes("UPS"))!;
    expect(upsRow.textContent).toContain("Disconnected");
  });
});

describe("server overview service summary chips (#513)", () => {
  afterEach(() => document.body.replaceChildren());

  it("renders non-interactive Docker and VM chips on standalone server card excluding autostart and paused workloads", async () => {
    const card = new UnraidServerCard();
    const hass = createMockHass();
    hass.states["switch.cube_docker_container_plex"]!.attributes.status = "RUNNING";
    hass.states["switch.cube_docker_container_sleeping"] = {
      entity_id: "switch.cube_docker_container_sleeping",
      state: "on",
      attributes: { container_name: "sleeping", status: "PAUSED" },
      last_changed: "",
      last_updated: "",
    };
    hass.states["switch.cube_docker_container_stopped"] = {
      entity_id: "switch.cube_docker_container_stopped",
      state: "off",
      attributes: { container_name: "stopped", status: "EXITED" },
      last_changed: "",
      last_updated: "",
    };
    hass.states["switch.cube_docker_container_autostart_plex"] = {
      entity_id: "switch.cube_docker_container_autostart_plex",
      state: "on",
      attributes: { container_name: "plex" },
      last_changed: "",
      last_updated: "",
    };
    hass.states["switch.cube_virtual_machine_paused"] = {
      entity_id: "switch.cube_virtual_machine_paused",
      state: "on",
      attributes: { vm_name: "Paused VM", state: "paused" },
      last_changed: "",
      last_updated: "",
    };
    hass.states["switch.cube_virtual_machine_stopped"] = {
      entity_id: "switch.cube_virtual_machine_stopped",
      state: "off",
      attributes: { vm_name: "Stopped VM", state: "shutoff" },
      last_changed: "",
      last_updated: "",
    };
    hass.states["sensor.cube_virtual_machine_status_paused"] = {
      entity_id: "sensor.cube_virtual_machine_status_paused",
      state: "paused",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    hass.entities = {
      "switch.cube_docker_container_plex": {
        entity_id: "switch.cube_docker_container_plex",
        device_id: "dev_1",
        platform: "unraid",
        translation_key: "docker_container",
      },
      "switch.cube_docker_container_sleeping": {
        entity_id: "switch.cube_docker_container_sleeping",
        device_id: "dev_1",
        platform: "unraid",
        translation_key: "docker_container",
      },
      "switch.cube_docker_container_stopped": {
        entity_id: "switch.cube_docker_container_stopped",
        device_id: "dev_1",
        platform: "unraid",
        translation_key: "docker_container",
      },
      "switch.cube_docker_container_autostart_plex": {
        entity_id: "switch.cube_docker_container_autostart_plex",
        device_id: "dev_1",
        platform: "unraid",
        translation_key: "docker_container_autostart",
      },
      "switch.cube_virtual_machine_ha": {
        entity_id: "switch.cube_virtual_machine_ha",
        device_id: "dev_1",
        platform: "unraid",
        translation_key: "virtual_machine",
      },
      "switch.cube_virtual_machine_paused": {
        entity_id: "switch.cube_virtual_machine_paused",
        device_id: "dev_1",
        platform: "unraid",
        translation_key: "virtual_machine",
      },
      "switch.cube_virtual_machine_stopped": {
        entity_id: "switch.cube_virtual_machine_stopped",
        device_id: "dev_1",
        platform: "unraid",
        translation_key: "virtual_machine",
      },
      "sensor.cube_virtual_machine_status_paused": {
        entity_id: "sensor.cube_virtual_machine_status_paused",
        device_id: "dev_1",
        platform: "unraid",
        translation_key: "virtual_machine_status",
      },
    };

    card.setConfig({ type: "custom:unraid-server-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    const chips = [...card.shadowRoot!.querySelectorAll(".service-chip")];
    expect(chips).toHaveLength(2);
    expect(chips.every((chip) => chip.tagName !== "BUTTON")).toBe(true);
    expect(chips[0]!.textContent!.replace(/\s+/g, " ").trim()).toBe(
      "Docker 1 of 3 running"
    );
    expect(chips[1]!.textContent!.replace(/\s+/g, " ").trim()).toBe(
      "Virtual Machines 1 of 3 running"
    );
  });

  it("omits Docker or VM chips when those workload entities do not exist", async () => {
    const card = new UnraidServerCard();
    const hass = createMockHass();
    delete hass.states["switch.cube_docker_container_plex"];
    card.setConfig({ type: "custom:unraid-server-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    let chips = [...card.shadowRoot!.querySelectorAll(".service-chip")];
    expect(chips).toHaveLength(1);
    expect(chips[0]!.textContent).toContain("Virtual Machines");

    delete hass.states["switch.cube_virtual_machine_ha"];
    card.hass = { ...hass };
    await card.updateComplete;

    chips = [...card.shadowRoot!.querySelectorAll(".service-chip")];
    expect(chips).toHaveLength(0);
    expect(card.shadowRoot!.querySelector(".service-chips")).toBeNull();
  });

  it("renders interactive chips inside UnraidDashboardCard that switch to Docker and VMs tabs", async () => {
    const dashboard = new UnraidDashboardCard();
    const hass = createMockHass();
    dashboard.setConfig({ type: "custom:unraid-dashboard-card" });
    dashboard.hass = hass;
    document.body.append(dashboard);
    await dashboard.updateComplete;

    const overview = dashboard.shadowRoot!.querySelector<UnraidServerCard>(
      "unraid-server-card"
    )!;
    await overview.updateComplete;

    const dockerChip = overview.shadowRoot!.querySelector<HTMLButtonElement>(
      "button.service-chip[data-tab='docker']"
    );
    expect(dockerChip).not.toBeNull();
    expect(dockerChip!.textContent!.replace(/\s+/g, " ").trim()).toBe(
      "Docker 1 of 1 running"
    );

    dockerChip!.click();
    await dashboard.updateComplete;

    expect(
      dashboard.shadowRoot!
        .querySelector<HTMLButtonElement>("#tab-docker")!
        .getAttribute("aria-selected")
    ).toBe("true");
    expect(dashboard.shadowRoot!.querySelector("unraid-docker-card")).not.toBeNull();

    // Switch back to overview and jump to VMs tab
    dashboard.shadowRoot!.querySelector<HTMLButtonElement>("#tab-overview")!.click();
    await dashboard.updateComplete;
    const overview2 = dashboard.shadowRoot!.querySelector<UnraidServerCard>(
      "unraid-server-card"
    )!;
    await overview2.updateComplete;

    const vmChip = overview2.shadowRoot!.querySelector<HTMLButtonElement>(
      "button.service-chip[data-tab='vms']"
    );
    expect(vmChip).not.toBeNull();
    vmChip!.click();
    await dashboard.updateComplete;

    expect(
      dashboard.shadowRoot!
        .querySelector<HTMLButtonElement>("#tab-vms")!
        .getAttribute("aria-selected")
    ).toBe("true");
    expect(dashboard.shadowRoot!.querySelector("unraid-vm-card")).not.toBeNull();
  });
});

function createMultiServerHass(): HomeAssistant {
  const hass = createMockHass();
  hass.devices = {
    dev_1: {
      id: "dev_1",
      name: "Cube",
      identifiers: [["unraid", "uuid-1"]],
      model: "Custom Server",
      sw_version: "7.3.2",
    },
    dev_2: {
      id: "dev_2",
      name: "Vault",
      name_by_user: "Backup Vault",
      identifiers: [["unraid", "uuid-2"]],
      model: "Rack Server",
      sw_version: "7.3.2",
    },
    non_unraid: {
      id: "dev_other",
      name: "Hue Bridge",
      identifiers: [["hue", "hue-1"]],
    },
  };
  hass.states["sensor.vault_cpu_usage"] = {
    entity_id: "sensor.vault_cpu_usage",
    state: "64",
    attributes: { friendly_name: "Vault CPU Usage", cpu_model: "AMD EPYC" },
    last_changed: "",
    last_updated: "",
  };
  hass.states["sensor.vault_array_state"] = {
    entity_id: "sensor.vault_array_state",
    state: "stopped",
    attributes: {},
    last_changed: "",
    last_updated: "",
  };
  hass.states["switch.vault_docker_container_radarr"] = {
    entity_id: "switch.vault_docker_container_radarr",
    state: "on",
    attributes: { container_name: "radarr", status: "RUNNING" },
    last_changed: "",
    last_updated: "",
  };
  hass.entities = {
    "sensor.cube_cpu_usage": {
      entity_id: "sensor.cube_cpu_usage",
      device_id: "dev_1",
      platform: "unraid",
      translation_key: "cpu_usage",
    },
    "sensor.cube_array_state": {
      entity_id: "sensor.cube_array_state",
      device_id: "dev_1",
      platform: "unraid",
      translation_key: "array_state",
    },
    "switch.cube_docker_container_plex": {
      entity_id: "switch.cube_docker_container_plex",
      device_id: "dev_1",
      platform: "unraid",
      translation_key: "docker_container",
    },
    "sensor.vault_cpu_usage": {
      entity_id: "sensor.vault_cpu_usage",
      device_id: "dev_2",
      platform: "unraid",
      translation_key: "cpu_usage",
    },
    "sensor.vault_array_state": {
      entity_id: "sensor.vault_array_state",
      device_id: "dev_2",
      platform: "unraid",
      translation_key: "array_state",
    },
    "switch.vault_docker_container_radarr": {
      entity_id: "switch.vault_docker_container_radarr",
      device_id: "dev_2",
      platform: "unraid",
      translation_key: "docker_container",
    },
  };
  return hass;
}

describe("unified dashboard multi-server switcher (#513)", () => {
  afterEach(() => document.body.replaceChildren());

  it("hides the server switcher when 0 or 1 Unraid server device exists", async () => {
    const dashboard = new UnraidDashboardCard();
    const hass = createMockHass();
    dashboard.setConfig({ type: "custom:unraid-dashboard-card" });
    dashboard.hass = hass;
    document.body.append(dashboard);
    await dashboard.updateComplete;

    expect(dashboard.shadowRoot!.querySelector("select.server-switcher")).toBeNull();

    dashboard.hass = { ...hass, devices: {} };
    await dashboard.updateComplete;
    expect(dashboard.shadowRoot!.querySelector("select.server-switcher")).toBeNull();
  });

  it("shows header server switcher for 2+ servers, initializes from config.server, preserves active tab, and never touches localStorage", async () => {
    const setItemSpy = vi.spyOn(Storage.prototype, "setItem");
    try {
      const dashboard = new UnraidDashboardCard();
      const hass = createMultiServerHass();
      dashboard.setConfig({
        type: "custom:unraid-dashboard-card",
        server: "dev_2",
      });
      dashboard.hass = hass;
      document.body.append(dashboard);
      await dashboard.updateComplete;

      const select = dashboard.shadowRoot!.querySelector<HTMLSelectElement>(
        "select.server-switcher"
      );
      expect(select).not.toBeNull();
      expect(select!.options).toHaveLength(2);
      expect(select!.value).toBe("dev_2");
      expect(
        dashboard.shadowRoot!.querySelector(".header-title")!.textContent
      ).toContain("Backup Vault");

      // Switch to Docker tab first -> should show Vault's radarr container
      dashboard.shadowRoot!
        .querySelector<HTMLButtonElement>("#tab-docker")!
        .click();
      await dashboard.updateComplete;
      let dockerCard =
        dashboard.shadowRoot!.querySelector<UnraidDockerCard>("unraid-docker-card")!;
      await dockerCard.updateComplete;
      expect(dockerCard.shadowRoot!.textContent).toContain("radarr");
      expect(dockerCard.shadowRoot!.textContent).not.toContain("plex");

      // Switch server to Cube (dev_1) -> keeps Docker tab active and renders Cube's plex
      select!.value = "dev_1";
      select!.dispatchEvent(new Event("change", { bubbles: true }));
      await dashboard.updateComplete;

      expect(
        dashboard.shadowRoot!
          .querySelector<HTMLButtonElement>("#tab-docker")!
          .getAttribute("aria-selected")
      ).toBe("true");
      expect(
        dashboard.shadowRoot!.querySelector(".header-title")!.textContent
      ).toContain("Cube");

      dockerCard =
        dashboard.shadowRoot!.querySelector<UnraidDockerCard>("unraid-docker-card")!;
      await dockerCard.updateComplete;
      expect(dockerCard.shadowRoot!.textContent).toContain("plex");
      expect(dockerCard.shadowRoot!.textContent).not.toContain("radarr");

      // External config.server update re-syncs active server
      dashboard.setConfig({
        type: "custom:unraid-dashboard-card",
        server: "Vault",
      });
      await dashboard.updateComplete;
      expect(select!.value).toBe("dev_2");

      expect(setItemSpy).not.toHaveBeenCalled();
    } finally {
      setItemSpy.mockRestore();
    }
  });

  it("keeps standalone cards pinned to their configured server in multi-server setups", async () => {
    const hass = createMultiServerHass();
    const cubeCard = new UnraidServerCard();
    cubeCard.setConfig({ type: "custom:unraid-server-card", server: "dev_1" });
    cubeCard.hass = hass;

    const vaultCard = new UnraidServerCard();
    vaultCard.setConfig({ type: "custom:unraid-server-card", server: "dev_2" });
    vaultCard.hass = hass;

    document.body.append(cubeCard, vaultCard);
    await Promise.all([cubeCard.updateComplete, vaultCard.updateComplete]);

    expect(cubeCard.shadowRoot!.querySelector("select.server-switcher")).toBeNull();
    expect(vaultCard.shadowRoot!.querySelector("select.server-switcher")).toBeNull();
    expect(cubeCard.shadowRoot!.textContent).toContain("15%");
    expect(vaultCard.shadowRoot!.textContent).toContain("64%");
  });
});

describe("Docker card ergonomics (#514)", () => {
  afterEach(() => {
    document.body.replaceChildren();
    delete (window as { loadCardHelpers?: unknown }).loadCardHelpers;
    vi.restoreAllMocks();
  });

  function makeDockerErgonomicsHass(
    containers: Array<{
      slug: string;
      name: string;
      state: "on" | "off" | "unavailable";
      status?: string;
      cpu?: string;
      memUsage?: string;
      memUsed?: { state: string; unit?: string };
      memPct?: string;
      webUiUrl?: unknown;
      iconUrl?: string;
      hasUpdate?: boolean;
      hasRestart?: boolean;
      hasPause?: boolean;
      hasUnpause?: boolean;
    }>
  ): HomeAssistant {
    const hass = createMockHass();
    for (const key of Object.keys(hass.states)) {
      if (key.includes("docker_container") || key.includes("container_")) {
        delete hass.states[key];
      }
    }
    hass.entities = {};
    const add = (
      entity_id: string,
      stateVal: string,
      translation_key: string,
      attributes: Record<string, unknown> = {}
    ) => {
      hass.states[entity_id] = {
        entity_id,
        state: stateVal,
        attributes,
        last_changed: "",
        last_updated: "",
      };
      hass.entities![entity_id] = {
        entity_id,
        device_id: "dev_1",
        platform: "unraid",
        translation_key,
      };
    };

    for (const c of containers) {
      const attrs: Record<string, unknown> = {
        friendly_name: `Cube Container ${c.name}`,
        container_name: c.name,
        status: c.status ?? (c.state === "on" ? "RUNNING" : "EXITED"),
      };
      if (c.webUiUrl !== undefined) attrs.web_ui_url = c.webUiUrl;
      if (c.iconUrl !== undefined) attrs.entity_picture = c.iconUrl;
      add(`switch.cube_docker_container_${c.slug}`, c.state, "docker_container", attrs);

      if (c.cpu !== undefined) {
        add(`sensor.cube_container_${c.slug}_cpu`, c.cpu, "container_cpu", {
          container_name: c.name,
          unit_of_measurement: "%",
        });
      }
      if (c.memUsage !== undefined) {
        add(
          `sensor.cube_container_${c.slug}_memory_usage`,
          c.memUsage,
          "container_memory_usage",
          { container_name: c.name }
        );
      }
      if (c.memUsed !== undefined) {
        add(
          `sensor.cube_container_${c.slug}_memory_used`,
          c.memUsed.state,
          "container_memory_used",
          {
            container_name: c.name,
            ...(c.memUsed.unit ? { unit_of_measurement: c.memUsed.unit } : {}),
          }
        );
      }
      if (c.memPct !== undefined) {
        add(
          `sensor.cube_container_${c.slug}_memory_percent`,
          c.memPct,
          "container_memory_percent",
          { container_name: c.name, unit_of_measurement: "%" }
        );
      }
      if (c.hasUpdate) {
        add(`update.cube_docker_container_update_${c.slug}`, "on", "docker_container_update", {
          container_name: c.name,
        });
      }
      if (c.hasRestart) {
        add(`button.cube_docker_container_restart_${c.slug}`, "unknown", "docker_container_restart", {
          container_name: c.name,
        });
      }
      if (c.hasPause) {
        add(`button.cube_docker_container_pause_${c.slug}`, "unknown", "docker_container_pause", {
          container_name: c.name,
        });
      }
      if (c.hasUnpause) {
        add(`button.cube_docker_container_unpause_${c.slug}`, "unknown", "docker_container_unpause", {
          container_name: c.name,
        });
      }
    }
    return hass;
  }

  describe("Compact view mode and live view switcher", () => {
    it("supports grid, list, and compact view_mode via config and live toolbar switching with aria-pressed", async () => {
      const hass = makeDockerErgonomicsHass([
        {
          slug: "plex",
          name: "plex",
          state: "on",
          cpu: "12.5",
          memUsage: "245.5MiB / 15.61GiB",
          hasRestart: true,
          hasPause: true,
        },
        {
          slug: "sleeping",
          name: "sleeping",
          state: "on",
          status: "PAUSED",
          hasUnpause: true,
        },
        {
          slug: "backup",
          name: "backup",
          state: "off",
        },
      ]);

      const card = new UnraidDockerCard();
      card.setConfig({ type: "custom:unraid-docker-card", view_mode: "compact" });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      // Configured compact view renders .compact-row items and marks Compact button pressed
      expect(card.shadowRoot!.querySelectorAll(".compact-row")).toHaveLength(3);
      expect(card.shadowRoot!.querySelector(".container-grid")).toBeNull();
      expect(card.shadowRoot!.querySelector(".item-list")).toBeNull();

      const gridBtn = card.shadowRoot!.querySelector<HTMLButtonElement>(
        'button[aria-label="Grid view"]'
      )!;
      const listBtn = card.shadowRoot!.querySelector<HTMLButtonElement>(
        'button[aria-label="List view"]'
      )!;
      const compactBtn = card.shadowRoot!.querySelector<HTMLButtonElement>(
        'button[aria-label="Compact view"]'
      )!;
      expect(gridBtn).not.toBeNull();
      expect(listBtn).not.toBeNull();
      expect(compactBtn).not.toBeNull();
      expect(compactBtn.getAttribute("aria-pressed")).toBe("true");
      expect(gridBtn.getAttribute("aria-pressed")).toBe("false");
      expect(listBtn.getAttribute("aria-pressed")).toBe("false");

      // Switch live to grid
      gridBtn.click();
      await card.updateComplete;
      expect(card.shadowRoot!.querySelectorAll(".container-tile")).toHaveLength(3);
      expect(gridBtn.getAttribute("aria-pressed")).toBe("true");
      expect(compactBtn.getAttribute("aria-pressed")).toBe("false");

      // Switch live to list
      listBtn.click();
      await card.updateComplete;
      expect(card.shadowRoot!.querySelectorAll(".list-row")).toHaveLength(3);
      expect(listBtn.getAttribute("aria-pressed")).toBe("true");

      // Switch live back to compact
      compactBtn.click();
      await card.updateComplete;
      expect(card.shadowRoot!.querySelectorAll(".compact-row")).toHaveLength(3);
      expect(compactBtn.getAttribute("aria-pressed")).toBe("true");
    });

    it("supports more-info, actions, read-only mode, and protected containers in compact view", async () => {
      const showConfirmationDialog = vi.fn().mockResolvedValue(true);
      (window as unknown as { loadCardHelpers: () => Promise<unknown> }).loadCardHelpers =
        vi.fn().mockResolvedValue({ showConfirmationDialog });

      const hass = makeDockerErgonomicsHass([
        {
          slug: "plex",
          name: "plex",
          state: "on",
          hasRestart: true,
          hasPause: true,
          hasUpdate: true,
        },
        {
          slug: "sleeping",
          name: "sleeping",
          state: "on",
          status: "PAUSED",
          hasUnpause: true,
        },
        {
          slug: "backup",
          name: "backup",
          state: "off",
        },
      ]);

      const card = new UnraidDockerCard();
      card.setConfig({
        type: "custom:unraid-docker-card",
        view_mode: "compact",
        protected_containers: ["plex"],
      });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      // Protected plex hides power controls and displays lock indicator
      expect(card.shadowRoot!.querySelector('button[aria-label="Stop plex"]')).toBeNull();
      expect(card.shadowRoot!.querySelector('button[aria-label="Pause plex"]')).toBeNull();
      expect(card.shadowRoot!.querySelector('button[aria-label="Restart plex"]')).toBeNull();
      const plexRow = [...card.shadowRoot!.querySelectorAll(".compact-row")].find((r) =>
        r.textContent!.includes("plex")
      )!;
      expect(plexRow.querySelector(".protected-indicator")).not.toBeNull();

      // More-info works on compact row name button
      const details: string[] = [];
      card.addEventListener("hass-more-info", (e) =>
        details.push((e as CustomEvent).detail.entityId)
      );
      plexRow
        .querySelector<HTMLButtonElement>('button[aria-label="Show details for plex, Running"]')!
        .click();
      expect(details).toEqual(["switch.cube_docker_container_plex"]);

      // Unprotected resume & start work in compact view
      card.shadowRoot!.querySelector<HTMLButtonElement>('button[aria-label="Resume sleeping"]')!.click();
      card.shadowRoot!.querySelector<HTMLButtonElement>('button[aria-label="Start backup"]')!.click();
      expect(hass.callService).toHaveBeenCalledWith("button", "press", {
        entity_id: "button.cube_docker_container_unpause_sleeping",
      });
      expect(hass.callService).toHaveBeenCalledWith("switch", "turn_on", {
        entity_id: "switch.cube_docker_container_backup",
      });

      // Read-only hides all service buttons in compact view
      card.setConfig({
        type: "custom:unraid-docker-card",
        view_mode: "compact",
        read_only: true,
      });
      await card.updateComplete;
      expect(card.shadowRoot!.querySelector('button[aria-label="Start backup"]')).toBeNull();
      expect(card.shadowRoot!.querySelector('button[aria-label="Resume sleeping"]')).toBeNull();
    });

    it("exposes compact option in Docker and Dashboard editors and accepts view_mode: compact", async () => {
      for (const [Editor, type] of [
        [UnraidDockerCardEditor, "custom:unraid-docker-card"],
        [UnraidDashboardCardEditor, "custom:unraid-dashboard-card"],
      ] as const) {
        const editor = new Editor();
        editor.setConfig({ type, view_mode: "compact" });
        editor.hass = createMockHass();
        document.body.append(editor);
        await editor.updateComplete;
        expect(selectOptions(editor, "view_mode")).toEqual(["grid", "list", "compact"]);
        expect(haForm(editor).data!.view_mode).toBe("compact");
      }
    });
  });

  describe("Live search and accessible live count", () => {
    it("hides search input when 4 or fewer containers exist and shows labeled search when more than 4 exist", async () => {
      const four = [1, 2, 3, 4].map((i) => ({
        slug: `app${i}`,
        name: `app${i}`,
        state: "on" as const,
      }));
      const card = new UnraidDockerCard();
      card.setConfig({ type: "custom:unraid-docker-card", view_mode: "list" });
      card.hass = makeDockerErgonomicsHass(four);
      document.body.append(card);
      await card.updateComplete;

      expect(card.shadowRoot!.querySelector("#docker-search")).toBeNull();
      expect(card.shadowRoot!.querySelector('label[for="docker-search"]')).toBeNull();

      // Add a 5th container -> search appears with sr-only label
      card.hass = makeDockerErgonomicsHass([
        ...four,
        { slug: "plex", name: "plex", state: "on" },
      ]);
      await card.updateComplete;

      const label = card.shadowRoot!.querySelector('label[for="docker-search"]');
      const input = card.shadowRoot!.querySelector<HTMLInputElement>("#docker-search");
      expect(label).not.toBeNull();
      expect(label!.classList.contains("sr-only")).toBe(true);
      expect(input).not.toBeNull();
      expect(input!.type).toBe("search");
    });

    it("filters case-insensitively on display name and rawName with status tabs and announces live count", async () => {
      const hass = makeDockerErgonomicsHass([
        { slug: "plex", name: "plex-server", state: "on" },
        { slug: "sonarr", name: "sonarr", state: "on" },
        { slug: "radarr", name: "radarr", state: "off" },
        { slug: "bazarr", name: "bazarr", state: "on" },
        { slug: "nginx", name: "nginx-proxy", state: "off" },
      ]);
      const card = new UnraidDockerCard();
      card.setConfig({
        type: "custom:unraid-docker-card",
        view_mode: "list",
        container_labels: { "plex-server": "Media Hub" },
      });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      const status = () =>
        card.shadowRoot!.querySelector<HTMLElement>('.sr-only[aria-live="polite"]');
      expect(status()).not.toBeNull();
      expect(status()!.textContent!.trim()).toBe("Showing 5 of 5 containers");

      const input = card.shadowRoot!.querySelector<HTMLInputElement>("#docker-search")!;

      // Match by custom display name (case-insensitive)
      input.value = "MEDIA";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await card.updateComplete;
      expect(card.shadowRoot!.querySelectorAll(".list-row")).toHaveLength(1);
      expect(card.shadowRoot!.querySelector(".list-row")!.textContent).toContain("Media Hub");
      expect(status()!.textContent!.trim()).toBe("Showing 1 of 5 containers");

      // Match by rawName (case-insensitive)
      input.value = "PLEX";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await card.updateComplete;
      expect(card.shadowRoot!.querySelectorAll(".list-row")).toHaveLength(1);
      expect(status()!.textContent!.trim()).toBe("Showing 1 of 5 containers");

      // Combine search with status tab ("arr" matches sonarr [on], radarr [off], bazarr [on])
      input.value = "ARR";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await card.updateComplete;
      expect(card.shadowRoot!.querySelectorAll(".list-row")).toHaveLength(3);
      expect(status()!.textContent!.trim()).toBe("Showing 3 of 5 containers");

      const stoppedTab = [
        ...card.shadowRoot!.querySelectorAll<HTMLButtonElement>(".tab-btn"),
      ].find((b) => b.textContent!.includes("Stopped"))!;
      stoppedTab.click();
      await card.updateComplete;
      expect(card.shadowRoot!.querySelectorAll(".list-row")).toHaveLength(1);
      expect(card.shadowRoot!.querySelector(".list-row")!.textContent).toContain("radarr");
      expect(status()!.textContent!.trim()).toBe("Showing 1 of 5 containers");

      // Zero matches shows empty state and updates live count
      input.value = "nonexistent";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await card.updateComplete;
      expect(card.shadowRoot!.querySelectorAll(".list-row")).toHaveLength(0);
      expect(card.shadowRoot!.querySelector(".empty-state")!.textContent).toContain(
        "No matching containers"
      );
      expect(status()!.textContent!.trim()).toBe("Showing 0 of 5 containers");
    });
  });

  describe("Live and persistent sorting", () => {
    const rowNames = (card: UnraidDockerCard): string[] =>
      [...card.shadowRoot!.querySelectorAll(".list-row .tile-name")].map((el) =>
        el.textContent!.trim()
      );

    it("sorts by default (status then name), name (A-Z numeric), CPU (high to low), and RAM (high to low)", async () => {
      const hass = makeDockerErgonomicsHass([
        {
          slug: "zeta",
          name: "zeta",
          state: "on",
          cpu: "5.2",
          memUsage: "512 KiB / 16 GiB",
        },
        {
          slug: "app10",
          name: "app10",
          state: "off",
          cpu: "0.0",
          memUsage: "0B / 0B",
        },
        {
          slug: "app2",
          name: "app2",
          state: "on",
          status: "PAUSED",
          cpu: "unknown",
          memUsage: "1.2 GB / 32 GB",
        },
        {
          slug: "alpha",
          name: "Alpha",
          state: "on",
          cpu: "42.8",
          memUsage: "245.5MiB / 15.61GiB",
        },
        {
          slug: "nocpu",
          name: "beta",
          state: "off",
        },
      ]);

      const card = new UnraidDockerCard();
      card.setConfig({ type: "custom:unraid-docker-card", view_mode: "list" });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      // Default: running (Alpha, zeta), paused (app2), stopped (app10, beta)
      expect(rowNames(card)).toEqual(["Alpha", "zeta", "app2", "app10", "beta"]);

      const select = card.shadowRoot!.querySelector<HTMLSelectElement>("#docker-sort")!;
      expect(select).not.toBeNull();
      expect([...select.options].map((o) => o.value)).toEqual([
        "default",
        "name",
        "cpu",
        "ram",
      ]);

      // Name A-Z (case-insensitive, numeric: Alpha, app2, app10, beta, zeta)
      select.value = "name";
      select.dispatchEvent(new Event("change", { bubbles: true }));
      await card.updateComplete;
      expect(rowNames(card)).toEqual(["Alpha", "app2", "app10", "beta", "zeta"]);

      // CPU high -> low: Alpha (42.8), zeta (5.2), app10 (0.0), then missing (app2, beta) in name order
      select.value = "cpu";
      select.dispatchEvent(new Event("change", { bubbles: true }));
      await card.updateComplete;
      expect(rowNames(card)).toEqual(["Alpha", "zeta", "app10", "app2", "beta"]);

      // RAM high -> low: app2 (1.2 GB), Alpha (245.5 MiB), zeta (512 KiB), app10 (0 B), then missing (beta)
      select.value = "ram";
      select.dispatchEvent(new Event("change", { bubbles: true }));
      await card.updateComplete;
      expect(rowNames(card)).toEqual(["app2", "Alpha", "zeta", "app10", "beta"]);
    });

    it("parses container_memory_used units, binary/decimal units up to PiB, and falls back to memory_percent", async () => {
      // 1. container_memory_used takes precedence and handles units
      const usedHass = makeDockerErgonomicsHass([
        { slug: "a", name: "a", state: "on", memUsed: { state: "2", unit: "GiB" } },
        { slug: "b", name: "b", state: "on", memUsed: { state: "500", unit: "MB" } },
        { slug: "c", name: "c", state: "on", memUsed: { state: "1.5", unit: "TiB" } },
        { slug: "d", name: "d", state: "on", memUsage: "2000 KB / 16 GB" },
        { slug: "e", name: "e", state: "on", memUsage: "1 PiB / 2 PiB" },
        { slug: "f", name: "f", state: "on", memUsage: "not-a-size" },
      ]);
      const card = new UnraidDockerCard();
      card.setConfig({
        type: "custom:unraid-docker-card",
        view_mode: "list",
        default_sort: "ram",
      });
      card.hass = usedHass;
      document.body.append(card);
      await card.updateComplete;
      expect(rowNames(card)).toEqual(["e", "c", "a", "b", "d", "f"]);

      // 2. Fallback to container_memory_percent when no byte sensors exist
      const pctHass = makeDockerErgonomicsHass([
        { slug: "low", name: "low", state: "on", memPct: "4.5" },
        { slug: "high", name: "high", state: "on", memPct: "62.1" },
        { slug: "none", name: "none", state: "off" },
      ]);
      card.hass = pctHass;
      await card.updateComplete;
      const select = card.shadowRoot!.querySelector<HTMLSelectElement>("#docker-sort")!;
      expect([...select.options].map((o) => o.value)).toEqual(["default", "name", "ram"]);
      expect(rowNames(card)).toEqual(["high", "low", "none"]);
    });

    it("hides CPU and RAM sort options when no container reports those numeric sensors", async () => {
      const hass = makeDockerErgonomicsHass([
        { slug: "plex", name: "plex", state: "on", cpu: "unavailable", memUsage: "unknown" },
        { slug: "sonarr", name: "sonarr", state: "off" },
      ]);
      const card = new UnraidDockerCard();
      card.setConfig({ type: "custom:unraid-docker-card", view_mode: "list" });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      const select = card.shadowRoot!.querySelector<HTMLSelectElement>("#docker-sort")!;
      expect([...select.options].map((o) => o.value)).toEqual(["default", "name"]);
    });

    it("discovers container CPU and memory sensors by entity_id fallback when entity registry is absent", async () => {
      const hass = createMockHass();
      hass.entities = undefined;
      hass.states["switch.cube_docker_container_alpha"] = {
        entity_id: "switch.cube_docker_container_alpha",
        state: "on",
        attributes: { container_name: "alpha", status: "RUNNING" },
        last_changed: "",
        last_updated: "",
      };
      hass.states["sensor.cube_container_plex_cpu"] = {
        entity_id: "sensor.cube_container_plex_cpu",
        state: "10",
        attributes: { container_name: "plex", unit_of_measurement: "%" },
        last_changed: "",
        last_updated: "",
      };
      hass.states["sensor.cube_container_alpha_cpu"] = {
        entity_id: "sensor.cube_container_alpha_cpu",
        state: "55",
        attributes: { container_name: "alpha", unit_of_measurement: "%" },
        last_changed: "",
        last_updated: "",
      };
      hass.states["sensor.cube_container_plex_memory"] = {
        entity_id: "sensor.cube_container_plex_memory",
        state: "2 GiB / 16 GiB",
        attributes: { container_name: "plex" },
        last_changed: "",
        last_updated: "",
      };
      hass.states["sensor.cube_container_alpha_memory"] = {
        entity_id: "sensor.cube_container_alpha_memory",
        state: "256 MiB / 16 GiB",
        attributes: { container_name: "alpha" },
        last_changed: "",
        last_updated: "",
      };

      const card = new UnraidDockerCard();
      card.setConfig({
        type: "custom:unraid-docker-card",
        view_mode: "list",
        default_sort: "cpu",
      });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      expect(rowNames(card)).toEqual(["alpha", "plex"]);
      const select = card.shadowRoot!.querySelector<HTMLSelectElement>("#docker-sort")!;
      select.value = "ram";
      select.dispatchEvent(new Event("change", { bubbles: true }));
      await card.updateComplete;
      expect(rowNames(card)).toEqual(["plex", "alpha"]);
    });

    it("honors default_sort config, preserves live sort on hass refresh, and re-syncs when config.default_sort changes", async () => {
      const hass = makeDockerErgonomicsHass([
        { slug: "zeta", name: "zeta", state: "on", cpu: "10" },
        { slug: "alpha", name: "alpha", state: "off", cpu: "50" },
      ]);
      const card = new UnraidDockerCard();
      card.setConfig({
        type: "custom:unraid-docker-card",
        view_mode: "list",
        default_sort: "name",
      });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;
      expect(rowNames(card)).toEqual(["alpha", "zeta"]);

      // User changes sort live to default -> preserved across hass update & unrelated config change
      const select = card.shadowRoot!.querySelector<HTMLSelectElement>("#docker-sort")!;
      select.value = "default";
      select.dispatchEvent(new Event("change", { bubbles: true }));
      await card.updateComplete;
      expect(rowNames(card)).toEqual(["zeta", "alpha"]);

      card.hass = { ...hass };
      card.setConfig({
        type: "custom:unraid-docker-card",
        view_mode: "list",
        default_sort: "name",
        title: "Docker",
      });
      await card.updateComplete;
      expect(rowNames(card)).toEqual(["zeta", "alpha"]);

      // Changing default_sort in config re-syncs live sort
      card.setConfig({
        type: "custom:unraid-docker-card",
        view_mode: "list",
        default_sort: "cpu",
      });
      await card.updateComplete;
      expect(rowNames(card)).toEqual(["alpha", "zeta"]);
    });

    it("exposes default_sort only on standalone Docker editor, omits it on Dashboard editor, and validates config", async () => {
      const dockerEditor = new UnraidDockerCardEditor();
      dockerEditor.setConfig({ type: "custom:unraid-docker-card" });
      dockerEditor.hass = createMockHass();
      document.body.append(dockerEditor);
      await dockerEditor.updateComplete;

      expect(formFields(dockerEditor)).toContain("default_sort");
      expect(selectOptions(dockerEditor, "default_sort")).toEqual([
        "default",
        "name",
        "cpu",
        "ram",
      ]);
      expect(haForm(dockerEditor).data!.default_sort).toBe("default");

      const saved: Record<string, unknown>[] = [];
      dockerEditor.addEventListener("config-changed", (ev) =>
        saved.push((ev as CustomEvent).detail.config)
      );
      editForm(dockerEditor, { default_sort: "cpu" });
      expect(saved.at(-1)).toEqual({
        type: "custom:unraid-docker-card",
        default_sort: "cpu",
      });

      // Invalid default_sort throws on Docker editor
      expect(() =>
        dockerEditor.setConfig({
          type: "custom:unraid-docker-card",
          default_sort: "slot",
        })
      ).toThrow("default_sort");

      // Dashboard editor omits default_sort and preserves hidden default_sort if present
      const dashboardEditor = new UnraidDashboardCardEditor();
      dashboardEditor.setConfig({
        type: "custom:unraid-dashboard-card",
        default_sort: "slot",
      });
      dashboardEditor.hass = createMockHass();
      document.body.append(dashboardEditor);
      await dashboardEditor.updateComplete;
      expect(formFields(dashboardEditor)).not.toContain("default_sort");
    });
  });

  describe("Open WebUI link", () => {
    it.each(["grid", "list", "compact"] as const)(
      "renders Open WebUI link on running containers in %s view, keeps it visible in read-only and protected modes, and stops propagation",
      async (view_mode) => {
        const hass = makeDockerErgonomicsHass([
          {
            slug: "plex",
            name: "plex",
            state: "on",
            webUiUrl: "https://plex.local:32400/web",
          },
          {
            slug: "radarr",
            name: "radarr",
            state: "on",
            webUiUrl: "http://192.168.1.20:7878",
          },
          {
            slug: "sleeping",
            name: "sleeping",
            state: "on",
            status: "PAUSED",
            webUiUrl: "http://192.168.1.20:8080",
          },
          {
            slug: "backup",
            name: "backup",
            state: "off",
            webUiUrl: "https://backup.local",
          },
          {
            slug: "offline",
            name: "offline",
            state: "unavailable",
            webUiUrl: "https://offline.local",
          },
        ]);

        const card = new UnraidDockerCard();
        card.setConfig({
          type: "custom:unraid-docker-card",
          view_mode,
          container_labels: { plex: "Media" },
          protected_containers: ["plex"],
          read_only: true,
        });
        card.hass = hass;
        document.body.append(card);
        await card.updateComplete;

        const plexLink = card.shadowRoot!.querySelector<HTMLAnchorElement>(
          'a[aria-label="Open WebUI for Media"]'
        );
        const radarrLink = card.shadowRoot!.querySelector<HTMLAnchorElement>(
          'a[aria-label="Open WebUI for radarr"]'
        );
        expect(plexLink).not.toBeNull();
        expect(plexLink!.getAttribute("href")).toBe("https://plex.local:32400/web");
        expect(plexLink!.getAttribute("target")).toBe("_blank");
        expect(plexLink!.getAttribute("rel")).toBe("noopener noreferrer");

        expect(radarrLink).not.toBeNull();
        expect(radarrLink!.getAttribute("href")).toBe("http://192.168.1.20:7878");

        // Hidden on paused, stopped, unavailable containers
        expect(
          card.shadowRoot!.querySelector('a[aria-label="Open WebUI for sleeping"]')
        ).toBeNull();
        expect(
          card.shadowRoot!.querySelector('a[aria-label="Open WebUI for backup"]')
        ).toBeNull();
        expect(
          card.shadowRoot!.querySelector('a[aria-label="Open WebUI for offline"]')
        ).toBeNull();

        // Clicking link stops propagation and does not open more-info
        const moreInfo: string[] = [];
        card.addEventListener("hass-more-info", (ev) =>
          moreInfo.push((ev as CustomEvent).detail.entityId)
        );
        const clickEvent = new MouseEvent("click", { bubbles: true, cancelable: true });
        clickEvent.preventDefault();
        plexLink!.dispatchEvent(clickEvent);
        expect(moreInfo).toEqual([]);
      }
    );

    it.each([
      "javascript:alert(1)",
      "JAVASCRIPT:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "ftp://nas.local/share",
      "file:///etc/passwd",
      "http:///no-host",
      "http://[IP]:[PORT:8080]",
      "not a url",
      "",
      "   ",
      42,
      null,
    ])("rejects invalid or non-HTTP(S) web_ui_url %j", async (badUrl) => {
      const hass = makeDockerErgonomicsHass([
        { slug: "plex", name: "plex", state: "on", webUiUrl: badUrl },
      ]);
      const card = new UnraidDockerCard();
      card.setConfig({ type: "custom:unraid-docker-card", view_mode: "list" });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      expect(card.shadowRoot!.querySelector("a.webui-link")).toBeNull();
    });
  });

  describe("External icon privacy toggle (show_icons)", () => {
    it.each(["grid", "list", "compact"] as const)(
      "skips rendering <img> elements when show_icons is false in %s view and renders built-in Docker icon",
      async (view_mode) => {
        const hass = makeDockerErgonomicsHass([
          {
            slug: "plex",
            name: "plex",
            state: "on",
            iconUrl: "https://cdn.example.com/plex.png",
          },
          {
            slug: "backup",
            name: "backup",
            state: "off",
            iconUrl: "https://cdn.example.com/backup.png",
          },
        ]);

        const card = new UnraidDockerCard();
        card.setConfig({
          type: "custom:unraid-docker-card",
          view_mode,
          show_icons: false,
        });
        card.hass = hass;
        document.body.append(card);
        await card.updateComplete;

        expect(card.shadowRoot!.querySelectorAll("img")).toHaveLength(0);
        expect(card.shadowRoot!.querySelectorAll(".workload-avatar svg")).toHaveLength(2);
        expect(card.shadowRoot!.querySelector(".workload-avatar .status-dot.online")).not.toBeNull();

        // Turning show_icons back to true (or omitting it) renders <img> again
        card.setConfig({ type: "custom:unraid-docker-card", view_mode });
        await card.updateComplete;
        expect(card.shadowRoot!.querySelectorAll(".workload-avatar img")).toHaveLength(2);
      }
    );

    it("forwards show_icons: false from Unified Dashboard card to embedded Docker tab", async () => {
      const hass = makeDockerErgonomicsHass([
        {
          slug: "plex",
          name: "plex",
          state: "on",
          iconUrl: "https://cdn.example.com/plex.png",
        },
      ]);

      const dashboard = new UnraidDashboardCard();
      dashboard.setConfig({
        type: "custom:unraid-dashboard-card",
        show_icons: false,
      });
      dashboard.hass = hass;
      document.body.append(dashboard);
      await dashboard.updateComplete;

      dashboard.shadowRoot!.querySelector<HTMLButtonElement>("#tab-docker")!.click();
      await dashboard.updateComplete;
      const dockerCard =
        dashboard.shadowRoot!.querySelector<UnraidDockerCard>("unraid-docker-card")!;
      await dockerCard.updateComplete;

      expect(dockerCard.shadowRoot!.querySelectorAll("img")).toHaveLength(0);
      expect(dockerCard.shadowRoot!.querySelectorAll(".workload-avatar svg")).toHaveLength(1);
    });

    it("exposes show_icons in Docker and Dashboard editors with default true and validates boolean type", async () => {
      for (const [Editor, type] of [
        [UnraidDockerCardEditor, "custom:unraid-docker-card"],
        [UnraidDashboardCardEditor, "custom:unraid-dashboard-card"],
      ] as const) {
        const editor = new Editor();
        editor.setConfig({ type });
        editor.hass = createMockHass();
        document.body.append(editor);
        await editor.updateComplete;

        expect(formFields(editor)).toContain("show_icons");
        expect(haForm(editor).data!.show_icons).toBe(true);
        expect(haForm(editor).computeLabel!({ name: "show_icons" })).toBe(
          "Show container icons"
        );
        expect(haForm(editor).computeHelper!({ name: "show_icons" })).toContain("Docker icon");

        const saved: Record<string, unknown>[] = [];
        editor.addEventListener("config-changed", (ev) =>
          saved.push((ev as CustomEvent).detail.config)
        );
        editForm(editor, { show_icons: false });
        expect(saved.at(-1)).toEqual({ type, show_icons: false });

        expect(() =>
          editor.setConfig({ type, show_icons: "no" as unknown as boolean })
        ).toThrow("show_icons");
      }
    });
  });
});

describe("storage card disk role grouping (#516)", () => {
  afterEach(() => document.body.replaceChildren());

  function sectionSummary(card: UnraidStorageCard): Array<{
    heading: string;
    disks: string[];
  }> {
    return [
      ...card.shadowRoot!.querySelectorAll<HTMLElement>(".disk-section"),
    ].map((section) => ({
      heading:
        section
          .querySelector<HTMLElement>("h3.disk-section-heading")
          ?.textContent?.trim() ?? "",
      disks: [
        ...section.querySelectorAll<HTMLElement>(".list-row .disk-name"),
      ].map((el) => el.textContent?.trim() ?? ""),
    }));
  }

  it("groups disks under Parity, Array Disks, Pools / Cache, and Flash (Boot) in fixed order using case-insensitive attributes.type first", async () => {
    const hass = createMockHass();
    hass.states = {
      "sensor.cube_array_usage": {
        entity_id: "sensor.cube_array_usage",
        state: "40",
        attributes: { used: "8 TB", total: "20 TB", free: "12 TB" },
        last_changed: "",
        last_updated: "",
      },
      // Parity disk discovered from health (no type) + temperature (lowercase "parity")
      "binary_sensor.cube_disk_spare_health": {
        entity_id: "binary_sensor.cube_disk_spare_health",
        state: "off",
        attributes: {
          friendly_name: "Cube Disk spare health",
          device: "sdb",
          status: "DISK_OK",
          spinning: true,
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_spare_temperature": {
        entity_id: "sensor.cube_disk_spare_temperature",
        state: "34",
        attributes: {
          device: "sdb",
          type: "parity",
          unit_of_measurement: "°C",
        },
        last_changed: "",
        last_updated: "",
      },
      // Data disk whose name contains "cache" but attributes.type is "DATA" -> Array Disks
      "sensor.cube_disk_cachedata_usage": {
        entity_id: "sensor.cube_disk_cachedata_usage",
        state: "50",
        attributes: {
          friendly_name: "Cube Disk cachedata usage",
          device: "sdc",
          type: "DATA",
          used: "4 TB",
          status: "DISK_OK",
          spin_state: "active",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_disk1_usage": {
        entity_id: "sensor.cube_disk_disk1_usage",
        state: "20",
        attributes: {
          friendly_name: "Cube Disk disk1 usage",
          device: "sdd",
          type: "data",
          used: "2 TB",
          status: "DISK_OK",
          spin_state: "active",
        },
        last_changed: "",
        last_updated: "",
      },
      // Custom-named pools without "cache"/"pool" in name, classified by attributes.type "CACHE" / "Cache"
      "sensor.cube_disk_appdata_usage": {
        entity_id: "sensor.cube_disk_appdata_usage",
        state: "35",
        attributes: {
          friendly_name: "Cube Disk appdata usage",
          device: "nvme0n1",
          type: "CACHE",
          used: "350 GB",
          status: "DISK_OK",
          spin_state: "active",
        },
        last_changed: "",
        last_updated: "",
      },
      "binary_sensor.cube_disk_nvme_health": {
        entity_id: "binary_sensor.cube_disk_nvme_health",
        state: "off",
        attributes: {
          friendly_name: "Cube Disk nvme health",
          device: "nvme1n1",
          status: "DISK_OK",
          spinning: true,
        },
        last_changed: "",
        last_updated: "",
      },
      "switch.cube_disk_nvme_spin": {
        entity_id: "switch.cube_disk_nvme_spin",
        state: "on",
        attributes: {
          device: "nvme1n1",
          type: "Cache",
        },
        last_changed: "",
        last_updated: "",
      },
      // Flash boot disk classified by attributes.type "FLASH"
      "sensor.cube_disk_usbkey_usage": {
        entity_id: "sensor.cube_disk_usbkey_usage",
        state: "12",
        attributes: {
          friendly_name: "Cube Disk usbkey usage",
          device: "sda",
          type: "FLASH",
          used: "2.5 GB",
          status: "DISK_OK",
        },
        last_changed: "",
        last_updated: "",
      },
    };
    hass.entities = {
      "sensor.cube_array_usage": {
        entity_id: "sensor.cube_array_usage",
        device_id: "dev_1",
        platform: "unraid",
        translation_key: "array_usage",
      },
      "binary_sensor.cube_disk_spare_health": {
        entity_id: "binary_sensor.cube_disk_spare_health",
        device_id: "dev_1",
        platform: "unraid",
        translation_key: "disk_health",
      },
      "sensor.cube_disk_spare_temperature": {
        entity_id: "sensor.cube_disk_spare_temperature",
        device_id: "dev_1",
        platform: "unraid",
        translation_key: "disk_temperature",
      },
      "sensor.cube_disk_cachedata_usage": {
        entity_id: "sensor.cube_disk_cachedata_usage",
        device_id: "dev_1",
        platform: "unraid",
        translation_key: "disk_usage",
      },
      "sensor.cube_disk_disk1_usage": {
        entity_id: "sensor.cube_disk_disk1_usage",
        device_id: "dev_1",
        platform: "unraid",
        translation_key: "disk_usage",
      },
      "sensor.cube_disk_appdata_usage": {
        entity_id: "sensor.cube_disk_appdata_usage",
        device_id: "dev_1",
        platform: "unraid",
        translation_key: "disk_usage",
      },
      "binary_sensor.cube_disk_nvme_health": {
        entity_id: "binary_sensor.cube_disk_nvme_health",
        device_id: "dev_1",
        platform: "unraid",
        translation_key: "disk_health",
      },
      "switch.cube_disk_nvme_spin": {
        entity_id: "switch.cube_disk_nvme_spin",
        device_id: "dev_1",
        platform: "unraid",
        translation_key: "disk_spin",
      },
      "sensor.cube_disk_usbkey_usage": {
        entity_id: "sensor.cube_disk_usbkey_usage",
        device_id: "dev_1",
        platform: "unraid",
        translation_key: "disk_usage",
      },
    };

    const card = new UnraidStorageCard();
    card.setConfig({ type: "custom:unraid-storage-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    expect(sectionSummary(card)).toEqual([
      { heading: "Parity", disks: ["Spare"] },
      { heading: "Array Disks", disks: ["Cachedata", "Disk 1"] },
      { heading: "Pools / Cache", disks: ["Appdata", "Nvme"] },
      { heading: "Flash (Boot)", disks: ["Usbkey"] },
    ]);
  });

  it("hides empty sections and falls back to name heuristics when attributes.type is absent or unrecognized", async () => {
    const hass = createMockHass();
    hass.states = {
      "sensor.cube_disk_disk1_usage": {
        entity_id: "sensor.cube_disk_disk1_usage",
        state: "30",
        attributes: {
          friendly_name: "Cube Disk disk1 usage",
          device: "sdc",
          type: "UNRECOGNIZED",
          status: "DISK_OK",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_cache_fast_usage": {
        entity_id: "sensor.cube_disk_cache_fast_usage",
        state: "45",
        attributes: {
          friendly_name: "Cube Disk cache_fast usage",
          device: "nvme0n1",
          status: "DISK_OK",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_media_pool_usage": {
        entity_id: "sensor.cube_disk_media_pool_usage",
        state: "55",
        attributes: {
          friendly_name: "Cube Disk media_pool usage",
          device: "nvme1n1",
          status: "DISK_OK",
        },
        last_changed: "",
        last_updated: "",
      },
    };
    hass.entities = {};

    const card = new UnraidStorageCard();
    card.setConfig({ type: "custom:unraid-storage-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    // Parity and Flash (Boot) have zero disks so they must not render
    expect(sectionSummary(card)).toEqual([
      { heading: "Array Disks", disks: ["Disk 1"] },
      { heading: "Pools / Cache", disks: ["Cache (FAST)", "Media_pool"] },
    ]);
    expect(card.shadowRoot!.textContent).not.toContain("Flash (Boot)");
  });

  it("classifies BOOT type attribute into Flash (Boot) and name-fallback parity/boot disks without type", async () => {
    const hass = createMockHass();
    hass.states = {
      "binary_sensor.cube_disk_parity_health": {
        entity_id: "binary_sensor.cube_disk_parity_health",
        state: "off",
        attributes: {
          friendly_name: "Cube Disk parity health",
          device: "sdb",
          status: "DISK_OK",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_stick_usage": {
        entity_id: "sensor.cube_disk_stick_usage",
        state: "15",
        attributes: {
          friendly_name: "Cube Disk stick usage",
          device: "sda",
          type: "BOOT",
          status: "DISK_OK",
        },
        last_changed: "",
        last_updated: "",
      },
    };
    hass.entities = {};

    const card = new UnraidStorageCard();
    card.setConfig({ type: "custom:unraid-storage-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    expect(sectionSummary(card)).toEqual([
      { heading: "Parity", disks: ["Parity"] },
      { heading: "Flash (Boot)", disks: ["Stick"] },
    ]);
  });
});

describe("storage card live disk sorting (#516)", () => {
  afterEach(() => document.body.replaceChildren());

  function disksInSection(card: UnraidStorageCard, role: string): string[] {
    const section = card.shadowRoot!.querySelector<HTMLElement>(
      `.disk-section[data-role="${role}"]`
    );
    if (!section) return [];
    return [...section.querySelectorAll<HTMLElement>(".list-row .disk-name")].map(
      (el) => el.textContent?.trim() ?? ""
    );
  }

  function makeMultiDiskHass(): HomeAssistant {
    const hass = createMockHass();
    hass.states = {
      "sensor.cube_array_usage": {
        entity_id: "sensor.cube_array_usage",
        state: "50",
        attributes: { used: "10 TB", total: "20 TB", free: "10 TB" },
        last_changed: "",
        last_updated: "",
      },
      // Two parity disks (must remain fixed in slot/name order)
      "binary_sensor.cube_disk_parity2_health": {
        entity_id: "binary_sensor.cube_disk_parity2_health",
        state: "off",
        attributes: {
          friendly_name: "Cube Disk parity2 health",
          device: "sdb",
          status: "DISK_OK",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_parity2_temperature": {
        entity_id: "sensor.cube_disk_parity2_temperature",
        state: "32",
        attributes: { device: "sdb", type: "PARITY", unit_of_measurement: "°C" },
        last_changed: "",
        last_updated: "",
      },
      "binary_sensor.cube_disk_parity_health": {
        entity_id: "binary_sensor.cube_disk_parity_health",
        state: "off",
        attributes: {
          friendly_name: "Cube Disk parity health",
          device: "sda",
          status: "DISK_OK",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_parity_temperature": {
        entity_id: "sensor.cube_disk_parity_temperature",
        state: "31",
        attributes: { device: "sda", type: "PARITY", unit_of_measurement: "°C" },
        last_changed: "",
        last_updated: "",
      },
      // Array disks with varied percentages, natural numeric names (disk2 vs disk10), and sizes
      "sensor.cube_disk_disk10_usage": {
        entity_id: "sensor.cube_disk_disk10_usage",
        state: "80",
        attributes: {
          friendly_name: "Cube Disk disk10 usage",
          device: "sde",
          type: "DATA",
          used: "1.25 GB",
          status: "DISK_OK",
          spin_state: "active",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_disk2_usage": {
        entity_id: "sensor.cube_disk_disk2_usage",
        state: "45",
        attributes: {
          friendly_name: "Cube Disk disk2 usage",
          device: "sdd",
          type: "DATA",
          used: "4.8 TB",
          status: "DISK_OK",
          spin_state: "active",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_disk1_usage": {
        entity_id: "sensor.cube_disk_disk1_usage",
        state: "45",
        attributes: {
          friendly_name: "Cube Disk disk1 usage",
          device: "sdc",
          type: "DATA",
          used: "1.2 PB",
          status: "DISK_OK",
          spin_state: "active",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_disk3_usage": {
        entity_id: "sensor.cube_disk_disk3_usage",
        state: "unknown",
        attributes: {
          friendly_name: "Cube Disk disk3 usage",
          device: "sdf",
          type: "DATA",
          used: "250 MB",
          status: "DISK_OK",
          spin_state: "active",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_disk4_usage": {
        entity_id: "sensor.cube_disk_disk4_usage",
        state: "unavailable",
        attributes: {
          friendly_name: "Cube Disk disk4 usage",
          device: "sdg",
          type: "DATA",
          used: "10.5 KB",
          status: "DISK_OK",
          spin_state: "active",
        },
        last_changed: "",
        last_updated: "",
      },
      // Pools / Cache disks
      "sensor.cube_disk_appdata_usage": {
        entity_id: "sensor.cube_disk_appdata_usage",
        state: "25",
        attributes: {
          friendly_name: "Cube Disk appdata usage",
          device: "nvme0n1",
          type: "CACHE",
          used: "1025 MB",
          status: "DISK_OK",
          spin_state: "active",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_downloads_usage": {
        entity_id: "sensor.cube_disk_downloads_usage",
        state: "90",
        attributes: {
          friendly_name: "Cube Disk downloads usage",
          device: "nvme1n1",
          type: "CACHE",
          used: "1 GB",
          status: "DISK_OK",
          spin_state: "active",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_nvme_usage": {
        entity_id: "sensor.cube_disk_nvme_usage",
        state: "60",
        attributes: {
          friendly_name: "Cube Disk nvme usage",
          device: "nvme2n1",
          type: "CACHE",
          fs_used: "1023 MB",
          status: "DISK_OK",
          spin_state: "active",
        },
        last_changed: "",
        last_updated: "",
      },
      // Flash boot disk (fixed order)
      "sensor.cube_disk_flash_usage": {
        entity_id: "sensor.cube_disk_flash_usage",
        state: "95",
        attributes: {
          friendly_name: "Cube Disk flash usage",
          device: "sdz",
          type: "FLASH",
          fs_used: "512 B",
          status: "DISK_OK",
        },
        last_changed: "",
        last_updated: "",
      },
    };
    hass.entities = {};
    return hass;
  }

  it("renders an accessible sort select and switches between Slot / Name, Fullest %, and Most data", async () => {
    const card = new UnraidStorageCard();
    card.setConfig({ type: "custom:unraid-storage-card" });
    card.hass = makeMultiDiskHass();
    document.body.append(card);
    await card.updateComplete;

    const select = card.shadowRoot!.querySelector<HTMLSelectElement>(
      "select.storage-sort-select"
    );
    expect(select).not.toBeNull();
    const label = card.shadowRoot!.querySelector<HTMLLabelElement>(
      `label[for="${select!.id}"]`
    );
    expect(label).not.toBeNull();
    expect([...select!.options].map((o) => [o.value, o.textContent?.trim()])).toEqual([
      ["slot", "Slot / Name"],
      ["usage", "Fullest %"],
      ["used", "Most data"],
    ]);
    expect(select!.value).toBe("slot");

    // Default: Slot / Name natural numeric order
    expect(disksInSection(card, "parity")).toEqual(["Parity", "Parity 2"]);
    expect(disksInSection(card, "array")).toEqual([
      "Disk 1",
      "Disk 2",
      "Disk 3",
      "Disk 4",
      "Disk 10",
    ]);
    expect(disksInSection(card, "cache")).toEqual(["Appdata", "Downloads", "Nvme"]);
    expect(disksInSection(card, "boot")).toEqual(["Flash (Boot)"]);

    // Switch to Fullest % (usage): sorts Array Disks & Pools / Cache descending, tie-breaks by name, missing at bottom
    select!.value = "usage";
    select!.dispatchEvent(new Event("change", { bubbles: true }));
    await card.updateComplete;

    expect(disksInSection(card, "parity")).toEqual(["Parity", "Parity 2"]);
    expect(disksInSection(card, "array")).toEqual([
      "Disk 10",
      "Disk 1",
      "Disk 2",
      "Disk 3",
      "Disk 4",
    ]);
    expect(disksInSection(card, "cache")).toEqual(["Downloads", "Nvme", "Appdata"]);
    expect(disksInSection(card, "boot")).toEqual(["Flash (Boot)"]);

    // Switch to Most data (used): sorts binary bytes descending (1.2 PB > 4.8 TB > 1.25 GB > 250 MB > 10.5 KB; 1025 MB > 1 GB > 1023 MB)
    select!.value = "used";
    select!.dispatchEvent(new Event("change", { bubbles: true }));
    await card.updateComplete;

    expect(disksInSection(card, "parity")).toEqual(["Parity", "Parity 2"]);
    expect(disksInSection(card, "array")).toEqual([
      "Disk 1",
      "Disk 2",
      "Disk 10",
      "Disk 3",
      "Disk 4",
    ]);
    expect(disksInSection(card, "cache")).toEqual(["Appdata", "Downloads", "Nvme"]);
    expect(disksInSection(card, "boot")).toEqual(["Flash (Boot)"]);

    // Switch back to Slot / Name
    select!.value = "slot";
    select!.dispatchEvent(new Event("change", { bubbles: true }));
    await card.updateComplete;
    expect(disksInSection(card, "array")).toEqual([
      "Disk 1",
      "Disk 2",
      "Disk 3",
      "Disk 4",
      "Disk 10",
    ]);
  });

  it("handles IEC units, case-insensitivity, 0 B, ties, and places missing/unparsable used values at the bottom in slot/name order", async () => {
    const hass = createMockHass();
    hass.states = {
      "sensor.cube_disk_disk1_usage": {
        entity_id: "sensor.cube_disk_disk1_usage",
        state: "10",
        attributes: { friendly_name: "Cube Disk disk1 usage", device: "sda", type: "DATA", used: "1024MiB" },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_disk2_usage": {
        entity_id: "sensor.cube_disk_disk2_usage",
        state: "20",
        attributes: { friendly_name: "Cube Disk disk2 usage", device: "sdb", type: "DATA", used: "1 gib" },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_disk3_usage": {
        entity_id: "sensor.cube_disk_disk3_usage",
        state: "5",
        attributes: { friendly_name: "Cube Disk disk3 usage", device: "sdc", type: "DATA", used: "512 B" },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_disk4_usage": {
        entity_id: "sensor.cube_disk_disk4_usage",
        state: "0",
        attributes: { friendly_name: "Cube Disk disk4 usage", device: "sdd", type: "DATA", used: "0 B" },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_disk5_usage": {
        entity_id: "sensor.cube_disk_disk5_usage",
        state: "50",
        attributes: { friendly_name: "Cube Disk disk5 usage", device: "sde", type: "DATA", used: "-5 GB" },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_disk6_usage": {
        entity_id: "sensor.cube_disk_disk6_usage",
        state: "50",
        attributes: { friendly_name: "Cube Disk disk6 usage", device: "sdf", type: "DATA", used: "NaN GB" },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_disk7_usage": {
        entity_id: "sensor.cube_disk_disk7_usage",
        state: "50",
        attributes: { friendly_name: "Cube Disk disk7 usage", device: "sdg", type: "DATA", used: "Infinity TB" },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_disk8_usage": {
        entity_id: "sensor.cube_disk_disk8_usage",
        state: "50",
        attributes: { friendly_name: "Cube Disk disk8 usage", device: "sdh", type: "DATA", used: "500 XB" },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_disk9_usage": {
        entity_id: "sensor.cube_disk_disk9_usage",
        state: "50",
        attributes: { friendly_name: "Cube Disk disk9 usage", device: "sdi", type: "DATA", used: "500" },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_disk10_usage": {
        entity_id: "sensor.cube_disk_disk10_usage",
        state: "50",
        attributes: { friendly_name: "Cube Disk disk10 usage", device: "sdj", type: "DATA" },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_disk11_usage": {
        entity_id: "sensor.cube_disk_disk11_usage",
        state: "80",
        attributes: { friendly_name: "Cube Disk disk11 usage", device: "sdk", type: "DATA", used: "2.5TiB" },
        last_changed: "",
        last_updated: "",
      },
    };
    hass.entities = {};

    const card = new UnraidStorageCard();
    card.setConfig({ type: "custom:unraid-storage-card" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    const select = card.shadowRoot!.querySelector<HTMLSelectElement>(
      "select.storage-sort-select"
    )!;
    select.value = "used";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await card.updateComplete;

    // 2.5 TiB > 1024 MiB == 1 GiB (tie-break Disk 1 before Disk 2) > 512 B > 0 B > unparsable/missing in slot order (Disk 5..10)
    expect(disksInSection(card, "array")).toEqual([
      "Disk 11",
      "Disk 1",
      "Disk 2",
      "Disk 3",
      "Disk 4",
      "Disk 5",
      "Disk 6",
      "Disk 7",
      "Disk 8",
      "Disk 9",
      "Disk 10",
    ]);
  });

  it("hides the sort control when no disks exist and keeps it usable in read_only mode with zero service calls", async () => {
    const emptyHass = createMockHass();
    emptyHass.states = {};
    emptyHass.entities = {};
    const emptyCard = new UnraidStorageCard();
    emptyCard.setConfig({ type: "custom:unraid-storage-card" });
    emptyCard.hass = emptyHass;
    document.body.append(emptyCard);
    await emptyCard.updateComplete;
    expect(emptyCard.shadowRoot!.querySelector("select.storage-sort-select")).toBeNull();

    const hass = makeMultiDiskHass();
    const roCard = new UnraidStorageCard();
    roCard.setConfig({ type: "custom:unraid-storage-card", read_only: true });
    roCard.hass = hass;
    document.body.append(roCard);
    await roCard.updateComplete;

    expect(roCard.shadowRoot!.querySelectorAll("button")).toHaveLength(0);
    const select = roCard.shadowRoot!.querySelector<HTMLSelectElement>(
      "select.storage-sort-select"
    )!;
    select.value = "usage";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await roCard.updateComplete;
    expect(disksInSection(roCard, "array")[0]).toBe("Disk 10");
    expect(hass.callService).not.toHaveBeenCalled();
  });

  it("initializes sort from config.default_sort, preserves live selection on hass updates, and falls back to slot on invalid values", async () => {
    const hass = makeMultiDiskHass();
    const card = new UnraidStorageCard();
    card.setConfig({ type: "custom:unraid-storage-card", default_sort: "usage" });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    const select = card.shadowRoot!.querySelector<HTMLSelectElement>(
      "select.storage-sort-select"
    )!;
    expect(select.value).toBe("usage");
    expect(disksInSection(card, "array")[0]).toBe("Disk 10");

    // Live switch to "used" persists across hass updates
    select.value = "used";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await card.updateComplete;
    expect(disksInSection(card, "array")[0]).toBe("Disk 1");

    card.hass = { ...hass };
    await card.updateComplete;
    expect(select.value).toBe("used");
    expect(disksInSection(card, "array")[0]).toBe("Disk 1");

    // Changing config.default_sort externally updates sort; invalid value falls back to "slot"
    card.setConfig({
      type: "custom:unraid-storage-card",
      default_sort: "invalid" as never,
    });
    await card.updateComplete;
    expect(select.value).toBe("slot");
    expect(disksInSection(card, "array")).toEqual([
      "Disk 1",
      "Disk 2",
      "Disk 3",
      "Disk 4",
      "Disk 10",
    ]);
  });

  it("exposes default_sort on standalone Storage editor, validates with assertCardConfig, and omits it on Dashboard editor", async () => {
    const hass = makeMultiDiskHass();
    const editor = new UnraidStorageCardEditor();
    editor.setConfig({ type: "custom:unraid-storage-card" });
    editor.hass = hass;
    document.body.append(editor);
    await editor.updateComplete;

    const form = haForm(editor);
    expect(formFields(editor)).toEqual([
      "server",
      "title",
      "default_sort",
      "read_only",
    ]);
    const sortField = form.schema!.find((f) => f.name === "default_sort")!;
    expect(sortField.selector).toEqual({
      select: {
        mode: "dropdown",
        options: [
          { value: "slot", label: "Slot / Name" },
          { value: "usage", label: "Fullest %" },
          { value: "used", label: "Most data" },
        ],
      },
    });
    expect(form.computeLabel!({ name: "default_sort" })).toBe("Default sort");
    expect(form.data!.default_sort).toBe("slot");

    const saved: Record<string, unknown>[] = [];
    editor.addEventListener("config-changed", (ev) =>
      saved.push((ev as CustomEvent).detail.config)
    );

    // Editing title must not pollute default_sort: "slot" into saved YAML
    editForm(editor, { title: "Main Array", default_sort: "slot" });
    expect(saved.at(-1)).toEqual({
      type: "custom:unraid-storage-card",
      title: "Main Array",
    });

    // Picking "used" persists default_sort
    await editor.updateComplete;
    editForm(editor, { default_sort: "used" });
    expect(saved.at(-1)).toEqual({
      type: "custom:unraid-storage-card",
      title: "Main Array",
      default_sort: "used",
    });

    // Clearing default_sort removes it from config
    await editor.updateComplete;
    editForm(editor, { default_sort: "" });
    expect(saved.at(-1)).toEqual({
      type: "custom:unraid-storage-card",
      title: "Main Array",
    });

    // assertCardConfig accepts valid values and rejects unsupported values on Storage card
    for (const valid of ["slot", "usage", "used"] as const) {
      expect(() =>
        editor.setConfig({ type: "custom:unraid-storage-card", default_sort: valid })
      ).not.toThrow();
    }
    for (const bad of ["cpu", "name", "", 42, null]) {
      expect(() =>
        editor.setConfig({
          type: "custom:unraid-storage-card",
          default_sort: bad as never,
        })
      ).toThrow("default_sort");
    }

    // Dashboard editor omits default_sort and leaves unowned default_sort untouched
    const dashboardEditor = new UnraidDashboardCardEditor();
    expect(() =>
      dashboardEditor.setConfig({
        type: "custom:unraid-dashboard-card",
        default_sort: "anything" as never,
      })
    ).not.toThrow();
    dashboardEditor.hass = hass;
    document.body.append(dashboardEditor);
    await dashboardEditor.updateComplete;
    expect(formFields(dashboardEditor)).not.toContain("default_sort");
  });
});

describe("VM pause and resume controls (#515)", () => {
  afterEach(() => {
    document.body.replaceChildren();
    delete (window as unknown as { loadCardHelpers?: unknown }).loadCardHelpers;
    vi.restoreAllMocks();
  });

  function makeVmLifecycleHass(options?: {
    naming?: "ha" | "legacy";
    withRegistry?: boolean;
    pauseDetection?: "status_sensor" | "switch_attr";
    includePauseResume?: boolean;
  }): HomeAssistant {
    const naming = options?.naming ?? "legacy";
    const withRegistry = options?.withRegistry ?? false;
    const pauseDetection = options?.pauseDetection ?? "status_sensor";
    const includePauseResume = options?.includePauseResume ?? true;
    const hass = createMockHass();
    delete hass.states["switch.cube_virtual_machine_ha"];
    delete hass.states["sensor.cube_virtual_machine_status_ha"];

    const mk = (
      entity_id: string,
      state: string,
      attributes: Record<string, unknown> = {}
    ) => ({
      entity_id,
      state,
      attributes,
      last_changed: "",
      last_updated: "",
    });

    const swHa =
      naming === "ha"
        ? "switch.cube_vm_home_assistant"
        : "switch.cube_virtual_machine_ha";
    const swWin =
      naming === "ha"
        ? "switch.cube_vm_windows_11"
        : "switch.cube_virtual_machine_win11";
    const swStopped =
      naming === "ha"
        ? "switch.cube_vm_my_vm_box"
        : "switch.cube_virtual_machine_my_vm_box";

    const stHa =
      naming === "ha"
        ? "sensor.cube_vm_home_assistant_status"
        : "sensor.cube_virtual_machine_status_ha";
    const stWin =
      naming === "ha"
        ? "sensor.cube_vm_windows_11_status"
        : "sensor.cube_virtual_machine_status_win11";

    const pauseHa =
      naming === "ha"
        ? "button.cube_pause_vm_home_assistant"
        : "button.cube_vm_pause_ha";
    const resumeHa =
      naming === "ha"
        ? "button.cube_resume_vm_home_assistant"
        : "button.cube_vm_resume_ha";
    const rebootHa =
      naming === "ha"
        ? "button.cube_reboot_vm_home_assistant"
        : "button.cube_vm_reboot_ha";

    const pauseWin =
      naming === "ha"
        ? "button.cube_pause_vm_windows_11"
        : "button.cube_vm_pause_win11";
    const resumeWin =
      naming === "ha"
        ? "button.cube_resume_vm_windows_11"
        : "button.cube_vm_resume_win11";
    const rebootWin =
      naming === "ha"
        ? "button.cube_reboot_vm_windows_11"
        : "button.cube_vm_reboot_win11";

    hass.states[swHa] = mk(swHa, "on", {
      friendly_name: "Cube VM Home Assistant",
      vm_name: "Home Assistant",
      state: "running",
    });
    // VirtualMachineSwitch.state is "off" when paused!
    hass.states[swWin] = mk(swWin, "off", {
      friendly_name: "Cube VM Windows 11",
      vm_name: "Windows 11",
      ...(pauseDetection === "switch_attr" ? { state: "PAUSED" } : { state: "shutoff" }),
    });
    hass.states[swStopped] = mk(swStopped, "off", {
      friendly_name: "Cube VM My VM Box",
      vm_name: "My VM Box",
      state: "shutoff",
    });

    hass.states[stHa] = mk(stHa, "running");
    if (pauseDetection === "status_sensor") {
      hass.states[stWin] = mk(stWin, "paused");
    }

    hass.states[rebootHa] = mk(rebootHa, "unknown");
    hass.states[rebootWin] = mk(rebootWin, "unknown");
    if (includePauseResume) {
      hass.states[pauseHa] = mk(pauseHa, "unknown");
      hass.states[resumeHa] = mk(resumeHa, "unknown");
      hass.states[pauseWin] = mk(pauseWin, "unknown");
      hass.states[resumeWin] = mk(resumeWin, "unknown");
    }

    if (withRegistry) {
      const reg = (entity_id: string, translation_key: string) => ({
        entity_id,
        device_id: "dev_1",
        platform: "unraid",
        translation_key,
      });
      hass.entities = {
        [swHa]: reg(swHa, "virtual_machine"),
        [swWin]: reg(swWin, "virtual_machine"),
        [swStopped]: reg(swStopped, "virtual_machine"),
        [stHa]: reg(stHa, "virtual_machine_status"),
        ...(pauseDetection === "status_sensor"
          ? { [stWin]: reg(stWin, "virtual_machine_status") }
          : {}),
        [rebootHa]: reg(rebootHa, "vm_reboot"),
        [rebootWin]: reg(rebootWin, "vm_reboot"),
        ...(includePauseResume
          ? {
              [pauseHa]: reg(pauseHa, "vm_pause"),
              [resumeHa]: reg(resumeHa, "vm_resume"),
              [pauseWin]: reg(pauseWin, "vm_pause"),
              [resumeWin]: reg(resumeWin, "vm_resume"),
            }
          : {}),
      };
    }

    return hass;
  }

  it.each([
    ["legacy", false, "status_sensor"],
    ["legacy", true, "status_sensor"],
    ["ha", true, "status_sensor"],
    ["ha", false, "switch_attr"],
  ] as const)(
    "discovers Pause/Resume and paused state (%s naming, registry=%s, via=%s)",
    async (naming, withRegistry, pauseDetection) => {
      const showConfirmationDialog = vi.fn().mockResolvedValue(false);
      (window as unknown as { loadCardHelpers: () => Promise<unknown> }).loadCardHelpers =
        vi.fn().mockResolvedValue({ showConfirmationDialog });

      const hass = makeVmLifecycleHass({ naming, withRegistry, pauseDetection });
      const card = new UnraidVmCard();
      card.setConfig({ type: "custom:unraid-vm-card" });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      // Default sort: Running -> Paused -> Stopped
      expect(vmNames(card)).toEqual(["Home Assistant", "Windows 11", "My VM Box"]);

      // Paused status indicator and text
      const rows = [...card.shadowRoot!.querySelectorAll(".list-row")];
      const winRow = rows.find((r) => r.textContent!.includes("Windows 11"))!;
      expect(winRow.querySelector(".status-dot.paused")).not.toBeNull();
      expect(winRow.querySelector(".workload-status")!.textContent!.trim()).toBe("Paused");

      // Filter strip includes Paused (1) when paused VMs exist
      const tabs = [...card.shadowRoot!.querySelectorAll<HTMLButtonElement>(".tab-btn")];
      expect(tabs.map((b) => b.textContent!.trim())).toEqual([
        "All (3)",
        "Running (1)",
        "Paused (1)",
        "Stopped (1)",
      ]);

      // Pause on running VM requires native confirmation
      const pauseBtn = card.shadowRoot!.querySelector<HTMLButtonElement>(
        'button[aria-label="Pause Home Assistant"]'
      )!;
      expect(pauseBtn).not.toBeNull();
      expect(
        card.shadowRoot!.querySelector('button[aria-label="Resume Home Assistant"]')
      ).toBeNull();

      pauseBtn.click();
      await vi.waitFor(() => expect(showConfirmationDialog).toHaveBeenCalledTimes(1));
      expect(hass.callService).not.toHaveBeenCalled();

      showConfirmationDialog.mockResolvedValueOnce(true);
      pauseBtn.click();
      await vi.waitFor(() => expect(hass.callService).toHaveBeenCalledTimes(1));
      const expectedPauseId =
        naming === "ha"
          ? "button.cube_pause_vm_home_assistant"
          : "button.cube_vm_pause_ha";
      expect(hass.callService).toHaveBeenCalledWith("button", "press", {
        entity_id: expectedPauseId,
      });

      // Resume on paused VM executes single-tap without confirmation
      vi.mocked(hass.callService).mockClear();
      showConfirmationDialog.mockClear();
      const resumeBtn = card.shadowRoot!.querySelector<HTMLButtonElement>(
        'button[aria-label="Resume Windows 11"]'
      )!;
      expect(resumeBtn).not.toBeNull();
      expect(
        card.shadowRoot!.querySelector('button[aria-label="Pause Windows 11"]')
      ).toBeNull();
      // Reboot and Start are disabled while paused
      expect(
        card.shadowRoot!.querySelector<HTMLButtonElement>(
          'button[aria-label="Reboot Windows 11"]'
        )!.disabled
      ).toBe(true);
      expect(
        card.shadowRoot!.querySelector<HTMLButtonElement>(
          'button[aria-label="Start Windows 11"]'
        )!.disabled
      ).toBe(true);

      resumeBtn.click();
      await Promise.resolve();
      expect(showConfirmationDialog).not.toHaveBeenCalled();
      const expectedResumeId =
        naming === "ha"
          ? "button.cube_resume_vm_windows_11"
          : "button.cube_vm_resume_win11";
      expect(hass.callService).toHaveBeenCalledWith("button", "press", {
        entity_id: expectedResumeId,
      });

      // Paused filter pill shows only paused VMs
      tabs.find((b) => b.textContent!.includes("Paused"))!.click();
      await card.updateComplete;
      expect(vmNames(card)).toEqual(["Windows 11"]);
    }
  );

  it("hides Pause/Resume when button entities are absent and hides all controls when read_only or protected", async () => {
    const absentHass = makeVmLifecycleHass({ includePauseResume: false });
    const card = new UnraidVmCard();
    card.setConfig({ type: "custom:unraid-vm-card" });
    card.hass = absentHass;
    document.body.append(card);
    await card.updateComplete;

    expect(card.shadowRoot!.querySelector('button[aria-label="Pause Home Assistant"]')).toBeNull();
    expect(card.shadowRoot!.querySelector('button[aria-label="Resume Windows 11"]')).toBeNull();
    expect(card.shadowRoot!.querySelector('button[aria-label="Stop Home Assistant"]')).not.toBeNull();

    // Read-only hides Pause/Resume too
    const fullHass = makeVmLifecycleHass({ includePauseResume: true });
    card.setConfig({ type: "custom:unraid-vm-card", read_only: true });
    card.hass = fullHass;
    await card.updateComplete;
    for (const label of [
      "Pause Home Assistant",
      "Resume Windows 11",
      "Stop Home Assistant",
      "Reboot Home Assistant",
      "Start My VM Box",
    ]) {
      expect(card.shadowRoot!.querySelector(`button[aria-label="${label}"]`), label).toBeNull();
    }

    // Protected VMs hide Pause/Resume/Stop/Reboot and show lock indicator
    card.setConfig({
      type: "custom:unraid-vm-card",
      protected_vms: ["Home Assistant", "Windows 11"],
    });
    await card.updateComplete;
    expect(card.shadowRoot!.querySelector('button[aria-label="Pause Home Assistant"]')).toBeNull();
    expect(card.shadowRoot!.querySelector('button[aria-label="Resume Windows 11"]')).toBeNull();
    expect(card.shadowRoot!.querySelector('button[aria-label="Start My VM Box"]')).not.toBeNull();
    expect(card.shadowRoot!.querySelectorAll(".protected-badge, .protected-indicator")).toHaveLength(2);
  });
});

describe("VM live search (#515)", () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  function makeManyVmsHass(count: number): HomeAssistant {
    const hass = createMockHass();
    delete hass.states["switch.cube_virtual_machine_ha"];
    delete hass.states["sensor.cube_virtual_machine_status_ha"];
    const entries: Array<[string, string, string, string?]> = [
      ["alpha", "Alpha Box", "on", "running"],
      ["beta", "Beta Lab", "off", "paused"],
      ["gamma", "Gamma Server", "off", "shutoff"],
      ["delta", "Delta Dev", "on", "running"],
      ["epsilon", "Epsilon Media", "off", "shutoff"],
      ["zeta", "Zeta Worker", "on", "running"],
    ];
    for (const [slug, vmName, state, rawState] of entries.slice(0, count)) {
      const entityId = `switch.cube_virtual_machine_${slug}`;
      hass.states[entityId] = {
        entity_id: entityId,
        state,
        attributes: {
          friendly_name: `Cube VM ${vmName}`,
          vm_name: vmName,
          ...(rawState ? { state: rawState } : {}),
        },
        last_changed: "",
        last_updated: "",
      };
    }
    return hass;
  }

  it("hides the search input when 4 or fewer VMs exist", async () => {
    const card = new UnraidVmCard();
    card.setConfig({ type: "custom:unraid-vm-card" });
    card.hass = makeManyVmsHass(4);
    document.body.append(card);
    await card.updateComplete;

    expect(card.shadowRoot!.querySelector("input#vm-search")).toBeNull();
  });

  it("shows labeled search input for >4 VMs, filters display and raw names with status tabs, and announces live counts", async () => {
    const card = new UnraidVmCard();
    card.setConfig({
      type: "custom:unraid-vm-card",
      vm_labels: { "Alpha Box": "Smart Home" },
    });
    card.hass = makeManyVmsHass(5);
    document.body.append(card);
    await card.updateComplete;

    const label = card.shadowRoot!.querySelector<HTMLLabelElement>(
      'label.sr-only[for="vm-search"]'
    );
    const input = card.shadowRoot!.querySelector<HTMLInputElement>(
      'input#vm-search[type="search"]'
    );
    const live = card.shadowRoot!.querySelector<HTMLElement>(
      '.sr-only[aria-live="polite"]'
    );
    expect(label).not.toBeNull();
    expect(label!.textContent!.trim().length).toBeGreaterThan(0);
    expect(input).not.toBeNull();
    expect(live).not.toBeNull();
    expect(live!.textContent!.trim()).toContain("5 of 5");

    // Matches display label (case-insensitive)
    input!.value = "smart";
    input!.dispatchEvent(new Event("input", { bubbles: true }));
    await card.updateComplete;
    expect(vmNames(card)).toEqual(["Smart Home"]);
    expect(live!.textContent!.trim()).toContain("1 of 5");

    // Matches rawName even when display label differs
    input!.value = "ALPHA";
    input!.dispatchEvent(new Event("input", { bubbles: true }));
    await card.updateComplete;
    expect(vmNames(card)).toEqual(["Smart Home"]);

    // Combines with status tab filter
    input!.value = "e";
    input!.dispatchEvent(new Event("input", { bubbles: true }));
    await card.updateComplete;
    // Smart Home (raw Alpha Box -> no 'e'? wait: Smart Home has 'e', Beta Lab, Gamma Server, Delta Dev, Epsilon Media -> all 5!)
    const stoppedTab = [
      ...card.shadowRoot!.querySelectorAll<HTMLButtonElement>(".tab-btn"),
    ].find((b) => b.textContent!.includes("Stopped"))!;
    stoppedTab.click();
    await card.updateComplete;
    expect(vmNames(card)).toEqual(["Epsilon Media", "Gamma Server"]);
    expect(live!.textContent!.trim()).toContain("2 of 5");

    // Empty search match shows distinct message
    input!.value = "no-such-vm";
    input!.dispatchEvent(new Event("input", { bubbles: true }));
    await card.updateComplete;
    expect(vmNames(card)).toEqual([]);
    expect(card.shadowRoot!.querySelector(".empty-state")!.textContent).toContain(
      "no-such-vm"
    );
    expect(live!.textContent!.trim()).toContain("0 of 5");
  });
});

describe("VM live and persistent sorting (#515)", () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  function makeSortableVmsHass(): HomeAssistant {
    const hass = createMockHass();
    delete hass.states["switch.cube_virtual_machine_ha"];
    delete hass.states["sensor.cube_virtual_machine_status_ha"];
    const vms: Array<[string, string, string, string?]> = [
      ["vm10", "vm 10", "on", "running"],
      ["alpha", "Alpha", "off", "shutoff"],
      ["zeta", "Zeta", "on", "running"],
      ["beta", "beta", "off", "paused"],
      ["vm2", "VM 2", "off", "shutoff"],
      ["ghost", "00 Ghost", "unavailable"],
    ];
    for (const [slug, vmName, state, rawState] of vms) {
      const entityId = `switch.cube_virtual_machine_${slug}`;
      hass.states[entityId] = {
        entity_id: entityId,
        state,
        attributes: {
          friendly_name: `Cube VM ${vmName}`,
          vm_name: vmName,
          ...(rawState ? { state: rawState } : {}),
        },
        last_changed: "",
        last_updated: "",
      };
    }
    return hass;
  }

  it("sorts by default (status then name) and switches live to Name A-Z", async () => {
    const card = new UnraidVmCard();
    card.setConfig({ type: "custom:unraid-vm-card" });
    card.hass = makeSortableVmsHass();
    document.body.append(card);
    await card.updateComplete;

    // Default: Running (vm 10, Zeta) -> Paused (beta) -> Stopped (Alpha, VM 2) -> Unavailable (00 Ghost)
    expect(vmNames(card)).toEqual([
      "vm 10",
      "Zeta",
      "beta",
      "Alpha",
      "VM 2",
      "00 Ghost",
    ]);

    const label = card.shadowRoot!.querySelector<HTMLLabelElement>(
      'label.sr-only[for="vm-sort"]'
    );
    const select = card.shadowRoot!.querySelector<HTMLSelectElement>("select#vm-sort");
    expect(label).not.toBeNull();
    expect(select).not.toBeNull();
    expect(select!.value).toBe("default");

    select!.value = "name";
    select!.dispatchEvent(new Event("change", { bubbles: true }));
    await card.updateComplete;

    // Name A-Z (case-insensitive, numeric): 00 Ghost, Alpha, beta, VM 2, vm 10, Zeta
    expect(vmNames(card)).toEqual([
      "00 Ghost",
      "Alpha",
      "beta",
      "VM 2",
      "vm 10",
      "Zeta",
    ]);
  });

  it("honors persistent default_sort without overwriting runtime changes on refresh", async () => {
    const card = new UnraidVmCard();
    card.setConfig({ type: "custom:unraid-vm-card", default_sort: "name" });
    card.hass = makeSortableVmsHass();
    document.body.append(card);
    await card.updateComplete;

    expect(vmNames(card)).toEqual([
      "00 Ghost",
      "Alpha",
      "beta",
      "VM 2",
      "vm 10",
      "Zeta",
    ]);

    // Switch live to default
    const select = card.shadowRoot!.querySelector<HTMLSelectElement>("select#vm-sort")!;
    select.value = "default";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await card.updateComplete;
    expect(vmNames(card)[0]).toBe("vm 10");

    // Unrelated hass/title updates preserve runtime sort
    card.hass = makeSortableVmsHass();
    card.setConfig({
      type: "custom:unraid-vm-card",
      default_sort: "name",
      title: "My VMs",
    });
    await card.updateComplete;
    expect(vmNames(card)[0]).toBe("vm 10");

    // Removing default_sort restores default
    card.setConfig({ type: "custom:unraid-vm-card" });
    await card.updateComplete;
    expect(select.value).toBe("default");
  });

  it("exposes default_sort in standalone VM editor, validates via assertCardConfig, and omits it on Dashboard editor", async () => {
    const vmEditor = new UnraidVmCardEditor();
    vmEditor.setConfig({ type: "custom:unraid-vm-card" });
    vmEditor.hass = createMockHass();
    document.body.append(vmEditor);
    await vmEditor.updateComplete;

    expect(formFields(vmEditor)).toContain("default_sort");
    expect(haForm(vmEditor).data!.default_sort).toBe("default");
    expect(selectOptions(vmEditor, "default_sort")).toEqual(["default", "name"]);

    let saved: Record<string, unknown> = {};
    vmEditor.addEventListener("config-changed", (ev) => {
      saved = (ev as CustomEvent).detail.config;
    });
    editForm(vmEditor, { default_sort: "name" });
    expect(saved.default_sort).toBe("name");

    expect(() =>
      vmEditor.setConfig({ type: "custom:unraid-vm-card", default_sort: "name" })
    ).not.toThrow();
    expect(() =>
      vmEditor.setConfig({
        type: "custom:unraid-vm-card",
        default_sort: "cpu" as "name",
      })
    ).toThrow("default_sort");

    // Dashboard editor omits default_sort
    const dashboardEditor = new UnraidDashboardCardEditor();
    dashboardEditor.setConfig({ type: "custom:unraid-dashboard-card" });
    dashboardEditor.hass = createMockHass();
    document.body.append(dashboardEditor);
    await dashboardEditor.updateComplete;
    expect(formFields(dashboardEditor)).not.toContain("default_sort");
  });
});

describe("VM grid, list, and compact view modes (#515)", () => {
  afterEach(() => {
    document.body.replaceChildren();
    delete (window as unknown as { loadCardHelpers?: unknown }).loadCardHelpers;
    vi.restoreAllMocks();
  });

  function makeViewModeVmHass(): HomeAssistant {
    const hass = createMockHass();
    delete hass.states["switch.cube_virtual_machine_ha"];
    delete hass.states["sensor.cube_virtual_machine_status_ha"];
    const mk = (
      entity_id: string,
      state: string,
      attributes: Record<string, unknown> = {}
    ) => ({
      entity_id,
      state,
      attributes,
      last_changed: "",
      last_updated: "",
    });
    hass.states["switch.cube_virtual_machine_ha"] = mk(
      "switch.cube_virtual_machine_ha",
      "on",
      { vm_name: "Home Assistant", state: "running" }
    );
    hass.states["switch.cube_virtual_machine_win11"] = mk(
      "switch.cube_virtual_machine_win11",
      "off",
      { vm_name: "Windows 11", state: "paused" }
    );
    hass.states["switch.cube_virtual_machine_backup"] = mk(
      "switch.cube_virtual_machine_backup",
      "off",
      { vm_name: "Backup", state: "shutoff" }
    );
    hass.states["button.cube_vm_pause_ha"] = mk("button.cube_vm_pause_ha", "unknown");
    hass.states["button.cube_vm_reboot_ha"] = mk("button.cube_vm_reboot_ha", "unknown");
    hass.states["button.cube_vm_resume_win11"] = mk(
      "button.cube_vm_resume_win11",
      "unknown"
    );
    return hass;
  }

  it("switches live between list, grid, and compact views with aria-pressed states and controls", async () => {
    const showConfirmationDialog = vi.fn().mockResolvedValue(true);
    (window as unknown as { loadCardHelpers: () => Promise<unknown> }).loadCardHelpers =
      vi.fn().mockResolvedValue({ showConfirmationDialog });

    const hass = makeViewModeVmHass();
    const card = new UnraidVmCard();
    card.setConfig({
      type: "custom:unraid-vm-card",
      protected_vms: ["Backup"],
    });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    const viewGroup = card.shadowRoot!.querySelector<HTMLElement>(
      '[role="group"][aria-label="View mode"]'
    );
    expect(viewGroup).not.toBeNull();
    const gridBtn = viewGroup!.querySelector<HTMLButtonElement>(
      'button[aria-label="Grid view"]'
    )!;
    const listBtn = viewGroup!.querySelector<HTMLButtonElement>(
      'button[aria-label="List view"]'
    )!;
    const compactBtn = viewGroup!.querySelector<HTMLButtonElement>(
      'button[aria-label="Compact view"]'
    )!;

    // Default is list view
    expect(listBtn.getAttribute("aria-pressed")).toBe("true");
    expect(gridBtn.getAttribute("aria-pressed")).toBe("false");
    expect(compactBtn.getAttribute("aria-pressed")).toBe("false");
    expect(card.shadowRoot!.querySelectorAll(".list-row")).toHaveLength(3);

    // Switch to grid view
    gridBtn.click();
    await card.updateComplete;
    expect(gridBtn.getAttribute("aria-pressed")).toBe("true");
    expect(listBtn.getAttribute("aria-pressed")).toBe("false");
    expect(card.shadowRoot!.querySelectorAll(".container-tile")).toHaveLength(3);
    expect(card.shadowRoot!.querySelectorAll(".protected-indicator")).toHaveLength(1);
    expect(
      card.shadowRoot!.querySelector('button[aria-label="Pause Home Assistant"]')
    ).not.toBeNull();
    expect(
      card.shadowRoot!.querySelector('button[aria-label="Resume Windows 11"]')
    ).not.toBeNull();
    expect(
      card.shadowRoot!.querySelector('button[aria-label="Start Backup"]')
    ).toBeNull();

    // Switch to compact view
    compactBtn.click();
    await card.updateComplete;
    expect(compactBtn.getAttribute("aria-pressed")).toBe("true");
    expect(gridBtn.getAttribute("aria-pressed")).toBe("false");
    expect(card.shadowRoot!.querySelectorAll(".compact-row")).toHaveLength(3);
    expect(card.shadowRoot!.querySelectorAll(".protected-indicator")).toHaveLength(1);
    expect(vmNames(card)).toEqual(["Home Assistant", "Windows 11", "Backup"]);

    // Compact view Resume works single-tap without confirmation
    card
      .shadowRoot!.querySelector<HTMLButtonElement>(
        'button[aria-label="Resume Windows 11"]'
      )!
      .click();
    await Promise.resolve();
    expect(showConfirmationDialog).not.toHaveBeenCalled();
    expect(hass.callService).toHaveBeenCalledWith("button", "press", {
      entity_id: "button.cube_vm_resume_win11",
    });

    // Compact view Pause uses native confirmation
    card
      .shadowRoot!.querySelector<HTMLButtonElement>(
        'button[aria-label="Pause Home Assistant"]'
      )!
      .click();
    await vi.waitFor(() => expect(showConfirmationDialog).toHaveBeenCalledTimes(1));
    expect(hass.callService).toHaveBeenCalledWith("button", "press", {
      entity_id: "button.cube_vm_pause_ha",
    });
  });

  it("honors persistent view_mode in config and read_only across all three views", async () => {
    const hass = makeViewModeVmHass();
    const card = new UnraidVmCard();
    card.setConfig({
      type: "custom:unraid-vm-card",
      view_mode: "compact",
      read_only: true,
    });
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;

    expect(card.shadowRoot!.querySelectorAll(".compact-row")).toHaveLength(3);
    expect(card.shadowRoot!.querySelector('button[aria-label="Pause Home Assistant"]')).toBeNull();
    expect(card.shadowRoot!.querySelector('button[aria-label="Resume Windows 11"]')).toBeNull();
    expect(card.shadowRoot!.querySelector('button[aria-label="Stop Home Assistant"]')).toBeNull();

    card.setConfig({
      type: "custom:unraid-vm-card",
      view_mode: "grid",
      read_only: true,
    });
    await card.updateComplete;
    expect(card.shadowRoot!.querySelectorAll(".container-tile")).toHaveLength(3);
    expect(card.shadowRoot!.querySelector('button[aria-label="Stop Home Assistant"]')).toBeNull();
  });

  it("exposes view_mode (grid, list, compact) on VM editor and validates via assertCardConfig", async () => {
    const editor = new UnraidVmCardEditor();
    editor.setConfig({ type: "custom:unraid-vm-card" });
    editor.hass = createMockHass();
    document.body.append(editor);
    await editor.updateComplete;

    expect(formFields(editor)).toContain("view_mode");
    expect(haForm(editor).data!.view_mode).toBe("list");
    expect(selectOptions(editor, "view_mode")).toEqual(["grid", "list", "compact"]);

    let saved: Record<string, unknown> = {};
    editor.addEventListener("config-changed", (ev) => {
      saved = (ev as CustomEvent).detail.config;
    });
    editForm(editor, { view_mode: "compact" });
    expect(saved.view_mode).toBe("compact");

    expect(() =>
      editor.setConfig({ type: "custom:unraid-vm-card", view_mode: "compact" })
    ).not.toThrow();
    expect(() =>
      editor.setConfig({
        type: "custom:unraid-vm-card",
        view_mode: "cards" as "grid",
      })
    ).toThrow("view_mode");
  });
});

describe("Code review hardening & edge cases (#511)", () => {
  afterEach(() => {
    document.body.replaceChildren();
    delete (window as unknown as { loadCardHelpers?: unknown }).loadCardHelpers;
    vi.restoreAllMocks();
  });

  function deferred<T>() {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>((res) => {
      resolve = res;
    });
    return { promise, resolve };
  }

  describe("1. validatedHttpUrl hardening", () => {
    const malformedUrls = [
      "http:foo",
      "http:/foo",
      "http:\\foo",
      "http:\\\\evil.com",
      "https:evil.com",
      "http:///evil.com",
      "https:///evil.com",
      "javascript:alert(1)",
      "http://example.com\\evil",
      "http://example.com/\nfoo",
      "http://example.com/\x00foo",
      "http://example.com/\x7ffoo",
      "http://",
      "",
      "   ",
    ];

    it.each(malformedUrls)("rejects malformed URL %j", (url) => {
      expect(validatedHttpUrl(url)).toBeUndefined();
    });

    it("accepts valid http and https URLs", () => {
      expect(validatedHttpUrl("http://192.168.1.10:32400/web")).toBe(
        "http://192.168.1.10:32400/web"
      );
      expect(validatedHttpUrl(" https://plex.example.com/icon.png ")).toBe(
        "https://plex.example.com/icon.png"
      );
    });

    it.each([
      "http:foo",
      "http:/foo",
      "http:\\foo",
      "https:evil.com",
      "javascript:alert(1)",
    ])("rejects %j for both web_ui_url and icon_url on Docker card", async (badUrl) => {
      const hass = createMockHass();
      hass.states["switch.cube_docker_container_plex"] = {
        entity_id: "switch.cube_docker_container_plex",
        state: "on",
        attributes: {
          container_name: "plex",
          status: "RUNNING",
          web_ui_url: badUrl,
          icon_url: badUrl,
        },
        last_changed: "",
        last_updated: "",
      };

      const card = new UnraidDockerCard();
      card.setConfig({ type: "custom:unraid-docker-card", view_mode: "grid" });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      expect(card.shadowRoot!.querySelector("a.webui-link")).toBeNull();
      expect(card.shadowRoot!.querySelector(".workload-avatar img")).toBeNull();
    });
  });

  describe("2. Read-only and post-confirmation re-checks", () => {
    it("guards toggleEntity and pressButton directly when read_only is true", async () => {
      const hass = createMockHass();
      const card = new UnraidDockerCard();
      card.setConfig({ type: "custom:unraid-docker-card", read_only: true });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      await (card as unknown as { toggleEntity: (id: string) => Promise<void> }).toggleEntity(
        "switch.cube_docker_container_plex"
      );
      await (
        card as unknown as { setSwitchState: (id: string, turnOn: boolean) => Promise<void> }
      ).setSwitchState("switch.cube_docker_container_plex", false);
      await (card as unknown as { pressButton: (id: string) => Promise<void> }).pressButton(
        "button.cube_docker_container_restart_plex"
      );
      expect(hass.callService).not.toHaveBeenCalled();
    });

    it("cancels Docker stop/restart/pause when read_only or protected_containers flips mid-dialog", async () => {
      const hass = createMockHass();
      hass.states["button.cube_docker_container_restart_plex"] = {
        entity_id: "button.cube_docker_container_restart_plex",
        state: "unknown",
        attributes: { container_name: "plex" },
        last_changed: "",
        last_updated: "",
      };
      hass.states["button.cube_docker_container_pause_plex"] = {
        entity_id: "button.cube_docker_container_pause_plex",
        state: "unknown",
        attributes: { container_name: "plex" },
        last_changed: "",
        last_updated: "",
      };
      hass.entities = {
        "switch.cube_docker_container_plex": {
          entity_id: "switch.cube_docker_container_plex",
          device_id: "dev_cube",
          platform: "unraid",
          translation_key: "docker_container",
        },
        "button.cube_docker_container_restart_plex": {
          entity_id: "button.cube_docker_container_restart_plex",
          device_id: "dev_cube",
          platform: "unraid",
          translation_key: "docker_container_restart",
        },
        "button.cube_docker_container_pause_plex": {
          entity_id: "button.cube_docker_container_pause_plex",
          device_id: "dev_cube",
          platform: "unraid",
          translation_key: "docker_container_pause",
        },
      };

      const scenarios: Array<{
        buttonLabel: string;
        flipConfig: Record<string, unknown>;
      }> = [
        { buttonLabel: "Stop plex", flipConfig: { read_only: true } },
        { buttonLabel: "Restart plex", flipConfig: { read_only: true } },
        { buttonLabel: "Pause plex", flipConfig: { read_only: true } },
        { buttonLabel: "Stop plex", flipConfig: { protected_containers: ["plex"] } },
        { buttonLabel: "Restart plex", flipConfig: { protected_containers: ["plex"] } },
        { buttonLabel: "Pause plex", flipConfig: { protected_containers: ["plex"] } },
      ];

      for (const { buttonLabel, flipConfig } of scenarios) {
        const dialog = deferred<boolean>();
        window.loadCardHelpers = vi.fn().mockResolvedValue({
          showConfirmationDialog: vi.fn(() => dialog.promise),
        });
        const callService = vi.fn().mockResolvedValue(undefined);
        const card = new UnraidDockerCard();
        card.setConfig({ type: "custom:unraid-docker-card", view_mode: "list" });
        card.hass = { ...hass, callService };
        document.body.append(card);
        await card.updateComplete;

        const btn = card.shadowRoot!.querySelector<HTMLButtonElement>(
          `button[aria-label="${buttonLabel}"]`
        )!;
        expect(btn).not.toBeNull();
        btn.click();

        // Wait a microtask for showConfirmationDialog to be awaited, then flip config.
        await Promise.resolve();
        card.setConfig({
          type: "custom:unraid-docker-card",
          view_mode: "list",
          ...flipConfig,
        });
        dialog.resolve(true);
        await new Promise((r) => setTimeout(r, 0));

        expect(callService).not.toHaveBeenCalled();
        card.remove();
      }
    });

    it("cancels VM stop/pause/reboot when read_only or protected_vms flips mid-dialog", async () => {
      const hass = createMockHass();
      hass.states["switch.cube_virtual_machine_ha"] = {
        entity_id: "switch.cube_virtual_machine_ha",
        state: "on",
        attributes: { friendly_name: "Cube VM Home Assistant", vm_name: "Home Assistant" },
        last_changed: "",
        last_updated: "",
      };
      hass.states["button.cube_vm_pause_ha"] = {
        entity_id: "button.cube_vm_pause_ha",
        state: "unknown",
        attributes: { vm_name: "Home Assistant" },
        last_changed: "",
        last_updated: "",
      };
      hass.states["button.cube_vm_reboot_ha"] = {
        entity_id: "button.cube_vm_reboot_ha",
        state: "unknown",
        attributes: { vm_name: "Home Assistant" },
        last_changed: "",
        last_updated: "",
      };

      const scenarios: Array<{
        buttonLabel: string;
        flipConfig: Record<string, unknown>;
      }> = [
        { buttonLabel: "Stop Home Assistant", flipConfig: { read_only: true } },
        { buttonLabel: "Pause Home Assistant", flipConfig: { read_only: true } },
        { buttonLabel: "Reboot Home Assistant", flipConfig: { read_only: true } },
        {
          buttonLabel: "Stop Home Assistant",
          flipConfig: { protected_vms: ["Home Assistant"] },
        },
        {
          buttonLabel: "Pause Home Assistant",
          flipConfig: { protected_vms: ["Home Assistant"] },
        },
        {
          buttonLabel: "Reboot Home Assistant",
          flipConfig: { protected_vms: ["Home Assistant"] },
        },
      ];

      for (const { buttonLabel, flipConfig } of scenarios) {
        const dialog = deferred<boolean>();
        window.loadCardHelpers = vi.fn().mockResolvedValue({
          showConfirmationDialog: vi.fn(() => dialog.promise),
        });
        const callService = vi.fn().mockResolvedValue(undefined);
        const card = new UnraidVmCard();
        card.setConfig({ type: "custom:unraid-vm-card", view_mode: "list" });
        card.hass = { ...hass, callService };
        document.body.append(card);
        await card.updateComplete;

        const btn = card.shadowRoot!.querySelector<HTMLButtonElement>(
          `button[aria-label="${buttonLabel}"]`
        )!;
        expect(btn).not.toBeNull();
        btn.click();

        await Promise.resolve();
        card.setConfig({
          type: "custom:unraid-vm-card",
          view_mode: "list",
          ...flipConfig,
        });
        dialog.resolve(true);
        await new Promise((r) => setTimeout(r, 0));

        expect(callService).not.toHaveBeenCalled();
        card.remove();
      }
    });

    it("cancels Storage parity cancel when read_only flips to true mid-dialog", async () => {
      const dialog = deferred<boolean>();
      window.loadCardHelpers = vi.fn().mockResolvedValue({
        showConfirmationDialog: vi.fn(() => dialog.promise),
      });
      const hass = createMockHass();
      hass.states["binary_sensor.cube_parity_check_running"] = {
        entity_id: "binary_sensor.cube_parity_check_running",
        state: "on",
        attributes: { status: "running" },
        last_changed: "",
        last_updated: "",
      };
      hass.states["switch.cube_parity_check"] = {
        entity_id: "switch.cube_parity_check",
        state: "on",
        attributes: {},
        last_changed: "",
        last_updated: "",
      };

      const card = new UnraidStorageCard();
      card.setConfig({ type: "custom:unraid-storage-card" });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      const btn = card.shadowRoot!.querySelector<HTMLButtonElement>(
        'button[aria-label="Cancel parity check"]'
      )!;
      expect(btn).not.toBeNull();
      btn.click();

      await Promise.resolve();
      card.setConfig({ type: "custom:unraid-storage-card", read_only: true });
      dialog.resolve(true);
      await new Promise((r) => setTimeout(r, 0));

      expect(hass.callService).not.toHaveBeenCalled();
    });
  });

  describe("3. Search reset, hidden search guard, and Docker config resets", () => {
    function makeManyVmsHass(count: number): HomeAssistant {
      const hass = createMockHass();
      delete hass.states["switch.cube_virtual_machine_ha"];
      for (let i = 1; i <= count; i++) {
        const id = `switch.cube_virtual_machine_vm_${i}`;
        hass.states[id] = {
          entity_id: id,
          state: "on",
          attributes: { vm_name: `VM ${i}` },
          last_changed: "",
          last_updated: "",
        };
      }
      return hass;
    }

    it("ignores hidden search query on VM card when VM count drops to <= 4 and resets on server change", async () => {
      const card = new UnraidVmCard();
      card.setConfig({ type: "custom:unraid-vm-card", server: "dev_cube" });
      card.hass = makeManyVmsHass(5);
      document.body.append(card);
      await card.updateComplete;

      const input = card.shadowRoot!.querySelector<HTMLInputElement>("#vm-search")!;
      expect(input).not.toBeNull();
      input.value = "VM 5";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await card.updateComplete;
      expect(card.shadowRoot!.querySelectorAll(".list-row")).toHaveLength(1);

      // Shrink to 3 VMs: search input hides and all 3 VMs are visible (not hidden by stale query)
      card.hass = makeManyVmsHass(3);
      await card.updateComplete;
      expect(card.shadowRoot!.querySelector("#vm-search")).toBeNull();
      expect(card.shadowRoot!.querySelectorAll(".list-row")).toHaveLength(3);

      // Restore 5 VMs, type query, then switch server -> query resets to ""
      card.hass = makeManyVmsHass(5);
      await card.updateComplete;
      const input2 = card.shadowRoot!.querySelector<HTMLInputElement>("#vm-search")!;
      input2.value = "VM 1";
      input2.dispatchEvent(new Event("input", { bubbles: true }));
      await card.updateComplete;
      expect(card.shadowRoot!.querySelectorAll(".list-row")).toHaveLength(1);

      card.setConfig({ type: "custom:unraid-vm-card", server: "other_server" });
      await card.updateComplete;
      expect(card.shadowRoot!.querySelector<HTMLInputElement>("#vm-search")!.value).toBe(
        ""
      );
      expect(card.shadowRoot!.querySelectorAll(".list-row")).toHaveLength(5);
    });

    it("resets Docker search query on server change and resets view_mode / default_sort when cleared", async () => {
      const hass = createMockHass();
      for (let i = 1; i <= 5; i++) {
        const id = `switch.cube_docker_container_app${i}`;
        hass.states[id] = {
          entity_id: id,
          state: "on",
          attributes: { container_name: `app${i}`, status: "RUNNING" },
          last_changed: "",
          last_updated: "",
        };
        hass.states[`sensor.cube_container_app${i}_cpu`] = {
          entity_id: `sensor.cube_container_app${i}_cpu`,
          state: String(i * 10),
          attributes: { container_name: `app${i}`, unit_of_measurement: "%" },
          last_changed: "",
          last_updated: "",
        };
      }

      const card = new UnraidDockerCard();
      card.setConfig({
        type: "custom:unraid-docker-card",
        server: "dev_cube",
        view_mode: "compact",
        default_sort: "cpu",
      });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      expect(card.shadowRoot!.querySelectorAll(".compact-row").length).toBeGreaterThan(0);
      expect(
        card.shadowRoot!.querySelector<HTMLSelectElement>("#docker-sort")!.value
      ).toBe("cpu");

      const search = card.shadowRoot!.querySelector<HTMLInputElement>("#docker-search")!;
      search.value = "app5";
      search.dispatchEvent(new Event("input", { bubbles: true }));
      await card.updateComplete;
      expect(card.shadowRoot!.querySelectorAll(".compact-row")).toHaveLength(1);

      // Clear view_mode and default_sort and change server
      card.setConfig({ type: "custom:unraid-docker-card" });
      await card.updateComplete;

      expect(card.shadowRoot!.querySelectorAll(".container-tile").length).toBeGreaterThan(
        1
      );
      expect(
        card.shadowRoot!.querySelector<HTMLSelectElement>("#docker-sort")!.value
      ).toBe("default");
      expect(
        card.shadowRoot!.querySelector<HTMLInputElement>("#docker-search")!.value
      ).toBe("");
    });
  });

  describe("4. Editor server scoping, assertCardConfig, and schema memoization", () => {
    it("never leaks entities from another device into editor workload options", async () => {
      const serverAId = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
      const serverBId = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
      const hass: HomeAssistant = {
        devices: {
          [serverAId]: {
            id: serverAId,
            name: "nas",
            identifiers: [["unraid", "uuid-a"]],
          },
          [serverBId]: {
            id: serverBId,
            name: "nas_backup",
            identifiers: [["unraid", "uuid-b"]],
          },
        },
        entities: {
          // Server A has entities in the registry, but ZERO containers
          "sensor.nas_cpu_usage": {
            entity_id: "sensor.nas_cpu_usage",
            device_id: serverAId,
            platform: "unraid",
            translation_key: "cpu_usage",
          },
          "switch.nas_backup_docker_container_vault_app": {
            entity_id: "switch.nas_backup_docker_container_vault_app",
            device_id: serverBId,
            platform: "unraid",
            translation_key: "docker_container",
          },
        },
        states: {
          "sensor.nas_cpu_usage": {
            entity_id: "sensor.nas_cpu_usage",
            state: "12",
            attributes: {},
            last_changed: "",
            last_updated: "",
          },
          "switch.nas_backup_docker_container_vault_app": {
            entity_id: "switch.nas_backup_docker_container_vault_app",
            state: "on",
            attributes: { container_name: "vault-app" },
            last_changed: "",
            last_updated: "",
          },
          // Even an unregistered state whose name happens to contain "nas" must not leak
          // because Server A already has registry entries in hass.entities.
          "switch.nas_backup_docker_container_unregistered": {
            entity_id: "switch.nas_backup_docker_container_unregistered",
            state: "on",
            attributes: { container_name: "unregistered-other" },
            last_changed: "",
            last_updated: "",
          },
        },
        callService: vi.fn(),
      };

      const editor = new UnraidDockerCardEditor();
      editor.setConfig({ type: "custom:unraid-docker-card", server: serverAId });
      editor.hass = hass;
      document.body.append(editor);
      await editor.updateComplete;

      expect(selectOptions(editor, "protected_containers")).toEqual([]);

      // Even if Server A has NO entries in hass.entities at all, entities registered to
      // Server B must still never leak via fallback.
      const hassNoServerAEntities: HomeAssistant = {
        ...hass,
        entities: {
          "switch.nas_backup_docker_container_vault_app":
            hass.entities!["switch.nas_backup_docker_container_vault_app"]!,
        },
      };
      editor.hass = hassNoServerAEntities;
      await editor.updateComplete;
      expect(selectOptions(editor, "protected_containers")).not.toContain("vault-app");
    });

    it("discovers legacy _vm_ and _container_ switches when hass.entities is absent", async () => {
      const hass = createMockHass();
      hass.entities = undefined;
      delete hass.states["switch.cube_virtual_machine_ha"];
      delete hass.states["switch.cube_docker_container_plex"];
      delete hass.states["switch.cube_docker_container_sonarr"];
      hass.states["switch.cube_vm_ubuntu"] = {
        entity_id: "switch.cube_vm_ubuntu",
        state: "on",
        attributes: { vm_name: "Ubuntu" },
        last_changed: "",
        last_updated: "",
      };
      hass.states["switch.cube_container_jellyfin"] = {
        entity_id: "switch.cube_container_jellyfin",
        state: "on",
        attributes: { container_name: "jellyfin" },
        last_changed: "",
        last_updated: "",
      };

      const vmEditor = new UnraidVmCardEditor();
      vmEditor.setConfig({ type: "custom:unraid-vm-card" });
      vmEditor.hass = hass;
      document.body.append(vmEditor);
      await vmEditor.updateComplete;
      expect(selectOptions(vmEditor, "protected_vms")).toEqual(["Ubuntu"]);

      const dockerEditor = new UnraidDockerCardEditor();
      dockerEditor.setConfig({ type: "custom:unraid-docker-card" });
      dockerEditor.hass = hass;
      document.body.append(dockerEditor);
      await dockerEditor.updateComplete;
      expect(selectOptions(dockerEditor, "protected_containers")).toEqual(["jellyfin"]);
    });

    it("assertCardConfig throws a clean Error on null, undefined, or non-object configs", () => {
      for (const bad of [null, undefined, "bad", 42, {}]) {
        expect(() => assertCardConfig(bad as never)).toThrow(
          "Invalid card configuration"
        );
      }
    });

    it("memoizes editor schema across periodic hass ticks without rescanning states", async () => {
      const hass = createMockHass();
      const editor = new UnraidDockerCardEditor();
      editor.setConfig({ type: "custom:unraid-docker-card" });
      editor.hass = hass;
      document.body.append(editor);
      await editor.updateComplete;

      const initialSchema = haForm(editor).schema;
      const valuesSpy = vi.spyOn(Object, "values");

      // Periodic hass tick with same states/entities/devices references
      editor.hass = { ...hass };
      await editor.updateComplete;

      expect(haForm(editor).schema).toBe(initialSchema);
      expect(valuesSpy).not.toHaveBeenCalled();
    });
  });

  describe("5. Server Health Summary edge cases", () => {
    const mkEntity = (
      entity_id: string,
      state: string,
      attributes: Record<string, unknown> = {}
    ) => ({
      entity_id,
      state,
      attributes,
      last_changed: "",
      last_updated: "",
    });

    it("flags running or paused parity_status on with errors or omitted error count as error and zero-error legacy activity as warning", () => {
      for (const status of ["running", "PAUSED"]) {
        const withErrors = evaluateServerHealth({
          parityStatus: mkEntity("binary_sensor.cube_parity_status", "on", {
            status,
            errors: 3,
          }),
          diskHealthEntities: [],
          diskUsageEntities: [],
          diskTempEntities: [],
          diskErrorEntities: [],
        });
        expect(withErrors.severity).toBe("error");
        expect(withErrors.checks[0]).toMatchObject({
          id: "parity",
          detail: "3 errors",
          severity: "error",
        });

        const withoutErrorsAttr = evaluateServerHealth({
          parityStatus: mkEntity("binary_sensor.cube_parity_status", "on", { status }),
          diskHealthEntities: [],
          diskUsageEntities: [],
          diskTempEntities: [],
          diskErrorEntities: [],
        });
        expect(withoutErrorsAttr.severity).toBe("error");
        expect(withoutErrorsAttr.checks[0]).toMatchObject({
          id: "parity",
          detail: "Invalid",
          severity: "error",
        });

        const zeroErrorsLegacy = evaluateServerHealth({
          parityStatus: mkEntity("binary_sensor.cube_parity_status", "on", {
            status,
            errors: 0,
          }),
          diskHealthEntities: [],
          diskUsageEntities: [],
          diskTempEntities: [],
          diskErrorEntities: [],
        });
        expect(zeroErrorsLegacy.severity).toBe("warning");
        expect(zeroErrorsLegacy.checks[0]).toMatchObject({
          id: "parity",
          detail: "Status unknown",
          severity: "warning",
        });
        expect(zeroErrorsLegacy.checks[0]?.detail).not.toBe("Valid");
      }

      const invalid = evaluateServerHealth({
        parityStatus: mkEntity("binary_sensor.cube_parity_status", "on", {
          status: "invalid",
        }),
        diskHealthEntities: [],
        diskUsageEntities: [],
        diskTempEntities: [],
        diskErrorEntities: [],
      });
      expect(invalid.severity).toBe("error");
      expect(invalid.checks[0]).toMatchObject({
        id: "parity",
        detail: "Invalid",
        severity: "error",
      });
    });

    it("flags array_state unavailable + array_started on symmetrically as a warning", () => {
      const summary = evaluateServerHealth({
        arrayState: mkEntity("sensor.cube_array_state", "unavailable"),
        arrayStarted: mkEntity("binary_sensor.cube_array_started", "on"),
        diskHealthEntities: [],
        diskUsageEntities: [],
        diskTempEntities: [],
        diskErrorEntities: [],
      });
      expect(summary.severity).toBe("warning");
      expect(summary.checks[0]).toMatchObject({
        id: "array",
        detail: "Unavailable",
        severity: "warning",
        entityId: "sensor.cube_array_state",
      });

      const stopped = evaluateServerHealth({
        arrayState: mkEntity("sensor.cube_array_state", "unavailable"),
        arrayStarted: mkEntity("binary_sensor.cube_array_started", "off"),
        diskHealthEntities: [],
        diskUsageEntities: [],
        diskTempEntities: [],
        diskErrorEntities: [],
      });
      expect(stopped.severity).toBe("error");
      expect(stopped.checks[0]).toMatchObject({
        id: "array",
        detail: "Stopped",
        severity: "error",
      });
    });

    it("flags unavailable disk temperature sensor only for non-standby disks", () => {
      const activeUnavailable = evaluateServerHealth({
        diskHealthEntities: [
          mkEntity("binary_sensor.cube_disk_1_health", "off", {
            friendly_name: "Cube Disk 1 Health",
            spinning: true,
          }),
        ],
        diskUsageEntities: [],
        diskTempEntities: [
          mkEntity("sensor.cube_disk_1_temperature", "unavailable", {
            friendly_name: "Cube Disk 1 Temperature",
          }),
        ],
        diskErrorEntities: [],
      });
      expect(activeUnavailable.severity).toBe("warning");
      expect(activeUnavailable.checks[0]).toMatchObject({
        category: "disks",
        label: "Disk 1",
        detail: "Unavailable",
        severity: "warning",
        entityId: "sensor.cube_disk_1_temperature",
      });

      const standbyUnavailable = evaluateServerHealth({
        diskHealthEntities: [
          mkEntity("binary_sensor.cube_disk_1_health", "off", {
            friendly_name: "Cube Disk 1 Health",
            standby: true,
          }),
        ],
        diskUsageEntities: [],
        diskTempEntities: [
          mkEntity("sensor.cube_disk_1_temperature", "unavailable", {
            friendly_name: "Cube Disk 1 Temperature",
          }),
        ],
        diskErrorEntities: [],
      });
      expect(standbyUnavailable.severity).toBe("healthy");
    });
  });

  describe("6. UnraidDashboardCard panel config caching", () => {
    it("reuses the exact panel config reference across periodic hass ticks and invalidates on tab/server/config change", async () => {
      const hass = createMockHass();
      hass.devices = {
        dev_cube: {
          id: "dev_cube",
          name: "CUBE",
          identifiers: [["unraid", "uuid-1"]],
        },
        dev_vault: {
          id: "dev_vault",
          name: "VAULT",
          identifiers: [["unraid", "uuid-2"]],
        },
      };

      const card = new UnraidDashboardCard();
      card.setConfig({ type: "custom:unraid-dashboard-card" });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      const panel1 = card.shadowRoot!.querySelector<UnraidServerCard>(
        "unraid-server-card"
      )!;
      const firstConfigRef = panel1.config;

      // Periodic hass tick: child card receives identical config reference
      card.hass = { ...hass };
      await card.updateComplete;
      expect(panel1.config).toBe(firstConfigRef);

      // Switching server produces a new panel config with updated server ID
      const switcher = card.shadowRoot!.querySelector<HTMLSelectElement>(
        "select.server-switcher"
      )!;
      switcher.value = "dev_vault";
      switcher.dispatchEvent(new Event("change", { bubbles: true }));
      await card.updateComplete;
      expect(panel1.config).not.toBe(firstConfigRef);
      expect(panel1.config.server).toBe("dev_vault");

      // Switching tab mounts the new panel with matching type
      card.shadowRoot!.querySelector<HTMLButtonElement>("#tab-docker")!.click();
      await card.updateComplete;
      const dockerPanel = card.shadowRoot!.querySelector<UnraidDockerCard>(
        "unraid-docker-card"
      )!;
      expect(dockerPanel.config.type).toBe("custom:unraid-docker-card");
      expect(dockerPanel.config.server).toBe("dev_vault");
    });
  });

  describe("7. Shared card-utils and Server card legacy VM chip matching", () => {
    it("excludes paused VMs with legacy _vm_ naming and vm_name attributes in Server card chips", async () => {
      const hass = createMockHass();
      delete hass.states["switch.cube_virtual_machine_ha"];
      hass.states["switch.cube_vm_home_assistant"] = {
        entity_id: "switch.cube_vm_home_assistant",
        state: "on",
        attributes: { vm_name: "Home Assistant" },
        last_changed: "",
        last_updated: "",
      };
      hass.states["sensor.cube_vm_home_assistant_status"] = {
        entity_id: "sensor.cube_vm_home_assistant_status",
        state: "paused",
        attributes: { vm_name: "Home Assistant" },
        last_changed: "",
        last_updated: "",
      };
      hass.states["switch.cube_vm_ubuntu"] = {
        entity_id: "switch.cube_vm_ubuntu",
        state: "on",
        attributes: { vm_name: "Ubuntu" },
        last_changed: "",
        last_updated: "",
      };
      hass.states["sensor.cube_vm_ubuntu_status"] = {
        entity_id: "sensor.cube_vm_ubuntu_status",
        state: "running",
        attributes: { vm_name: "Ubuntu" },
        last_changed: "",
        last_updated: "",
      };

      const card = new UnraidServerCard();
      card.setConfig({ type: "custom:unraid-server-card" });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      const vmChip = [...card.shadowRoot!.querySelectorAll(".service-chip")].find((el) =>
        el.textContent?.includes("Virtual Machines")
      );
      expect(vmChip?.textContent).toContain("1 of 2 running");
    });

    it("handles shared parseByteSize and thermal threshold utilities", () => {
      expect(parseByteSize("1024 MiB")).toBe(1024 ** 3);
      expect(parseByteSize("1 GB")).toBe(1024 ** 3);
      expect(parseByteSize("0 B")).toBe(0);
      expect(parseByteSize("")).toBeUndefined();
      expect(parseByteSize("nope")).toBeUndefined();
      expect(parseByteSize(null)).toBeUndefined();

      expect(isSsdOrNvme(false, undefined)).toBe(true);
      expect(isSsdOrNvme(undefined, "NVMe")).toBe(true);
      expect(isSsdOrNvme(true, "sata")).toBe(false);

      expect(toCelsius(113, "°F")).toEqual({ celsius: 45, unit: "°F" });
      expect(toCelsius(40, "°C")).toEqual({ celsius: 40, unit: "°C" });

      expect(evaluateDiskTemperature(45, false)).toBe("normal");
      expect(evaluateDiskTemperature(46, false)).toBe("warning");
      expect(evaluateDiskTemperature(56, false)).toBe("critical");
      expect(evaluateDiskTemperature(60, true)).toBe("normal");
      expect(evaluateDiskTemperature(61, true)).toBe("warning");
      expect(evaluateDiskTemperature(71, true)).toBe("critical");
    });
  });

  describe("8. Greptile P1/P2 review fixes (#511)", () => {
    const mkEntity = (
      entity_id: string,
      state: string,
      attributes: Record<string, unknown> = {}
    ) => ({
      entity_id,
      state,
      attributes,
      last_changed: "",
      last_updated: "",
    });

    it("Issue 1: matches VM controls by entity kind so 'media' and 'Pause/Resume/Reboot media' never collide", async () => {
      expect(toVmSlug("Pause media")).toBe("pause_media");
      expect(extractEntityVmSlug("switch.cube_vm_media", "cube", "switch")).toBe("media");
      expect(extractEntityVmSlug("switch.cube_vm_pause_media", "cube", "switch")).toBe(
        "pause_media"
      );
      expect(extractEntityVmSlug("button.cube_pause_vm_media", "cube", "pause")).toBe("media");
      expect(extractEntityVmSlug("button.cube_pause_vm_pause_media", "cube", "pause")).toBe(
        "pause_media"
      );
      expect(extractEntityVmSlug("button.cube_vm_pause_ha", "cube", "pause")).toBe("ha");
      expect(extractEntityVmSlug("button.cube_resume_vm_resume_media", "cube", "resume")).toBe(
        "resume_media"
      );
      expect(extractEntityVmSlug("button.cube_reboot_vm_reboot_media", "cube", "reboot")).toBe(
        "reboot_media"
      );

      const hass = createMockHass();
      delete hass.states["switch.cube_virtual_machine_ha"];
      delete hass.states["sensor.cube_virtual_machine_status_ha"];

      // VMs: "media", "Pause media", "Resume media", "Reboot media", plus legacy fixture "Home Assistant"
      hass.states["switch.cube_vm_media"] = mkEntity("switch.cube_vm_media", "on", {
        vm_name: "media",
        state: "running",
      });
      hass.states["switch.cube_vm_pause_media"] = mkEntity("switch.cube_vm_pause_media", "on", {
        vm_name: "Pause media",
        state: "running",
      });
      hass.states["switch.cube_vm_resume_media"] = mkEntity("switch.cube_vm_resume_media", "off", {
        vm_name: "Resume media",
        state: "paused",
      });
      hass.states["switch.cube_vm_reboot_media"] = mkEntity("switch.cube_vm_reboot_media", "on", {
        vm_name: "Reboot media",
        state: "running",
      });
      hass.states["switch.cube_virtual_machine_ha"] = mkEntity(
        "switch.cube_virtual_machine_ha",
        "on",
        { vm_name: "Home Assistant", state: "running" }
      );

      // Put "media" buttons BEFORE "pause_media" buttons in states map (exact bug trigger!)
      hass.states["button.cube_pause_vm_media"] = mkEntity("button.cube_pause_vm_media", "unknown");
      hass.states["button.cube_resume_vm_media"] = mkEntity(
        "button.cube_resume_vm_media",
        "unknown"
      );
      hass.states["button.cube_reboot_vm_media"] = mkEntity(
        "button.cube_reboot_vm_media",
        "unknown"
      );

      hass.states["button.cube_pause_vm_pause_media"] = mkEntity(
        "button.cube_pause_vm_pause_media",
        "unknown"
      );
      hass.states["button.cube_resume_vm_pause_media"] = mkEntity(
        "button.cube_resume_vm_pause_media",
        "unknown"
      );
      hass.states["button.cube_reboot_vm_pause_media"] = mkEntity(
        "button.cube_reboot_vm_pause_media",
        "unknown"
      );

      hass.states["button.cube_resume_vm_resume_media"] = mkEntity(
        "button.cube_resume_vm_resume_media",
        "unknown"
      );
      hass.states["button.cube_reboot_vm_reboot_media"] = mkEntity(
        "button.cube_reboot_vm_reboot_media",
        "unknown"
      );

      // Legacy fixture button ID
      hass.states["button.cube_vm_pause_ha"] = mkEntity("button.cube_vm_pause_ha", "unknown");

      vi.spyOn(window, "confirm").mockReturnValue(true);

      const card = new UnraidVmCard();
      card.setConfig({ type: "custom:unraid-vm-card", view_mode: "list" });
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;

      // Pause "Pause media" -> must call button.cube_pause_vm_pause_media (NOT media)
      card
        .shadowRoot!.querySelector<HTMLButtonElement>('button[aria-label="Pause Pause media"]')!
        .click();
      await vi.waitFor(() => expect(hass.callService).toHaveBeenCalledTimes(1));
      expect(hass.callService).toHaveBeenLastCalledWith("button", "press", {
        entity_id: "button.cube_pause_vm_pause_media",
      });

      // Pause "media" -> must call button.cube_pause_vm_media
      card
        .shadowRoot!.querySelector<HTMLButtonElement>('button[aria-label="Pause media"]')!
        .click();
      await vi.waitFor(() => expect(hass.callService).toHaveBeenCalledTimes(2));
      expect(hass.callService).toHaveBeenLastCalledWith("button", "press", {
        entity_id: "button.cube_pause_vm_media",
      });

      // Reboot "Pause media" -> must call button.cube_reboot_vm_pause_media
      card
        .shadowRoot!.querySelector<HTMLButtonElement>('button[aria-label="Reboot Pause media"]')!
        .click();
      await vi.waitFor(() => expect(hass.callService).toHaveBeenCalledTimes(3));
      expect(hass.callService).toHaveBeenLastCalledWith("button", "press", {
        entity_id: "button.cube_reboot_vm_pause_media",
      });

      // Resume "Resume media" -> must call button.cube_resume_vm_resume_media
      card
        .shadowRoot!.querySelector<HTMLButtonElement>('button[aria-label="Resume Resume media"]')!
        .click();
      await vi.waitFor(() => expect(hass.callService).toHaveBeenCalledTimes(4));
      expect(hass.callService).toHaveBeenLastCalledWith("button", "press", {
        entity_id: "button.cube_resume_vm_resume_media",
      });

      // Reboot "Reboot media" -> must call button.cube_reboot_vm_reboot_media
      card
        .shadowRoot!.querySelector<HTMLButtonElement>('button[aria-label="Reboot Reboot media"]')!
        .click();
      await vi.waitFor(() => expect(hass.callService).toHaveBeenCalledTimes(5));
      expect(hass.callService).toHaveBeenLastCalledWith("button", "press", {
        entity_id: "button.cube_reboot_vm_reboot_media",
      });

      // Legacy fixture "Home Assistant" -> matches button.cube_vm_pause_ha via switchSlug fallback
      card
        .shadowRoot!.querySelector<HTMLButtonElement>('button[aria-label="Pause Home Assistant"]')!
        .click();
      await vi.waitFor(() => expect(hass.callService).toHaveBeenCalledTimes(6));
      expect(hass.callService).toHaveBeenLastCalledWith("button", "press", {
        entity_id: "button.cube_vm_pause_ha",
      });

      // Also verify findMatchingVmEntity matches Resume on "Pause media" directly
      const resumeMatch = findMatchingVmEntity(
        [
          hass.states["button.cube_resume_vm_media"]!,
          hass.states["button.cube_resume_vm_pause_media"]!,
        ],
        "Pause media",
        "pause_media",
        "cube",
        "resume"
      );
      expect(resumeMatch?.entity_id).toBe("button.cube_resume_vm_pause_media");
    });

    it("Issue 2: flags failed disk status and SMART failure when disk_health entity is absent/disabled", () => {
      for (const badStatus of [
        "DISK_DSBL",
        "DISK_INVALID",
        "DISK_WRONG",
        "DISK_DSBL_NEW",
        "DISK_NP_DSBL",
        "DISK_MISSING",
        "FAULT",
        "FAILED",
        "ERROR",
      ]) {
        expect(isProblemDiskStatus(badStatus)).toBe(true);
        const summary = evaluateServerHealth({
          diskHealthEntities: [],
          diskUsageEntities: [
            mkEntity("sensor.cube_disk_disk1_usage", "42", {
              friendly_name: "Cube Disk disk1 usage",
              device: "sdb",
              status: badStatus,
              num_errors: 0,
              temperature_celsius: 32,
              spin_state: "active",
            }),
          ],
          diskTempEntities: [],
          diskErrorEntities: [],
        });
        expect(summary.severity).toBe("error");
        expect(summary.summaryText).not.toBe("All systems healthy");
        expect(summary.checks[0]).toMatchObject({
          category: "disks",
          label: "Disk 1",
          detail: "Health problem",
          severity: "error",
          entityId: "sensor.cube_disk_disk1_usage",
        });
      }

      // Healthy / empty slot statuses stay healthy
      for (const okStatus of ["DISK_OK", "DISK_NP", "DISK_NP_MISSING"]) {
        expect(isProblemDiskStatus(okStatus)).toBe(false);
        const summary = evaluateServerHealth({
          diskHealthEntities: [],
          diskUsageEntities: [
            mkEntity("sensor.cube_disk_disk1_usage", "42", {
              friendly_name: "Cube Disk disk1 usage",
              device: "sdb",
              status: okStatus,
              num_errors: 0,
              temperature_celsius: 32,
              spin_state: "active",
            }),
          ],
          diskTempEntities: [],
          diskErrorEntities: [],
        });
        expect(summary.severity).toBe("healthy");
      }

      // Problem status reported via disk_spin or disk_temperature also surfaces as error
      const spinProblem = evaluateServerHealth({
        diskHealthEntities: [],
        diskUsageEntities: [],
        diskTempEntities: [],
        diskErrorEntities: [],
        diskSpinEntities: [
          mkEntity("switch.cube_disk_disk2_spin", "on", {
            friendly_name: "Cube Disk disk2 spin",
            device: "sdc",
            status: "DISK_DSBL",
          }),
        ],
      });
      expect(spinProblem.severity).toBe("error");
      expect(spinProblem.checks[0]?.entityId).toBe("switch.cube_disk_disk2_spin");

      // SMART failure without disk_health entity
      expect(isProblemSmartStatus("FAILED")).toBe(true);
      expect(isProblemSmartStatus("PASSED")).toBe(false);
      expect(isProblemSmartStatus("OK")).toBe(false);
      const smartFail = evaluateServerHealth({
        diskHealthEntities: [],
        diskUsageEntities: [
          mkEntity("sensor.cube_disk_disk1_usage", "42", {
            friendly_name: "Cube Disk disk1 usage",
            device: "sdb",
            status: "DISK_OK",
            smart_status: "FAILED",
          }),
        ],
        diskTempEntities: [],
        diskErrorEntities: [],
      });
      expect(smartFail.severity).toBe("error");
      expect(smartFail.checks[0]).toMatchObject({
        category: "disks",
        label: "Disk 1",
        detail: "SMART error",
        severity: "error",
        entityId: "sensor.cube_disk_disk1_usage",
      });
    });

    it("Issue 3: reports running parity errors and parity_valid attribute errors accurately", () => {
      const validWithAttrErrors = evaluateServerHealth({
        parityValid: mkEntity("binary_sensor.cube_parity_valid", "off", { errors: 2 }),
        diskHealthEntities: [],
        diskUsageEntities: [],
        diskTempEntities: [],
        diskErrorEntities: [],
      });
      expect(validWithAttrErrors.severity).toBe("warning");
      expect(validWithAttrErrors.checks[0]).toMatchObject({
        id: "parity",
        detail: "2 errors",
        severity: "warning",
      });
    });

    it("Issue 4: uses switch.turn_off when entity flips to off mid-confirmation for Storage, Docker, and VM", async () => {
      let resolveDialog!: (accepted: boolean) => void;
      const showConfirmationDialog = vi.fn(
        () =>
          new Promise<boolean>((resolve) => {
            resolveDialog = resolve;
          })
      );
      (window as unknown as { loadCardHelpers: () => Promise<unknown> }).loadCardHelpers =
        vi.fn().mockResolvedValue({ showConfirmationDialog });

      // 1. Storage Parity Cancel: flips to off while dialog is open -> MUST call switch.turn_off
      const storageHass = createMockHass();
      storageHass.states["switch.cube_parity_check"] = mkEntity("switch.cube_parity_check", "on");
      storageHass.states["binary_sensor.cube_parity_check_running"] = mkEntity(
        "binary_sensor.cube_parity_check_running",
        "on",
        { status: "running" }
      );
      const storageCard = new UnraidStorageCard();
      storageCard.setConfig({ type: "custom:unraid-storage-card" });
      storageCard.hass = storageHass;
      document.body.append(storageCard);
      await storageCard.updateComplete;

      storageCard
        .shadowRoot!.querySelector<HTMLButtonElement>('button[aria-label="Cancel parity check"]')!
        .click();
      await vi.waitFor(() => expect(showConfirmationDialog).toHaveBeenCalledTimes(1));

      // Parity check finishes while dialog is open
      storageHass.states["switch.cube_parity_check"]!.state = "off";
      storageHass.states["binary_sensor.cube_parity_check_running"]!.state = "off";
      storageCard.hass = { ...storageHass };
      await storageCard.updateComplete;

      resolveDialog(true);
      await vi.waitFor(() => expect(storageHass.callService).toHaveBeenCalledTimes(1));
      expect(storageHass.callService).toHaveBeenCalledWith("switch", "turn_off", {
        entity_id: "switch.cube_parity_check",
      });

      // 2. Docker Stop: flips to off while dialog is open -> MUST call switch.turn_off
      const dockerHass = createMockHass();
      const dockerCard = new UnraidDockerCard();
      dockerCard.setConfig({ type: "custom:unraid-docker-card", view_mode: "list" });
      dockerCard.hass = dockerHass;
      document.body.append(dockerCard);
      await dockerCard.updateComplete;

      dockerCard
        .shadowRoot!.querySelector<HTMLButtonElement>('button[aria-label="Stop plex"]')!
        .click();
      await vi.waitFor(() => expect(showConfirmationDialog).toHaveBeenCalledTimes(2));

      dockerHass.states["switch.cube_docker_container_plex"]!.state = "off";
      dockerCard.hass = { ...dockerHass };
      await dockerCard.updateComplete;

      resolveDialog(true);
      await vi.waitFor(() => expect(dockerHass.callService).toHaveBeenCalledTimes(1));
      expect(dockerHass.callService).toHaveBeenCalledWith("switch", "turn_off", {
        entity_id: "switch.cube_docker_container_plex",
      });

      // 3. VM Shut down: flips to off while dialog is open -> MUST call switch.turn_off
      const vmHass = createMockHass();
      const vmCard = new UnraidVmCard();
      vmCard.setConfig({ type: "custom:unraid-vm-card", view_mode: "list" });
      vmCard.hass = vmHass;
      document.body.append(vmCard);
      await vmCard.updateComplete;

      vmCard
        .shadowRoot!.querySelector<HTMLButtonElement>('button[aria-label="Stop Home Assistant"]')!
        .click();
      await vi.waitFor(() => expect(showConfirmationDialog).toHaveBeenCalledTimes(3));

      vmHass.states["switch.cube_virtual_machine_ha"]!.state = "off";
      vmCard.hass = { ...vmHass };
      await vmCard.updateComplete;

      resolveDialog(true);
      await vi.waitFor(() => expect(vmHass.callService).toHaveBeenCalledTimes(1));
      expect(vmHass.callService).toHaveBeenCalledWith("switch", "turn_off", {
        entity_id: "switch.cube_virtual_machine_ha",
      });
    });

    it("Issue 5: reports unknown health readings across all categories as warnings while keeping standby disk unknown temperature healthy", () => {
      const cases: Array<{
        name: string;
        input: Parameters<typeof evaluateServerHealth>[0];
        expectedId: string;
      }> = [
        {
          name: "array_state unknown",
          input: {
            arrayState: mkEntity("sensor.cube_array_state", "unknown"),
            diskHealthEntities: [],
            diskUsageEntities: [],
            diskTempEntities: [],
            diskErrorEntities: [],
          },
          expectedId: "array",
        },
        {
          name: "array_started unknown with array_state started",
          input: {
            arrayState: mkEntity("sensor.cube_array_state", "started"),
            arrayStarted: mkEntity("binary_sensor.cube_array_started", "unknown"),
            diskHealthEntities: [],
            diskUsageEntities: [],
            diskTempEntities: [],
            diskErrorEntities: [],
          },
          expectedId: "array",
        },
        {
          name: "array_state unknown with array_started on",
          input: {
            arrayState: mkEntity("sensor.cube_array_state", "unknown"),
            arrayStarted: mkEntity("binary_sensor.cube_array_started", "on"),
            diskHealthEntities: [],
            diskUsageEntities: [],
            diskTempEntities: [],
            diskErrorEntities: [],
          },
          expectedId: "array",
        },
        {
          name: "parity_valid unknown",
          input: {
            parityValid: mkEntity("binary_sensor.cube_parity_valid", "unknown"),
            diskHealthEntities: [],
            diskUsageEntities: [],
            diskTempEntities: [],
            diskErrorEntities: [],
          },
          expectedId: "parity",
        },
        {
          name: "parity_status unknown",
          input: {
            parityStatus: mkEntity("binary_sensor.cube_parity_status", "unknown"),
            diskHealthEntities: [],
            diskUsageEntities: [],
            diskTempEntities: [],
            diskErrorEntities: [],
          },
          expectedId: "parity",
        },
        {
          name: "last_parity_check_errors unknown",
          input: {
            lastParityCheckErrors: mkEntity("sensor.cube_last_parity_check_errors", "unknown"),
            diskHealthEntities: [],
            diskUsageEntities: [],
            diskTempEntities: [],
            diskErrorEntities: [],
          },
          expectedId: "parity",
        },
        {
          name: "disk_health unknown",
          input: {
            diskHealthEntities: [
              mkEntity("binary_sensor.cube_disk_disk1_health", "unknown", {
                friendly_name: "Cube Disk disk1 health",
              }),
            ],
            diskUsageEntities: [],
            diskTempEntities: [],
            diskErrorEntities: [],
          },
          expectedId: "disk:token:disk1",
        },
        {
          name: "notifications_unread_alert unknown",
          input: {
            unreadAlerts: mkEntity("sensor.cube_notifications_unread_alert", "unknown"),
            diskHealthEntities: [],
            diskUsageEntities: [],
            diskTempEntities: [],
            diskErrorEntities: [],
          },
          expectedId: "notifications",
        },
        {
          name: "notifications_unread_warning unknown",
          input: {
            unreadWarnings: mkEntity("sensor.cube_notifications_unread_warning", "unknown"),
            diskHealthEntities: [],
            diskUsageEntities: [],
            diskTempEntities: [],
            diskErrorEntities: [],
          },
          expectedId: "notifications",
        },
        {
          name: "notifications_unread_alert non-numeric",
          input: {
            unreadAlerts: mkEntity("sensor.cube_notifications_unread_alert", "not-a-number"),
            diskHealthEntities: [],
            diskUsageEntities: [],
            diskTempEntities: [],
            diskErrorEntities: [],
          },
          expectedId: "notifications",
        },
        {
          name: "ups_connected unknown",
          input: {
            upsConnected: mkEntity("binary_sensor.cube_ups_connected", "unknown"),
            diskHealthEntities: [],
            diskUsageEntities: [],
            diskTempEntities: [],
            diskErrorEntities: [],
          },
          expectedId: "ups",
        },
        {
          name: "ups_status unknown",
          input: {
            upsStatus: mkEntity("sensor.cube_ups_status", "unknown"),
            diskHealthEntities: [],
            diskUsageEntities: [],
            diskTempEntities: [],
            diskErrorEntities: [],
          },
          expectedId: "ups",
        },
        {
          name: "ups_status empty",
          input: {
            upsStatus: mkEntity("sensor.cube_ups_status", ""),
            diskHealthEntities: [],
            diskUsageEntities: [],
            diskTempEntities: [],
            diskErrorEntities: [],
          },
          expectedId: "ups",
        },
      ];

      for (const { name, input, expectedId } of cases) {
        const summary = evaluateServerHealth(input);
        expect(summary.severity, name).toBe("warning");
        expect(summary.summaryText, name).not.toBe("All systems healthy");
        expect(summary.checks[0]?.id, name).toBe(expectedId);
        expect(summary.checks[0]?.severity, name).toBe("warning");
        expect(summary.checks[0]?.detail, name).not.toBe("Valid");
        expect(summary.checks[0]?.detail, name).not.toBe("Online");
      }

      // Standby disk with unknown temperature MUST remain healthy
      const standbyUnknownTemp = evaluateServerHealth({
        diskHealthEntities: [
          mkEntity("binary_sensor.cube_disk_disk1_health", "off", {
            friendly_name: "Cube Disk disk1 health",
            standby: true,
          }),
        ],
        diskUsageEntities: [],
        diskTempEntities: [
          mkEntity("sensor.cube_disk_disk1_temperature", "unknown", {
            friendly_name: "Cube Disk disk1 temperature",
          }),
        ],
        diskErrorEntities: [],
      });
      expect(standbyUnknownTemp.severity).toBe("healthy");
      expect(standbyUnknownTemp.summaryText).toBe("All systems healthy");
    });

    it("surfaces critical temperature from disk_spin when usage, health, and temp entities are disabled", () => {
      const hotSpinOnly = evaluateServerHealth({
        diskHealthEntities: [],
        diskUsageEntities: [],
        diskTempEntities: [],
        diskErrorEntities: [],
        diskSpinEntities: [
          mkEntity("switch.cube_disk_disk1_spin", "on", {
            friendly_name: "Cube Disk 1 spin",
            device: "sdb",
            status: "DISK_OK",
            temperature: 65,
          }),
        ],
      });
      expect(hotSpinOnly.severity).toBe("error");
      expect(hotSpinOnly.checks[0]?.severity).toBe("error");
      expect(hotSpinOnly.checks[0]?.detail).toContain("65");
      expect(hotSpinOnly.checks[0]?.entityId).toBe("switch.cube_disk_disk1_spin");

      // Standby spin-only disk ignores stale temperature
      const standbySpinOnly = evaluateServerHealth({
        diskHealthEntities: [],
        diskUsageEntities: [],
        diskTempEntities: [],
        diskErrorEntities: [],
        diskSpinEntities: [
          mkEntity("switch.cube_disk_disk1_spin", "off", {
            friendly_name: "Cube Disk 1 spin",
            device: "sdb",
            status: "DISK_OK",
            temperature: 65,
          }),
        ],
      });
      expect(standbySpinOnly.severity).toBe("healthy");
      expect(standbySpinOnly.summaryText).toBe("All systems healthy");
    });
  });
});

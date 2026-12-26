import { expect, test } from "@playwright/test";
import type { UnraidDockerCard } from "../../src/docker-card";
import type { UnraidVmCard } from "../../src/vm-card";
import type { HomeAssistant } from "../../src/ha-types";

test.describe("Unraid Lovelace Dashboard Cards Browser Tests", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/test/browser/fixture.html");
    await page.waitForFunction(
      () => (window as unknown as { fixtureReady?: boolean }).fixtureReady === true
    );
  });

  test("defines all custom card elements without template corruption", async ({ page }) => {
    const defined = await page.evaluate(() => {
      const tags = [
        "unraid-server-card",
        "unraid-storage-card",
        "unraid-shares-card",
        "unraid-docker-card",
        "unraid-ups-card",
        "unraid-vm-card",
        "unraid-network-card",
        "unraid-dashboard-card",
      ];
      return tags.every((t) => Boolean(customElements.get(t)));
    });
    expect(defined).toBe(true);

    // Verify NO raw Lit placeholder markers or leaked attribute syntax exist in DOM
    const rawLitMarkers = await page.evaluate(() => {
      const allText = document.body.innerText;
      return allText.includes("lit$") || allText.includes("@click=") || allText.includes(".style=");
    });
    expect(rawLitMarkers).toBe(false);
  });

  test("renders Server Card with system metrics", async ({ page }) => {
    const serverCard = page.locator("#server-card");
    await expect(serverCard).toBeVisible();

    await expect(serverCard.getByText("Cube")).toBeVisible();
    await expect(serverCard.getByText("CPU Load")).toBeVisible();
    await expect(serverCard.getByText("15%")).toBeVisible();
    await expect(serverCard.getByText("Memory")).toBeVisible();
    await expect(serverCard.getByText("System Uptime")).toBeVisible();
    await expect(serverCard.getByText("Primary Network")).toBeVisible();
    await expect(serverCard.getByText("Boot Device")).toBeVisible();
    await expect(serverCard.getByText(/Flash/)).toBeVisible();
  });

  test("renders Storage Card with clean disk names and Healthy status badges", async ({ page }) => {
    const storageCard = page.locator("#storage-card");
    await expect(storageCard).toBeVisible();

    await expect(storageCard.getByText("Storage Array & Disks")).toBeVisible();
    await expect(storageCard.getByText("Parity", { exact: true }).first()).toBeVisible();
    await expect(storageCard.getByText("Disk 1", { exact: true }).first()).toBeVisible();
    await expect(storageCard.getByText("Cache", { exact: true }).first()).toBeVisible();
    await expect(storageCard.getByText("Flash (Boot)", { exact: true }).first()).toBeVisible();
    await expect(storageCard.getByText("Healthy").first()).toBeVisible();
    await expect(storageCard.getByText("--").first()).toBeVisible();
    await expect(storageCard.getByText("29°C")).toBeVisible();
  });

  test("renders Shares Card with user shares and protection states", async ({ page }) => {
    const sharesCard = page.locator("#shares-card");
    await expect(sharesCard).toBeVisible();

    await expect(sharesCard.getByText("User Shares")).toBeVisible();
    await expect(sharesCard.getByText("appdata")).toBeVisible();
    await expect(sharesCard.getByText("media")).toBeVisible();
    await expect(sharesCard.getByText("Protected").first()).toBeVisible();
    await expect(sharesCard.getByText("Unprotected").first()).toBeVisible();
    await expect(sharesCard.getByText("46.6 GB / 480.6 GB")).toBeVisible();
    await expect(sharesCard.getByText("1.4 TB / 39.1 TB")).toBeVisible();
  });

  test("renders Network Card with interfaces and link metrics", async ({ page }) => {
    const networkCard = page.locator("#network-card");
    await expect(networkCard).toBeVisible();

    await expect(networkCard.getByText("Cube Network")).toBeVisible();
    await expect(networkCard.getByText("ETH0")).toBeVisible();
    await expect(networkCard.getByText("192.168.20.21", { exact: true }).first()).toBeVisible();
    await expect(networkCard.getByText("1 Gbps")).toBeVisible();
    await expect(networkCard.getByText("12.40 MB/s")).toBeVisible();
    await expect(networkCard.getByText("5.80 MB/s")).toBeVisible();
  });

  test("renders Dashboard Card and allows tab navigation", async ({ page }) => {
    const dashboardCard = page.locator("unraid-dashboard-card");
    await expect(dashboardCard).toBeVisible();

    // Default overview tab
    await expect(dashboardCard.locator("unraid-server-card")).toBeVisible();

    // Click Shares tab
    await dashboardCard.locator(".tab-btn:has-text('Shares')").click();
    await expect(dashboardCard.locator("unraid-shares-card")).toBeVisible();

    // Click Network tab
    await dashboardCard.locator(".tab-btn:has-text('Network')").click();
    await expect(dashboardCard.locator("unraid-network-card")).toBeVisible();

    // Click Storage tab
    await dashboardCard.locator(".tab-btn:has-text('Storage & Disks')").click();
    await expect(dashboardCard.locator("unraid-storage-card")).toBeVisible();
  });

  test("shows custom Docker labels in grid and list views", async ({ page }) => {
    await page.evaluate(async () => {
      const hass = (window as unknown as { mockHass: HomeAssistant }).mockHass;
      hass.states["switch.cube_docker_container_plex"]!.attributes = {
        friendly_name: "Unraid Container plex",
        container_name: "plex",
      };
      const card = document.querySelector<UnraidDockerCard>("#docker-card")!;
      card.setConfig({ type: "custom:unraid-docker-card", view_mode: "grid", container_labels: { plex: "Media" } });
      card.hass = { ...hass };
      await card.updateComplete;
    });
    const card = page.locator("#docker-card");
    await expect(card.locator(".tile-name[title=plex]")).toHaveText("Media");
    await expect(card.locator(".tile-name[title=plex]")).toHaveAttribute("title", "plex");
    await page.evaluate(async () => {
      const card = document.querySelector<UnraidDockerCard>("#docker-card")!;
      card.setConfig({ ...card.config, view_mode: "list" });
      await card.updateComplete;
    });
    await expect(card.locator(".row-left span[title=plex]")).toHaveText("Media");
    await expect(card.locator(".row-left span[title=plex]")).toHaveAttribute("title", "plex");
  });

  test("persists the VM running default and allows stopped VM filtering", async ({ page }, testInfo) => {
    await page.evaluate(async () => {
      const hass = (window as unknown as { mockHass: HomeAssistant }).mockHass;
      hass.states["switch.cube_virtual_machine_ha"]!.attributes = {
        friendly_name: "Unraid VM Home Assistant",
        vm_name: "Home Assistant",
      };
      hass.states["switch.cube_virtual_machine_backup"] = {
        entity_id: "switch.cube_virtual_machine_backup", state: "off", attributes: { vm_name: "Backup" }, last_changed: "", last_updated: "",
      };
      const card = document.querySelector<UnraidVmCard>("#vm-card")!;
      card.style.width = "320px";
      card.setConfig({ type: "custom:unraid-vm-card", default_filter: "running", vm_labels: { "Home Assistant": "Smart Home" } });
      card.hass = { ...hass };
      await card.updateComplete;
    });
    const card = page.locator("#vm-card");
    await expect(card.locator(".vm-name")).toHaveText("Smart Home");
    await expect(card.locator(".vm-name")).toHaveAttribute("title", "Home Assistant");
    await card.getByRole("button", { name: "Stopped (1)" }).click();
    await expect(card.locator(".vm-name")).toHaveText("Backup");
    await card.getByRole("button", { name: "All (2)" }).click();
    await expect(card.locator(".vm-name")).toHaveText(["Smart Home", "Backup"]);
    await card.screenshot({ path: testInfo.outputPath("vm-card.png") });
  });

  test("truncates long VM names without losing the full tooltip", async ({ page }) => {
    const fullName = "A virtual machine with a very long descriptive workload name for the dashboard";
    await page.evaluate(async (name) => {
      const hass = (window as unknown as { mockHass: HomeAssistant }).mockHass;
      hass.states["switch.cube_virtual_machine_ha"]!.attributes.vm_name = name;
      const card = document.querySelector<UnraidVmCard>("#vm-card")!;
      card.style.width = "320px";
      card.hass = { ...hass };
      await card.updateComplete;
    }, fullName);
    const name = page.locator("#vm-card .vm-name");
    await expect(name).toHaveAttribute("title", fullName);
    expect(await name.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
    expect(await name.evaluate((element) => getComputedStyle(element).textOverflow)).toBe("ellipsis");
  });
});

test("maps collision-suffixed disk metrics and native RAM without foreign network rows", async ({
  page,
}) => {
  await page.goto("/test/browser/fixture.html");
  await page.waitForFunction(
    () => (window as unknown as { fixtureReady?: boolean }).fixtureReady
  );
  const snapshot = await (
    await page.request.get("/test/fixtures/storage-suffixed.json")
  ).json();
  await page.evaluate(async (snapshot) => {
    const hass = {
      ...(window as unknown as { mockHass: HomeAssistant }).mockHass,
      states: snapshot.states,
      entities: snapshot.entities,
    };
    hass.formatEntityState = (entity) =>
      `${entity.state}${entity.attributes.unit_of_measurement ? ` ${entity.attributes.unit_of_measurement}` : ""}`;
    for (const selector of ["#server-card", "#storage-card"]) {
      const card = document.querySelector(selector) as HTMLElement & {
        hass: HomeAssistant;
        updateComplete: Promise<boolean>;
      };
      card.hass = hass;
      await card.updateComplete;
    }
  }, snapshot);
  await expect(
    page.locator("#server-card").getByText("8 GiB used", { exact: true })
  ).toBeVisible();
  await expect(
    page.locator("#server-card").getByText("10 TB / 40 TB", { exact: true })
  ).toBeVisible();
  const storage = page.locator("#storage-card");
  await expect(storage.locator(".item-list .list-row")).toHaveCount(6);
  await expect(storage.getByText("10 TB used of 40 TB (30 TB Free)")).toBeVisible();
  await expect(storage.getByText("Cache (POOL_2)", { exact: true })).toBeVisible();
  await expect(storage.getByText("0°C", { exact: true }).first()).toBeVisible();
  await page.evaluate(async () => {
    const hass = (window as unknown as { mockHass: HomeAssistant }).mockHass;
    for (const name of ["aaa_foreign", "other"]) {
      const entity_id = `sensor.cube_network_${name}_rx`;
      hass.states[entity_id] = {
        entity_id,
        state: "99999",
        attributes: { unit_of_measurement: "B/s" },
        last_changed: "",
        last_updated: "",
      };
      hass.entities![entity_id] = {
        entity_id,
        platform: name === "aaa_foreign" ? "unraid_management_agent" : "unraid",
        device_id: name === "other" ? "other" : "dev_1",
      };
    }
    for (const direction of ["rx", "tx"]) {
      const entity = hass.states[`sensor.cube_network_eth0_${direction}_throughput`]!;
      entity.state = "25000";
      entity.attributes.unit_of_measurement = "B/s";
    }
    for (const selector of ["#server-card", "#network-card"]) {
      const card = document.querySelector(selector) as HTMLElement & {
        hass: HomeAssistant;
        updateComplete: Promise<boolean>;
      };
      card.hass = { ...hass };
      await card.updateComplete;
    }
  });
  await expect(page.locator("#network-card .network-row")).toHaveCount(1);
  await expect(
    page.locator("#network-card").getByText("25.00 kB/s", { exact: true }).first()
  ).toBeVisible();
  await expect(
    page
      .locator("#server-card")
      .getByText("↓ 25.00 kB/s • ↑ 25.00 kB/s", { exact: true })
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => (window as unknown as { __serviceCalls: unknown[] }).__serviceCalls
    )
  ).toEqual([]);
});

test("uses native HA showConfirmationDialog for disruptive actions in compiled bundle (#512)", async ({
  page,
}) => {
  await page.goto("/test/browser/fixture.html");
  await page.waitForFunction(
    () => (window as unknown as { fixtureReady?: boolean }).fixtureReady
  );

  await page.evaluate(async () => {
    const win = window as unknown as {
      mockHass: HomeAssistant;
      __dialogCalls: unknown[];
      __dialogAccept: boolean;
      loadCardHelpers: () => Promise<{
        showConfirmationDialog: (el: HTMLElement, params: Record<string, unknown>) => Promise<boolean>;
      }>;
    };
    win.__dialogCalls = [];
    win.__dialogAccept = false;
    win.loadCardHelpers = async () => ({
      showConfirmationDialog: async (_el, params) => {
        win.__dialogCalls.push(params);
        return win.__dialogAccept;
      },
    });
    win.mockHass.states["switch.cube_parity_check"] = {
      entity_id: "switch.cube_parity_check",
      state: "on",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    win.mockHass.states["binary_sensor.cube_parity_check_running"] = {
      entity_id: "binary_sensor.cube_parity_check_running",
      state: "on",
      attributes: { status: "running" },
      last_changed: "",
      last_updated: "",
    };
    const storage = document.querySelector("#storage-card") as HTMLElement & {
      hass: HomeAssistant;
      updateComplete: Promise<boolean>;
    };
    storage.hass = { ...win.mockHass };
    await storage.updateComplete;
  });

  // Dismissed native confirmation -> zero service calls
  await page.locator("#docker-card").getByRole("button", { name: "Stop plex", exact: true }).click();
  await page.locator("#vm-card").getByRole("button", { name: "Stop Home Assistant", exact: true }).click();
  await page.locator("#storage-card").getByRole("button", { name: "Cancel parity check", exact: true }).click();

  expect(
    await page.evaluate(() => (window as unknown as { __dialogCalls: unknown[] }).__dialogCalls.length)
  ).toBe(3);
  expect(
    await page.evaluate(() => (window as unknown as { __serviceCalls: unknown[] }).__serviceCalls)
  ).toEqual([]);

  // Accepted native confirmation -> executes service call
  await page.evaluate(() => {
    (window as unknown as { __dialogAccept: boolean }).__dialogAccept = true;
  });
  await page.locator("#storage-card").getByRole("button", { name: "Cancel parity check", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { __serviceCalls: unknown[] }).__serviceCalls)
    )
    .toEqual([["switch", "turn_off", { entity_id: "switch.cube_parity_check" }]]);
});

test("supports read_only mode and protected workloads across cards and unified dashboard at 280px RTL (#512)", async ({
  page,
}) => {
  await page.goto("/test/browser/fixture.html");
  await page.waitForFunction(
    () => (window as unknown as { fixtureReady?: boolean }).fixtureReady
  );

  await page.evaluate(async () => {
    const win = window as unknown as {
      mockHass: HomeAssistant;
      __details: string[];
    };
    win.__details = [];
    document.addEventListener("hass-more-info", (e) =>
      win.__details.push((e as CustomEvent).detail.entityId)
    );
    win.mockHass.states["switch.cube_parity_check"] = {
      entity_id: "switch.cube_parity_check",
      state: "off",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };
    win.mockHass.states["switch.cube_disk_cache_spin"] = {
      entity_id: "switch.cube_disk_cache_spin",
      state: "on",
      attributes: {},
      last_changed: "",
      last_updated: "",
    };

    const storage = document.querySelector("#storage-card") as HTMLElement & {
      setConfig: (c: unknown) => void;
      hass: HomeAssistant;
      updateComplete: Promise<boolean>;
    };
    storage.setConfig({ type: "custom:unraid-storage-card", read_only: true });
    storage.hass = { ...win.mockHass };
    await storage.updateComplete;

    const docker = document.querySelector("#docker-card") as HTMLElement & {
      setConfig: (c: unknown) => void;
      hass: HomeAssistant;
      updateComplete: Promise<boolean>;
    };
    docker.style.width = "280px";
    docker.setConfig({
      type: "custom:unraid-docker-card",
      view_mode: "list",
      protected_containers: ["plex"],
    });
    docker.hass = { ...win.mockHass };
    await docker.updateComplete;

    const vm = document.querySelector("#vm-card") as HTMLElement & {
      setConfig: (c: unknown) => void;
      hass: HomeAssistant;
      updateComplete: Promise<boolean>;
    };
    vm.style.width = "280px";
    vm.setConfig({
      type: "custom:unraid-vm-card",
      protected_vms: ["Home Assistant"],
    });
    vm.hass = { ...win.mockHass };
    await vm.updateComplete;

    const dashboard = document.querySelector("#dashboard-card") as HTMLElement & {
      setConfig: (c: unknown) => void;
      hass: HomeAssistant;
      updateComplete: Promise<boolean>;
    };
    dashboard.setConfig({
      type: "custom:unraid-dashboard-card",
      read_only: true,
      protected_containers: ["plex"],
      protected_vms: ["Home Assistant"],
    });
    dashboard.hass = { ...win.mockHass };
    await dashboard.updateComplete;

    document.documentElement.dir = "rtl";
  });

  // Storage in read_only: zero buttons, static Active badge still visible
  const storage = page.locator("#storage-card");
  await expect(storage.locator("button")).toHaveCount(0);
  await expect(storage.getByText("Active", { exact: true }).first()).toBeVisible();

  // Protected Docker container: lock badge visible, power buttons hidden, more-info works, no RTL overflow
  const docker = page.locator("#docker-card");
  await expect(docker.getByRole("button", { name: "Stop plex", exact: true })).toHaveCount(0);
  await expect(docker.locator(".protected-badge")).toHaveText(/Protected/);
  await expect(docker.getByRole("button", { name: "Stop sleeping", exact: true })).toBeVisible();
  await docker.getByRole("button", { name: /Show details for plex/ }).click();
  expect(
    await docker.locator("ha-card").evaluate((el) => el.scrollWidth <= el.clientWidth + 1)
  ).toBe(true);

  // Protected VM: lock badge visible, power buttons hidden, more-info works, no RTL overflow
  const vm = page.locator("#vm-card");
  await expect(vm.getByRole("button", { name: "Stop Home Assistant", exact: true })).toHaveCount(0);
  await expect(vm.locator(".protected-badge")).toHaveText(/Protected/);
  await vm.getByRole("button", { name: /Show details for Home Assistant/ }).click();
  expect(
    await vm.locator("ha-card").evaluate((el) => el.scrollWidth <= el.clientWidth + 1)
  ).toBe(true);

  expect(
    await page.evaluate(() => (window as unknown as { __details: string[] }).__details)
  ).toEqual(["switch.cube_docker_container_plex", "switch.cube_virtual_machine_ha"]);

  // Dashboard propagates read_only + protected lists to embedded Docker & VMs tabs
  const dashboard = page.locator("#dashboard-card");
  await dashboard.getByRole("tab", { name: "Docker", exact: true }).click();
  await expect(dashboard.locator("unraid-docker-card .protected-indicator")).toBeVisible();
  await expect(
    dashboard.locator("unraid-docker-card").getByRole("button", { name: "Stop sleeping", exact: true })
  ).toHaveCount(0);

  await dashboard.getByRole("tab", { name: "VMs", exact: true }).click();
  await expect(dashboard.locator("unraid-vm-card .protected-badge")).toBeVisible();
  await expect(
    dashboard.locator("unraid-vm-card").getByRole("button", { name: "Stop Home Assistant", exact: true })
  ).toHaveCount(0);

  expect(
    await page.evaluate(() => (window as unknown as { __serviceCalls: unknown[] }).__serviceCalls)
  ).toEqual([]);
});

test("server health summary expands with more-info rows, service chips switch dashboard tabs, and multi-server switcher preserves tab", async ({
  page,
}) => {
  await page.goto("/test/browser/fixture.html");
  await page.waitForFunction(
    () => (window as unknown as { fixtureReady?: boolean }).fixtureReady === true
  );

  // 1. Standalone Server Card health summary: collapsed by default, expands into clickable rows
  const serverCard = page.locator("#server-card");
  const healthToggle = serverCard.locator(".health-toggle");
  await expect(healthToggle).toBeVisible();
  await expect(healthToggle).toHaveAttribute("aria-expanded", "false");
  await expect(healthToggle).toContainText("All systems healthy");
  await expect(serverCard.locator("#health-summary-panel")).toBeHidden();

  await page.evaluate(() => {
    const win = window as unknown as { details: string[] };
    win.details = [];
    document.addEventListener("hass-more-info", (e) =>
      win.details.push((e as CustomEvent<{ entityId: string }>).detail.entityId)
    );
  });

  await healthToggle.click();
  await expect(healthToggle).toHaveAttribute("aria-expanded", "true");
  await expect(serverCard.locator("#health-summary-panel")).toBeVisible();
  await serverCard.locator("button.health-row", { hasText: "Array" }).click();
  expect(
    await page.evaluate(() => (window as unknown as { details: string[] }).details)
  ).toEqual(["sensor.cube_array_state"]);

  // Standalone service summary chips are non-interactive
  await expect(serverCard.locator(".service-chip")).toHaveCount(2);
  await expect(serverCard.locator("button.service-chip")).toHaveCount(0);
  await expect(serverCard.locator(".service-chip").first()).toContainText(
    "1 of 2 running"
  );

  // 2. Embedded service summary chips inside Dashboard switch to Docker and VMs tabs
  const dashboard = page.locator("#dashboard-card");
  await expect(dashboard.locator("select.server-switcher")).toHaveCount(0);

  const dockerChip = dashboard
    .locator("unraid-server-card")
    .locator("button.service-chip[data-tab='docker']");
  await expect(dockerChip).toBeVisible();
  await dockerChip.click();
  await expect(dashboard.getByRole("tab", { name: "Docker", exact: true })).toHaveAttribute(
    "aria-selected",
    "true"
  );
  await expect(dashboard.locator("unraid-docker-card")).toBeVisible();

  await dashboard.getByRole("tab", { name: "Overview", exact: true }).click();
  await dashboard
    .locator("unraid-server-card")
    .locator("button.service-chip[data-tab='vms']")
    .click();
  await expect(dashboard.getByRole("tab", { name: "VMs", exact: true })).toHaveAttribute(
    "aria-selected",
    "true"
  );
  await expect(dashboard.locator("unraid-vm-card")).toBeVisible();

  // 3. Multi-server switcher appears when 2+ Unraid servers exist, preserves active tab, switches panel entities
  await page.evaluate(async () => {
    const hass = (window as unknown as { mockHass: HomeAssistant }).mockHass;
    hass.devices = {
      ...hass.devices,
      dev_2: {
        id: "dev_2",
        name: "Vault",
        name_by_user: "Backup Vault",
        identifiers: [["unraid", "uuid-5678"]],
        model: "Backup Server",
        sw_version: "7.3.2",
      },
    };
    hass.states["switch.vault_virtual_machine_ubuntu"] = {
      entity_id: "switch.vault_virtual_machine_ubuntu",
      state: "on",
      attributes: { vm_name: "Ubuntu Server", state: "running" },
      last_changed: "",
      last_updated: "",
    };
    const dash = document.querySelector("#dashboard-card") as HTMLElement & {
      hass: HomeAssistant;
      updateComplete: Promise<boolean>;
    };
    dash.hass = { ...hass };
    await dash.updateComplete;
  });

  const switcher = dashboard.locator("select.server-switcher");
  await expect(switcher).toBeVisible();
  await expect(switcher).toHaveValue("dev_1");

  await switcher.selectOption("dev_2");
  await expect(dashboard.getByRole("tab", { name: "VMs", exact: true })).toHaveAttribute(
    "aria-selected",
    "true"
  );
  await expect(dashboard.locator(".header-title")).toContainText("Backup Vault");
  await expect(dashboard.locator("unraid-vm-card")).toContainText("Ubuntu Server");
  await expect(dashboard.locator("unraid-vm-card")).not.toContainText("Home Assistant");
});

test("Docker card supports compact view, live search, sorting, Open WebUI link, and show_icons toggle at 280px RTL (#514)", async ({
  page,
}) => {
  await page.goto("/test/browser/fixture.html");
  await page.waitForFunction(
    () => (window as unknown as { fixtureReady?: boolean }).fixtureReady === true
  );

  // Set up 5+ containers with CPU, RAM, WebUI URLs (valid & invalid), and external icon URLs
  await page.evaluate(async () => {
    const win = window as unknown as {
      mockHass: HomeAssistant;
      __details: string[];
    };
    win.__details = [];
    document.addEventListener("hass-more-info", (e) =>
      win.__details.push((e as CustomEvent<{ entityId: string }>).detail.entityId)
    );

    const hass = win.mockHass;
    const add = (
      entity_id: string,
      state: string,
      attributes: Record<string, unknown> = {}
    ) => {
      hass.states[entity_id] = {
        entity_id,
        state,
        attributes,
        last_changed: "",
        last_updated: "",
      };
    };

    hass.states["switch.cube_docker_container_plex"]!.attributes = {
      ...hass.states["switch.cube_docker_container_plex"]!.attributes,
      web_ui_url: "https://plex.local:32400/web",
      entity_picture: "https://cdn.example.com/plex.png",
    };
    hass.states["switch.cube_docker_container_sleeping"]!.attributes = {
      ...hass.states["switch.cube_docker_container_sleeping"]!.attributes,
      web_ui_url: "http://192.168.1.10:8080",
    };

    add("switch.cube_docker_container_alpha", "on", {
      friendly_name: "Cube Container alpha",
      container_name: "alpha",
      status: "RUNNING",
      web_ui_url: "http://192.168.1.10:7878",
      entity_picture: "https://cdn.example.com/alpha.png",
    });
    add("switch.cube_docker_container_evil", "on", {
      friendly_name: "Cube Container evil",
      container_name: "evil",
      status: "RUNNING",
      web_ui_url: "javascript:alert(1)",
    });
    add("switch.cube_docker_container_zeta", "off", {
      friendly_name: "Cube Container zeta",
      container_name: "zeta",
      status: "EXITED",
      web_ui_url: "https://zeta.local",
    });

    add("sensor.cube_container_plex_cpu", "12.5", {
      container_name: "plex",
      unit_of_measurement: "%",
    });
    add("sensor.cube_container_alpha_cpu", "48.0", {
      container_name: "alpha",
      unit_of_measurement: "%",
    });
    add("sensor.cube_container_plex_memory_usage", "1.5 GiB / 16 GiB", {
      container_name: "plex",
    });
    add("sensor.cube_container_alpha_memory_usage", "256 MiB / 16 GiB", {
      container_name: "alpha",
    });

    const docker = document.querySelector<UnraidDockerCard>("#docker-card")!;
    docker.style.width = "280px";
    docker.setConfig({
      type: "custom:unraid-docker-card",
      view_mode: "compact",
      protected_containers: ["plex"],
      read_only: true,
      show_icons: false,
    });
    docker.hass = { ...hass };
    await docker.updateComplete;

    const dashboard = document.querySelector("#dashboard-card") as HTMLElement & {
      setConfig: (c: unknown) => void;
      hass: HomeAssistant;
      updateComplete: Promise<boolean>;
    };
    dashboard.setConfig({
      type: "custom:unraid-dashboard-card",
      show_icons: false,
    });
    dashboard.hass = { ...hass };
    await dashboard.updateComplete;

    document.documentElement.dir = "rtl";
  });

  const docker = page.locator("#docker-card");

  // Compact view renders dense rows and zero <img> elements when show_icons is false
  await expect(docker.locator(".compact-row")).toHaveCount(5);
  await expect(docker.locator("img")).toHaveCount(0);
  await expect(
    docker.getByRole("button", { name: "Compact view", exact: true })
  ).toHaveAttribute("aria-pressed", "true");

  // Open WebUI links visible for running valid HTTP(S) containers even in read_only + protected mode
  const plexLink = docker.getByRole("link", { name: "Open WebUI for plex" });
  await expect(plexLink).toHaveAttribute("href", "https://plex.local:32400/web");
  await expect(plexLink).toHaveAttribute("target", "_blank");
  await expect(plexLink).toHaveAttribute("rel", "noopener noreferrer");
  await expect(docker.getByRole("link", { name: "Open WebUI for alpha" })).toBeVisible();
  // Hidden on paused, stopped, and javascript: URL containers
  await expect(docker.getByRole("link", { name: "Open WebUI for sleeping" })).toHaveCount(0);
  await expect(docker.getByRole("link", { name: "Open WebUI for zeta" })).toHaveCount(0);
  await expect(docker.getByRole("link", { name: "Open WebUI for evil" })).toHaveCount(0);

  // Live search filters and updates accessible live status count
  const search = docker.getByRole("searchbox", { name: "Search Docker containers" });
  await expect(search).toBeVisible();
  await search.fill("ALP");
  await expect(docker.locator(".compact-row")).toHaveCount(1);
  await expect(docker.getByRole("status")).toHaveText("Showing 1 of 5 containers");
  await search.fill("");
  await expect(docker.locator(".compact-row")).toHaveCount(5);

  // Live sort by CPU high -> low places alpha (48%) before plex (12.5%)
  const sort = docker.getByLabel("Sort containers");
  await sort.selectOption("cpu");
  await expect(docker.locator(".compact-row .tile-name").first()).toHaveText("alpha");

  // Live sort by RAM high -> low places plex (1.5 GiB) before alpha (256 MiB)
  await sort.selectOption("ram");
  await expect(docker.locator(".compact-row .tile-name").first()).toHaveText("plex");

  // Zero horizontal overflow at 280px RTL across compact, list, and grid modes
  for (const modeLabel of ["Compact view", "List view", "Grid view"]) {
    await docker.getByRole("button", { name: modeLabel, exact: true }).click();
    expect(
      await docker
        .locator("ha-card")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      modeLabel
    ).toBe(true);
  }

  // Unified Dashboard forwards show_icons: false to embedded Docker tab
  const dashboard = page.locator("#dashboard-card");
  await dashboard.getByRole("tab", { name: "Docker", exact: true }).click();
  await expect(dashboard.locator("unraid-docker-card img")).toHaveCount(0);
});

test("groups disks by role and sorts Array Disks and Pools / Cache while preserving fixed Parity and Flash sections (#516)", async ({
  page,
}) => {
  await page.goto("/test/browser/fixture.html");
  await page.waitForFunction(
    () => (window as unknown as { fixtureReady?: boolean }).fixtureReady === true
  );

  await page.evaluate(async () => {
    const hass = (window as unknown as { mockHass: HomeAssistant }).mockHass;
    hass.states = {
      "sensor.cube_array_usage": hass.states["sensor.cube_array_usage"]!,
      "binary_sensor.cube_parity_valid": hass.states["binary_sensor.cube_parity_valid"]!,
      "binary_sensor.cube_parity_check_running":
        hass.states["binary_sensor.cube_parity_check_running"]!,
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
      "sensor.cube_disk_disk1_usage": {
        entity_id: "sensor.cube_disk_disk1_usage",
        state: "20",
        attributes: {
          friendly_name: "Cube Disk disk1 usage",
          device: "sdb",
          type: "DATA",
          used: "5 TB",
          status: "DISK_OK",
          spin_state: "active",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_disk2_usage": {
        entity_id: "sensor.cube_disk_disk2_usage",
        state: "85",
        attributes: {
          friendly_name: "Cube Disk disk2 usage",
          device: "sdc",
          type: "DATA",
          used: "900 GB",
          status: "DISK_OK",
          spin_state: "active",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_disk3_usage": {
        entity_id: "sensor.cube_disk_disk3_usage",
        state: "50",
        attributes: {
          friendly_name: "Cube Disk disk3 usage",
          device: "sdd",
          type: "DATA",
          used: "bad-value",
          status: "DISK_OK",
          spin_state: "active",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_appdata_usage": {
        entity_id: "sensor.cube_disk_appdata_usage",
        state: "30",
        attributes: {
          friendly_name: "Cube Disk appdata usage",
          device: "nvme0n1",
          type: "CACHE",
          used: "1.2 TB",
          status: "DISK_OK",
          spin_state: "active",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_cache_usage": {
        entity_id: "sensor.cube_disk_cache_usage",
        state: "75",
        attributes: {
          friendly_name: "Cube Disk cache usage",
          device: "nvme1n1",
          type: "cache",
          used: "400 GB",
          status: "DISK_OK",
          spin_state: "active",
        },
        last_changed: "",
        last_updated: "",
      },
      "sensor.cube_disk_flash_usage": {
        entity_id: "sensor.cube_disk_flash_usage",
        state: "15",
        attributes: {
          friendly_name: "Cube Disk flash usage",
          device: "sde",
          type: "FLASH",
          fs_used: "2.5 GB",
          status: "DISK_OK",
        },
        last_changed: "",
        last_updated: "",
      },
    };
    const storage = document.querySelector("#storage-card") as HTMLElement & {
      setConfig: (c: unknown) => void;
      hass: HomeAssistant;
      updateComplete: Promise<boolean>;
    };
    storage.setConfig({
      type: "custom:unraid-storage-card",
      default_sort: "usage",
      read_only: true,
    });
    storage.hass = { ...hass };
    await storage.updateComplete;
  });

  const storage = page.locator("#storage-card");
  const getSections = () =>
    storage.evaluate((card) =>
      [...card.shadowRoot!.querySelectorAll<HTMLElement>(".disk-section")].map(
        (sec) => ({
          heading: sec
            .querySelector<HTMLElement>("h3.disk-section-heading")!
            .textContent!.trim(),
          disks: [...sec.querySelectorAll<HTMLElement>(".disk-name")].map((el) =>
            el.textContent!.trim()
          ),
        })
      )
    );

  // Initialized from default_sort: "usage"
  const sortSelect = storage.locator("select.storage-sort-select");
  await expect(sortSelect).toHaveValue("usage");
  expect(await getSections()).toEqual([
    { heading: "Parity", disks: ["Parity"] },
    { heading: "Array Disks", disks: ["Disk 2", "Disk 3", "Disk 1"] },
    { heading: "Pools / Cache", disks: ["Cache", "Appdata"] },
    { heading: "Flash (Boot)", disks: ["Flash (Boot)"] },
  ]);

  // Switch to Most data ("used"): 5 TB > 900 GB > unparsable; 1.2 TB > 400 GB
  await sortSelect.selectOption("used");
  expect(await getSections()).toEqual([
    { heading: "Parity", disks: ["Parity"] },
    { heading: "Array Disks", disks: ["Disk 1", "Disk 2", "Disk 3"] },
    { heading: "Pools / Cache", disks: ["Appdata", "Cache"] },
    { heading: "Flash (Boot)", disks: ["Flash (Boot)"] },
  ]);

  // Switch back to Slot / Name ("slot")
  await sortSelect.selectOption("slot");
  expect(await getSections()).toEqual([
    { heading: "Parity", disks: ["Parity"] },
    { heading: "Array Disks", disks: ["Disk 1", "Disk 2", "Disk 3"] },
    { heading: "Pools / Cache", disks: ["Appdata", "Cache"] },
    { heading: "Flash (Boot)", disks: ["Flash (Boot)"] },
  ]);

  // Read-only mode hides action buttons and emits zero service calls
  await expect(storage.locator("button")).toHaveCount(0);
  expect(
    await page.evaluate(
      () => (window as unknown as { __serviceCalls: unknown[] }).__serviceCalls
    )
  ).toEqual([]);
});

test("supports VM Pause/Resume, Grid/List/Compact views, live search, sorting, and 280px RTL fit (#515)", async ({
  page,
}) => {
  await page.goto("/test/browser/fixture.html");
  await page.waitForFunction(
    () => (window as unknown as { fixtureReady?: boolean }).fixtureReady === true
  );

  await page.evaluate(async () => {
    const win = window as unknown as {
      mockHass: HomeAssistant;
      __dialogCalls: unknown[];
      __dialogAccept: boolean;
      loadCardHelpers: () => Promise<{
        showConfirmationDialog: (
          el: HTMLElement,
          params: Record<string, unknown>
        ) => Promise<boolean>;
      }>;
    };
    win.__dialogCalls = [];
    win.__dialogAccept = false;
    win.loadCardHelpers = async () => ({
      showConfirmationDialog: async (_el, params) => {
        win.__dialogCalls.push(params);
        return win.__dialogAccept;
      },
    });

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
    delete win.mockHass.states["switch.cube_virtual_machine_ha"];
    win.mockHass.states["switch.cube_vm_home_assistant"] = mk(
      "switch.cube_vm_home_assistant",
      "on",
      { vm_name: "Home Assistant", state: "running" }
    );
    win.mockHass.states["switch.cube_vm_windows_11"] = mk(
      "switch.cube_vm_windows_11",
      "off",
      { vm_name: "Windows 11", state: "paused" }
    );
    win.mockHass.states["sensor.cube_vm_windows_11_status"] = mk(
      "sensor.cube_vm_windows_11_status",
      "paused"
    );
    win.mockHass.states["switch.cube_vm_alpha_lab"] = mk(
      "switch.cube_vm_alpha_lab",
      "off",
      { vm_name: "Alpha Lab", state: "shutoff" }
    );
    win.mockHass.states["switch.cube_vm_media_box"] = mk(
      "switch.cube_vm_media_box",
      "on",
      { vm_name: "Media Box", state: "running" }
    );
    win.mockHass.states["switch.cube_vm_backup_vm"] = mk(
      "switch.cube_vm_backup_vm",
      "off",
      { vm_name: "Backup VM", state: "shutoff" }
    );
    win.mockHass.states["button.cube_pause_vm_home_assistant"] = mk(
      "button.cube_pause_vm_home_assistant",
      "unknown"
    );
    win.mockHass.states["button.cube_resume_vm_windows_11"] = mk(
      "button.cube_resume_vm_windows_11",
      "unknown"
    );
    win.mockHass.states["button.cube_reboot_vm_home_assistant"] = mk(
      "button.cube_reboot_vm_home_assistant",
      "unknown"
    );

    const card = document.querySelector<UnraidVmCard>("#vm-card")!;
    card.setConfig({ type: "custom:unraid-vm-card", protected_vms: ["Media Box"] });
    card.hass = { ...win.mockHass };
    await card.updateComplete;
  });

  const vmCard = page.locator("#vm-card");

  // Search appears because 5 VMs > 4; Pause requires confirmation; Resume is single-tap
  const search = vmCard.getByRole("searchbox", { name: "Search virtual machines" });
  await expect(search).toBeVisible();
  await expect(vmCard.getByRole("button", { name: "Paused (1)" })).toBeVisible();

  // Pause dismissed -> 0 service calls; Pause accepted -> presses pause button
  await vmCard.getByRole("button", { name: "Pause Home Assistant", exact: true }).click();
  expect(
    await page.evaluate(
      () => (window as unknown as { __dialogCalls: unknown[] }).__dialogCalls.length
    )
  ).toBe(1);
  expect(
    await page.evaluate(
      () => (window as unknown as { __serviceCalls: unknown[] }).__serviceCalls
    )
  ).toEqual([]);

  await page.evaluate(() => {
    (window as unknown as { __dialogAccept: boolean }).__dialogAccept = true;
  });
  await vmCard.getByRole("button", { name: "Pause Home Assistant", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { __serviceCalls: unknown[] }).__serviceCalls
      )
    )
    .toEqual([
      ["button", "press", { entity_id: "button.cube_pause_vm_home_assistant" }],
    ]);

  // Resume executes single-tap without incrementing dialog calls
  await vmCard.getByRole("button", { name: "Resume Windows 11", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { __serviceCalls: unknown[] }).__serviceCalls
      )
    )
    .toEqual([
      ["button", "press", { entity_id: "button.cube_pause_vm_home_assistant" }],
      ["button", "press", { entity_id: "button.cube_resume_vm_windows_11" }],
    ]);
  expect(
    await page.evaluate(
      () => (window as unknown as { __dialogCalls: unknown[] }).__dialogCalls.length
    )
  ).toBe(2);

  // Live sort Name A-Z puts Alpha Lab first
  await vmCard.locator("select#vm-sort").selectOption("name");
  await expect(vmCard.locator(".vm-name")).toHaveText([
    "Alpha Lab",
    "Backup VM",
    "Home Assistant",
    "Media Box",
    "Windows 11",
  ]);

  // Live search filters and updates aria-live status
  await search.fill("windows");
  await expect(vmCard.locator(".vm-name")).toHaveText(["Windows 11"]);
  await expect(vmCard.locator('.sr-only[aria-live="polite"]')).toContainText("1 of 5");
  await search.fill("");

  // Switch across Grid, Compact, and List views at 280px RTL with zero overflow and >=40px targets
  await page.setViewportSize({ width: 320, height: 1000 });
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
    document.body.style.padding = "8px";
    const card = document.querySelector<HTMLElement>("#vm-card")!;
    card.style.width = "280px";
  });

  for (const [label, itemSelector] of [
    ["Grid view", ".container-tile"],
    ["Compact view", ".compact-row"],
    ["List view", ".list-row"],
  ] as const) {
    const viewBtn = vmCard.getByRole("button", { name: label, exact: true });
    await viewBtn.click();
    await expect(viewBtn).toHaveAttribute("aria-pressed", "true");
    await expect(vmCard.locator(itemSelector)).toHaveCount(5);

    const metrics = await vmCard.evaluate((card) => {
      const inner = card.shadowRoot!.querySelector("ha-card")!;
      const controls = [
        ...card.shadowRoot!.querySelectorAll<HTMLElement>("button, select, input"),
      ]
        .filter((el) => el.getClientRects().length)
        .map((el) => ({
          tag: el.localName,
          icon: el.classList.contains("btn-icon"),
          width: el.getBoundingClientRect().width,
          height: el.getBoundingClientRect().height,
        }));
      return {
        width: inner.clientWidth,
        scroll: inner.scrollWidth,
        controls,
      };
    });
    expect(metrics.scroll, label).toBeLessThanOrEqual(metrics.width + 1);
    for (const c of metrics.controls) {
      expect(c.height, `${label} ${c.tag}`).toBeGreaterThanOrEqual(c.icon ? 48 : 40);
      if (c.icon) expect(c.width, label).toBeGreaterThanOrEqual(48);
    }
  }
});

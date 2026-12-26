import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/test/browser/fixture.html");
  await page.waitForFunction(
    () => (window as unknown as { fixtureReady: boolean }).fixtureReady
  );
});

test("dashboard tabs support selected states and arrow, Home and End keys", async ({
  page,
}) => {
  const card = page.locator("#dashboard-card");
  const overview = card.getByRole("tab", { name: "Overview", exact: true });
  await overview.focus();
  await expect(overview).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowRight");
  const storage = card.getByRole("tab", { name: "Storage & Disks", exact: true });
  await expect(storage).toBeFocused();
  await expect(storage).toHaveAttribute("aria-selected", "false");
  await page.keyboard.press("Enter");
  await expect(storage).toHaveAttribute("aria-selected", "true");
  await expect(card.getByRole("tabpanel")).toBeVisible();
  await page.keyboard.press("End");
  await expect(card.getByRole("tab", { name: "VMs", exact: true })).toBeFocused();
  await page.keyboard.press("Home");
  await expect(overview).toBeFocused();
  expect(await overview.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe(
    "none"
  );
});

test("workload names and gauges are native keyboard-operable details buttons", async ({
  page,
}) => {
  await page.evaluate(() => {
    (window as unknown as { details: string[] }).details = [];
    document.addEventListener("hass-more-info", (e) =>
      (window as unknown as { details: string[] }).details.push(
        (e as CustomEvent).detail.entityId
      )
    );
  });
  const details = page
    .locator("#docker-card")
    .getByRole("button", { name: /Show details for.*plex/i });
  await expect(details).toHaveJSProperty("tagName", "BUTTON");
  await details.focus();
  await page.keyboard.press("Enter");
  const cpu = page.locator("#server-card").getByRole("button", { name: /CPU Load/i });
  await expect(cpu).toHaveJSProperty("tagName", "BUTTON");
  await cpu.focus();
  await page.keyboard.press("Space");
  expect(
    await page.evaluate(() => (window as unknown as { details: string[] }).details)
  ).toEqual(["switch.cube_docker_container_plex", "sensor.cube_cpu_usage"]);
});

test("buttons and icon controls have HA-sized touch targets", async ({ page }) => {
  const sizes = await page.locator("#container").evaluate((container) =>
    [...container.children].flatMap((card) =>
      [...card.shadowRoot!.querySelectorAll<HTMLElement>("button, a[href]")]
        .filter((el) => el.getClientRects().length)
        .map((el) => ({
          card: card.localName,
          icon: el.classList.contains("btn-icon"),
          width: el.getBoundingClientRect().width,
          height: el.getBoundingClientRect().height,
        }))
    )
  );
  expect(sizes.length).toBeGreaterThan(20);
  for (const control of sizes) {
    expect(control.height, control.card).toBeGreaterThanOrEqual(control.icon ? 48 : 40);
    if (control.icon) expect(control.width).toBeGreaterThanOrEqual(48);
  }
});

test("narrow RTL cards fit content and have automatic Sections heights", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 1000 });
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
    document.body.style.padding = "8px";
    for (const card of document.getElementById("container")!.children)
      (card as HTMLElement).style.width = "280px";
  });
  const widths = await page.locator("#container").evaluate((container) =>
    [...container.children].map((card) => {
      const inner = card.shadowRoot!.querySelector("ha-card")!;
      const options = (
        card as HTMLElement & { getGridOptions: () => { rows?: string | number } }
      ).getGridOptions();
      return {
        name: card.localName,
        width: inner.clientWidth,
        scroll: inner.scrollWidth,
        rows: options.rows,
      };
    })
  );
  for (const card of widths) {
    expect(card.scroll, card.name).toBeLessThanOrEqual(card.width + 1);
    expect(card.rows === undefined || card.rows === "auto", card.name).toBe(true);
  }
  const overview = page
    .locator("#dashboard-card")
    .getByRole("tab", { name: "Overview", exact: true });
  await overview.focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.locator("#dashboard-card").getByRole("tab", { name: "VMs", exact: true })
  ).toBeFocused();
});

test("reduced motion removes card transitions", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const durations = await page
    .locator("#container")
    .evaluate((container) =>
      [...container.children].flatMap((card) =>
        [
          ...card.shadowRoot!.querySelectorAll(".progress-fill, .btn, .container-tile"),
        ].map((el) => getComputedStyle(el).transitionDuration)
      )
    );
  expect(durations.length).toBeGreaterThan(0);
  expect(
    durations.every((d) => d.split(",").every((part) => parseFloat(part) <= 0.001))
  ).toBe(true);
});

test("editors load Home Assistant's form and only show the fields that apply", async ({
  page,
}) => {
  const fields = await page.evaluate(async () => {
    // Stand-ins for Home Assistant: its button card's editor import defines ha-form.
    class HaForm extends HTMLElement {
      schema?: { name: string }[];
    }
    class ButtonCard extends HTMLElement {
      static async getConfigElement(): Promise<void> {
        customElements.define("ha-form", HaForm);
      }
    }
    customElements.define("hui-button-card", ButtonCard);

    const result: Record<string, string[]> = {};
    for (const type of ["docker", "vm", "storage", "server", "dashboard"]) {
      const editor = document.createElement(
        `unraid-${type}-card-editor`
      ) as HTMLElement & {
        setConfig: (config: unknown) => void;
        updateComplete: Promise<unknown>;
      };
      editor.setConfig({ type: `custom:unraid-${type}-card` });
      document.body.append(editor);
      let form: HaForm | null = null;
      for (let i = 0; i < 50 && !form; i++) {
        await editor.updateComplete;
        form = editor.shadowRoot!.querySelector<HaForm>("ha-form");
        if (!form) await new Promise((resolve) => setTimeout(resolve, 10));
      }
      result[type] = form?.schema?.map((field) => field.name) ?? [];
      editor.remove();
    }
    return result;
  });
  expect(fields).toEqual({
    docker: [
      "server",
      "title",
      "view_mode",
      "default_filter",
      "default_sort",
      "show_icons",
      "read_only",
      "protected_containers",
    ],
    vm: [
      "server",
      "title",
      "view_mode",
      "default_filter",
      "default_sort",
      "read_only",
      "protected_vms",
    ],
    storage: ["server", "title", "default_sort", "read_only"],
    server: ["server", "title", "show_system_info"],
    dashboard: [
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
  });
});

for (const [theme, variables] of Object.entries({
  light: {
    "--primary-text-color": "#212121",
    "--secondary-text-color": "#5e5e5e",
    "--card-background-color": "#ffffff",
    "--primary-color": "#03a9f4",
  },
  dark: {
    "--primary-text-color": "#e0e0e0",
    "--secondary-text-color": "#b0b0b0",
    "--card-background-color": "#1c1c24",
    "--primary-color": "#03a9f4",
  },
  custom: {
    "--primary-text-color": "#251532",
    "--secondary-text-color": "#625066",
    "--card-background-color": "#fff8f4",
    "--primary-color": "#7340c8",
  },
})) {
  test(`${theme} theme preserves text, controls and focus contrast`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate((vars) => {
      for (const [key, value] of Object.entries(vars))
        document.documentElement.style.setProperty(key, value);
      for (const [key, value] of Object.entries({
        "--success-color": "#4caf50",
        "--warning-color": "#ff9800",
        "--error-color": "#db4437",
      }))
        document.documentElement.style.setProperty(key, value);
    }, variables);
    await page.evaluate(async () => {
      const fixture = window as unknown as {
        mockHass: { states: Record<string, unknown> };
      };
      fixture.mockHass.states["sensor.cube_notifications_unread_alert"] = {
        entity_id: "sensor.cube_notifications_unread_alert",
        state: "3",
        attributes: {},
      };
      for (const tag of ["#server-card", "#dashboard-card"]) {
        const card = document.querySelector(tag) as HTMLElement & {
          hass: unknown;
          updateComplete: Promise<unknown>;
        };
        card.hass = { ...fixture.mockHass };
        await card.updateComplete;
      }
    });
    const contrast = await page.locator("#container").evaluate((container) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      const rgba = (color: string) => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        return [...ctx.getImageData(0, 0, 1, 1).data];
      };
      const blend = (front: number[], back: number[]) =>
        front
          .slice(0, 3)
          .map(
            (value, i) => (value * front[3]!) / 255 + back[i]! * (1 - front[3]! / 255)
          )
          .concat(255);
      const background = (element: Element) => {
        const chain: Element[] = [];
        let next: Element | null = element;
        while (next) {
          chain.unshift(next);
          next = next.parentElement ?? (next.getRootNode() as ShadowRoot).host ?? null;
        }
        return chain.reduce(
          (color, el) => blend(rgba(getComputedStyle(el).backgroundColor), color),
          [255, 255, 255, 255]
        );
      };
      const luminance = (color: number[]) =>
        color
          .slice(0, 3)
          .map((value) => value / 255)
          .map((value) =>
            value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
          )
          .reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i]!, 0);
      const ratio = (front: number[], back: number[]) => {
        const a = luminance(front);
        const b = luminance(back);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      };
      const rows = [...container.children].flatMap((card) =>
        [...card.shadowRoot!.querySelectorAll<HTMLElement>("*")].filter(
          (el) =>
            el.getClientRects().length &&
            !el.closest("button:disabled") &&
            [...el.childNodes].some(
              (node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim()
            )
        )
      );
      const textRows = rows.map((el) => ({
        text: el.textContent!.trim().slice(0, 65),
        color: getComputedStyle(el).color,
        bg: getComputedStyle(el).backgroundColor,
        resolved: background(el),
        card:
          el.getRootNode() instanceof ShadowRoot
            ? (el.getRootNode() as ShadowRoot).host.localName
            : "",
        ratio: ratio(
          blend(rgba(getComputedStyle(el).color), background(el)),
          background(el)
        ),
      }));
      const borderRows = [...container.children].flatMap((card) =>
        [
          ...card.shadowRoot!.querySelectorAll<HTMLElement>(
            ".btn, button.ring-card, button.list-row, .tab-btn.active, .storage-sort-select"
          ),
        ]
          .filter((el) => el.getClientRects().length && !el.matches(":disabled"))
          .map((el) => ({
            text: `Control border: ${el.textContent!.trim().slice(0, 30)}`,
            ratio: ratio(rgba(getComputedStyle(el).borderColor), background(el)),
          }))
      );
      return { textRows, borderRows };
    });
    expect(contrast.textRows.length).toBeGreaterThan(40);
    expect(contrast.textRows.filter((row) => row.ratio < 4.5)).toEqual([]);
    expect(contrast.borderRows.filter((row) => row.ratio < 3)).toEqual([]);
    const control = page
      .locator("#docker-card")
      .getByRole("button", { name: "All (2)" });
    await control.focus();
    const colors = await control.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        focus: style.outlineColor,
        border: style.borderColor,
        fill: style.backgroundColor,
        primary: getComputedStyle(el).getPropertyValue("--primary-color").trim(),
      };
    });
    expect(colors.focus).not.toBe("rgba(0, 0, 0, 0)");
    expect(colors.primary).toBe(variables["--primary-color"]);
  });
}

test("shared state snapshot renders all workloads without clipping or live actions", async ({
  page,
}, testInfo) => {
  await page.evaluate(async () => {
    const fixture = window as unknown as {
      mockHass: Record<string, unknown> & {
        states: Record<string, unknown>;
        entities: unknown;
      };
      workloadSnapshot: { states: Record<string, unknown>; entities: unknown };
    };
    const card = document.querySelector("#docker-card") as HTMLElement & {
      hass: unknown;
      setConfig: (config: unknown) => void;
      updateComplete: Promise<unknown>;
    };
    card.style.width = "300px";
    card.setConfig({ type: "custom:unraid-docker-card", view_mode: "list" });
    card.hass = {
      ...fixture.mockHass,
      states: fixture.workloadSnapshot.states,
      entities: fixture.workloadSnapshot.entities,
    };
    await card.updateComplete;
  });
  const card = page.locator("#docker-card");
  await expect(card.locator(".list-row")).toHaveCount(20);
  await card.locator(".list-row").last().scrollIntoViewIfNeeded();
  await expect(card.locator(".list-row").last()).toBeInViewport();
  expect(
    await card.locator("ha-card").evaluate((el) => el.scrollWidth <= el.clientWidth + 1)
  ).toBe(true);
  await card.getByRole("button", { name: "Running (12)" }).click();
  await expect(card.locator(".list-row")).toHaveCount(12);
  await expect(card.getByRole("button", { name: "Running (12)" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  expect(
    await page.evaluate(
      () => (window as unknown as { __serviceCalls: unknown[] }).__serviceCalls
    )
  ).toEqual([]);
  await card.screenshot({ path: testInfo.outputPath("dashboard-300px.png") });
});

test("keyboard Stop cancellation sends no mocked HA service calls", async ({
  page,
}) => {
  let dialogs = 0;
  page.on("dialog", async (dialog) => {
    dialogs++;
    await dialog.dismiss();
  });
  const card = page.locator("#docker-card");
  await card.getByRole("button", { name: "Stop plex", exact: true }).focus();
  await page.keyboard.press("Space");
  expect(dialogs).toBe(1);
  expect(
    await page.evaluate(
      () => (window as unknown as { __serviceCalls: unknown[] }).__serviceCalls
    )
  ).toEqual([]);
});

test("long server detail values stay inside narrow grid cells", async ({ page }) => {
  await page.evaluate(async () => {
    const fixture = window as unknown as {
      mockHass: { states: Record<string, { attributes: Record<string, unknown> }> };
    };
    fixture.mockHass.states["sensor.cube_disk_flash_usage"]!.attributes.fs_used =
      "9".repeat(80) + " GB";
    const card = document.querySelector("#server-card") as HTMLElement & {
      hass: unknown;
      updateComplete: Promise<unknown>;
    };
    card.style.width = "300px";
    card.hass = { ...fixture.mockHass };
    await card.updateComplete;
  });
  const sizes = await page
    .locator("#server-card .detail-item .detail-val")
    .evaluateAll((elements) =>
      elements.map((el) => ({
        text: el.textContent!.trim().slice(0, 20),
        width: el.getBoundingClientRect().width,
        parent: el.parentElement!.clientWidth,
      }))
    );
  expect(sizes.some((row) => row.text.includes("999999"))).toBe(true);
  expect(sizes.filter((row) => row.width > row.parent)).toEqual([]);
});

test("dashboard mounts Docker and UPS panels with forwarded defaults", async ({
  page,
}) => {
  const dashboard = page.locator("#dashboard-card");
  for (const [label, child] of [
    ["Docker", "unraid-docker-card"],
    ["UPS Power", "unraid-ups-card"],
  ]) {
    const tab = dashboard.getByRole("tab", { name: label!, exact: true });
    await tab.focus();
    await page.keyboard.press("Enter");
    await expect(dashboard.locator(child!)).toBeVisible();
    await expect(tab).toHaveAttribute("aria-selected", "true");
  }
});

test("five-share search announces results and opens details by keyboard", async ({
  page,
}) => {
  await page.evaluate(async () => {
    const fixture = window as unknown as {
      mockHass: { states: Record<string, unknown> };
      details: string[];
    };
    fixture.details = [];
    document.addEventListener("hass-more-info", (event) =>
      fixture.details.push((event as CustomEvent).detail.entityId)
    );
    for (let i = 1; i <= 3; i++) {
      const id = `sensor.cube_share_archive${i}_usage`;
      fixture.mockHass.states[id] = {
        entity_id: id,
        state: "10",
        attributes: {
          friendly_name: `Cube Share Archive${i} usage`,
          color: "green-on",
        },
      };
    }
    const card = document.querySelector("#shares-card") as HTMLElement & {
      hass: unknown;
      updateComplete: Promise<unknown>;
    };
    card.hass = { ...fixture.mockHass };
    await card.updateComplete;
  });
  const card = page.locator("#shares-card");
  await expect(card.locator("button.list-row")).toHaveCount(5);
  await card.getByRole("searchbox", { name: "Filter shares" }).fill("Archive");
  await expect(card.locator("button.list-row")).toHaveCount(3);
  await expect(card.getByRole("status")).toHaveText("3 of 5 shares shown");
  await card.locator("button.list-row").first().focus();
  await page.keyboard.press("Enter");
  expect(
    await page.evaluate(() => (window as unknown as { details: string[] }).details)
  ).toEqual(["sensor.cube_share_archive1_usage"]);
});

test("network details support keyboard and disable rows without a details entity", async ({
  page,
}) => {
  await page.evaluate(() => {
    const fixture = window as unknown as { details: string[] };
    fixture.details = [];
    document.addEventListener("hass-more-info", (event) =>
      fixture.details.push((event as CustomEvent).detail.entityId)
    );
  });
  const row = page.locator("#network-card .network-row");
  await row.focus();
  await page.keyboard.press("Space");
  expect(
    await page.evaluate(() => (window as unknown as { details: string[] }).details)
  ).toEqual(["sensor.cube_network_eth0_ip_address"]);
  await page.evaluate(async () => {
    const fixture = window as unknown as {
      mockHass: { states: Record<string, unknown> };
    };
    for (const id of [
      "sensor.cube_network_eth0_ip_address",
      "sensor.cube_network_eth0_rx_throughput",
      "binary_sensor.cube_network_eth0_link",
    ])
      delete fixture.mockHass.states[id];
    const card = document.querySelector("#network-card") as HTMLElement & {
      hass: unknown;
      updateComplete: Promise<unknown>;
    };
    card.hass = { ...fixture.mockHass };
    await card.updateComplete;
  });
  await expect(row).toBeDisabled();
});

for (const type of ["server", "ups"]) {
  test(`${type} details activate by keyboard and disable when entities are missing`, async ({
    page,
  }) => {
    await page.evaluate(async (cardType) => {
      const fixture = window as unknown as {
        mockHass: { states: Record<string, unknown> };
        details: string[];
      };
      fixture.details = [];
      document.addEventListener("hass-more-info", (event) =>
        fixture.details.push((event as CustomEvent).detail.entityId)
      );
      for (const [suffix, state] of Object.entries({
        notifications_unread_alert: "0",
        ups_status: "online",
        ups_runtime: "30",
        ups_power: "50",
        ups_output_voltage: "230",
        ups_battery_health: "good",
      })) {
        const id = `sensor.cube_${suffix}`;
        fixture.mockHass.states[id] = { entity_id: id, state, attributes: {} };
      }
      const card = document.querySelector(`#${cardType}-card`) as HTMLElement & {
        hass: unknown;
        updateComplete: Promise<unknown>;
      };
      card.hass = { ...fixture.mockHass };
      await card.updateComplete;
    }, type);
    const card = page.locator(`#${type}-card`);
    const selector =
      type === "server"
        ? "button.ring-card:enabled, button.detail-item:enabled"
        : "button:enabled";
    const disabledSelector =
      type === "server"
        ? "button.ring-card:disabled, button.detail-item:disabled"
        : "button:disabled";
    const buttons = card.locator(selector);
    const count = type === "server" ? 8 : 6;
    await expect(buttons).toHaveCount(count);
    for (const button of await buttons.all()) {
      await button.focus();
      await page.keyboard.press("Enter");
    }
    const details = await page.evaluate(
      () => (window as unknown as { details: string[] }).details
    );
    expect(details).toHaveLength(count);
    expect(details.every(Boolean)).toBe(true);
    await page.evaluate(async (cardType) => {
      const fixture = window as unknown as { mockHass: Record<string, unknown> };
      const card = document.querySelector(`#${cardType}-card`) as HTMLElement & {
        hass: unknown;
        updateComplete: Promise<unknown>;
      };
      card.hass = { ...fixture.mockHass, states: {} };
      await card.updateComplete;
    }, type);
    await expect(card.locator(disabledSelector)).toHaveCount(count);
  });
}

test("parity and disk-spin controls keep existing mocked service payloads", async ({
  page,
}) => {
  await page.evaluate(async () => {
    const fixture = window as unknown as {
      mockHass: { states: Record<string, unknown> };
    };
    for (const [id, state] of [
      ["switch.cube_parity_check", "off"],
      ["switch.cube_disk_cache_spin", "on"],
    ])
      fixture.mockHass.states[id!] = { entity_id: id, state, attributes: {} };
    const card = document.querySelector("#storage-card") as HTMLElement & {
      hass: unknown;
      updateComplete: Promise<unknown>;
    };
    card.hass = { ...fixture.mockHass };
    await card.updateComplete;
  });
  const card = page.locator("#storage-card");
  for (const name of ["Check parity now", "Spin down Cache"]) {
    const button = card.getByRole("button", { name, exact: true });
    await button.focus();
    await page.keyboard.press("Space");
  }
  expect(
    await page.evaluate(
      () => (window as unknown as { __serviceCalls: unknown[] }).__serviceCalls
    )
  ).toEqual([
    ["switch", "turn_on", { entity_id: "switch.cube_parity_check" }],
    ["switch", "toggle", { entity_id: "switch.cube_disk_cache_spin" }],
  ]);
});

for (const mode of ["grid", "list", "compact"]) {
  test(`Docker ${mode} pause cancellation and resume work by keyboard at 300px`, async ({ page }) => {
    await page.evaluate(async (view_mode) => {
      const card = document.querySelector("#docker-card") as HTMLElement & {
        setConfig: (config: unknown) => void; updateComplete: Promise<unknown>;
      };
      card.style.width = "300px";
      card.setConfig({ type: "custom:unraid-docker-card", view_mode });
      await card.updateComplete;
    }, mode);
    const card = page.locator("#docker-card");
    let confirmations = 0;
    page.on("dialog", async (dialog) => { confirmations++; await dialog.dismiss(); });
    await card.getByRole("button", { name: "Pause plex", exact: true }).focus();
    await page.keyboard.press("Enter");
    expect(confirmations).toBe(1);
    expect(await page.evaluate(() => (window as unknown as { __serviceCalls: unknown[] }).__serviceCalls)).toEqual([]);
    await expect(card.getByRole("button", { name: "Restart sleeping", exact: true })).toBeDisabled();
    await expect(card.getByRole("button", { name: "Start sleeping", exact: true })).toHaveCount(0);
    await expect(card.getByRole("button", { name: "Stop sleeping", exact: true })).toBeEnabled();
    await card.getByRole("button", { name: "Resume sleeping", exact: true }).focus();
    await page.keyboard.press("Space");
    expect(confirmations).toBe(1);
    expect(await page.evaluate(() => (window as unknown as { __serviceCalls: unknown[] }).__serviceCalls)).toEqual([["button", "press", { entity_id: "button.cube_docker_container_unpause_sleeping" }]]);
    expect(await card.locator("ha-card").evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await card.getByRole("button", { name: "Paused (1)" }).click();
    await expect(card.getByRole("button", { name: /Show details for sleeping/ })).toBeVisible();
  });
}

test("header badges stay beside the title until they no longer fit", async ({ page }) => {
  const layout = await page.evaluate(async () => {
    const result: Record<string, { wrapped: boolean; clipped: boolean }> = {};
    for (const [id, width] of [
      ["vm-card", 340],
      ["shares-card", 300],
    ] as const) {
      const card = document.getElementById(id) as HTMLElement & {
        updateComplete: Promise<unknown>;
      };
      card.style.width = `${width}px`;
      await card.updateComplete;
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const root = card.shadowRoot!;
      const main = root.querySelector(".header-main")!.getBoundingClientRect();
      const badge = root.querySelector(".header-actions")!.getBoundingClientRect();
      const title = root.querySelector<HTMLElement>(".header-title")!;
      result[id] = {
        wrapped: badge.top >= main.bottom - 2,
        clipped: title.scrollWidth > title.clientWidth,
      };
    }
    return result;
  });
  // A short badge fits beside the title in a narrow (one-third) column.
  expect(layout["vm-card"]).toEqual({ wrapped: false, clipped: false });
  // A long badge wraps instead of squeezing the title.
  expect(layout["shares-card"]).toEqual({ wrapped: true, clipped: false });
});

test("tab-strip carries ha-scrollbar, scroll styles, and isolates touch only on overflow", async ({
  page,
}) => {
  const result = await page.evaluate(async () => {
    const cards = ["dashboard-card", "docker-card", "vm-card"] as const;
    const styleReport: Record<
      string,
      {
        hasHaScrollbar: boolean;
        overscrollX: string;
        touchAction: string;
        btnFlexGrow: string;
        btnFlexShrink: string;
        btnFlexBasis: string;
      }
    > = {};

    const probeBubbling = (
      card: HTMLElement,
      target: HTMLElement
    ): { bubbled: string[]; prevented: boolean[] } => {
      const bubbled: string[] = [];
      const prevented: boolean[] = [];
      const types = ["touchstart", "touchmove", "touchend"] as const;
      const listeners = types.map((type) => {
        const fn = (e: Event) => bubbled.push(e.type);
        card.addEventListener(type, fn);
        return [type, fn] as const;
      });
      for (const type of types) {
        const ev = new Event(type, { bubbles: true, composed: true, cancelable: true });
        target.dispatchEvent(ev);
        prevented.push(ev.defaultPrevented);
      }
      for (const [type, fn] of listeners) card.removeEventListener(type, fn);
      return { bubbled, prevented };
    };

    const probes: Record<
      string,
      {
        narrowOverflow: boolean;
        narrowStripProbe: { bubbled: string[]; prevented: boolean[] };
        narrowBodyProbe: { bubbled: string[]; prevented: boolean[] };
        wideOverflow: boolean;
        wideStripProbe: { bubbled: string[]; prevented: boolean[] };
        wideBodyProbe: { bubbled: string[]; prevented: boolean[] };
      }
    > = {};

    for (const id of cards) {
      const card = document.getElementById(id)!;
      const strip = card.shadowRoot!.querySelector<HTMLElement>(".tab-strip")!;
      const btn = strip.querySelector<HTMLElement>(".tab-btn")!;
      const header = card.shadowRoot!.querySelector<HTMLElement>(".header")!;
      const stripStyle = getComputedStyle(strip);
      const btnStyle = getComputedStyle(btn);
      styleReport[id] = {
        hasHaScrollbar: strip.classList.contains("ha-scrollbar"),
        overscrollX: stripStyle.overscrollBehaviorX,
        touchAction: stripStyle.touchAction,
        btnFlexGrow: btnStyle.flexGrow,
        btnFlexShrink: btnStyle.flexShrink,
        btnFlexBasis: btnStyle.flexBasis,
      };

      // Narrow width: force horizontal overflow on tab/filter strip
      card.style.width = "180px";
      await new Promise((r) => requestAnimationFrame(r));
      const narrowOverflow = strip.scrollWidth > strip.clientWidth;
      const narrowStripProbe = probeBubbling(card, btn);
      const narrowBodyProbe = probeBubbling(card, header);

      // Wide width: all tabs/filters fit without horizontal overflow
      card.style.width = "1000px";
      await new Promise((r) => requestAnimationFrame(r));
      const wideOverflow = strip.scrollWidth > strip.clientWidth;
      const wideStripProbe = probeBubbling(card, btn);
      const wideBodyProbe = probeBubbling(card, header);

      probes[id] = {
        narrowOverflow,
        narrowStripProbe,
        narrowBodyProbe,
        wideOverflow,
        wideStripProbe,
        wideBodyProbe,
      };
    }

    return { cards, styleReport, probes };
  });

  for (const id of result.cards) {
    expect(result.styleReport[id]).toEqual({
      hasHaScrollbar: true,
      overscrollX: "contain",
      touchAction: "auto",
      btnFlexGrow: "0",
      btnFlexShrink: "0",
      btnFlexBasis: "auto",
    });

    const probe = result.probes[id]!;
    expect(probe.narrowOverflow, id).toBe(true);
    expect(probe.narrowStripProbe.bubbled, id).toEqual([]);
    expect(probe.narrowStripProbe.prevented, id).toEqual([false, false, false]);
    expect(probe.narrowBodyProbe.bubbled, id).toEqual([
      "touchstart",
      "touchmove",
      "touchend",
    ]);

    expect(probe.wideOverflow, id).toBe(false);
    expect(probe.wideStripProbe.bubbled, id).toEqual([
      "touchstart",
      "touchmove",
      "touchend",
    ]);
    expect(probe.wideStripProbe.prevented, id).toEqual([false, false, false]);
    expect(probe.wideBodyProbe.bubbled, id).toEqual([
      "touchstart",
      "touchmove",
      "touchend",
    ]);
  }
});

test("expanded health summary, service chips, and multi-server switcher fit 280px RTL with HA touch targets and contrast", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 1000 });
  await page.evaluate(async () => {
    document.documentElement.dir = "rtl";
    document.body.style.padding = "8px";
    const fixture = window as unknown as {
      mockHass: {
        devices: Record<string, unknown>;
        states: Record<string, { state: string; attributes: Record<string, unknown> }>;
      };
    };
    fixture.mockHass.devices["dev_2"] = {
      id: "dev_2",
      name: "Backup Storage Vault Long Name",
      identifiers: [["unraid", "uuid-5678"]],
      model: "Rack Server",
      sw_version: "7.3.2",
    };
    fixture.mockHass.states["sensor.cube_array_state"]!.state = "stopped";
    fixture.mockHass.states["sensor.cube_notifications_unread_warning"] = {
      entity_id: "sensor.cube_notifications_unread_warning",
      state: "2",
      attributes: {},
    } as never;

    const dash = document.querySelector("#dashboard-card") as HTMLElement & {
      hass: unknown;
      updateComplete: Promise<unknown>;
    };
    dash.style.width = "280px";
    dash.hass = { ...fixture.mockHass };
    await dash.updateComplete;
  });

  const dashboard = page.locator("#dashboard-card");
  const overview = dashboard.locator("unraid-server-card");
  await overview.locator(".health-toggle").click();
  await expect(overview.locator("#health-summary-panel")).toBeVisible();

  const metrics = await dashboard.evaluate((card) => {
    const inner = card.shadowRoot!.querySelector("ha-card")!;
    const switcher = card.shadowRoot!.querySelector<HTMLElement>("select.server-switcher")!;
    const embedded = card.shadowRoot!.querySelector("unraid-server-card")!;
    const toggle = embedded.shadowRoot!.querySelector<HTMLElement>(".health-toggle")!;
    const rows = [
      ...embedded.shadowRoot!.querySelectorAll<HTMLElement>("button.health-row"),
    ];
    const chips = [
      ...embedded.shadowRoot!.querySelectorAll<HTMLElement>("button.service-chip"),
    ];
    return {
      width: inner.clientWidth,
      scroll: inner.scrollWidth,
      switcherHeight: switcher.getBoundingClientRect().height,
      toggleHeight: toggle.getBoundingClientRect().height,
      rowHeights: rows.map((el) => el.getBoundingClientRect().height),
      chipHeights: chips.map((el) => el.getBoundingClientRect().height),
    };
  });

  expect(metrics.scroll).toBeLessThanOrEqual(metrics.width + 1);
  expect(metrics.switcherHeight).toBeGreaterThanOrEqual(40);
  expect(metrics.toggleHeight).toBeGreaterThanOrEqual(40);
  expect(metrics.rowHeights.length).toBeGreaterThanOrEqual(3);
  for (const h of metrics.rowHeights) expect(h).toBeGreaterThanOrEqual(40);
  expect(metrics.chipHeights).toHaveLength(2);
  for (const h of metrics.chipHeights) expect(h).toBeGreaterThanOrEqual(40);
});

test("storage card disk role sections and sort select fit 280px RTL with HA touch target height (#516)", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 1000 });
  await page.evaluate(async () => {
    document.documentElement.dir = "rtl";
    document.body.style.padding = "8px";
    const storage = document.querySelector("#storage-card") as HTMLElement & {
      updateComplete: Promise<unknown>;
    };
    storage.style.width = "280px";
    await storage.updateComplete;
  });

  const metrics = await page.locator("#storage-card").evaluate((card) => {
    const inner = card.shadowRoot!.querySelector("ha-card")!;
    const select = card.shadowRoot!.querySelector<HTMLSelectElement>(
      "select.storage-sort-select"
    )!;
    const headings = [
      ...card.shadowRoot!.querySelectorAll<HTMLElement>("h3.disk-section-heading"),
    ].map((el) => el.textContent?.trim());
    return {
      width: inner.clientWidth,
      scroll: inner.scrollWidth,
      selectHeight: select.getBoundingClientRect().height,
      headings,
    };
  });

  expect(metrics.scroll).toBeLessThanOrEqual(metrics.width + 1);
  expect(metrics.selectHeight).toBeGreaterThanOrEqual(40);
  expect(metrics.headings).toEqual([
    "Parity",
    "Array Disks",
    "Pools / Cache",
    "Flash (Boot)",
  ]);
});

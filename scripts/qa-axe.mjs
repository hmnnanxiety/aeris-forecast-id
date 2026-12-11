import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";

const origin = "http://127.0.0.1:3000";
const endpoints = ["/", "/api/forecast?city=Jakarta", "/api/analytics"];
const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
let server;
function cleanup() {
  if (!server?.pid) return;
  if (process.platform === "win32")
    spawnSync("taskkill", ["/pid", String(server.pid), "/t", "/f"], {
      stdio: "ignore",
    });
  else {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch (error) {
      if (error.code !== "ESRCH") throw error;
    }
  }
}
process.once("exit", cleanup);
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => process.exit(signal === "SIGINT" ? 130 : 143));

async function status(path) {
  try {
    return (await fetch(origin + path, { signal: AbortSignal.timeout(20000) }))
      .status;
  } catch {
    return 0;
  }
}
async function ready() {
  if (!(await status("/"))) {
    const next = [
      "node_modules/next/dist/bin/next",
      "dev",
      "--hostname",
      "127.0.0.1",
      "--port",
      "3000",
    ];
    const python =
      process.env.QA_PYTHON ??
      (existsSync(".venv/Scripts/python.exe")
        ? ".venv/Scripts/python.exe"
        : existsSync(".venv/bin/python")
          ? ".venv/bin/python"
          : "python");
    const api = existsSync("scripts/dev_api.py");
    server = spawn(
      api ? python : process.execPath,
      api ? ["scripts/dev_api.py", "--with-next", ...next.slice(2)] : next,
      {
        stdio: "inherit",
        detached: process.platform !== "win32",
        env: {
          ...process.env,
          OMP_NUM_THREADS: process.env.OMP_NUM_THREADS ?? "1",
        },
      },
    );
    server.on("error", (error) => console.error(error));
  }
  const deadline = Date.now() + 120000;
  let statuses;
  do {
    statuses = await Promise.all(endpoints.map(status));
    if (statuses.every((code) => code === 200)) return;
    if (server?.exitCode != null) break;
    await delay(750);
  } while (Date.now() < deadline);
  throw Error(
    JSON.stringify({
      readiness: Object.fromEntries(
        endpoints.map((path, index) => [path, statuses[index]]),
      ),
    }),
  );
}
async function settled(page) {
  await page.waitForLoadState("networkidle");
  await page
    .locator('[aria-busy="true"]')
    .first()
    .waitFor({ state: "detached", timeout: 45000 });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

async function layout(page) {
  return page.evaluate(() => {
    const errors = [];
    if (document.documentElement.scrollWidth > innerWidth)
      errors.push("Page overflows horizontally");
    if (
      /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3|\p{Emoji_Presentation}/u.test(
        document.body.innerText,
      )
    )
      errors.push("Rendered emoji");
    const visible = (element) =>
      element.getClientRects().length &&
      getComputedStyle(element).visibility === "visible";
    for (const element of document.querySelectorAll(
      "h1,h2,h3,.strip strong,.status-card strong,.milestones strong,.recharts-cartesian-axis-tick text",
    )) {
      if (!visible(element)) continue;
      const card = element.closest(
        ".strip>div,[data-slot=card],.plot,.hero,article",
      );
      const range = document.createRange();
      range.selectNodeContents(element);
      const box = range.getBoundingClientRect();
      if (
        box.left < -1 ||
        box.right >
          Math.min(
            innerWidth,
            card?.getBoundingClientRect().right ?? innerWidth,
          ) +
            1
      )
        errors.push("Clipped: " + element.textContent);
    }
    for (const [size, selector] of [
      [
        44,
        "main button:not([role=radio]):not([role=tab]),.primary,.actions a,.city-trigger,[data-slot=tabs-list],.nav-icon",
      ],
      [
        28,
        "[data-slot=badge],.source-pill,.milestones .falling,.milestones .rising,.benchmark-mobile header span,.plot-key b",
      ],
    ]) {
      for (const element of document.querySelectorAll(selector)) {
        if (
          visible(element) &&
          Math.abs(element.getBoundingClientRect().height - size) > 1
        )
          errors.push(
            `Expected ${size}px: ${element.textContent.trim() || element.getAttribute("aria-label")}`,
          );
      }
    }
    const outerPadding = innerWidth < 640 ? 16 : 24;
    const checkPadding = (selector, expected) => {
      for (const element of document.querySelectorAll(selector)) {
        if (!visible(element)) continue;
        const style = getComputedStyle(element);
        if (
          ["Top", "Right", "Bottom", "Left"].some(
            (side) => parseFloat(style["padding" + side]) !== expected,
          )
        )
          errors.push(
            `Expected ${expected}px symmetric padding on ${selector}`,
          );
      }
    };
    checkPadding(
      ".status-card,.context > [data-slot=card],.milestones > [data-slot=card],.strip > div,.feature,.reading > section,.explainers,.comparison,.plot:not(.comparison .plot),.table-wrap,.simulator-workbench,.benchmark-mobile > div",
      outerPadding,
    );
    checkPadding(
      ".status-card .summary,.guides > div,.inspection,.city-summary,.explainers > div,.simulator-options .pills button,.compass-card .compass-grid button",
      16,
    );
    const guides = [...document.querySelectorAll(".status-card .guides > div")];
    if (
      guides.some((tile) => {
        const label = tile.querySelector("b").getBoundingClientRect();
        const value = tile.querySelector("span").getBoundingClientRect();
        const top = tile.getBoundingClientRect().top;
        return (
          Math.abs(label.top - top - 17) > 1 ||
          Math.abs(value.top - label.bottom - 6) > 1 ||
          (innerWidth >= 640 &&
            Math.abs(tile.offsetHeight - guides[0].offsetHeight) > 1)
        );
      })
    )
      errors.push("Guidance tiles must be equal-height and top aligned");
    return errors;
  });
}

const report = [];
async function audit(page, entry, state) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(tags)
    .analyze();
  const result = {
    state,
    violations: violations.map(({ id, impact, description, nodes }) => ({
      id,
      impact,
      description,
      targets: nodes.map((node) => node.target),
    })),
    layout: await layout(page),
  };
  entry.states.push(result);
  if (result.violations.length || result.layout.length)
    console.error(JSON.stringify(result));
}
async function inspect(browser, route, viewport) {
  const entry = { route, viewport, states: [], errors: [] };
  report.push(entry);
  console.error(`Checking ${route} at ${viewport.width}×${viewport.height}`);
  const context = await browser.newContext({
    viewport,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(45000);
  page.on("pageerror", (error) => entry.errors.push(error.message));
  page.on("response", (response) => {
    if (
      new URL(response.url()).pathname.startsWith("/api/") &&
      response.status() >= 500
    )
      entry.errors.push(`${response.status()} ${response.url()}`);
  });
  if (route === "/estimator" || route === "/analytics") {
    await page.route("**/api/**", async (request) => {
      await delay(1200);
      await request.continue();
    });
  }
  try {
    if (!(await page.goto(origin + route))?.ok())
      throw Error("Page request failed");
    if (route === "/estimator" || route === "/analytics") {
      const skeleton = page.locator(".skeleton-region").first();
      await skeleton.waitFor();
      if (
        (await skeleton.locator("[aria-hidden=true]").innerText()).trim() ||
        (await skeleton.locator("svg path").count())
      )
        entry.errors.push(
          "Skeleton must contain only visual blocks and screen-reader text",
        );
      await audit(page, entry, "initial skeleton");
    }
    await settled(page);
    if (route === "/estimator" || route === "/analytics")
      await page.locator(".inspection").waitFor();
    await audit(page, entry, "loaded");
    if (route === "/estimator") {
      const toolbar = page.locator(".forecast-toolbar");
      const controls = await toolbar
        .getByRole("button")
        .or(toolbar.getByRole("combobox"))
        .all();
      const [city, location] = await Promise.all(
        controls.map((control) => control.boundingBox()),
      );
      if (
        controls.length !== 2 ||
        !city ||
        !location ||
        (viewport.width < 640
          ? location.y < city.y + city.height ||
            Math.abs(city.width - location.width) > 1
          : Math.abs(city.y - location.y) > 1)
      )
        entry.errors.push("Forecast toolbar controls are misaligned");
      const modeTabs = page.locator("#simulasi").getByRole("tablist");
      for (const name of ["Simple Mode", "Advanced Mode"]) {
        const tab = modeTabs.getByRole("tab", { name, exact: true });
        const fits = await tab.evaluate((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const boxes = range.getClientRects();
          const bounds = element.getBoundingClientRect();
          return (
            boxes.length === 1 &&
            boxes[0].left >= bounds.left &&
            boxes[0].right <= bounds.right &&
            getComputedStyle(element).whiteSpace === "nowrap"
          );
        });
        if (!fits) entry.errors.push(`${name} must fit on one line`);
      }
    }
    if (viewport.width === 768) return;
    if (route === "/estimator") {
      await page.getByRole("combobox", { name: /Pilih Kota/ }).click();
      await page.getByRole("option").first().waitFor();
      await audit(page, entry, "city picker open");
      await page.getByRole("option", { name: /Yogyakarta/ }).click();
      await settled(page);
      if (
        !(
          await page.locator(".forecast-card-heading h2").textContent()
        ).includes("Yogyakarta")
      )
        throw Error("City switch did not update the forecast");
      const preset = page.getByRole("radio").first();
      await preset.click();
      await settled(page);
      if ((await preset.getAttribute("aria-checked")) !== "true")
        throw Error("Simulation preset was not selected");
      await audit(page, entry, "simulation selected");
      if (viewport.width === 360) {
        await page.getByRole("button", { name: "Buka menu navigasi" }).click();
        const sheet = page.getByRole("dialog");
        const close = sheet.getByRole("button", {
          name: "Tutup menu navigasi",
        });
        const box = await sheet.boundingBox();
        const button = await close.boundingBox();
        if (
          (await sheet.getAttribute("data-side")) !== "top" ||
          !box ||
          !button ||
          Math.abs(box.y) > 1 ||
          Math.abs(button.y - box.y - 10) > 2 ||
          button.width !== 44 ||
          button.height !== 44
        )
          throw Error("Top sheet close button is misaligned");
        await audit(page, entry, "mobile navigation open");
      }
    }
    if (route === "/analytics") {
      for (const horizon of [1, 6, 24]) {
        const tab = page.getByRole("tab", {
          name: `+${horizon} Jam`,
          exact: true,
        });
        await tab.click();
        await settled(page);
        if ((await tab.getAttribute("aria-selected")) !== "true")
          throw Error("Horizon did not change");
        await audit(page, entry, `+${horizon} Jam`);
      }
    }
  } catch (error) {
    entry.errors.push(error.message);
    console.error(error.message);
  } finally {
    await context.close();
  }
}

try {
  await ready();
  const browser = await chromium.launch({
    executablePath: process.env.QA_CHROMIUM_PATH,
  });
  try {
    for (const [width, height] of [
      [360, 800],
      [768, 1024],
      [1280, 800],
    ]) {
      for (const route of ["/", "/estimator", "/analytics", "/methodology"])
        await inspect(browser, route, { width, height });
    }
  } finally {
    await browser.close();
  }
  if (
    report.some(
      (entry) =>
        entry.errors.length ||
        entry.states.some(
          (state) => state.violations.length || state.layout.length,
        ),
    )
  )
    process.exitCode = 1;
} catch (error) {
  report.push({ setupError: error.message });
  process.exitCode = 1;
}
console.log(JSON.stringify(report, null, 2));

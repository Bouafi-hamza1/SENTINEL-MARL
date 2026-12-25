import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.AUDIT_DIR || "test-results";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--disable-gpu"] });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const base = process.env.BASE_URL || "http://127.0.0.1:8012";
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(0, 200));
  });
  const api = async (url, data) => {
    const r = await page.request.fetch(base + "/api/" + url, {
      method: data ? "POST" : "GET",
      data,
    });
    assert.ok(r.ok(), url + " " + r.status());
    return r.json();
  };
  const waitJob = async (id) => {
    for (let i = 0; i < 220; i++) {
      const r = await api("runs/" + id);
      if (r.status === "failed") throw Error(r.detail);
      if (r.status === "completed") return r;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    throw Error("timeout " + id);
  };
  const goto = async (i) => page.locator("nav a").nth(i).click();
  await page.goto(base);
  await page.getByText("Lancer", { exact: true }).waitFor();
  await page.getByLabel("Pas suivant").click();
  await page.getByText(/Pas 1 \/ /).waitFor();
  await goto(3);
  await page.getByLabel("Pas", { exact: true }).fill("1024");
  const previous = await page.getByLabel("Exécution").inputValue();
  await page.getByRole("button", { name: "Entraîner", exact: true }).click();
  await page.waitForFunction(
    (old) =>
      (document.querySelector('select[aria-label="Exécution"]')?.value ||
        "") !== old,
    previous,
  );
  await page.getByText("Suivi des travaux", { exact: false }).waitFor();
  await page.waitForFunction(
    () => document.querySelector('select[aria-label="Exécution"]')?.value,
  );
  const id = await page.getByLabel("Exécution").inputValue();
  console.log("train", id);
  const r = await waitJob(id);
  assert.ok(r.metrics.length);
  const live = await api("simulations", { policy: id, env: { horizon: 8 } });
  for (let i = 0; i < 8; i++)
    assert.equal(
      (await api("simulations/" + live.id + "/step", {})).messages.length,
      4,
    );
  assert.ok((await api("replays/" + live.id)).verified);
  const job = await api("experiments", {
    methods: ["random", "heuristic", "ppo", "mappo", "comm"],
    seeds: [7],
    sizes: [4],
    steps: 128,
    episodes: 2,
  });
  assert.equal((await waitJob(job.id)).summary.length, 7);
  for (const type of ["csv", "json", "pdf"]) {
    const response = await page.request.get(
      base + "/api/reports/" + job.id + "/" + type,
    );
    assert.ok(response.ok() && (await response.body()).length > 50);
  }
  console.log("export", job.id);
  await goto(1);
  await page.getByLabel("Défenseur").selectOption(id);
  await page.getByText("Créer l’épisode").click();
  await page.getByText(/Checkpoint .*Pas 0/).waitFor();
  for (let i = 0; i < 5; i++) {
    await page.getByLabel("Pas suivant").click();
    await page.getByText(new RegExp("Pas " + (i + 1) + " /")).waitFor();
  }
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [1366, 768],
    [1920, 1080],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width, height });
    for (let i = 0; i < 11; i++) {
      await goto(i);
      if (i === 6) await page.getByLabel("Exécution").selectOption("pilot");
      if (i === 8) await page.getByLabel("Exécution").selectOption(live.id);
      await page.waitForTimeout(350);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      if (overflow > 1) errors.push("overflow " + width + " " + i);
      await page.screenshot({
        path: out + "/" + width + "-" + i + ".png",
        fullPage: true,
        animations: "disabled",
      });
    }
    console.log("captured", width);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

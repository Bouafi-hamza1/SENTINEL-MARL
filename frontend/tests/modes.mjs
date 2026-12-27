import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ args: ["--disable-gpu"] });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(9000);
  await p.goto(
    (process.env.BASE_URL || "http://127.0.0.1:8000") + "/simple.html",
  );
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Premier pas");
  await p.getByText("Étape 1 / 8").waitFor();
  assert.equal(await p.locator(".strike").count(), 1);
  assert.match(await p.locator(".signal").innerText(), /Poste 2 → Poste 1/);
  await click("Cinéma");
  await click("Quitter le cinéma");
  for (const mode of ["Manuel", "Coopératif", "Humain vs IA"]) {
    await click(mode);
    await p.locator(".planned").first().waitFor();
    assert.equal(
      await p.locator(".planned").count(),
      mode === "Coopératif" ? 1 : 2,
    );
    if (mode === "Humain vs IA") {
      await p.setViewportSize({ width: 375, height: 812 });
      assert.ok(await p.locator(".eye").isDisabled());
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
    }
    await p.locator(".host").nth(1).click();
    await click("Isoler");
    await click("Valider le tour");
    await p.getByText("Étape 1 / 8").waitFor();
    await click("Poste 2 · Isolé");
    await click("Restaurer");
    await click("Valider le tour");
    await p.getByText("Étape 2 / 8").waitFor();
    console.log(mode, "OK");
  }
  for (let n = 3; n <= 8; n++) {
    if (n === 4) {
      await click("Poste 2 · Isolé");
      await click("Reconnecter");
    }
    await click("Valider le tour");
    await p.getByText("Étape " + n + " / 8").waitFor();
  }
  console.log(await p.locator(".scores").innerText());
  await p.locator("summary").click();
  assert.equal(await p.locator("details p").count(), 8);
  await click("Revoir le film");
  await p.getByText("Étape 0 / 8").waitFor();
  await click("Pause");
  assert.ok(await p.locator(".eye").isEnabled());
  assert.equal(await p.locator(".theater").count(), 1);
  assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
} finally {
  await browser.close();
}

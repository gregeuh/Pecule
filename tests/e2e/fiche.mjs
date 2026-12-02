import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { todayISO } from "../../lib/budget.ts";
import { chromiumOptions, revealLedgerTools, waitForWallet } from "./ui-helpers.mjs";

/**
 * Opérations, plus calme (maquette 5) and the operation's card (maquette 8): imported operations show
 * « Vient de votre relevé bancaire », and « Toujours classer … ? » sorts the others with the same name.
 */
const origin = process.env.PECULE_E2E_BASE_URL || "http://127.0.0.1:3001";
const output = process.env.PECULE_E2E_OUTPUT || "outputs/fiche";
await mkdir(output, { recursive: true });
const browser = await chromium.launch(chromiumOptions);
const axe = async (page) => {
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  return page.evaluate(async () => {
    const r = await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } });
    return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  });
};
try {
  for (const [width, theme] of [
    [390, "light"],
    [390, "dark"],
    [1440, "light"],
  ]) {
    const mobile = width <= 760;
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
      locale: "fr-FR",
      reducedMotion: "reduce",
      colorScheme: theme,
    });
    await context.addInitScript((t) => localStorage.setItem("pecule-theme", t), theme);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(origin);
    await waitForWallet(page);
    const nav = page.getByRole("navigation", { name: mobile ? "Navigation mobile" : "Navigation principale" });
    await nav.getByRole("button", { name: "Opérations", exact: true }).click();
    const dialog = page.getByRole("dialog");

    // 5 · the calmer page: two totals, round buttons, three tabs.
    assert.match(await page.locator(".ops-month").innerText(), /Entré[\s\S]*Sorti/);
    const tabs = page.getByRole("group", { name: "Afficher" });
    for (const name of ["Tout", "Dépenses", "À venir"]) await tabs.getByRole("button", { name, exact: true }).waitFor();
    if (mobile) {
      assert.equal(await page.locator(".ledger-tools").count(), 0, "the tools stay out of the way");
      for (const b of await page.locator(".transactions-card .toolbar button").all()) {
        const box = await b.boundingBox();
        assert(box.width >= 44 && box.height >= 44, "round buttons are easy to tap");
      }
    }
    assert.deepEqual(await axe(page), [], `${width} ${theme} operations: accessibility`);
    await page.screenshot({ path: `${output}/${width}-${theme}-operations.png` });

    // Two lines from the bank with the same name, in two categories.
    // Today: on the 1st of the month, yesterday comes before the demo accounts were opened.
    const day = todayISO();
    const rows = [`${day};QA Petit Zinc;-17,30;Restaurants;QA-ZINC-1`, `${day};QA Petit Zinc;-21,00;Autres;QA-ZINC-2`];
    await revealLedgerTools(page);
    await page.getByRole("button", { name: "Importer", exact: true }).click();
    await page.locator('select[name="bank-account"]').selectOption({ label: "Compte du quotidien" });
    await page.locator("input[type=file]").setInputFiles({
      name: "qa-fiche.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("Date;Libellé;Montant;Catégorie;Référence\n" + rows.join("\n") + "\n"),
    });
    // The demo accounts start on the 1st of the month: that day, today's lines are already in the reference
    // balance (« historique »); any other day they are new operations.
    if (day.endsWith("-01")) await dialog.locator("select[name=bank-balance-mode]").selectOption("history");
    await dialog.getByRole("button", { name: /^Vérifier \d/ }).click();
    await page.locator(".bank-import-confirm input").check();
    await dialog.getByRole("button", { name: /^Importer \d+ opération/ }).click();
    await page.getByRole("button", { name: "Fermer le bilan", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });

    await page.getByRole("textbox", { name: "Rechercher une opération", exact: true }).fill("QA Petit Zinc");
    const zinc = page.locator(".transaction-row");
    await zinc.nth(1).waitFor();
    await zinc.filter({ hasText: "17,30" }).click();
    const summary = dialog.locator(".operation-summary");
    await summary.waitFor();
    assert.match(await summary.locator(".operation-verified").innerText(), /Vient de votre relevé bancaire/);
    const ask = summary.getByRole("region", { name: "Toujours classer" });
    assert.match(await ask.innerText(), /Toujours classer « QA Petit Zinc » en Restaurants/);
    assert.match(await ask.innerText(), /L’autre opération déjà là/);
    assert.deepEqual(await axe(page), [], `${width} ${theme} card: accessibility`);
    await page.screenshot({ path: `${output}/${width}-${theme}-fiche.png` });
    await ask.getByRole("button", { name: "Oui, toujours", exact: true }).click();
    await ask.waitFor({ state: "detached" });
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    const categories = await zinc.locator(".transaction-mobile-category").allInnerTexts();
    assert.deepEqual(categories, ["Restaurants", "Restaurants"], "both now in Restaurants");

    // The other one is now remembered: no question on it.
    await zinc.filter({ hasText: "21,00" }).click();
    await summary.waitFor();
    assert.equal(await summary.getByRole("region", { name: "Toujours classer" }).count(), 0, "already remembered");
    await page.keyboard.press("Escape");

    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no horizontal overflow");
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`PASS ${width} ${theme}: calm operations, verified badge, always sort`);
  }
} finally {
  await browser.close();
}

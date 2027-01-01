import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { shiftDate, todayISO } from "../../lib/budget.ts";
import { chromiumOptions, openOperationComposer, waitForWallet, revealMerchantOptions } from "./ui-helpers.mjs";

/**
 * A tight month: when a big planned expense would take the current account below zero, the home advises moving
 * money from the livret, the sheet proposes amounts, and recording the transfer covers the month.
 */
const origin = process.env.PECULE_E2E_BASE_URL || "http://127.0.0.1:3001";
const output = process.env.PECULE_E2E_OUTPUT || "outputs/renfort";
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
    [1440, "dark"],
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
    const dialog = page.getByRole("dialog");
    const card = page.locator(".savings-bridge-card");
    assert.equal(await card.count(), 0, "no advice while the month is fine");

    // A big expense tomorrow takes the current account below zero.
    await openOperationComposer(page);
    await dialog.locator("input[name=amount]").fill("3000");
    await dialog.locator("input[name=label]").fill("QA grosse dépense");
    await revealMerchantOptions(page);
    await dialog.locator("input[name=date]").fill(shiftDate(todayISO(), 1));
    await dialog.getByRole("button", { name: "Enregistrer l’opération", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });

    await card.waitFor();
    assert.match(await card.innerText(), /passerait à\s+−/);
    assert.deepEqual(await axe(page), [], `${width} ${theme} card: accessibility`);
    await card.screenshot({ path: `${output}/${width}-${theme}-carte.png` });

    await card.getByRole("button", { name: "Prévoir ce virement" }).click();
    const options = dialog.getByRole("radiogroup", { name: "Montant à virer" });
    await options.waitFor();
    const radios = options.getByRole("radio");
    assert((await radios.count()) >= 1);
    await radios.last().click();
    assert.equal(await radios.last().getAttribute("aria-checked"), "true");
    assert.deepEqual(await axe(page), [], `${width} ${theme} sheet: accessibility`);
    await page.screenshot({ path: `${output}/${width}-${theme}-fenetre.png` });
    await dialog.getByRole("button", { name: /^Enregistrer le virement de/ }).click();
    await dialog.waitFor({ state: "hidden" });
    await card.waitFor({ state: "detached" });

    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no horizontal overflow");
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`PASS ${width} ${theme}: advice, amounts, transfer recorded, advice gone, axe`);
  }
} finally {
  await browser.close();
}

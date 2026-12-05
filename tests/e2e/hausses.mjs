import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { chromiumOptions, openOperationComposer, waitForWallet } from "./ui-helpers.mjs";

/**
 * « Ça a augmenté » (maquette 8): the demo's « Forfait mobile » (19,99 €) is paid 24,99 €. The home shows the card
 * (before, now, over a year); « Mettre à jour la récurrence » changes its price and lists it in « Hausses de l'année »
 * on Récurrences. « Me le rappeler dans une semaine » hides the card on this device.
 */
const origin = process.env.PECULE_E2E_BASE_URL || "http://127.0.0.1:3001";
const output = process.env.PECULE_E2E_OUTPUT || "outputs/hausses";
await mkdir(output, { recursive: true });
const browser = await chromium.launch(chromiumOptions);
const axe = async (page) => {
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  return page.evaluate(async () => {
    const r = await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } });
    return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  });
};
const pay = async (page, amount) => {
  const dialog = page.getByRole("dialog");
  await openOperationComposer(page);
  await dialog.locator("input[name=label]").fill("Forfait mobile");
  await dialog.locator("input[name=amount]").fill(amount);
  await dialog.getByRole("button", { name: "Enregistrer l’opération", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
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
    const card = page.getByRole("region", { name: "Forfait mobile a augmenté" });
    assert.equal(await card.count(), 0, "no card before a new price");

    await pay(page, "24,99");
    await card.waitFor();
    const text = await card.innerText();
    assert.match(text, /Avant[\s\S]*19,99[\s\S]*Maintenant[\s\S]*24,99[\s\S]*Sur un an[\s\S]*\+60/);
    await card.scrollIntoViewIfNeeded();
    assert.deepEqual(await axe(page), [], `${width} ${theme} card: accessibility`);
    await card.screenshot({ path: `${output}/${width}-${theme}-carte.png` });

    // « Me le rappeler dans une semaine » hides it on this device; back once that is forgotten.
    const nav = page.getByRole("navigation", { name: mobile ? "Navigation mobile" : "Navigation principale" });
    const home = mobile ? "Accueil" : /^Vue d’ensemble/;
    await card.getByRole("button", { name: "Me le rappeler dans une semaine" }).click();
    await card.waitFor({ state: "detached" });
    assert.match(await page.evaluate(() => localStorage.getItem("pecule-price-later") ?? ""), /price:demo-phone:/);
    await page.evaluate(() => localStorage.removeItem("pecule-price-later"));
    await nav.getByRole("button", { name: mobile ? "Opérations" : /^Opérations/ }).click();
    await nav.getByRole("button", { name: home }).click();
    await card.waitFor();

    await card.getByRole("button", { name: "Mettre à jour la récurrence" }).click();
    await page.locator('.toast[data-success="true"]').waitFor();
    assert.match(await page.locator(".toast").innerText(), /Forfait mobile passe à 24,99/);
    await card.waitFor({ state: "detached" });

    await nav.getByRole("button", { name: mobile ? "Budget" : /^Récurrences/ }).click();
    if (mobile) await page.getByRole("navigation", { name: "Budget" }).getByRole("button", { name: "Récurrences" }).click();
    const list = page.getByRole("region", { name: "Hausses de l’année" });
    await list.waitFor();
    assert.match(await list.innerText(), /Forfait mobile[\s\S]*19,99\s→\s24,99[\s\S]*\+60\s€\/an/);
    assert.match(await list.innerText(), /60\s€ de plus par an/);
    assert.deepEqual(await axe(page), [], `${width} ${theme} list: accessibility`);
    await list.screenshot({ path: `${output}/${width}-${theme}-liste.png` });
    await list.getByRole("button", { name: /Forfait mobile/ }).click();
    await page.locator('input[name="amount"]').waitFor();
    assert.equal(await page.locator('input[name="amount"]').inputValue(), "24.99");
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "hidden" });

    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no horizontal overflow");
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`PASS ${width} ${theme}: card, update, year's list, edit, later, axe`);
  }
} finally {
  await browser.close();
}

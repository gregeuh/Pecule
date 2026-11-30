import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { chromiumOptions, openOperationComposer, waitForWallet } from "./ui-helpers.mjs";

/**
 * Pécule plus lisible: operations in one list with quick filters, compact recurrences whose actions open in a sheet,
 * home tiles that say when the pay comes, compact savings goals.
 */
const origin = process.env.PECULE_E2E_BASE_URL || "http://127.0.0.1:3001";
const output = process.env.PECULE_E2E_OUTPUT || "outputs/lisible";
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
    });
    await context.addInitScript((t) => localStorage.setItem("pecule-theme", t), theme);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(origin);
    await waitForWallet(page);
    const nav = page.getByRole("navigation", { name: mobile ? "Navigation mobile" : "Navigation principale" });
    const dialog = page.getByRole("dialog");

    // Home: nothing received yet, so the month tile says when the pay arrives.
    if (mobile) {
      const month = page.locator(".home-tile-month");
      assert.match(await month.innerText(), /Salaire attendu/);
      assert.equal(await page.locator(".home-tile-goal-line").count() > 0, true, "goals on the savings tile");
    }

    // Under the amount, a thin bar says when the pay comes (or the end of the month).
    const period = page.locator(".home-hero-period-text");
    assert.match(
      (await period.innerText()).replace(/\s+/g, " "),
      /^(Paie|Fin du mois) \S+ \d+( \S+)? (dans \d+ jours|demain|aujourd’hui)$/i,
    );
    const fill = await page.locator(".home-hero-track > span").evaluate((e) => e.getBoundingClientRect().width);
    assert(fill > 0, "the bar shows how far the period has gone");

    // Opérations: one plate, day totals only for several operations, quick filters.
    await nav.getByRole("button", { name: /^Opérations/ }).click();
    const list = page.locator(".transactions-card .date-blocks");
    await list.waitFor();
    assert.equal(await page.locator(".transactions-card .date-blocks").count(), 1);
    for (const day of await list.locator(".date-block").all())
      assert.equal(
        (await day.locator(".day-summary").count()) > 0,
        (await day.locator(".transaction-row").count()) > 1,
        "a day total only when the day has several operations",
      );
    await page.getByRole("group", { name: "Afficher" }).getByRole("button", { name: "Plus de 20 €" }).click();
    for (const amount of await list.locator(".transaction-amount strong").allInnerTexts())
      assert(Number(amount.replace(/[^\d,]/g, "").replace(",", ".")) >= 20, `${amount} is above 20 €`);
    assert.deepEqual(await axe(page), [], `${width} operations: accessibility`);
    await page.screenshot({ path: `${output}/${width}-${theme}-operations.png` });

    // An operation opens as a card to read; « Modifier » shows the form.
    await list.locator(".transaction-row").first().click();
    const summary = dialog.locator(".operation-summary");
    await summary.waitFor();
    assert.match(await summary.locator(".operation-summary-amount").innerText(), /€/);
    assert.equal(await dialog.locator("input[name=amount]").count(), 0, "no form before « Modifier »");
    assert.deepEqual(await axe(page), [], `${width} operation card: accessibility`);
    await page.screenshot({ path: `${output}/${width}-${theme}-fiche.png` });
    await dialog.getByRole("button", { name: "Modifier", exact: true }).click();
    await dialog.locator("input[name=amount]").waitFor();
    await page.getByRole("button", { name: "Fermer", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });

    // Adding: the category is a row of icons to tap, kept in sync with the form.
    await openOperationComposer(page);
    const chips = dialog.getByRole("radiogroup", { name: "Catégorie" });
    await chips.getByRole("radio", { name: "Restaurants" }).click();
    assert.equal(await dialog.locator("select[name=category]").inputValue(), "Restaurants");
    assert.equal(await chips.getByRole("radio", { name: "Restaurants" }).getAttribute("aria-checked"), "true");
    assert.deepEqual(await axe(page), [], `${width} capture: accessibility`);
    await page.screenshot({ path: `${output}/${width}-${theme}-saisie.png` });
    await page.getByRole("button", { name: "Annuler", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });

    // Récurrences: one line each; the sheet pauses, and deleting names the recurrence.
    await nav.getByRole("button", { name: mobile ? "Budget" : /^Récurrences/ }).click();
    if (mobile)
      await page.getByRole("navigation", { name: "Budget" }).getByRole("button", { name: "Récurrences" }).click();
    const loyer = page.locator(".rule-row").filter({ hasText: "Loyer" });
    await loyer.getByRole("button").click();
    await dialog.getByRole("heading", { name: "Loyer" }).waitFor();
    assert.deepEqual(await axe(page), [], `${width} rule sheet: accessibility`);
    await page.screenshot({ path: `${output}/${width}-${theme}-recurrence.png` });
    await dialog.getByRole("button", { name: "Mettre en pause" }).click();
    await dialog.waitFor({ state: "hidden" });
    const paused = page.locator(".recurring-section").filter({ has: page.getByRole("heading", { name: "En pause" }) });
    await paused.locator(".rule-row").filter({ hasText: "Loyer" }).getByRole("button").click();
    await dialog.getByRole("button", { name: "Supprimer la récurrence" }).click();
    await dialog.getByRole("heading", { name: "Supprimer « Loyer » ?" }).waitFor();
    await page.getByRole("button", { name: "Fermer", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });

    // Épargne: compact goals, the detail sheet holds modify and delete.
    await nav.getByRole("button", { name: mobile ? "Épargne" : /^Mon épargne/ }).click();
    const goal = page.locator(".goal-row").first();
    await goal.waitFor();
    assert.equal(await goal.getByRole("button", { name: /^Mettre de côté pour / }).count(), 1);
    await goal.locator(".goal-row-open").click();
    await dialog.getByRole("button", { name: "Supprimer cet objectif" }).waitFor();
    assert.deepEqual(await axe(page), [], `${width} goal sheet: accessibility`);
    await page.screenshot({ path: `${output}/${width}-${theme}-objectif.png` });
    await page.getByRole("button", { name: "Fermer", exact: true }).click();

    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no horizontal overflow");
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`PASS ${width} ${theme}: one list, quick filters, rule sheet, named delete, goal sheet, axe`);
  }
} finally {
  await browser.close();
}

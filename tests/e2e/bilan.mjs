import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { chromiumOptions, openOperationComposer, waitForWallet, revealMerchantOptions } from "./ui-helpers.mjs";

/**
 * Le bilan de fin de mois: on the 3rd, the home shows the card of the month that ended; « Voir le bilan » opens it
 * (verdict, comparison, what moved, advice); « Plus tard » hides the card for that month; the PDF prints the review only.
 */
const origin = process.env.PECULE_E2E_BASE_URL || "http://127.0.0.1:3001";
const output = process.env.PECULE_E2E_OUTPUT || "outputs/bilan";
await mkdir(output, { recursive: true });
const browser = await chromium.launch(chromiumOptions);
const axe = async (page) => {
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  return page.evaluate(async () => {
    const r = await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } });
    return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  });
};
const now = new Date();
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const third = new Date(now.getFullYear(), now.getMonth(), 3, 10);
const reviewed = iso(new Date(now.getFullYear(), now.getMonth() - 1, 12, 12));
const before = iso(new Date(now.getFullYear(), now.getMonth() - 2, 12, 12));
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
    await context.clock.install({ time: third });
    await context.addInitScript((t) => localStorage.setItem("pecule-theme", t), theme);
    const page = await context.newPage();
    const errors = [];
    // The browser's clock is set to the 3rd while the server knows the real date: on a reload, React notices that the
    // dates it rendered differ (#418). That cannot happen for real, where both share the same day.
    page.on("pageerror", (e) => {
      if (!/Minified React error #418/.test(e.message)) errors.push(e.message);
    });
    await page.goto(origin);
    await waitForWallet(page);
    // The server rendered today's date: wait until the page has redrawn itself on the 3rd, or a tap made meanwhile is
    // lost in that redraw (seen on slower CI machines).
    const dialog = page.getByRole("dialog");
    const add = async (amount, label, date) => {
      await openOperationComposer(page);
      await dialog.locator("input[name=amount]").fill(amount);
      await dialog.locator("input[name=label]").fill(label);
      await dialog.getByRole("radio", { name: "Restaurants" }).click();
      await revealMerchantOptions(page);
      await dialog.locator("input[name=date]").fill(date);
      await dialog.getByRole("button", { name: "Enregistrer l’opération", exact: true }).click();
      await dialog.waitFor({ state: "hidden" });
    };
    // The demo account opens on the 1st of this month: move it back so the two months before can hold expenses.
    // The browser's date (the 3rd) differs from the server's, so the page redraws itself once after loading; a tap made
    // during that redraw is lost on a slow machine. Tap again, as a person would, until the accounts show.
    const editAccount = page.getByRole("button", { name: "Modifier Compte du quotidien", exact: true });
    for (let tries = 0; tries < 5 && !(await editAccount.isVisible()); tries++) {
      if (mobile) {
        await page.getByRole("navigation", { name: "Navigation mobile" }).getByRole("button", { name: "Accueil" }).click();
        await page.locator(".home-tile-accounts").click();
      } else
        await page.getByRole("navigation", { name: "Navigation principale" }).getByRole("button", { name: /^Mes comptes/ }).click();
      await editAccount.waitFor({ timeout: 4000 }).catch(() => {});
    }
    await editAccount.click();
    await page.locator('input[name="date"]').fill(iso(new Date(now.getFullYear(), now.getMonth() - 3, 1, 12)));
    await page.getByRole("button", { name: "Enregistrer le compte", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });
    await add("30", "QA dîner", before);
    await add("85", "QA dîner", reviewed);

    // A · the card on the home.
    if (mobile) await page.getByRole("navigation", { name: "Navigation mobile" }).getByRole("button", { name: "Accueil" }).click();
    else await page.getByRole("navigation", { name: "Navigation principale" }).getByRole("button", { name: /^Vue d’ensemble/ }).click();
    const card = page.locator(".month-review-card-home");
    await card.waitFor();
    assert.match(await card.innerText(), /Votre mois de/);
    assert.match(await card.innerText(), /Dépensé[\s\S]*Épargné[\s\S]*Restait/);
    assert.deepEqual(await axe(page), [], `${width} ${theme} card: accessibility`);
    await card.screenshot({ path: `${output}/${width}-${theme}-carte.png` });

    // B · the review.
    await card.getByRole("button", { name: "Voir le bilan" }).click();
    const review = dialog.locator(".month-review");
    await review.waitFor();
    assert.match(await review.locator("h3").innerText(), /Mois réussi|Un mois plus chargé|Un mois serré/);
    assert.match(await review.innerText(), /Ce qui a le plus bougé[\s\S]*Restaurants/i);
    const advice = review.getByRole("region", { name: /^Pour / });
    assert.match(await advice.innerText(), /Restaurants : \+?55/);
    assert.deepEqual(await axe(page), [], `${width} ${theme} review: accessibility`);
    await page.screenshot({ path: `${output}/${width}-${theme}-bilan.png`, fullPage: !mobile });

    // C · the PDF: printing keeps the review only, with its A4 heading and table.
    await page.emulateMedia({ media: "print" });
    // (While printing, the sheet around it is hidden, so the review is found directly, not inside the dialog.)
    const printed = page.locator(".month-review");
    assert(await printed.locator(".month-review-print-head").isVisible());
    assert(await printed.locator(".month-review-print-only table").isVisible());
    assert.equal(await printed.locator(".month-review-pdf").isVisible(), false);
    if (width === 390 && theme === "light") await page.pdf({ path: `${output}/bilan.pdf`, format: "A4" });
    await page.emulateMedia({ media: "screen" });

    // « Fixer … » records the monthly limit for the category.
    await advice.getByRole("button", { name: /^Fixer/ }).click();
    await dialog.waitFor({ state: "hidden" });

    // « Plus tard » hides the card for this month, also after a reload.
    await card.getByRole("button", { name: "Plus tard" }).click();
    await card.waitFor({ state: "detached" });
    await page.reload();
    await waitForWallet(page);
    assert.equal(await card.count(), 0);

    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no horizontal overflow");
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`PASS ${width} ${theme}: home card, review, advice, PDF, later`);
  }
} finally {
  await browser.close();
}

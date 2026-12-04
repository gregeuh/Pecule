import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { chromiumOptions, waitForWallet } from "./ui-helpers.mjs";

/**
 * A · the search before typing: recent searches, shortcuts, often opened. B · Réglages › Rappel du soir:
 * « Prévenir la veille » d'un gros prélèvement, its amount and « seulement si le compte devient juste ».
 */
const origin = process.env.PECULE_E2E_BASE_URL || "http://127.0.0.1:3001";
const output = process.env.PECULE_E2E_OUTPUT || "outputs/recherche-rappel";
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
    const dialog = page.getByRole("dialog");
    const openSearch = () => page.getByRole("button", { name: "Rechercher" }).locator("visible=true").first().click();

    // A · before typing: shortcuts (categories of the month); nothing recent yet.
    await openSearch();
    const shortcuts = dialog.getByRole("region", { name: "Raccourcis" });
    await shortcuts.waitFor();
    assert((await shortcuts.getByRole("button").count()) > 0);
    assert.equal(await dialog.getByRole("region", { name: "Recherches récentes" }).count(), 0);
    // A shortcut fills the search.
    const first = await shortcuts.getByRole("button").first().innerText();
    await shortcuts.getByRole("button").first().click();
    assert.equal(await dialog.getByRole("searchbox", { name: "Rechercher dans Pécule" }).inputValue(), first);
    // Opening a result remembers the search and the item.
    await dialog.getByRole("region", { name: "Opérations" }).getByRole("button").first().click();
    await page.locator(".operation-summary").waitFor();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await openSearch();
    const recent = dialog.getByRole("region", { name: "Recherches récentes" });
    await recent.waitFor();
    assert.match(await recent.innerText(), new RegExp(first));
    assert.equal(await dialog.getByRole("region", { name: "Souvent consultés" }).getByRole("button").count(), 1);
    assert.deepEqual(await axe(page), [], `${width} ${theme} search: accessibility`);
    await page.screenshot({ path: `${output}/${width}-${theme}-recherche.png` });
    await recent.getByRole("button", { name: "Effacer" }).click();
    assert.equal(await recent.count(), 0, "cleared");
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });

    // B · the setting.
    await page.getByRole("button", { name: "Réglages", exact: true }).locator("visible=true").first().click();
    await page.locator(".ios-settings").getByRole("button", { name: /^Rappel du soir/ }).click();
    const warn = page.getByRole("switch", { name: "Prévenir la veille" });
    await warn.waitFor();
    assert.equal(await warn.isChecked(), false);
    await warn.check();
    await page.getByRole("switch", { name: "Seulement si le compte devient juste" }).waitFor();
    const amount = page.locator("label.ios-amount").filter({ hasText: "À partir de" }).locator("input");
    assert.equal(await amount.inputValue(), "100");
    await amount.fill("250");
    await amount.press("Enter");
    await page.waitForTimeout(400);
    assert.equal(await warn.isChecked(), true);
    assert.deepEqual(await axe(page), [], `${width} ${theme} reminder settings: accessibility`);
    await page.screenshot({ path: `${output}/${width}-${theme}-reglage.png`, fullPage: true });

    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no horizontal overflow");
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`PASS ${width} ${theme}: search shortcuts, recent, often opened, big-debit setting, axe`);
  }
} finally {
  await browser.close();
}

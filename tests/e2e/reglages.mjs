import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { chromiumOptions, waitForWallet } from "./ui-helpers.mjs";

/**
 * Réglages in grouped lists: each line shows its value and opens a sub-page; choices and amounts save on their
 * own (no « Enregistrer »), and the list shows the new value on the way back.
 */
const origin = process.env.PECULE_E2E_BASE_URL || "http://127.0.0.1:3001";
const output = process.env.PECULE_E2E_OUTPUT || "outputs/reglages";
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
      // The device's own setting matters: an old rule used to paint navy blue when the iPhone itself was dark.
      colorScheme: theme,
    });
    await context.addInitScript((t) => localStorage.setItem("pecule-theme", t), theme);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(origin);
    await waitForWallet(page);
    const settingsButton = page.getByRole("button", { name: "Réglages", exact: true }).locator("visible=true").first();
    const list = page.locator(".ios-settings");
    const row = (name) => list.getByRole("button", { name: new RegExp(`^${name}`) });
    const back = () => page.getByRole("button", { name: "Retour aux réglages" }).click();

    if (theme === "dark")
      assert.equal(
        await page.evaluate(() => getComputedStyle(document.body).backgroundColor),
        "rgb(0, 0, 0)",
        "Sombre is a true black, even when the iPhone itself is dark",
      );
    await settingsButton.click();
    await list.waitFor();
    assert.match(await row("Calculer jusqu’à").innerText(), /Mon salaire/);
    assert.match(await row("Seuil de confort").innerText(), /10\s€ \/ jour/);
    assert.deepEqual(await axe(page), [], `${width} ${theme} list: accessibility`);
    await page.screenshot({ path: `${output}/${width}-${theme}-liste.png`, fullPage: true });

    // On a phone « pécule. » sits in the page, like on the home screen: it leaves with the content and stays away.
    if (mobile) {
      const bar = page.locator(".topbar");
      const barBottom = () => bar.evaluate((e) => e.getBoundingClientRect().bottom);
      assert.equal(await bar.evaluate((e) => getComputedStyle(e).position), "relative", "not pinned to the top");
      assert.equal(await bar.evaluate((e) => getComputedStyle(e).backgroundColor), "rgba(0, 0, 0, 0)", "no band");
      await page.evaluate(() => window.scrollTo({ top: 400, behavior: "instant" }));
      await page.mouse.wheel(0, -80);
      await page.waitForTimeout(300);
      assert(await barBottom() <= 1, "the top bar scrolled away with the page");
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    }

    // Mon budget: a choice and an amount, both saved without a button; the list shows them.
    await row("Calculer jusqu’à").click();
    const horizon = page.getByRole("radiogroup", { name: "Calculer mon disponible jusqu’à" });
    await horizon.getByRole("radio", { name: "La fin du mois" }).click();
    await horizon.getByRole("radio", { name: "La fin du mois", checked: true }).waitFor();
    const comfort = page.getByRole("textbox", { name: "Seuil de confort par jour" });
    assert.equal(await comfort.inputValue(), "10");
    await comfort.fill("abc");
    await comfort.press("Enter");
    await page.getByRole("alert").filter({ hasText: "seuil quotidien" }).waitFor();
    await comfort.fill("12,5");
    await comfort.press("Enter");
    await page.getByText("Seuil quotidien enregistré.").first().waitFor();
    assert.equal(await page.locator("button.primary, button[type=submit]").filter({ hasText: /^Enregistrer mes/ }).count(), 0);
    assert.deepEqual(await axe(page), [], `${width} ${theme} budget: accessibility`);
    await page.screenshot({ path: `${output}/${width}-${theme}-budget.png`, fullPage: true });
    await back();
    assert.match(await row("Calculer jusqu’à").innerText(), /Fin du mois/);
    assert.match(await row("Seuil de confort").innerText(), /12,50\s€ \/ jour/);

    // Récurrences: the holiday calendar is a choice saved at once.
    await row("Jours fériés").click();
    const calendar = page.getByRole("radiogroup", { name: "Calendrier par défaut des nouvelles récurrences" });
    await calendar.getByRole("radio", { name: /^Sans jours fériés/ }).click();
    await calendar.getByRole("radio", { name: /^Sans jours fériés/, checked: true }).waitFor();
    assert.deepEqual(await axe(page), [], `${width} ${theme} recurrences: accessibility`);
    await back();
    assert.match(await row("Jours fériés").innerText(), /Aucun/);

    // Catégories is one level down from Mon budget, and back returns there.
    await row("Catégories").click();
    await page.getByRole("heading", { name: "Seuil mensuel par catégorie" }).waitFor();
    await back();
    await page.getByRole("heading", { name: "Mon budget", level: 1 }).waitFor();
    await back();

    // The other sub-pages open and pass axe.
    for (const [name, heading] of [
      ["Thème", "Apparence"],
      ["Rappel du soir", "Rappel du soir"],
      ["Saisie hors connexion", "Saisie hors connexion"],
      ["Gestes et raccourcis", "Gestes et raccourcis"],
      ["Sauvegarder et exporter", "Vos données"],
    ]) {
      await row(name).click();
      await page.getByRole("heading", { name: heading, level: 1 }).waitFor();
      assert.deepEqual(await axe(page), [], `${width} ${theme} ${heading}: accessibility`);
      if (heading === "Vos données") await page.screenshot({ path: `${output}/${width}-${theme}-donnees.png`, fullPage: true });
      await back();
    }

    // Réglages from the menu always opens the list, even from a sub-page.
    await row("Thème").click();
    await settingsButton.click();
    await list.waitFor();

    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no horizontal overflow");
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`PASS ${width} ${theme}: grouped list, values, auto-save, sub-pages, back, axe`);
  }
} finally {
  await browser.close();
}

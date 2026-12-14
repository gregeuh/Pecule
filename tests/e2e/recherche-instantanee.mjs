import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { chromiumOptions, openOperationComposer, waitForWallet } from "./ui-helpers.mjs";

/**
 * Recherche instantanée (maquettes https://claude.ai/artifact/U4KMBi6A7UtEoq48EkM74q): the search window proposes
 * words from the first letter, with the typed letters in bold, and lists results at once; Opérations searches every
 * month, or only the month shown.
 */
const origin = process.env.PECULE_E2E_BASE_URL || "http://127.0.0.1:3001";
const output = process.env.PECULE_E2E_OUTPUT || "outputs/recherche-instantanee";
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

    // An operation today, to be found from Opérations while last month is shown.
    await openOperationComposer(page);
    const today = await dialog.locator("input[name=date]").inputValue();
    await dialog.locator("input[name=amount]").fill("6,20");
    await dialog.locator("input[name=label]").fill("QA Zébulon Café");
    await dialog.getByRole("button", { name: "Enregistrer l’opération", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Fermer la notification" }).click();

    // The search window: one letter is enough for suggestions and results.
    await page.getByRole("button", { name: "Rechercher" }).locator("visible=true").first().click();
    const box = dialog.getByRole("searchbox", { name: "Rechercher dans Pécule" });
    await box.fill("z");
    const suggestions = dialog.getByRole("region", { name: "Suggestions" });
    const zebulon = suggestions.getByRole("button", { name: /QA Zébulon Café/ });
    await zebulon.waitFor();
    assert.match(await zebulon.innerText(), /1 opération/);
    assert.equal(await dialog.getByRole("region", { name: "Opérations" }).getByText("QA Zébulon Café").count(), 1);
    // Typed letters in bold, inside a later word too.
    await box.fill("caf");
    const typed = suggestions.locator("mark").first();
    await typed.waitFor();
    assert.equal((await typed.innerText()).toLowerCase(), "caf");
    assert(Number(await typed.evaluate((e) => getComputedStyle(e).fontWeight)) >= 700, "typed letters in bold");
    await box.fill("zé");
    await zebulon.waitFor();
    assert.deepEqual(await axe(page), [], `${width} ${theme} suggestions: accessibility`);
    await dialog.screenshot({ path: `${output}/${width}-${theme}-suggestions.png` });
    // A suggestion fills the search.
    await zebulon.click();
    assert.equal(await box.inputValue(), "QA Zébulon Café");
    await dialog.getByRole("region", { name: "Suggestions" }).waitFor({ state: "detached" });
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });

    // Opérations: every month by default, the month shown on request.
    const nav = page.getByRole("navigation", { name: mobile ? "Navigation mobile" : "Navigation principale" });
    await nav.getByRole("button", { name: mobile ? "Opérations" : /^Opérations/ }).click();
    if (mobile) {
      await page.getByRole("button", { name: /^Filtrer les opérations/ }).click();
      await dialog.getByRole("button", { name: "Mois précédent" }).click();
      await dialog.getByRole("button", { name: /^(Voir \d+ opérations?|Aucune opération)$/ }).click();
      await dialog.waitFor({ state: "hidden" });
    } else await page.getByRole("button", { name: "Mois précédent" }).click();
    const search = page.getByRole("textbox", { name: "Rechercher une opération", exact: true });
    await search.fill("zébul");
    const row = page.locator(".transaction-row").filter({ hasText: "QA Zébulon Café" });
    await row.waitFor();
    const scope = page.getByRole("group", { name: "Où chercher" });
    assert.equal(await scope.getByRole("button", { name: "Tous les mois" }).getAttribute("aria-pressed"), "true");
    const since = new Date(`${today}T12:00:00`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
    await page.getByText(`1 opération trouvée, depuis ${since}.`).waitFor();
    await page.getByText("Sorti, tous les mois").waitFor();
    assert.deepEqual(await axe(page), [], `${width} ${theme} operations: accessibility`);
    await page.locator(".transactions-card").screenshot({ path: `${output}/${width}-${theme}-operations.png` });
    await scope.getByRole("button").nth(1).click();
    await page.getByRole("heading", { name: "Rien pour le moment" }).waitFor();
    await scope.getByRole("button", { name: "Tous les mois" }).click();
    await row.waitFor();
    // Amounts are found as written.
    await search.fill("6,2");
    await row.waitFor();

    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no horizontal overflow");
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`PASS ${width} ${theme}: suggestions from one letter, bold letters, every month, month only, axe`);
  }
} finally {
  await browser.close();
}

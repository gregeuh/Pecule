import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { chromiumOptions, openOperationComposer, waitForWallet, revealMerchantOptions } from "./ui-helpers.mjs";

/**
 * « Est-ce que je peux me le permettre ? »: from the home (« Et si j'achète… ? ») and from « Simuler » in the composer.
 * A small price: « Oui, sans souci ». A big one: the other ways (livret, 3 fois, objectif). « Je l'achète » opens the
 * composer filled in; nothing is recorded before.
 */
const origin = process.env.PECULE_E2E_BASE_URL || "http://127.0.0.1:3001";
const output = process.env.PECULE_E2E_OUTPUT || "outputs/simulateur";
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

    // From the home.
    await page.getByRole("button", { name: "Et si j’achète… ?" }).click();
    const price = dialog.getByRole("textbox", { name: "Prix de l’achat" });
    await price.waitFor();
    assert.match(await dialog.innerText(), /Tapez un prix/);
    await dialog.getByRole("button", { name: "50 €", exact: true }).click();
    const answer = dialog.getByRole("region", { name: "Réponse" });
    await answer.waitFor();
    assert.match(await answer.innerText(), /Oui, sans souci/);
    assert.match(await answer.innerText(), /Il vous resterait[\s\S]*Par jour/);
    assert.equal(await dialog.getByRole("region", { name: "Les autres façons" }).count(), 0);

    // A big price: the other ways.
    await price.fill("1100");
    await page.waitForTimeout(200);
    assert.doesNotMatch(await answer.innerText(), /sans souci/);
    const others = dialog.getByRole("region", { name: "Les autres façons" });
    await others.waitFor();
    assert.match(await others.innerText(), /Payer avec le[\s\S]*Payer en 3 fois[\s\S]*367/);
    assert.match(await others.innerText(), /En faire un objectif[\s\S]*275/);
    await dialog.getByRole("textbox", { name: "Ce que vous voulez acheter" }).fill("Ordinateur");
    assert.deepEqual(await axe(page), [], `${width} ${theme} simulator: accessibility`);
    await page.screenshot({ path: `${output}/${width}-${theme}-juste.png`, fullPage: !mobile });

    // « En faire un objectif » opens the goal form filled in.
    await others.getByRole("button", { name: /En faire un objectif/ }).click();
    await dialog.locator('input[name="name"]').waitFor();
    assert.equal(await dialog.locator('input[name="name"]').inputValue(), "Ordinateur");
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });

    // From « Simuler » in the composer; « Je l'achète » opens it again, filled in.
    await openOperationComposer(page);
    await revealMerchantOptions(page);
    await dialog.getByRole("button", { name: "Simuler un achat" }).click();
    await price.waitFor();
    await price.fill("24,90");
    await answer.waitFor();
    await page.screenshot({ path: `${output}/${width}-${theme}-ok.png` });
    await dialog.getByRole("button", { name: /^Je l’achète/ }).click();
    await dialog.locator("input[name=amount]").waitFor();
    assert.equal(await dialog.locator("input[name=amount]").inputValue(), "24,90");
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await page.locator('.toast[data-success="true"]').count(), 0, "nothing recorded");

    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no horizontal overflow");
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`PASS ${width} ${theme}: home entry, composer entry, verdicts, other ways, goal draft, buy, axe`);
  }
} finally {
  await browser.close();
}

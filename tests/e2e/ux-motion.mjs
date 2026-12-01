import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { chromiumOptions, openOperationComposer, waitForWallet } from "./ui-helpers.mjs";

/**
 * Conseils UX animés, across the app: A a pulse on confirmations and on the choice just tapped, B a page grows from
 * the card that opened it (the bottom bar switches instantly), C the eye blurs as it changes and amounts are unveiled.
 * With « Réduire les animations », none of it runs.
 */
const origin = process.env.PECULE_E2E_BASE_URL || "http://127.0.0.1:3001";
const output = process.env.PECULE_E2E_OUTPUT || "outputs/ux-motion";
await mkdir(output, { recursive: true });
const browser = await chromium.launch(chromiumOptions);
// Records every Web Animations call: what moved, and which properties.
const spy = () => {
  window.__moves = [];
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (frames, options) {
    const keys = Array.isArray(frames) ? Object.keys(frames[0] ?? {}) : Object.keys(frames ?? {});
    window.__moves.push({ id: this.id, tag: this.tagName.toLowerCase(), text: (this.textContent ?? "").slice(0, 30), keys });
    return animate.call(this, frames, options);
  };
};
try {
  for (const reduced of [false, true]) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      locale: "fr-FR",
      reducedMotion: reduced ? "reduce" : "no-preference",
    });
    await context.addInitScript(spy);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(origin);
    await waitForWallet(page);
    const moves = async () => page.evaluate(() => window.__moves.splice(0));
    const nav = page.getByRole("navigation", { name: "Navigation mobile" });
    const dialog = page.getByRole("dialog");

    // B · a home tile opens its page by growing from it; the bottom bar does not animate the page.
    await moves();
    await page.locator(".home-tile-accounts").click();
    await page.locator(".account-card").first().waitFor();
    const grown = (await moves()).filter((m) => m.id === "main-content" && m.keys.includes("clipPath"));
    assert.equal(grown.length, reduced ? 0 : 1, "the page grows from the tile");
    await nav.getByRole("button", { name: "Opérations", exact: true }).click();
    await page.locator(".transactions-card").waitFor();
    assert.equal((await moves()).filter((m) => m.id === "main-content").length, 0, "the bottom bar switches instantly");

    // C · the eye: a blur while its icon changes, then the amounts are unveiled.
    const eye = page.locator(".topbar").getByRole("button", { name: "Masquer les montants" });
    await eye.click();
    assert.equal((await moves()).filter((m) => m.tag === "svg" && m.keys.includes("filter")).length, reduced ? 0 : 1);
    await page.locator(".topbar").getByRole("button", { name: "Afficher les montants" }).click();
    await page.waitForTimeout(150);
    const shown = await moves();
    const unveiled = shown.filter((m) => m.keys.includes("clipPath") && /€/.test(m.text));
    if (reduced) assert.equal(unveiled.length, 0);
    else assert(unveiled.length >= 3, `amounts unveiled (${unveiled.length})`);
    await page.screenshot({ path: `${output}/390-${reduced ? "reduit" : "anime"}-operations.png` });

    // A · « C'est enregistré » pulses.
    await openOperationComposer(page);
    await dialog.locator("input[name=amount]").fill("4,20");
    await dialog.locator("input[name=label]").fill("QA pulsation");
    await dialog.getByRole("button", { name: "Enregistrer l’opération", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });
    const art = page.locator('.toast[data-success="true"] > .confirmation-art');
    await art.waitFor();
    assert.equal(
      await art.evaluate((e) => getComputedStyle(e).animationName),
      reduced ? "none" : "pecule-confirm-pulse",
    );

    // A · the choice just tapped pops (Réglages › Thème).
    await page.getByRole("button", { name: "Réglages", exact: true }).locator("visible=true").first().click();
    await page.locator(".ios-settings").getByRole("button", { name: /^Thème/ }).click();
    const dark = page.getByRole("radiogroup", { name: "Thème" }).getByRole("radio", { name: "Sombre" });
    await dark.click();
    assert.equal(
      await dark.locator(".ios-mode-phone").evaluate((e) => getComputedStyle(e).animationName),
      reduced ? "none" : "pecule-check-pop",
    );

    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no horizontal overflow");
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`PASS 390 ${reduced ? "reduced motion: everything still" : "motion: pulse, grow, blur, unveil"}`);
  }
} finally {
  await browser.close();
}

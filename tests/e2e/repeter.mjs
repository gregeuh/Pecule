import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { chromiumOptions, openOperationComposer, waitForWallet, revealMerchantOptions } from "./ui-helpers.mjs";

/**
 * « Répéter » dans l'ajout d'une opération (maquettes https://claude.ai/artifact/35N9cJEYBmjGxdd5bWFAGk): « Non » by
 * default; « Toutes les 4 semaines » shows the next payment, saves the operation and a recurrence from that next
 * payment, which the recurrence editor reopens on the same rhythm; « Autre… » makes « tous les 2 mois ».
 */
const origin = process.env.PECULE_E2E_BASE_URL || "http://127.0.0.1:3001";
const output = process.env.PECULE_E2E_OUTPUT || "outputs/repeter";
await mkdir(output, { recursive: true });
const browser = await chromium.launch(chromiumOptions);
const axe = async (page) => {
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  return page.evaluate(async () => {
    const r = await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } });
    return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  });
};
const long = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
const plusDays = (iso, n) => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString("fr-CA");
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
    const repeat = dialog.getByRole("group", { name: "Répéter" });

    // « Non » by default: nothing repeats unless asked.
    await openOperationComposer(page);
    await revealMerchantOptions(page);
    assert.equal(await repeat.getByRole("radio", { name: "Non", exact: true }).isChecked(), true);
    assert.equal(await dialog.locator(".repeat-next").count(), 0);
    const date = await dialog.locator("input[name=date]").inputValue();
    const next = plusDays(date, 28);
    const weekday = new Date(`${date}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long" });
    await dialog.locator("input[name=amount]").fill("12,99");
    await dialog.locator("input[name=label]").fill("QA Netflix");
    await repeat.getByRole("radio", { name: "Toutes les 4 semaines", exact: true }).check();
    await dialog.getByText(`Toutes les 4 semaines, le ${weekday}`, { exact: true }).waitFor();
    await dialog.getByText(new RegExp(`Prochaine le ${long(next)}`)).waitFor();
    await repeat.scrollIntoViewIfNeeded();
    assert.deepEqual(await axe(page), [], `${width} ${theme} picker: accessibility`);
    await repeat.screenshot({ path: `${output}/${width}-${theme}-repeter.png` });

    // « Autre… » shows « Tous les … », then back to the ready-made 4 weeks.
    await repeat.getByRole("radio", { name: "Autre…", exact: true }).check();
    await repeat.getByRole("button", { name: "Un de plus" }).click();
    await repeat.getByRole("radio", { name: "semaines", exact: true }).check();
    await dialog.getByText(`Toutes les 3 semaines, le ${weekday}`, { exact: true }).waitFor();
    assert.deepEqual(await axe(page), [], `${width} ${theme} custom: accessibility`);
    await repeat.screenshot({ path: `${output}/${width}-${theme}-autre.png` });
    await repeat.getByRole("radio", { name: "Toutes les 4 semaines", exact: true }).check();
    await dialog.getByRole("button", { name: "Enregistrer l’opération", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });
    const toast = page.locator('.toast[data-success="true"]');
    await toast.waitFor();
    assert.match(await toast.innerText(), new RegExp(`Elle revient toutes les 4 semaines, prochaine le ${long(next)}`));

    // The operation is linked to its recurrence, which reopens on the same rhythm from the next payment.
    const nav = page.getByRole("navigation", { name: mobile ? "Navigation mobile" : "Navigation principale" });
    await nav.getByRole("button", { name: mobile ? "Opérations" : /^Opérations/ }).click();
    await page.locator(".transaction-row").filter({ hasText: "QA Netflix" }).first().click();
    await dialog.getByRole("button", { name: /récurrence/i }).first().click();
    const rhythm = dialog.getByRole("group", { name: "Fréquence" });
    await rhythm.waitFor();
    assert.equal(await rhythm.getByRole("radio", { name: "Toutes les 4 semaines", exact: true }).isChecked(), true);
    assert.equal(await dialog.locator("input[name=date]").inputValue(), next);
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });

    // « Autre… » every 2 months, saved as such; the next capture starts on « Non » again.
    await openOperationComposer(page);
    await revealMerchantOptions(page);
    assert.equal(await repeat.getByRole("radio", { name: "Non", exact: true }).isChecked(), true);
    await dialog.locator("input[name=amount]").fill("30");
    await dialog.locator("input[name=label]").fill("QA Coiffeur");
    await repeat.getByRole("radio", { name: "Autre…", exact: true }).check();
    await repeat.getByRole("radio", { name: "mois", exact: true }).check();
    await dialog.getByRole("button", { name: "Enregistrer l’opération", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });
    await page.getByText(/Elle revient tous les 2 mois/).waitFor();

    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no horizontal overflow");
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`PASS ${width} ${theme}: Non by default, 4 weeks, next payment, recurrence reopened, every 2 months, axe`);
  }
} finally {
  await browser.close();
}

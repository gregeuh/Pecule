import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { chromiumOptions, openOperationComposer, waitForWallet } from "./ui-helpers.mjs";

/**
 * « Ajouter en deux gestes » (maquettes https://claude.ai/artifact/75uVVKg3Gpat2iHkBGATrc): what was added twice is
 * offered as a habit; one tap, then only the amount (already filled when it never varies). « Changer le compte, la
 * date… » shows every field, « Une autre dépense » goes back to the list.
 */
const origin = process.env.PECULE_E2E_BASE_URL || "http://127.0.0.1:3001";
const output = process.env.PECULE_E2E_OUTPUT || "outputs/habitudes";
await mkdir(output, { recursive: true });
const browser = await chromium.launch(chromiumOptions);
const axe = async (page) => {
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  return page.evaluate(async () => {
    const r = await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } });
    return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  });
};
const focused = (page) => page.evaluate(() => document.activeElement?.getAttribute("name") ?? "");
async function run(width, theme) {
  const mobile = width <= 760;
  const context = await browser.newContext({
    viewport: { width, height: 844 },
    deviceScaleFactor: 2,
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
  const habits = dialog.getByRole("region", { name: "Vos habitudes" });
  const save = async () => {
    await dialog.getByRole("button", { name: "Enregistrer l’opération", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });
  };

  await openOperationComposer(page);
  assert.equal(await habits.count(), 0, "no habits before the second time");
  assert.equal(await focused(page), "amount", "without habits the amount is ready to type");
  for (const [i, [label, amount]] of [["Courses", "32,40"], ["Courses", "51,20"], ["Café", "4,80"], ["Café", "4,80"]].entries()) {
    if (i) await openOperationComposer(page);
    await dialog.locator("input[name=amount]").fill(amount);
    await dialog.locator("input[name=label]").fill(label);
    await save();
  }

  await openOperationComposer(page);
  await habits.waitFor();
  assert.match(await habits.getByRole("button", { name: /^Courses/ }).innerText(), /montant libre/);
  assert.match(await habits.getByRole("button", { name: /^Café/ }).innerText(), /4,80/);
  // On a phone the keyboard would hide them: it waits for the amount.
  assert.equal(await focused(page), mobile ? "" : "amount");
  assert.deepEqual(await axe(page), [], `${width} ${theme} list: accessibility`);
  await page.screenshot({ path: `${output}/${width}-${theme}-1-liste.png` });

  await habits.getByRole("button", { name: /^Courses/ }).click();
  await dialog.getByRole("heading", { name: "Courses", exact: true }).waitFor();
  const amount = dialog.locator("input[name=amount]");
  assert.equal(await amount.inputValue(), "");
  await page.waitForFunction(() => document.activeElement?.getAttribute("name") === "amount");
  assert.equal(await dialog.locator("input[name=label]").isVisible(), false);
  assert.match(await dialog.locator(".habit-summary p").innerText(), /Alimentation · .+ · Aujourd’hui/);
  await amount.fill("12,50");
  assert.deepEqual(await axe(page), [], `${width} ${theme} amount: accessibility`);
  await page.screenshot({ path: `${output}/${width}-${theme}-2-montant.png` });
  await save();
  await page.locator(".home-hero-pill", { hasText: "12,50" }).waitFor();

  // A habit that always costs the same is already filled; every field stays within reach.
  await openOperationComposer(page);
  await habits.getByRole("button", { name: /^Café/ }).click();
  await dialog.getByRole("heading", { name: "Café", exact: true }).waitFor();
  assert.equal(await amount.inputValue(), "4,80");
  await dialog.getByRole("button", { name: "Changer le compte, la date…" }).click();
  await dialog.locator("input[name=date]").waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("name")), "account");
  assert.equal(await dialog.locator("input[name=label]").inputValue(), "Café");
  assert.equal(await dialog.locator(".habit-summary").count(), 0);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await openOperationComposer(page);
  await habits.getByRole("button", { name: /^Courses/ }).click();
  await dialog.getByRole("button", { name: "Une autre dépense" }).click();
  await habits.waitFor();

  // Amount, name and category first; the rest waits in one fold, which says what it holds.
  const fold = dialog.locator(".merchant-options");
  assert.equal(await dialog.locator("input[name=date]").isVisible(), false);
  assert.match(await fold.locator(":scope > summary").innerText(), /Plus d’options\s+.+ · Aujourd’hui/);
  await dialog.locator("input[name=amount]").fill("99999");
  await fold.getByText(/passerait à −/).waitFor();
  await page.screenshot({ path: `${output}/${width}-${theme}-3-allege.png` });
  await dialog.locator("input[name=amount]").fill("8");
  assert.equal(await fold.getByText(/passerait à/).count(), 0);
  await fold.locator(":scope > summary").click();
  await dialog.locator("select[name=account]").waitFor();
  await dialog.getByRole("button", { name: "Simuler un achat" }).waitFor();
  assert.deepEqual(await axe(page), [], `${width} ${theme} options: accessibility`);
  await page.screenshot({ path: `${output}/${width}-${theme}-4-options.png` });
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
    false,
    "no sideways scrolling",
  );
  assert.deepEqual(errors, []);
  await context.close();
}
try {
  await Promise.all([run(390, "light"), run(390, "dark"), run(1440, "light")]);
  console.log("habitudes: ok");
} finally {
  await browser.close();
}

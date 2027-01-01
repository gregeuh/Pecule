import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { chromiumOptions, waitForWallet } from "./ui-helpers.mjs";

/**
 * « Reprendre après une pause » (maquettes https://claude.ai/artifact/75uVVKg3Gpat2iHkBGATrc): three weeks pass with
 * nothing recorded. The home says so and offers to start again from the real balance; the gap becomes one line, minus
 * the purchases one remembers, and the account shows the bank's balance. « Plus tard » waits a week.
 */
const origin = process.env.PECULE_E2E_BASE_URL || "http://127.0.0.1:3001";
const output = process.env.PECULE_E2E_OUTPUT || "outputs/reprise";
await mkdir(output, { recursive: true });
const browser = await chromium.launch(chromiumOptions);
const axe = async (page) => {
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  return page.evaluate(async () => {
    const r = await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } });
    return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  });
};
const cents = (text) => Math.round(Number(text.replace(/[^\d,−-]/g, "").replace("−", "-").replace(",", ".")) * 100);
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
  await page.clock.install();
  await page.goto(origin);
  await waitForWallet(page);
  // The day only changes once the page is live, not in the streamed markup.
  await page.waitForFunction(() =>
    Object.keys(document.querySelector(".home-hero") ?? {}).some((key) => key.startsWith("__reactProps")),
  );
  await page.clock.runFor(1000);
  const card = page.getByRole("region", { name: "On reprend sans tout ressaisir ?" });
  assert.equal(await card.count(), 0, "nothing while one keeps up");
  await page.clock.fastForward(21 * 24 * 3600 * 1000);
  // The app looks at the date every minute, from the moment its effects run.
  for (let i = 0; i < 20 && !(await card.isVisible()); i++) {
    await page.waitForTimeout(100);
    await page.clock.fastForward(61_000);
  }
  await card.waitFor();
  assert.match(await page.locator(".home-hero-pill").innerText(), /À vérifier : rien de noté depuis 3 semaines/);
  assert.deepEqual(await axe(page), [], `${width} ${theme} home: accessibility`);
  await page.screenshot({ path: `${output}/${width}-${theme}-1-accueil.png` });

  await card.getByRole("button", { name: "Donner mon vrai solde" }).click();
  const dialog = page.getByRole("dialog");
  const facts = dialog.locator(".catch-up-compare dd");
  const before = cents(await facts.nth(0).innerText());
  const next = () => dialog.getByRole("button", { name: "Continuer" }).click();
  await next();
  assert.match(await dialog.innerText(), /obligatoire|Renseignez|Vérifiez|Indiquez/, "an empty balance is explained");
  const target = before - 46731;
  const field = dialog.locator(".catch-up-account input[type=text]");
  await field.fill((target / 100).toFixed(2).replace(".", ","));
  assert.equal(cents(await facts.nth(1).innerText()), -46731);
  // An overdrawn account: the iPhone keypad has no minus sign.
  await dialog.getByLabel("Ce compte est à découvert").check();
  assert.equal(cents(await facts.nth(1).innerText()), -target - before);
  await dialog.getByLabel("Ce compte est à découvert").uncheck();
  assert.deepEqual(await axe(page), [], `${width} ${theme} balance: accessibility`);
  await page.screenshot({ path: `${output}/${width}-${theme}-2-solde.png` });
  await next();

  await dialog.getByRole("heading", { name: /467,31.*non notés/ }).waitFor();
  await dialog.getByRole("button", { name: "Ajouter Courses" }).click();
  await dialog.getByLabel("Montant pour Courses").fill("600");
  await dialog.getByRole("button", { name: "C’est bon, on repart" }).click();
  await dialog.getByText("Ces achats dépassent l’écart à expliquer.").waitFor();
  await dialog.getByLabel("Montant pour Courses").fill("120");
  assert.equal(cents(await dialog.locator(".catch-up-list b").first().innerText()), -34731);
  assert.deepEqual(await axe(page), [], `${width} ${theme} gap: accessibility`);
  await page.screenshot({ path: `${output}/${width}-${theme}-3-ecart.png` });
  await dialog.getByRole("button", { name: "C’est bon, on repart" }).click();
  await dialog.waitFor({ state: "hidden" });
  await page.getByText(/Votre solde est à jour\. On repart d’ici\./).waitFor();
  assert.equal(await card.count(), 0);
  assert.doesNotMatch(await page.locator(".home-hero-pill").innerText(), /À vérifier/);
  if (mobile) assert.match(await page.locator(".home-tile-month").innerText(), /Dont 347,31.*non notés/);
  await page.screenshot({ path: `${output}/${width}-${theme}-4-juste.png` });

  // Another pause: « Plus tard » hides the card for a week, not the warning.
  await page.clock.fastForward(14 * 24 * 3600 * 1000);
  await card.getByRole("button", { name: "Plus tard" }).click();
  await card.waitFor({ state: "detached" });
  assert.match(await page.locator(".home-hero-pill").innerText(), /2 semaines/);
  await page.clock.fastForward(8 * 24 * 3600 * 1000);
  await card.waitFor();
  assert.deepEqual(errors, []);
  await context.close();
}
try {
  await Promise.all([run(390, "light"), run(390, "dark"), run(1440, "light")]);
  console.log("reprise: ok");
} finally {
  await browser.close();
}

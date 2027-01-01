import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { demoBudget } from "../../lib/budget.ts";
import { chromiumOptions, waitForWallet } from "./ui-helpers.mjs";

/**
 * Sécurité du compte (maquettes https://claude.ai/artifact/BEuUXLkHSHnxTMXNS6V8cN), against a local server with its
 * own database and a throwaway account: amounts hidden when the app leaves the screen, connected devices (one is
 * closed), sign-in history with a refused attempt, a leaked password refused, then the account deleted for good.
 * The generated credentials stay in memory and are never printed.
 */
assert.equal(process.env.PECULE_E2E_ALLOW_ACCOUNT_CREATION, "1", "Set PECULE_E2E_ALLOW_ACCOUNT_CREATION=1 to authorize a throwaway account.");
const origin = process.env.PECULE_E2E_BASE_URL || "http://localhost:3001";
assert(["localhost", "127.0.0.1"].includes(new URL(origin).hostname), "Run against a local server: this test deletes its account.");
const output = process.env.PECULE_E2E_OUTPUT || "outputs/securite";
// Where the leak-check service cannot be reached, a leaked password is accepted: that step is skipped there.
const leakCheck = process.env.PECULE_E2E_LEAK_CHECK !== "skip";
await mkdir(output, { recursive: true });
const iPhone =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
const macChrome =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const browser = await chromium.launch(chromiumOptions);
const axe = async (page) => {
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  return page.evaluate(async () => {
    const r = await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } });
    return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  });
};
const api = (page, pathname, method = "GET", body) =>
  page.evaluate(
    async ({ pathname, method, body }) =>
      (
        await fetch(pathname, {
          method,
          headers: body ? { "Content-Type": "application/json" } : undefined,
          body: body ? JSON.stringify(body) : undefined,
        })
      ).status,
    { pathname, method, body },
  );
// Sign-in and sign-up allow 3 tries per 10 seconds: wait like a person would, rather than hit the limit.
const pause = () => new Promise((resolve) => setTimeout(resolve, 11_000));
const authApi = async (page, pathname, body) => {
  for (let attempt = 0; ; attempt++) {
    const status = await api(page, pathname, "POST", body);
    if (status !== 429 || attempt === 3) return status;
    await pause();
  }
};
const openSettings = async (page, row) => {
  await page.getByRole("button", { name: "Réglages", exact: true }).locator("visible=true").first().click();
  await page.getByRole("button", { name: row }).first().click();
};
try {
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: iPhone, reducedMotion: "reduce" });
  const mac = await browser.newContext({ viewport: { width: 1440, height: 900 }, userAgent: macChrome, reducedMotion: "reduce" });
  const page = await phone.newPage();
  const other = await mac.newPage();
  page.setDefaultTimeout(20_000);
  other.setDefaultTimeout(20_000);

  const account = { email: `qa-securite-${randomUUID()}@pecule.example.invalid`, password: randomBytes(24).toString("base64url") };
  await page.goto(`${origin}/sign-in`);
  assert.equal(await authApi(page, "/api/auth/sign-up/email", { name: "QA Compte", ...account }), 200);
  const budget = { ...demoBudget(new Date().toISOString().slice(0, 10)), name: "QA Compte" };
  assert.equal(await api(page, "/api/budget", "PUT", { budget, revision: 0 }), 200);
  assert.equal(await api(page, "/api/auth/sign-out", "POST", {}), 200);
  // One refused attempt, then the real sign-in on the iPhone and a second one on a Mac.
  assert.notEqual(await authApi(page, "/api/auth/sign-in/email", { email: account.email, password: "pas le bon mot de passe" }), 200);
  await pause();
  await page.getByLabel("Adresse e-mail").fill(account.email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Me connecter", exact: true }).click();
  await waitForWallet(page);
  await other.goto(`${origin}/sign-in`);
  assert.equal(await authApi(other, "/api/auth/sign-in/email", account), 200);
  assert.equal(await api(other, "/api/budget"), 200);

  // 1 — leaving the screen hides the amounts; coming back shows them again.
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await page.locator(".privacy-shade").waitFor();
  await page.screenshot({ path: `${output}/sombre-selecteur.png` });
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow")));
  await page.locator(".privacy-shade").waitFor({ state: "hidden" });

  // 2 — connected devices: the Mac is listed, then disconnected.
  await openSettings(page, /Sécurité/);
  await page.getByRole("button", { name: "Appareils connectés" }).click();
  await page.getByText("Vous êtes ici").waitFor();
  await page.getByText("iPhone · Safari").waitFor();
  await page.getByText("Mac · Chrome").waitFor();
  assert.deepEqual(await axe(page), []);
  await page.screenshot({ path: `${output}/appareils.png`, fullPage: true });
  await page.getByRole("button", { name: "Déconnecter Mac · Chrome" }).click();
  await page.getByText("Mac · Chrome est déconnecté.").waitFor();
  await page.getByText("Aucun autre appareil. Votre compte n’est ouvert qu’ici.").waitFor();
  assert.equal(await api(other, "/api/budget"), 401, "The Mac lost its session.");

  // 4 — sign-in history, with the refused attempt apart.
  await page.getByRole("button", { name: "Retour à Sécurité" }).click();
  await page.getByRole("button", { name: "Dernières connexions" }).click();
  await page.getByText("iPhone · mot de passe").first().waitFor();
  await page.getByText("Mac · mot de passe").waitFor();
  await page.getByText("1 mot de passe erroné").waitFor();
  assert.deepEqual(await axe(page), []);
  await page.screenshot({ path: `${output}/historique.png`, fullPage: true });

  // 6 — a password known from leaks is refused.
  await page.getByRole("button", { name: "Retour à Sécurité" }).click();
  if (leakCheck) {
    await page.getByRole("button", { name: "Changer le mot de passe" }).click();
    await page.getByLabel("Mot de passe actuel", { exact: true }).fill(account.password);
    await page.getByLabel(/^Nouveau mot de passe/).fill("password123456");
    await page.getByLabel("Confirmer le nouveau mot de passe", { exact: true }).fill("password123456");
    await page.getByRole("button", { name: "Changer", exact: true }).click();
    await page.getByText(/Ce mot de passe circule déjà/).waitFor();
    await page.screenshot({ path: `${output}/pirate.png`, fullPage: true });
  }

  // 3 — the account is deleted, after the confirmation and the password.
  await page.getByRole("button", { name: "Retour aux réglages" }).click();
  await page.getByRole("button", { name: /QA Compte/ }).click();
  await page.getByRole("button", { name: "Supprimer mon compte" }).click();
  await page.getByText(/compte.*opérations?.*récurrences.*objectif/).waitFor();
  const remove = page.getByRole("button", { name: "Supprimer mon compte" });
  assert.equal(await remove.isDisabled(), true, "Nothing happens before the confirmation.");
  await page.getByLabel("Je comprends que mon budget et mon compte seront supprimés définitivement.").check();
  await page.getByLabel(/^Mot de passe/).fill(account.password);
  assert.deepEqual(await axe(page), []);
  await page.screenshot({ path: `${output}/supprimer.png`, fullPage: true });
  await remove.click();
  await page.waitForURL(`${origin}/compte-supprime`);
  await page.getByRole("heading", { name: "Votre compte est supprimé" }).waitFor();
  assert.deepEqual(await axe(page), []);
  assert.equal(await api(page, "/api/budget"), 401);
  assert.equal(await authApi(page, "/api/auth/sign-in/email", account), 401, "The account no longer exists.");
  console.log("PASS: privacy shade, devices, history, leaked password, account deletion");
} finally {
  await browser.close();
}

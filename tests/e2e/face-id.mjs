import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { demoBudget } from "../../lib/budget.ts";
import { chromiumOptions, waitForWallet } from "./ui-helpers.mjs";

/**
 * Face ID (passkeys), against a local server with its own database: a throwaway account signs in with its password,
 * accepts « Activer Face ID », sees the key in Réglages › Sécurité, turns on the lock, finds « Pécule est verrouillé »
 * on return and unlocks it, then signs in again with the Face ID button alone. Chrome's virtual authenticator stands
 * in for Face ID. The generated credentials stay in memory and are never printed.
 */
assert.equal(process.env.PECULE_E2E_ALLOW_ACCOUNT_CREATION, "1", "Set PECULE_E2E_ALLOW_ACCOUNT_CREATION=1 to authorize a throwaway account.");
const origin = process.env.PECULE_E2E_BASE_URL || "http://localhost:3001";
// A passkey belongs to a domain name: an IP address cannot hold one.
assert(["localhost:3001", "localhost:3000"].includes(new URL(origin).host) || new URL(origin).protocol === "https:", "Use https or localhost.");
const output = process.env.PECULE_E2E_OUTPUT || "outputs/face-id";
await mkdir(output, { recursive: true });
const iPhone =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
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
    async ({ pathname, method, body }) => {
      const r = await fetch(pathname, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      return r.status;
    },
    { pathname, method, body },
  );
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    userAgent: iPhone,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20_000);
  page.on("dialog", (d) => d.accept());
  const cdp = await context.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  const { authenticatorId } = await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });

  // A throwaway account with a budget, then signed out: the test starts from the sign-in page.
  const account = { email: `qa-faceid-${randomUUID()}@pecule.example.invalid`, password: randomBytes(24).toString("base64url") };
  await page.goto(`${origin}/sign-in`);
  assert.equal(await api(page, "/api/auth/sign-up/email", "POST", { name: "QA Face ID", ...account }), 200);
  const budget = { ...demoBudget(new Date().toISOString().slice(0, 10)), name: "QA Face ID" };
  assert.equal(await api(page, "/api/budget", "PUT", { budget, revision: 0 }), 200);
  assert.equal(await api(page, "/api/auth/sign-out", "POST", {}), 200);

  // No key on this device yet: no Face ID button, but the e-mail field accepts one from the keyboard.
  await page.goto(`${origin}/sign-in`);
  await page.getByLabel("Adresse e-mail").waitFor();
  assert.equal(await page.getByRole("button", { name: /Se connecter avec Face ID/ }).count(), 0);
  assert.equal(await page.getByLabel("Adresse e-mail").getAttribute("autocomplete"), "username webauthn");
  await page.getByLabel("Adresse e-mail").fill(account.email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Me connecter", exact: true }).click();
  await waitForWallet(page);

  // B — offered once, right after the password.
  const offer = page.getByRole("dialog", { name: "La prochaine fois, entrez avec Face ID ?" });
  await offer.waitFor();
  assert.deepEqual(await axe(page), []);
  await page.screenshot({ path: `${output}/proposer.png` });
  await offer.getByRole("button", { name: "Activer Face ID", exact: true }).click();
  await offer.waitFor({ state: "hidden" });
  await page.getByText("Face ID est activé sur cet appareil.").waitFor();
  const { credentials } = await cdp.send("WebAuthn.getCredentials", { authenticatorId });
  assert.equal(credentials.length, 1, "One key on the authenticator.");
  assert.equal(credentials[0].rpId, new URL(origin).hostname);

  // C — Réglages › Sécurité lists the key; the lock is off until switched on.
  await page.getByRole("button", { name: "Réglages", exact: true }).locator("visible=true").first().click();
  await page.getByRole("button", { name: /Sécurité/ }).click();
  await page.getByText("iPhone · Face ID").waitFor();
  const lockSwitch = page.getByRole("switch", { name: "Redemander Face ID au retour" });
  assert.equal(await lockSwitch.isChecked(), false);
  await lockSwitch.check();
  await page.getByRole("radio", { name: "Toujours" }).click();
  assert.equal(await page.getByRole("radio", { name: "Toujours" }).getAttribute("aria-checked"), "true");
  assert.deepEqual(await axe(page), []);
  await page.screenshot({ path: `${output}/securite.png`, fullPage: true });

  // D — leaving and coming back locks the app; Face ID unlocks it.
  await page.reload();
  const lock = page.getByRole("dialog", { name: "Pécule est verrouillé" });
  await lock.waitFor();
  // Everything behind the lock is out of reach for taps, keyboard and VoiceOver.
  assert.equal(await page.evaluate(() => !!document.querySelector(".app-shell")?.closest("[inert]")), true);
  assert.deepEqual(await axe(page), []);
  await page.screenshot({ path: `${output}/verrou.png` });
  await page.emulateMedia({ colorScheme: "dark" });
  assert.deepEqual(await axe(page), []);
  await page.screenshot({ path: `${output}/verrou-sombre.png` });
  await page.emulateMedia({ colorScheme: "light" });
  await lock.getByRole("button", { name: "Déverrouiller avec Face ID" }).click();
  await lock.waitFor({ state: "hidden" });
  assert.equal(await api(page, "/api/budget"), 200);

  // A — signed out, this device now shows the Face ID button, which signs in alone.
  await page.goto(`${origin}/sign-out`);
  await page.getByRole("button", { name: /déconnecter/i }).click();
  await page.waitForURL(`${origin}/`);
  // The virtual authenticator would answer the keyboard suggestion at once; a person picks it, or taps the button.
  const presence = (enabled) => cdp.send("WebAuthn.setAutomaticPresenceSimulation", { authenticatorId, enabled });
  await presence(false);
  await page.goto(`${origin}/sign-in`);
  const faceId = page.getByRole("button", { name: "Se connecter avec Face ID" });
  await faceId.waitFor();
  await page.getByText("ou avec votre mot de passe").waitFor();
  assert.deepEqual(await axe(page), []);
  await page.screenshot({ path: `${output}/connexion.png` });
  await presence(true);
  await faceId.click();
  await page.waitForURL(`${origin}/`);
  assert.equal(await api(page, "/api/budget"), 200);
  // The lock was just satisfied by signing in: no lock screen on arrival.
  await waitForWallet(page);
  assert.equal(await page.getByRole("dialog", { name: "Pécule est verrouillé" }).count(), 0);

  // Removing the only key turns the lock off and hides the button again.
  await page.getByRole("button", { name: "Réglages", exact: true }).locator("visible=true").first().click();
  await page.getByRole("button", { name: /Sécurité/ }).click();
  await page.getByRole("button", { name: "Retirer iPhone · Face ID" }).click();
  await page.getByText("Clé retirée.").waitFor();
  await page.getByRole("button", { name: "Activer Face ID sur cet appareil" }).waitFor();
  assert.equal(await page.getByRole("switch", { name: "Redemander Face ID au retour" }).isDisabled(), true);
  await page.goto(`${origin}/sign-in`);
  await page.getByLabel("Adresse e-mail").waitFor();
  assert.equal(await page.getByRole("button", { name: /Se connecter avec Face ID/ }).count(), 0);
  console.log("PASS: Face ID offer, settings, lock, sign-in and removal");
  await context.close();
} finally {
  await browser.close();
}

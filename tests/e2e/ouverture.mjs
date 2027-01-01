import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { demoBudget, todayISO } from "../../lib/budget.ts";
import { chromiumOptions, waitForWallet } from "./ui-helpers.mjs";

/**
 * « Ouvrir sans attendre » (maquettes https://claude.ai/artifact/75uVVKg3Gpat2iHkBGATrc), against a local server with
 * its own database and a throwaway account: the last figures show while the server is still answering, then the fresh
 * ones replace them; an operation added meanwhile never erases what another device wrote; Face ID comes first;
 * turning the setting off, or signing out, leaves nothing on the device.
 */
assert.equal(process.env.PECULE_E2E_ALLOW_ACCOUNT_CREATION, "1", "Set PECULE_E2E_ALLOW_ACCOUNT_CREATION=1 to authorize a throwaway account.");
const origin = process.env.PECULE_E2E_BASE_URL || "http://localhost:3001";
assert(["localhost", "127.0.0.1"].includes(new URL(origin).hostname), "Local server only.");
const output = process.env.PECULE_E2E_OUTPUT || "outputs/ouverture";
await mkdir(output, { recursive: true });
const browser = await chromium.launch(chromiumOptions);
const api = (page, pathname, method = "GET", body) =>
  page.evaluate(
    async ({ pathname, method, body }) => {
      const r = await fetch(pathname, {
        method,
        headers: body ? { "Content-Type": "application/json", "X-Pecule-Import-Metadata": "1" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      return { status: r.status, data: await r.json().catch(() => null) };
    },
    { pathname, method, body },
  );
/** What this device keeps to open with. */
const kept = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const r = indexedDB.open("pecule-offline-v1", 1);
        r.onerror = reject;
        r.onsuccess = () => {
          const db = r.result,
            g = db.transaction("config").objectStore("config").get("snapshot");
          g.onsuccess = () => {
            db.close();
            resolve(g.result ? { revision: g.result.revision, label: g.result.budget.transactions.at(-1).label } : null);
          };
        };
      }),
  );
const until = async (read, ok, message) => {
  for (let i = 0; i < 50; i++) {
    if (ok(await read())) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.fail(message);
};
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: "fr-FR",
    reducedMotion: "reduce",
  });
  await context.addInitScript(() => localStorage.setItem("pecule-theme", "light"));
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  const account = { email: `qa-ouverture-${randomUUID()}@pecule.example.invalid`, password: randomBytes(24).toString("base64url") };
  await page.goto(`${origin}/sign-in`);
  assert.equal((await api(page, "/api/auth/sign-up/email", "POST", { name: "QA Ouverture", ...account })).status, 200);
  const budget = { ...demoBudget(todayISO()), name: "QA Ouverture" };
  assert.equal((await api(page, "/api/budget", "PUT", { budget, revision: 0 })).status, 200);
  await page.goto(origin);
  await waitForWallet(page);
  await until(() => kept(page), Boolean, "the figures are kept after the first opening");
  const shown = () => page.locator(".home-tile-accounts b").innerText();
  const first = await shown();

  // Another device adds 100 €: this one opens with its last figures, says so, then follows.
  const current = (await api(page, "/api/budget")).data;
  const op = (label, amount) => ({ id: randomUUID(), label, amount, date: todayISO(), accountId: "demo-c", category: "Autres", note: "" });
  const other = { ...current.budget, transactions: [...current.budget.transactions, op("Autre appareil", 10000)] };
  assert.equal((await api(page, "/api/budget", "PUT", { budget: other, revision: current.revision })).status, 200);
  let release;
  const slow = () => {
    const gate = new Promise((resolve) => (release = resolve));
    return page.route("**/api/budget", async (route) => {
      if (route.request().method() === "GET") await gate;
      await route.continue();
    });
  };
  await slow();
  await page.goto(origin);
  await waitForWallet(page);
  assert.equal(await shown(), first, "the last figures, before any answer");
  const pill = page.locator(".figures-pill");
  await pill.getByText(/^Chiffres de \d+ h \d\d, mise à jour…$/).waitFor();
  await page.screenshot({ path: `${output}/1-tout-de-suite.png` });
  release();
  await pill.getByText("À jour", { exact: true }).waitFor();
  await page.screenshot({ path: `${output}/2-a-jour.png` });
  assert.notEqual(await shown(), first, "then the fresh ones");
  await page.unroute("**/api/budget");
  await pill.getByText("À jour", { exact: true }).waitFor({ state: "detached" });

  // Adding an operation on the last figures: nothing written elsewhere is lost.
  await until(() => kept(page), (k) => k?.label === "Autre appareil", "the fresh figures are kept in turn");
  const second = (await api(page, "/api/budget")).data;
  const again = { ...second.budget, transactions: [...second.budget.transactions, op("Encore ailleurs", -700)] };
  assert.equal((await api(page, "/api/budget", "PUT", { budget: again, revision: second.revision })).status, 200);
  await slow();
  await page.goto(origin);
  await waitForWallet(page);
  await page.locator(".mobile-add").click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("input[name=amount]").fill("9,90");
  await dialog.locator("input[name=label]").fill("Ajout rapide");
  const write = page.waitForResponse((r) => r.url().endsWith("/api/budget") && r.request().method() === "PUT");
  await dialog.getByRole("button", { name: "Enregistrer l’opération", exact: true }).click();
  assert.equal((await write).status(), 409, "the server arbitrates");
  release();
  await page.locator(".conflict-panel button.primary").click();
  await dialog.waitFor({ state: "hidden" });
  await page.unroute("**/api/budget");
  const labels = (await api(page, "/api/budget")).data.budget.transactions.map((t) => t.label);
  for (const label of ["Autre appareil", "Encore ailleurs", "Ajout rapide"]) assert(labels.includes(label), label);

  // A sheet opened before the answer sets it aside: it is asked again on closing.
  await until(() => kept(page), (k) => k && k.revision > second.revision, "kept after the save");
  await slow();
  await page.goto(origin);
  await waitForWallet(page);
  await page.locator(".mobile-add").click();
  await dialog.waitFor();
  release();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await pill.getByText(/mise à jour…/).waitFor({ state: "detached" });
  await page.unroute("**/api/budget");

  // The « Ajouter » shortcut (app icon, widget) opens on the person's own budget, with or without last figures.
  for (const last of ["1", "0"]) {
    await page.evaluate((value) => localStorage.setItem("pecule-open-last", value), last);
    await page.goto(`${origin}/?raccourci=depense`);
    await dialog.locator("input[name=amount]").waitFor();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await pill.getByText(/mise à jour…/).waitFor({ state: "detached" });
    assert.equal(await page.getByText("Créer mon budget").count(), 0, `own budget, last figures ${last}`);
  }
  await page.evaluate(() => localStorage.removeItem("pecule-open-last"));

  // Face ID asked for on return: nothing shows before it, not even for an instant.
  await page.evaluate(() => {
    localStorage.setItem("pecule-passkey-device", "1");
    localStorage.setItem("pecule-lock", JSON.stringify({ on: true, minutes: 0 }));
  });
  await context.addInitScript(() => {
    window.seen = [];
    const watch = () => {
      if (document.querySelector(".home-hero-amount")) window.seen.push(!!document.querySelector(".app-lock"));
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  });
  await page.goto(origin);
  await page.getByRole("dialog", { name: "Pécule est verrouillé" }).waitFor();
  const seen = await page.evaluate(() => window.seen);
  assert(seen.length && seen.every(Boolean), "the figures were on screen without the lock");
  await page.evaluate(() => localStorage.removeItem("pecule-lock"));
  await page.goto(origin);
  await waitForWallet(page);

  // Réglages › Ouverture: off means nothing kept.
  await page.getByRole("button", { name: "Réglages", exact: true }).first().click();
  await page.getByRole("button", { name: "Ouverture", exact: true }).click();
  const choice = page.getByRole("switch", { name: "Ouvrir avec mes derniers chiffres" });
  assert.equal(await choice.isChecked(), true);
  await page.screenshot({ path: `${output}/3-reglage.png` });
  await choice.uncheck();
  await until(() => kept(page), (k) => k === null, "erased when turned off");
  await page.goto(origin);
  await waitForWallet(page);
  await page.waitForTimeout(500);
  assert.equal(await kept(page), null, "and not kept again");
  await page.evaluate(() => localStorage.removeItem("pecule-open-last"));
  await page.goto(origin);
  await until(() => kept(page), Boolean, "kept again once turned back on");

  // Signing out erases it.
  await page.goto(`${origin}/sign-out`);
  await page.getByRole("button", { name: /déconnecter/i }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/sign-out"));
  assert.equal(await kept(page), null, "erased on sign-out");
  assert.deepEqual(errors, []);
  console.log("ouverture: ok");
} finally {
  await browser.close();
}

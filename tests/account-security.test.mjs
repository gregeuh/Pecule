import test from "node:test";
import assert from "node:assert/strict";

import {
  cityFromHeader,
  deviceLabel,
  failureGroups,
  newDeviceEmailText,
  signInMethod,
  whenLabel,
} from "../lib/devices.ts";

const iPhone =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/18.5 Mobile/15E148 Safari/604.1";
const macChrome = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0 Safari/537.36";
const windowsEdge = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36 Edg/131.0";

test("devices are named as people say them", () => {
  assert.equal(deviceLabel(iPhone), "iPhone · Safari");
  assert.equal(deviceLabel(macChrome), "Mac · Chrome");
  assert.equal(deviceLabel(windowsEdge), "PC Windows · Edge");
  assert.equal(deviceLabel(null), "Appareil inconnu");
});

test("the way in comes from the auth endpoint", () => {
  assert.equal(signInMethod("/sign-in/email"), "password");
  assert.equal(signInMethod("/passkey/verify-authentication"), "faceid");
  assert.equal(signInMethod("/callback/google"), "google");
  assert.equal(signInMethod("/sign-up/email"), "signup");
});

test("the city header is decoded and never breaks", () => {
  assert.equal(cityFromHeader("S%C3%A3o%20Paulo"), "São Paulo");
  assert.equal(cityFromHeader("%E0%A4%A"), "");
  assert.equal(cityFromHeader(null), "");
});

test("dates read like a person would say them", () => {
  const now = new Date("2026-12-07T10:00:00Z");
  assert.equal(whenLabel("2026-12-07T08:12:00Z", now), "Aujourd’hui, 9 h 12");
  assert.equal(whenLabel("2026-12-06T20:40:00Z", now), "Hier, 21 h 40");
  assert.equal(whenLabel("2026-12-04T20:40:00Z", now), "Vendredi 4 déc., 21 h 40");
  assert.equal(whenLabel("2026-12-04T20:40:00Z", now, true), "il y a 3 jours");
});

test("refused attempts are counted per day and device", () => {
  const rows = [
    { at: "2026-11-30T02:14:00Z", ok: false, method: "password", device: "PC Windows · Chrome", city: "Bucarest" },
    { at: "2026-11-30T02:15:00Z", ok: false, method: "password", device: "PC Windows · Chrome", city: "Bucarest" },
    { at: "2026-11-30T02:16:00Z", ok: false, method: "password", device: "PC Windows · Chrome", city: "Bucarest" },
    { at: "2026-12-05T08:00:00Z", ok: false, method: "password", device: "iPhone · Safari", city: "" },
    { at: "2026-12-05T08:01:00Z", ok: true, method: "password", device: "iPhone · Safari", city: "" },
  ];
  const groups = failureGroups(rows);
  assert.deepEqual(
    groups.map((g) => [g.device, g.count]),
    [
      ["iPhone · Safari", 1],
      ["PC Windows · Chrome", 3],
    ],
  );
  assert.equal(groups[1].at, "2026-11-30T02:14:00Z", "The first attempt of the day.");
});

test("the new device e-mail has no link and no amount", () => {
  const text = newDeviceEmailText(
    { ok: true, method: "password", device: "PC Windows · Chrome", city: "Bucarest" },
    new Date("2026-11-30T02:14:00Z"),
  );
  assert.match(text, /Appareil : PC Windows · Chrome/);
  assert.match(text, /Lieu approximatif : Bucarest/);
  assert.match(text, /Par : mot de passe/);
  assert.doesNotMatch(text, /https?:|www\.|€/);
});

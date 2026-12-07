import test from "node:test";
import assert from "node:assert/strict";
import { activationError, biometryName, deviceName, lockDue, parseLock, signInError } from "../lib/face-id.ts";

const iPhone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1";
const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.5 Safari/605.1.15";

test("names follow the device", () => {
  assert.equal(biometryName(iPhone), "Face ID");
  assert.equal(deviceName(iPhone), "iPhone · Face ID");
  assert.equal(biometryName(mac), "Touch ID");
  assert.equal(deviceName(mac), "Mac · Touch ID");
  assert.equal(deviceName("Mozilla/5.0 (X11; Linux x86_64)"), "Cet appareil");
});

test("the lock is off by default and ignores unknown delays", () => {
  assert.deepEqual(parseLock(null), { on: false, minutes: 15 });
  assert.deepEqual(parseLock("not json"), { on: false, minutes: 15 });
  assert.deepEqual(parseLock('{"on":true,"minutes":7}'), { on: true, minutes: 15 });
  assert.deepEqual(parseLock('{"on":true,"minutes":0}'), { on: true, minutes: 0 });
});

test("the lock waits for the chosen delay", () => {
  const left = Date.UTC(2026, 11, 7, 9, 0);
  const lock = { on: true, minutes: 15 };
  assert.equal(lockDue(lock, left, left + 14 * 60_000), false);
  assert.equal(lockDue(lock, left, left + 15 * 60_000), true);
  assert.equal(lockDue({ on: false, minutes: 15 }, left, left + 3600_000), false);
  assert.equal(lockDue(lock, null, left), false, "Never left: nothing to lock.");
  assert.equal(lockDue({ on: true, minutes: 0 }, left, left), true, "« Toujours » locks on every return.");
});

test("a cancelled Face ID says nothing; other failures explain what to do", () => {
  assert.equal(activationError({ code: "ERROR_CEREMONY_ABORTED", status: 400 }), "");
  assert.equal(signInError({ code: "AUTH_CANCELLED", status: 400 }), "");
  assert.match(activationError({ code: "SESSION_NOT_FRESH", status: 403 }), /reconnectez-vous/);
  assert.match(activationError({ code: "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED" }), /déjà enregistré/);
  assert.match(signInError({ status: 401 }), /mot de passe/);
  assert.match(signInError({ status: 429 }), /Patientez/);
});

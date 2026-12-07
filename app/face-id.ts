"use client";
import { authClient } from "../lib/auth-client";
import { activationError, deviceName, parseLock, type LockSetting } from "../lib/face-id";

export {
  activationError,
  biometryName,
  deviceName,
  LOCK_DELAYS,
  lockDue,
  signInError,
  type LockSetting,
} from "../lib/face-id";

/** Set on this device once Face ID works here: the sign-in page then shows its button. */
const DEVICE_KEY = "pecule-passkey-device";
/** The « Activer Face ID ? » sheet is offered once per device. */
const OFFERED_KEY = "pecule-faceid-offered";
/** Set for this tab right after a password sign-in, so the sheet can follow. */
const JUST_SIGNED_IN_KEY = "pecule-faceid-offer";
const LOCK_KEY = "pecule-lock";
const HIDDEN_AT_KEY = "pecule-hidden-at";

function read(storage: () => Storage, key: string) {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}
function write(storage: () => Storage, key: string, value: string | null) {
  try {
    if (value === null) storage().removeItem(key);
    else storage().setItem(key, value);
  } catch {}
}
const local = () => window.localStorage;
const session = () => window.sessionStorage;

export const faceIdOnDevice = () => read(local, DEVICE_KEY) === "1";
export const rememberFaceIdOnDevice = (on: boolean) => write(local, DEVICE_KEY, on ? "1" : null);
/** After the account is deleted: nothing of it stays on this device. */
export function forgetFaceIdOnDevice() {
  for (const key of [DEVICE_KEY, OFFERED_KEY, LOCK_KEY, HIDDEN_AT_KEY]) write(local, key, null);
}
export const markPasswordSignIn = () => write(session, JUST_SIGNED_IN_KEY, "1");
export function takePasswordSignIn() {
  const value = read(session, JUST_SIGNED_IN_KEY) === "1";
  write(session, JUST_SIGNED_IN_KEY, null);
  return value;
}
export const faceIdOffered = () => read(local, OFFERED_KEY) === "1";
export const markFaceIdOffered = () => write(local, OFFERED_KEY, "1");

export async function platformBiometricsAvailable() {
  try {
    return (
      typeof PublicKeyCredential !== "undefined" &&
      (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
    );
  } catch {
    return false;
  }
}

export async function conditionalSignInAvailable() {
  try {
    return (
      typeof PublicKeyCredential !== "undefined" &&
      typeof PublicKeyCredential.isConditionalMediationAvailable === "function" &&
      (await PublicKeyCredential.isConditionalMediationAvailable())
    );
  } catch {
    return false;
  }
}

/** Creates a key for this device and names it after the device. */
export async function enableFaceId() {
  const result = await authClient.passkey.addPasskey({ authenticatorAttachment: "platform" });
  if (result.error) return activationError(result.error);
  const id = (result.data as { id?: string } | null)?.id;
  if (id) await authClient.passkey.updatePasskey({ id, name: deviceName() }).catch(() => undefined);
  rememberFaceIdOnDevice(true);
  markFaceIdOffered();
  return "";
}

export const readLock = (): LockSetting => parseLock(read(local, LOCK_KEY));
export const writeLock = (lock: LockSetting) => write(local, LOCK_KEY, JSON.stringify(lock));

export const rememberHidden = (now = Date.now()) => write(local, HIDDEN_AT_KEY, String(now));
export const forgetHidden = () => write(local, HIDDEN_AT_KEY, null);
export function hiddenAt() {
  const value = Number(read(local, HIDDEN_AT_KEY));
  return Number.isFinite(value) && value > 0 ? value : null;
}

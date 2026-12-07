/** Face ID (passkeys): the wording and rules that do not need a browser. */

/** What the device calls its biometrics, for buttons and titles. */
export function biometryName(ua = typeof navigator === "undefined" ? "" : navigator.userAgent) {
  if (/iPhone|iPad|iPod/.test(ua)) return "Face ID";
  if (/Macintosh/.test(ua)) return "Touch ID";
  if (/Windows/.test(ua)) return "Windows Hello";
  if (/Android/.test(ua)) return "l’empreinte";
  return "Face ID";
}

/** A readable name for a new key, e.g. « iPhone · Face ID ». */
export function deviceName(ua = typeof navigator === "undefined" ? "" : navigator.userAgent) {
  if (/iPhone|iPod/.test(ua)) return "iPhone · Face ID";
  if (/iPad/.test(ua)) return "iPad · Face ID";
  if (/Macintosh/.test(ua)) return "Mac · Touch ID";
  if (/Windows/.test(ua)) return "PC · Windows Hello";
  if (/Android/.test(ua)) return "Android · empreinte";
  return "Cet appareil";
}

type AuthError = { code?: string; status?: number; message?: string } | null | undefined;

const cancelled = (error: AuthError) =>
  !!error?.code && /CANCELLED|ABORTED|NotAllowed|ERROR_CEREMONY_ABORTED/i.test(error.code);

/** French wording for a failed activation; empty when the person simply cancelled. */
export function activationError(error: AuthError) {
  if (!error) return "";
  if (error.code === "SESSION_NOT_FRESH")
    return "Par sécurité, reconnectez-vous avec votre mot de passe, puis activez Face ID.";
  if (error.code === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED")
    return "Cet appareil est déjà enregistré pour votre compte.";
  if (cancelled(error)) return "";
  if (error.status === 429) return "Trop de tentatives. Patientez une minute avant de réessayer.";
  return "Face ID n’a pas pu être activé. Réessayez dans un instant.";
}

/** French wording for a failed sign-in or unlock; empty when the person simply cancelled. */
export function signInError(error: AuthError) {
  if (!error || cancelled(error)) return "";
  if (error.status === 429) return "Trop de tentatives. Patientez une minute avant de réessayer.";
  return "Cette clé n’est plus reconnue. Connectez-vous avec votre mot de passe.";
}

export type LockSetting = { on: boolean; minutes: number };
export const LOCK_DELAYS = [
  { minutes: 0, label: "Toujours" },
  { minutes: 5, label: "5 min" },
  { minutes: 15, label: "15 min" },
  { minutes: 60, label: "1 h" },
] as const;

/** The saved lock setting; anything unreadable means « off, 15 minutes ». */
export function parseLock(raw: string | null): LockSetting {
  try {
    const value = JSON.parse(raw ?? "null") as Partial<LockSetting> | null;
    const minutes = LOCK_DELAYS.find((d) => d.minutes === value?.minutes)?.minutes ?? 15;
    return { on: value?.on === true, minutes };
  } catch {
    return { on: false, minutes: 15 };
  }
}

/** True when the app was away longer than the chosen delay. */
export function lockDue(lock: LockSetting, since: number | null, now = Date.now()) {
  if (!lock.on || since === null) return false;
  return now - since >= lock.minutes * 60_000;
}

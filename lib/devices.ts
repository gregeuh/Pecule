/** Readable names for a browser, from its user agent: « iPhone · Safari », « Mac · Chrome ». */

export function platformName(ua: string) {
  if (/iPhone|iPod/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) return "Android";
  if (/Macintosh|Mac OS X/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "PC Windows";
  if (/CrOS/.test(ua)) return "Chromebook";
  if (/Linux/.test(ua)) return "Linux";
  return "Appareil inconnu";
}

export function browserName(ua: string) {
  if (/Edg\//.test(ua)) return "Edge";
  if (/Firefox\/|FxiOS/.test(ua)) return "Firefox";
  if (/OPR\//.test(ua)) return "Opera";
  if (/Chrome\/|CriOS/.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  return "navigateur";
}

/** The device as people say it. Two sign-ins with the same label count as the same device. */
export const deviceLabel = (ua: string | null | undefined) =>
  ua ? `${platformName(ua)} · ${browserName(ua)}` : "Appareil inconnu";

/** How a sign-in was made, from the auth endpoint that made it. */
export function signInMethod(path: string) {
  if (path.startsWith("/passkey/")) return "faceid";
  if (path.startsWith("/callback/") || path.startsWith("/sign-in/social")) return "google";
  if (path === "/sign-up/email") return "signup";
  return "password";
}

export const methodLabel: Record<string, string> = {
  faceid: "Face ID",
  google: "Google",
  signup: "création du compte",
  password: "mot de passe",
};

/** The city a hosting header gives, decoded; empty when unknown. */
export function cityFromHeader(value: string | null | undefined) {
  if (!value) return "";
  try {
    return decodeURIComponent(value).slice(0, 80);
  } catch {
    return "";
  }
}

/** Shown when a new password appears in known leaks (sign-up, reset, change). */
export const LEAKED_PASSWORD =
  "Ce mot de passe circule déjà : il figure dans des fuites connues d’autres sites, et les pirates l’essaient en premier. Choisissez-en un autre.";
export const isLeakedPassword = (error: { code?: string } | null | undefined) => error?.code === "PASSWORD_COMPROMISED";

export type SignInRow = { at: string; ok: boolean; method: string; device: string; city: string };

const paris = "Europe/Paris";
const dayKey = (d: Date) => d.toLocaleDateString("fr-CA", { timeZone: paris });

/** « Aujourd’hui, 9 h 12 », « Hier, 21 h 40 », « jeudi 4 déc., 21 h 40 »; `relative` gives « il y a 3 jours ». */
export function whenLabel(value: string | Date, now = new Date(), relative = false) {
  const date = new Date(value);
  const days = Math.round((Date.parse(dayKey(now)) - Date.parse(dayKey(date))) / 86_400_000);
  const time = date
    .toLocaleTimeString("fr-FR", { hour: "numeric", minute: "2-digit", timeZone: paris })
    .replace(":", " h ");
  if (relative) {
    if (days <= 0) return "aujourd’hui";
    if (days === 1) return "hier";
    if (days < 30) return `il y a ${days} jours`;
    return `le ${date.toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: paris })}`;
  }
  if (days <= 0) return `Aujourd’hui, ${time}`;
  if (days === 1) return `Hier, ${time}`;
  const day = date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short", timeZone: paris });
  return `${day.charAt(0).toUpperCase()}${day.slice(1)}, ${time}`;
}

/** Refused attempts, counted per day and device, newest first: « 3 mots de passe erronés ». */
export function failureGroups(rows: SignInRow[]) {
  const groups = new Map<string, { at: string; device: string; city: string; count: number }>();
  for (const row of rows) {
    if (row.ok) continue;
    const key = `${dayKey(new Date(row.at))}|${row.device}`;
    const group = groups.get(key);
    if (group) {
      group.count++;
      if (row.at < group.at) group.at = row.at;
    } else groups.set(key, { at: row.at, device: row.device, city: row.city, count: 1 });
  }
  return [...groups.values()].sort((a, b) => b.at.localeCompare(a.at));
}

export type SignIn = { ok: boolean; method: string; device: string; city: string };

const when = (date: Date) =>
  date.toLocaleString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Paris",
  });

/** Plain text on purpose: no link and no amount, so a fake copy asking for a click stands out. */
export function newDeviceEmailText(entry: SignIn, at = new Date()) {
  return [
    "Bonjour,",
    "",
    "Votre compte Pécule vient de s’ouvrir sur un appareil qu’il ne connaissait pas :",
    "",
    `Appareil : ${entry.device}`,
    ...(entry.city ? [`Lieu approximatif : ${entry.city}`] : []),
    `Quand : ${when(at)}`,
    `Par : ${methodLabel[entry.method] ?? entry.method}`,
    "",
    "C’était vous ? Rien à faire.",
    "",
    "Pas vous ? Ouvrez Pécule comme d’habitude, depuis votre écran d’accueil, puis Réglages › Sécurité : « Déconnecter tous les autres appareils » et « Changer le mot de passe ».",
    "",
    "Cet e-mail ne contient aucun lien ni aucun montant, exprès : un message qui vous demande de cliquer pour vous connecter ne vient pas de Pécule.",
    "",
    "Vous recevez ce message à chaque connexion depuis un nouvel appareil. Réglable dans Réglages › Sécurité.",
  ].join("\n");
}

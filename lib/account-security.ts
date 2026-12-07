import { getPool, tablePrefix } from "./postgres";
import { newDeviceEmailText, type SignIn } from "./devices";

/** Sign-in history: 90 days per person, no IP address kept, only the city the host reports. */
export const signInsTable = `${tablePrefix}sign_ins`;
export const HISTORY_DAYS = 90;

export function signInsSchema() {
  return [
    `CREATE TABLE IF NOT EXISTS ${signInsTable} (
      id bigserial PRIMARY KEY, user_id text NOT NULL, at timestamptz NOT NULL DEFAULT now(),
      ok boolean NOT NULL, method text NOT NULL, device text NOT NULL, city text NOT NULL DEFAULT ''
    )`,
    `CREATE INDEX IF NOT EXISTS ${signInsTable}_user ON ${signInsTable}(user_id, at DESC)`,
  ];
}

export type { SignIn };

/**
 * Records one attempt and says whether a successful one comes from a device never seen before
 * (only when the person has signed in before: the first sign-in is no news).
 */
export async function recordSignIn(userId: string, entry: SignIn) {
  const pool = getPool();
  let newDevice = false;
  if (entry.ok && entry.method !== "signup") {
    const { rows } = await pool.query(
      `SELECT count(*)::int AS total, count(*) FILTER (WHERE device = $2)::int AS same
       FROM ${signInsTable} WHERE user_id = $1 AND ok`,
      [userId, entry.device],
    );
    newDevice = rows[0].total > 0 && rows[0].same === 0;
  }
  await pool.query(`INSERT INTO ${signInsTable} (user_id, ok, method, device, city) VALUES ($1, $2, $3, $4, $5)`, [
    userId,
    entry.ok,
    entry.method,
    entry.device,
    entry.city,
  ]);
  await pool.query(`DELETE FROM ${signInsTable} WHERE user_id = $1 AND at < now() - interval '${HISTORY_DAYS} days'`, [
    userId,
  ]);
  return newDevice;
}

export async function listSignIns(userId: string) {
  const { rows } = await getPool().query(
    `SELECT at, ok, method, device, city FROM ${signInsTable}
     WHERE user_id = $1 AND at >= now() - interval '${HISTORY_DAYS} days' ORDER BY at DESC LIMIT 200`,
    [userId],
  );
  return rows as (SignIn & { at: Date })[];
}

/** Everything Pécule keeps for a person outside Better Auth's own tables. */
export async function deletePersonalData(userId: string) {
  const pool = getPool();
  for (const table of ["budgets", "budget_versions", "sign_ins", "passkey", "reminder_devices"]) {
    const column = table === "passkey" ? `"userId"` : "user_id";
    await pool
      .query(`DELETE FROM ${tablePrefix}${table} WHERE ${column} = $1`, [userId])
      .catch((error: { code?: string }) => {
        // A table that was never created (no reminders yet) holds nothing to delete.
        if (error?.code !== "42P01") throw error;
      });
  }
}

export function newDeviceEmailEnabled() {
  return !!(process.env.RESEND_API_KEY && process.env.AUTH_EMAIL_FROM);
}

async function sendEmail(email: string, subject: string, text: string) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.AUTH_EMAIL_FROM, to: [email], subject, text }),
    signal: AbortSignal.timeout(10_000),
  });
  // Never log the response: it can contain recipient or provider credentials.
  if (!response.ok) throw new Error("Security email delivery failed");
}

/** The last message to a deleted account; the address is then forgotten. */
export async function sendAccountDeletedEmail(email: string) {
  if (!newDeviceEmailEnabled()) return;
  await sendEmail(
    email,
    "Votre compte Pécule est supprimé",
    "Bonjour,\n\nVotre compte Pécule et tout votre budget ont été supprimés, comme vous l’avez demandé. Pécule n’en garde aucune copie.",
  );
}

export async function sendNewDeviceEmail(email: string, entry: SignIn) {
  if (!newDeviceEmailEnabled()) return;
  await sendEmail(email, "Nouvelle connexion à votre compte Pécule", newDeviceEmailText(entry));
}

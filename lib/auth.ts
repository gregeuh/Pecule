import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { passkey } from "@better-auth/passkey";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { isPasswordCompromised } from "better-auth/plugins";
import {
  deletePersonalData,
  recordSignIn,
  sendAccountDeletedEmail,
  sendNewDeviceEmail,
  signInsSchema,
} from "./account-security";
import { cityFromHeader, deviceLabel, signInMethod } from "./devices";
import { getMigrations } from "better-auth/db/migration";
import { getPool, tablePrefix } from "./postgres";
import { budgetVersionsSchema } from "./budget-storage";

import { passwordResetEnabled, sendPasswordResetEmail } from "./reset-email";

let instance: ReturnType<typeof createAuth> | undefined;
export function getAuth() {
  return (instance ??= createAuth());
}
function createAuth() {
  return betterAuth({
    database: getPool(),
    baseURL: process.env.VERCEL_ENV === "preview" ? undefined : process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 1800,
      revokeSessionsOnPasswordReset: true,
      ...(passwordResetEnabled()
        ? {
            sendResetPassword: async ({ user, url }: { user: { email: string }; url: string }) => {
              try {
                await sendPasswordResetEmail(user.email, url);
              } catch {
                console.error("Password reset email could not be delivered");
              }
            },
          }
        : {}),
    },
    socialProviders:
      process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
        ? {
            google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET },
          }
        : {},
    user: {
      modelName: `${tablePrefix}user`,
      additionalFields: {
        // « Nouvelle connexion » e-mails; on unless the person turns them off in Réglages › Sécurité.
        securityEmails: { type: "boolean", required: false, defaultValue: true, input: true },
      },
      deleteUser: {
        enabled: true,
        beforeDelete: async (user) => {
          await deletePersonalData(user.id);
        },
        afterDelete: async (user) => {
          await sendAccountDeletedEmail(user.email).catch(() => console.error("Deletion email could not be delivered"));
        },
      },
    },
    session: { modelName: `${tablePrefix}session` },
    account: { modelName: `${tablePrefix}account` },
    verification: { modelName: `${tablePrefix}verification` },
    rateLimit: { enabled: true, storage: "database", modelName: `${tablePrefix}rate_limit` },
    advanced: { cookiePrefix: tablePrefix },
    hooks: { before: rejectLeakedPassword, after: rememberSignIn },
    plugins: [
      passkey({
        rpName: "Pécule",
        ...previewRelyingParty(),
        authenticatorSelection: { residentKey: "required", userVerification: "required" },
        schema: { passkey: { modelName: `${tablePrefix}passkey` } },
      }),
      nextCookies(),
    ],
  });
}
const passwordPaths: Record<string, "password" | "newPassword"> = {
  "/sign-up/email": "password",
  "/change-password": "newPassword",
  "/reset-password": "newPassword",
};
/**
 * Refuses a new password that appears in known leaks. Only the first five characters of its SHA-1
 * reach the checking service. If the service cannot be reached, the password is accepted: an outage
 * must not lock anyone out.
 */
const rejectLeakedPassword = createAuthMiddleware(async (ctx) => {
  const field = passwordPaths[ctx.path];
  const password = field ? (ctx.body as Record<string, unknown> | undefined)?.[field] : undefined;
  if (typeof password !== "string" || process.env.PECULE_PASSWORD_LEAK_CHECK === "off") return;
  let leaked = false;
  try {
    leaked = await isPasswordCompromised(password);
  } catch {
    console.error("Password leak check unavailable");
  }
  if (leaked)
    throw APIError.from("BAD_REQUEST", {
      code: "PASSWORD_COMPROMISED",
      message: "This password appears in known data leaks.",
    });
});

const signInPaths = ["/sign-in/email", "/sign-up/email", "/passkey/verify-authentication", "/callback/:id"];
/** Keeps the sign-in history and sends « Nouvelle connexion » for a device never seen before. */
const rememberSignIn = createAuthMiddleware(async (ctx) => {
  if (!signInPaths.includes(ctx.path) && !ctx.path.startsWith("/callback/")) return;
  const headers = ctx.request?.headers ?? ctx.headers;
  const entry = {
    method: signInMethod(ctx.path),
    device: deviceLabel(headers?.get("user-agent")),
    city: cityFromHeader(headers?.get("x-vercel-ip-city")),
  };
  try {
    const created = ctx.context.newSession;
    if (created) {
      const isNew = await recordSignIn(created.user.id, { ...entry, ok: true });
      const wantsEmails = (created.user as { securityEmails?: boolean | null }).securityEmails !== false;
      if (isNew && wantsEmails) await sendNewDeviceEmail(created.user.email, { ...entry, ok: true });
      return;
    }
    const email = (ctx.body as { email?: unknown } | undefined)?.email;
    if (ctx.path === "/sign-in/email" && typeof email === "string") {
      const found = await ctx.context.internalAdapter.findUserByEmail(email.toLowerCase());
      if (found) await recordSignIn(found.user.id, { ...entry, ok: false });
    }
  } catch {
    // The history never blocks a sign-in.
    console.error("Sign-in history could not be recorded");
  }
});

/** Previews have no fixed base URL: Face ID keys belong to the branch address. */
function previewRelyingParty() {
  const host = process.env.VERCEL_ENV === "preview" ? process.env.VERCEL_BRANCH_URL : undefined;
  return host ? { rpID: host, origin: `https://${host}` } : {};
}
let ready: Promise<void> | undefined;
export function ensureDatabase() {
  return (ready ??= initialize().catch((error) => {
    ready = undefined;
    throw error;
  }));
}
async function initialize() {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`${tablePrefix}initialize`]);
    const { runMigrations } = await getMigrations(getAuth().options);
    await runMigrations();
    await client.query(`CREATE TABLE IF NOT EXISTS ${tablePrefix}budgets (
      user_id text PRIMARY KEY, payload text NOT NULL,
      revision integer NOT NULL, updated_at text NOT NULL
    )`);
    await client.query(`ALTER TABLE ${tablePrefix}budgets ADD COLUMN IF NOT EXISTS last_operation_at timestamptz`);
    await client.query(budgetVersionsSchema(`${tablePrefix}budget_versions`));
    for (const statement of signInsSchema()) await client.query(statement);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

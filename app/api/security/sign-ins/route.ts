import { getSessionUser } from "../../../session-user";
import { listSignIns } from "../../../../lib/account-security";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };

/** Réglages › Sécurité › Dernières connexions: the signed-in person's own 90 days. */
export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return Response.json({ error: "Connectez-vous pour voir vos connexions." }, { status: 401, headers });
    const rows = await listSignIns(user.userId);
    return Response.json(
      {
        signIns: rows.map((r) => ({
          at: new Date(r.at).toISOString(),
          ok: r.ok,
          method: r.method,
          device: r.device,
          city: r.city,
        })),
      },
      { headers },
    );
  } catch {
    return Response.json({ error: "L’historique est temporairement indisponible." }, { status: 503, headers });
  }
}

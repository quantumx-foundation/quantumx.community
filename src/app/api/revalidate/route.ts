import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";

/**
 * Called by the admin portal after a change to events, news, speakers or
 * chapters: every page is rebuilt from the database on its next visit.
 * Needs REVALIDATE_SECRET, the same value on both sites.
 */
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET ?? "";
  const given = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  const ok = secret.length >= 16 && given.length === secret.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret));
  if (!ok) return Response.json({ ok: false }, { status: 401 });
  revalidatePath("/", "layout");
  // The feeds the other QuantumX sites read sit outside the layout.
  revalidatePath("/api/events");
  revalidatePath("/api/speakers");
  return Response.json({ ok: true });
}

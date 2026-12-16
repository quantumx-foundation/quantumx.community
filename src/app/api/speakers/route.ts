import { SITE_URL } from "@/lib/site";
import { getSpeakers } from "@/server/content";

/**
 * The speaker wall, in the admin portal's order, for the other QuantumX sites
 * to list. Photos are full URLs. Rebuilt with the rest of the site when the
 * admin saves a change (see /api/revalidate).
 */
export const revalidate = 3600;

export async function GET() {
  const speakers = (await getSpeakers()).map((s) => ({ ...s, image: `${SITE_URL}${s.image}` }));
  return Response.json({ speakers }, { headers: { "Access-Control-Allow-Origin": "*" } });
}

import { sortedEvents } from "@/content/events";
import { SITE_URL } from "@/lib/site";
import { getEvents } from "@/server/content";

/**
 * Every event the admin portal shows on the site, for the other QuantumX
 * sites (quantumx.foundation, quantumx.school) to list. Upcoming soonest
 * first, then past most recent first. Images are full URLs. Rebuilt with the
 * rest of the site when the admin saves a change (see /api/revalidate).
 */
export const revalidate = 3600;

export async function GET() {
  const events = sortedEvents(await getEvents()).map((e) => ({
    ...e,
    image: e.image ? `${SITE_URL}${e.image}` : null,
  }));
  return Response.json({ events }, { headers: { "Access-Control-Allow-Origin": "*" } });
}

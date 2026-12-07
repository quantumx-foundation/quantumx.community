import type { EventItem } from "@/content/events";
import type { NewsItem } from "@/content/news";
import type { SiteSettings } from "@/server/content";

/**
 * Headline numbers, as written in the admin's site settings. "{cities}" and
 * "{countries}" are counted from the listings, so those stay honest.
 */
export function proofFrom(stats: SiteSettings["stats"], events: EventItem[], news: NewsItem[]) {
  const cities = new Set(events.filter((e) => e.country !== "online").map((e) => e.city));
  const countries = new Set<string>([
    ...events.flatMap((e) => (e.country && e.country !== "online" ? [e.country] : [])),
    ...news.flatMap((n) => (n.country ? [n.country] : [])),
  ]);
  const counted: Record<string, string> = { "{cities}": String(cities.size), "{countries}": String(countries.size) };
  return stats.map((s) => ({ value: counted[s.value] ?? s.value, label: s.label }));
}

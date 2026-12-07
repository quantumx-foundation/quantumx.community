import type { FlagCode } from "@/lib/site";

export type EventItem = {
  title: string;
  /** ISO date used for sorting and upcoming/past status. */
  date: string;
  displayDate: string;
  venue: string;
  city: string;
  /** A flag for the card, "online", or null when no flag fits. */
  country: FlagCode | "online" | null;
  kind: string;
  /** /media/public/events/..., or null until one is uploaded in the admin. */
  image: string | null;
  url: string | null;
};

/* Events are managed in the admin portal (Events, "Show on the site"); see src/server/content.ts. */

export const LUMA_URL = "https://luma.com/user/quantumx";

export function isUpcoming(date: string, now = new Date()) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return new Date(`${date}T00:00:00`) >= today;
}

/** Upcoming soonest first, then past most recent first. */
export function sortedEvents(events: EventItem[], now = new Date()) {
  return [...events].sort((a, b) => {
    const aUp = isUpcoming(a.date, now);
    const bUp = isUpcoming(b.date, now);
    if (aUp !== bUp) return aUp ? -1 : 1;
    const diff = new Date(a.date).getTime() - new Date(b.date).getTime();
    return aUp ? diff : -diff;
  });
}

export const eventCities = (events: EventItem[]) => [...new Set(events.map((e) => e.city).filter((c) => c !== "Online"))];

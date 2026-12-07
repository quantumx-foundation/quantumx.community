import "server-only";
import { cache } from "react";
import type { EventItem } from "@/content/events";
import type { NewsItem, NewsKind } from "@/content/news";
import type { Speaker } from "@/content/speakers";
import type { Chapter, FlagCode } from "@/lib/site";
import { db } from "./db";

/**
 * The site's listings, read from the admin portal's database. Pages are
 * rebuilt when the admin saves a change (see /api/revalidate) and at least
 * once an hour, so these run at build and revalidation time, not per visit.
 * Each getter is cached per render, so several components can ask freely.
 */

const FLAGS = new Set<string>(["in", "ae", "gb", "sg", "my", "au", "kz", "sa"]);
const flag = (code: string): FlagCode | null => (FLAGS.has(code) ? (code as FlagCode) : null);

/** Public images are served by /media, which only reads keys under public/. */
const media = (key: string | null) => (key?.startsWith("public/") ? `/media/${key}` : null);

const tz = "Asia/Kolkata";
/** "2026-10-10", in India time. */
const isoDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
/** "Oct 10, 2026", in India time. */
const showDay = (d: Date) => new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "short", day: "numeric" }).format(d);

export const getEvents = cache(async (): Promise<EventItem[]> => {
  const rows = await db()<{ title: string; starts_at: Date; venue: string; city: string; online: boolean; country_code: string; format: string; image_key: string | null; registration_url: string }[]>`
    select title, starts_at, venue, city, online, country_code, format, image_key, registration_url
    from events where show_on_site and starts_at is not null and status <> 'cancelled'
    order by starts_at desc`;
  return rows.map((e) => ({
    title: e.title,
    date: isoDay(e.starts_at),
    displayDate: showDay(e.starts_at),
    venue: e.venue || (e.online ? "Virtual" : e.city),
    city: e.online ? "Online" : e.city,
    country: e.online ? "online" : flag(e.country_code),
    kind: e.format,
    image: media(e.image_key),
    url: e.registration_url || null,
  }));
});

export const getNews = cache(async (): Promise<NewsItem[]> => {
  const rows = await db()<{ title: string; summary: string; url: string; image_key: string | null; kind: NewsKind; country_code: string; published_on: Date }[]>`
    select title, summary, url, image_key, kind, country_code, published_on from news where show_on_site
    order by published_on desc, id desc`;
  return rows.map((n) => {
    // A date column arrives as midnight UTC; read it as that calendar day.
    const day = n.published_on.toISOString().slice(0, 10);
    return {
      date: day,
      displayDate: new Intl.DateTimeFormat("en-US", { timeZone: "UTC", year: "numeric", month: "short", day: "numeric" }).format(n.published_on),
      title: n.title,
      summary: n.summary,
      image: media(n.image_key),
      url: n.url,
      country: flag(n.country_code),
      kind: n.kind,
    };
  });
});

export const getSpeakers = cache(async (): Promise<Speaker[]> => {
  const rows = await db()<{ name: string; title: string; photo_key: string }[]>`
    select name, title, photo_key from site_speakers where show_on_site and photo_key like 'public/%'
    order by sort_order, id`;
  return rows.map((s) => ({ name: s.name, title: s.title, image: media(s.photo_key)! }));
});

export type Chapters = {
  /** Live first, then in the admin's order. */
  chapters: Chapter[];
  live: Chapter[];
  forming: Chapter[];
  /** The countries chapters are in, by name. */
  countries: string[];
};

export const getChapters = cache(async (): Promise<Chapters> => {
  const rows = await db()<{ slug: string; name: string; kind: "city" | "campus"; city: string; country: string; flag_code: string; status: "live" | "forming"; summary: string; pin_lat: string | null; pin_lng: string | null }[]>`
    select slug, name, kind, city, country, flag_code, status, summary, pin_lat, pin_lng
    from chapters where show_on_site and status in ('live', 'forming')
    order by status = 'live' desc, sort_order, name`;
  const chapters: Chapter[] = rows.map((r) => ({
    slug: r.slug,
    name: r.name,
    kind: r.kind,
    city: r.city || r.name,
    country: r.country,
    flag: flag(r.flag_code),
    status: r.status,
    summary: r.summary,
    pin: r.pin_lat != null && r.pin_lng != null ? { lat: Number(r.pin_lat), lng: Number(r.pin_lng) } : null,
  }));
  return {
    chapters,
    live: chapters.filter((c) => c.status === "live"),
    forming: chapters.filter((c) => c.status === "forming"),
    countries: [...new Set(chapters.map((c) => c.country).filter(Boolean))],
  };
});

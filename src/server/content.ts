import "server-only";
import { cache } from "react";
import type { EventItem } from "@/content/events";
import type { NewsItem, NewsKind } from "@/content/news";
import type { Speaker } from "@/content/speakers";
import type { Chapter, City, FlagCode } from "@/lib/site";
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
  chapters: Chapter[];
  liveChapters: Chapter[];
  formingChapters: Chapter[];
  cities: City[];
  liveCities: City[];
  formingCities: City[];
};

export const getChapters = cache(async (): Promise<Chapters> => {
  const rows = await db()<{ id: number; name: string; short_name: string; status: "live" | "forming"; summary: string; kind: string; parent_id: number | null; flag_code: string; pin_lat: string | null; pin_lng: string | null }[]>`
    select id, name, short_name, status, summary, kind, parent_id, flag_code, pin_lat, pin_lng
    from chapters where show_on_site and status in ('live', 'forming')
    order by sort_order, name`;
  // A country needs a flag the site can draw and a pin for the map.
  const countries = rows.filter((r) => r.kind === "country" && flag(r.flag_code) && r.pin_lat != null && r.pin_lng != null);
  const codeOf = new Map(countries.map((c) => [c.id, c.flag_code as FlagCode]));
  const chapters: Chapter[] = countries.map((c) => ({
    code: c.flag_code as FlagCode,
    name: c.name,
    short: c.short_name || c.name,
    status: c.status,
    summary: c.summary,
    pin: { lat: Number(c.pin_lat), lng: Number(c.pin_lng) },
  }));
  // Cities show under a country that's on the site.
  const cities: City[] = rows
    .filter((r) => r.kind === "city" && r.parent_id != null && codeOf.has(r.parent_id))
    .map((r) => ({ name: r.short_name || r.name, country: codeOf.get(r.parent_id!)!, status: r.status }));
  return {
    chapters,
    liveChapters: chapters.filter((c) => c.status === "live"),
    formingChapters: chapters.filter((c) => c.status === "forming"),
    cities,
    liveCities: cities.filter((c) => c.status === "live"),
    formingCities: cities.filter((c) => c.status === "forming"),
  };
});

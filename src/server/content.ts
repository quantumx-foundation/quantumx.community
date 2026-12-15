import "server-only";
import { cache } from "react";
import type { Associate } from "@/content/associates";
import type { CrewMember } from "@/content/crew";
import type { EventItem } from "@/content/events";
import { gigTypes, orgTypes, type Gig } from "@/content/gigs";
import type { Moment } from "@/content/moments";
import { areas, resourceTypes, type Resource } from "@/content/resources";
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

const FLAGS = new Set<string>(["in", "ae", "gb", "sg", "my", "au", "kz", "sa", "us"]);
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

/** A date column arrives as midnight UTC: read it as that calendar day. */
const dateOnly = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);
const oneOf = <T extends string>(list: readonly T[], value: string): T | null => ((list as readonly string[]).includes(value) ? (value as T) : null);

/** Live gigs whose closing day hasn't passed, newest first; undated ones last. */
export const getGigs = cache(async (): Promise<Gig[]> => {
  const rows = await db()<{ role: string; company: string; org_type: string; location: string; places: string[]; setup: string; type: string; url: string; posted_on: Date | null; closes_on: Date | null; pay: string; source: "QuantumX" | "Hub" }[]>`
    select role, company, org_type, location, places, setup, type, url, posted_on, closes_on, pay, source
    from gigs where status = 'live' and (closes_on is null or closes_on >= (now() at time zone ${tz})::date)
    order by posted_on desc nulls last, id desc`;
  return rows.map((g) => ({
    role: g.role,
    company: g.company,
    orgType: oneOf(orgTypes, g.org_type),
    location: g.location || (g.setup === "Remote" ? "Anywhere" : ""),
    places: g.places,
    setup: oneOf(["On-site", "Hybrid", "Remote"] as const, g.setup),
    type: oneOf(gigTypes, g.type) ?? "Full-time",
    url: g.url || null,
    posted: dateOnly(g.posted_on),
    closes: dateOnly(g.closes_on),
    pay: g.pay || null,
    source: g.source,
  }));
});

/** Crew shown on /crew: the admin keeps a public copy of the photo only while they qualify. */
export const getCrew = cache(async (): Promise<CrewMember[]> => {
  const rows = await db()<{ name: string; crew_role: string; city: string; site_photo_key: string | null }[]>`
    select p.name, v.crew_role, p.city, v.site_photo_key
    from volunteers v join people p on p.id = v.person_id
    where v.show_on_site and v.status = 'active' and p.public_ok and p.name <> ''
    order by (v.site_photo_key is null), v.joined_on nulls last, p.name`;
  // Faces first; anyone without a photo yet shows their initials.
  return rows.map((c) => ({
    name: c.name,
    role: c.crew_role || "Event volunteer",
    city: c.city,
    image: c.site_photo_key?.startsWith("public/") ? media(c.site_photo_key)! : null,
  }));
});

export const getPartners = cache(async (): Promise<Associate[]> => {
  const rows = await db()<{ name: string; url: string; logo_key: string; tall: boolean; dark: boolean }[]>`
    select name, url, logo_key, tall, dark from partners where show_on_site and logo_key like 'public/%' order by sort_order, id`;
  return rows.map((p) => ({ name: p.name, logo: media(p.logo_key)!, url: p.url || null, tall: p.tall, dark: p.dark }));
});

export const getMoments = cache(async (): Promise<Moment[]> => {
  const rows = await db()<{ image_key: string; width: number; height: number; caption: string }[]>`
    select image_key, width, height, caption from gallery_photos where show_on_site and image_key like 'public/%' order by sort_order, id`;
  return rows.map((m) => ({ src: media(m.image_key)!, width: m.width, height: m.height, alt: m.caption }));
});

export const getResources = cache(async (): Promise<Resource[]> => {
  const rows = await db()<{ title: string; author: string; url: string; area: string; type: string; note: string; level: Resource["level"] }[]>`
    select title, author, url, area, type, note, level from resources where show_on_site order by sort_order, id`;
  // A section or type the page doesn't know yet is left out rather than shown in the wrong place.
  return rows.flatMap((r) => {
    const area = oneOf(areas, r.area);
    const type = oneOf(resourceTypes, r.type);
    return area && type ? [{ title: r.title, by: r.author, url: r.url, area, type, note: r.note, level: r.level }] : [];
  });
});

export type SiteSettings = {
  /** Whether /gigs shows the listings, or only the "Post a role" form. */
  gigBoard: boolean;
  /** Headline numbers; "{cities}" and "{countries}" are counted from the listings. */
  stats: { value: string; label: string }[];
  hosts: { name: string; note?: string }[];
};

export const getSettings = cache(async (): Promise<SiteSettings> => {
  const rows = await db()<{ key: string; value: unknown }[]>`select key, value from site_settings`;
  const get = <T,>(key: string, fallback: T) => (rows.find((r) => r.key === key)?.value as T | undefined) ?? fallback;
  return { gigBoard: get<boolean>("gig_board", false) === true, stats: get("stats", []), hosts: get("hosts", []) };
});

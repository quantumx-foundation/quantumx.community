import "server-only";
import { createHash, createHmac, randomUUID } from "node:crypto";
import { chapterForm, eventForm, gigForm, speakerForm, volunteerForm, type FormSpec } from "@/lib/forms";
import { alertingForms, formsIn, imageExtension, MAX_PHOTO, poolOf, type Attachment, type Limits } from "../../netlify/lib/notify";
import { db, dbConfigured } from "./db";
import { storageFetch } from "./storage";

export { dbConfigured };

/**
 * Saves form submissions into the shared Neon database that the admin portal
 * (qx-community-admin) manages. The schema lives in that repo's migrations;
 * this side only ever inserts into `people` and `submissions`.
 */

const specFields = (spec: FormSpec) => spec.fields.map((f) => f.name);

/** Fields each form may send. Anything else is dropped before it is stored. */
export const FIELDS: Record<string, string[]> = {
  "chapter-application": specFields(chapterForm).filter((f) => f !== "headshot"),
  volunteer: specFields(volunteerForm).filter((f) => f !== "headshot"),
  "event-support": specFields(eventForm),
  gig: specFields(gigForm),
  speaker: specFields(speakerForm),
  discord: ["name", "email", "source", "ref"],
  player: ["email", "ref"],
};

/** Fields that hold a link, by form: they must be http(s), so nothing else can reach an href. */
export const LINK_FIELDS: Record<string, string[]> = Object.fromEntries(
  [chapterForm, volunteerForm, eventForm, gigForm, speakerForm].map((spec) => [spec.name, spec.fields.filter((f) => f.type === "url").map((f) => f.name)]),
);

/** The first link field holding something other than an http(s) URL, if any. */
export function badLink(form: string, data: Record<string, string>) {
  return (LINK_FIELDS[form] ?? []).find((name) => data[name] && !/^https?:\/\/[^\s]+$/i.test(data[name]));
}

/** Form fields that carry a file, by form. */
export const FILES: Record<string, string[]> = { volunteer: ["headshot"], "chapter-application": ["headshot"] };

const MAX_FIELD = 4000;

/** Keeps the allowed fields as trimmed strings, cut to the longest any input accepts. */
export function cleanFields(form: string, raw: FormData) {
  const data: Record<string, string> = {};
  for (const name of FIELDS[form] ?? []) {
    const value = raw.get(name);
    if (typeof value === "string" && value.trim()) data[name] = value.trim().slice(0, MAX_FIELD);
  }
  return data;
}

/**
 * A keyed hash of the sender's address, for the flood limit. Keyed with
 * IP_HASH_SECRET: a plain hash of an IPv4 address can be reversed by trying
 * all four billion. Without the secret (local runs) it falls back to the old
 * unkeyed form.
 */
export function ipHash(ip: string) {
  const secret = process.env.IP_HASH_SECRET;
  if (!secret) return createHash("sha256").update(`qx-intake:${ip}`).digest("hex").slice(0, 32);
  return createHmac("sha256", secret).update(ip).digest("hex").slice(0, 32);
}

/** Submissions from one network in the last hour, for a simple flood limit. */
export async function recentFrom(hash: string) {
  const [row] = await db()<{ n: number }[]>`select count(*)::int as n from submissions where ip_hash = ${hash} and created_at > now() - interval '1 hour'`;
  return row.n;
}

// ------------------------------------------------------------------ photos

export type Photo = { bytes: Uint8Array; ext: string; type: string };

/** Reads an uploaded image, judged by its bytes. Returns null for anything else. */
export async function readPhoto(value: FormDataEntryValue | null): Promise<Photo | null | "too-big"> {
  if (!(value instanceof File) || value.size === 0) return null;
  if (value.size > MAX_PHOTO) return "too-big";
  const bytes = new Uint8Array(await value.arrayBuffer());
  const ext = imageExtension(Buffer.from(bytes));
  if (!ext) return null;
  const type = { jpg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic", avif: "image/avif" }[ext] ?? "application/octet-stream";
  return { bytes, ext, type };
}

export const photoAttachment = (photo: Photo): Attachment => ({ filename: `photo.${photo.ext}`, content: Buffer.from(photo.bytes).toString("base64") });

/**
 * Puts a photo in the private Neon Object Storage bucket the admin portal
 * reads from (S3 API, path-style). Same STORAGE_* variables as the admin.
 */
async function storePhoto(photo: Photo) {
  const key = `submissions/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${photo.ext}`;
  const response = await storageFetch(key, { method: "PUT", body: photo.bytes as BodyInit, headers: { "Content-Type": photo.type } });
  if (!response) {
    console.warn("Storage is not configured; the photo goes by email only.");
    return null;
  }
  if (!response.ok) {
    console.error("Storage refused the photo:", response.status);
    return null;
  }
  return key;
}

// ------------------------------------------------------------------ save

const PROFILE = ["name", "phone", "city", "country", "background", "links"] as const;

/**
 * One transaction: the person (by email), then the submission pointing at
 * them. Returns the submission id.
 *
 * Anyone can type anyone's email here, so a form only fills in a person who
 * is new to us. For someone we already have, it changes nothing but a blank
 * name: their phone, links, photo and consent stay as they are, and what they
 * sent waits in the submission until the team accepts it in the admin, which
 * then copies it onto their profile. Only a submission that passed the bot
 * check touches `people` at all.
 */
export async function saveSubmission(input: {
  form: string;
  data: Record<string, string>;
  photo: Photo | null;
  ipHash: string;
  userAgent: string;
  turnstile: boolean;
}) {
  const { form, data } = input;
  const files: Record<string, string> = {};
  const photoKey = input.photo ? await storePhoto(input.photo) : null;
  if (photoKey) files.headshot = photoKey;

  const email = (data.email ?? data.contact_email ?? "").trim().toLowerCase();
  const validEmail = email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  // The gig form's email is the poster's, but their name sits under "contact".
  const profile: Record<string, string> = Object.fromEntries(PROFILE.map((k) => [k, data[k] ?? ""]));
  if (form === "gig") profile.name = data.contact ?? "";
  if (form === "event-support") profile.name = data.organiser ?? "";
  if (form === "speaker") profile.links = data.social ?? "";

  return db().begin(async (tx) => {
    let personId: number | null = null;
    if (validEmail && input.turnstile) {
      // site_person() (admin migration 0007) adds them, or only fills a blank name.
      const [person] = await tx<{ id: number }[]>`
        select site_person(${email}, ${profile.name}, ${profile.phone}, ${profile.city}, ${profile.country}, ${profile.background},
                           ${profile.links}, ${photoKey}, ${(form === "volunteer" || form === "chapter-application") && data.photo === "yes"}) as id`;
      personId = Number(person.id);
      // Applying puts them in the pipeline straight away, before anyone reviews.
      // Someone already there keeps their record as it is; accepting updates it.
      if (form === "volunteer") {
        await tx`insert into volunteers (person_id, status, availability) values (${personId}, 'applied', ${data.availability ?? ""})
                 on conflict (person_id) do nothing`;
      }
      if (form === "speaker") {
        await tx`insert into speakers (person_id, status, workplace, job_title, social)
                 values (${personId}, 'applied', ${data.workplace ?? ""}, ${data.jobTitle ?? ""}, ${data.social ?? ""})
                 on conflict (person_id) do nothing`;
      }
    }
    const [row] = await tx<{ id: number }[]>`
      insert into submissions (form, person_id, data, files, ip_hash, user_agent, turnstile, status)
      values (${form}, ${personId}, ${tx.json(data)}, ${tx.json(files)}, ${input.ipHash}, ${input.userAgent.slice(0, 300)}, ${input.turnstile},
              ${!input.turnstile ? "spam" : form === "discord" || form === "player" ? "accepted" : "new"})
      returning id`;
    return Number(row.id);
  });
}

/**
 * Today's sends (UTC), counted from the submissions saved before this one:
 * every alerting form that passed the bot check sent one alert, and acked_at
 * marks the ones whose acknowledgement went out.
 */
export async function mailLimits(form: string, submissionId: number): Promise<Limits> {
  const pool = poolOf(form);
  const [row] = await db()<{ alerts: number; pool: number; seen: boolean }[]>`
    with today as (
      select id, form, person_id, acked_at from submissions
      where turnstile and created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc' and id < ${submissionId}
    ), me as (select person_id from submissions where id = ${submissionId})
    select
      (select count(*)::int from today where form = any(${alertingForms()})) as alerts,
      (select count(*)::int from today where form = any(${formsIn(pool)}) and acked_at is not null) as pool,
      exists (select 1 from today, me where today.form = any(${formsIn(pool)}) and today.acked_at is not null
                                          and today.person_id = me.person_id) as seen`;
  const day = { alerts: row.alerts, acks: 0, invites: 0 };
  day[pool] = row.pool;
  return { day, seen: row.seen };
}

/** Notes that the sender's acknowledgement went out. */
export async function markAcked(submissionId: number) {
  await db()`update submissions set acked_at = now() where id = ${submissionId}`;
}

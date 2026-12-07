import { chapterAck, discordInvite, eventAck, gigAck, speakerAck, volunteerAck } from "./ack-email";
import { applicantName, applicationPlace, renderApplicationEmail, renderApplicationText } from "./application-email";
import { eventPlace, eventTitle, renderEventEmail, renderEventText } from "./event-email";
import { emailAddress, type Submission } from "./email";
import { gigCompany, gigRole, renderGigEmail, renderGigText } from "./gig-email";
import { renderSpeakerEmail, renderSpeakerText, speakerName } from "./speaker-email";
import { renderVolunteerEmail, renderVolunteerText, volunteerName, volunteerPlace } from "./volunteer-email";

export type Attachment = { filename: string; content: string };

type Letter = { subject: string; html: string; text: string; attachments?: Attachment[] };

export type Pool = "acks" | "invites";

/**
 * One entry per form the site posts to /api/forms. `alert` goes to the team,
 * `ack` to the sender, counted against `pool` (acks unless it says otherwise).
 */
const forms: Record<
  string,
  { alert?: (data: Submission, photo?: Attachment) => Letter; ack: () => Letter; pool?: Pool; photo?: string }
> = {
  "chapter-application": {
    alert: (data) => ({
      subject: `Chapter application: ${applicationPlace(data)} (${applicantName(data)})`,
      html: renderApplicationEmail(data),
      text: renderApplicationText(data),
    }),
    ack: chapterAck,
  },
  "event-support": {
    alert: (data) => ({
      subject: `Event support: ${eventTitle(data)} (${eventPlace(data)})`,
      html: renderEventEmail(data),
      text: renderEventText(data),
    }),
    ack: eventAck,
  },
  volunteer: {
    alert: (data, photo) => ({
      subject: `Volunteer: ${volunteerPlace(data)} (${volunteerName(data)})`,
      html: renderVolunteerEmail(data, Boolean(photo)),
      text: renderVolunteerText(data, Boolean(photo)),
      attachments: photo ? [photo] : undefined,
    }),
    ack: volunteerAck,
    photo: "headshot",
  },
  gig: {
    alert: (data) => ({
      subject: `Gig board: ${gigRole(data)} (${gigCompany(data)})`,
      html: renderGigEmail(data),
      text: renderGigText(data),
    }),
    ack: gigAck,
  },
  speaker: {
    alert: (data) => ({
      subject: `Speaker: ${speakerName(data)}`,
      html: renderSpeakerEmail(data),
      text: renderSpeakerText(data),
    }),
    ack: speakerAck,
  },
  // No alert: the team reads Discord signups in Netlify. The sender gets the invite.
  discord: {
    ack: discordInvite,
    pool: "invites",
  },
};

/** Forms whose submissions are only stored. "player" is the /game email gate. */
export const storeOnly = new Set(["player"]);

/**
 * Daily ceilings, kept under Resend's free tier of 100 emails a day so a spam
 * run can never use up the sends a real application needs. Alerts get the
 * largest share: those are the ones the team cannot miss. Discord invites have
 * their own pool, so a rush of signups never costs an applicant their ack.
 */
const ALERTS_PER_DAY = 40;
const CAPS: Record<Pool, number> = { acks: 25, invites: 30 };

export type Day = { alerts: number } & Record<Pool, number>;

/**
 * What the caller knows about today's sends, from wherever it keeps them (the
 * site counts today's submissions in the database). Without limits, only the
 * team alert goes out: the acknowledgement is what a spam run is after.
 */
export type Limits = {
  /** Sends counted today before this submission. */
  day: Day;
  /** Whether this address already had a mail from this pool today (sent, not just asked for). */
  seen: boolean;
};

/** The pool a form's acknowledgement counts against. */
export const poolOf = (name: string): Pool => forms[name]?.pool ?? "acks";

/** Forms whose acknowledgement counts against a pool, and forms that alert the team. */
export const formsIn = (pool: Pool) => Object.keys(forms).filter((name) => poolOf(name) === pool && !storeOnly.has(name));
export const alertingForms = () => Object.keys(forms).filter((name) => forms[name].alert && !storeOnly.has(name));

/**
 * Checks the Cloudflare Turnstile token the form sent. Passes when no secret
 * is configured, so the forms work locally. Fails when Cloudflare can't be
 * asked: the submission is still saved (as spam, with no email sent), so a
 * real application during an outage waits in the inbox instead of being lost.
 */
export async function passesTurnstile(token: string | undefined) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }).toString(),
    });
    const result = (await response.json()) as { success?: boolean };
    return result.success === true;
  } catch (error) {
    console.error("Could not reach Turnstile; saving the submission as spam for review:", error);
    return false;
  }
}

/** Biggest photo we attach. The site shrinks photos well under this before upload. */
export const MAX_PHOTO = 8 * 1024 * 1024;

/**
 * The image type from a file's first bytes, so a photo is judged by what it
 * is rather than by the content type the storage happens to serve it with.
 */
export function imageExtension(bytes: Buffer) {
  const ascii = (start: number, end: number) => bytes.subarray(start, end).toString("latin1");
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (ascii(1, 4) === "PNG") return "png";
  if (ascii(0, 4) === "GIF8") return "gif";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  if (ascii(4, 8) === "ftyp" && /^(heic|heix|hevc|mif1|msf1|avif)$/.test(ascii(8, 12))) {
    return ascii(8, 12) === "avif" ? "avif" : "heic";
  }
  return undefined;
}

/**
 * Posts one email through Resend and says whether it was accepted. Never
 * throws: a failed acknowledgement must not take the alert down with it, and
 * the submission is already saved either way.
 */
async function send(key: string, mail: Letter & { to: string; replyTo?: string; label: string }) {
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        from: process.env.RESEND_FROM ?? "QuantumX Community <onboarding@resend.dev>",
        to: [mail.to],
        reply_to: mail.replyTo,
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
        attachments: mail.attachments,
      }),
    });
    if (!response.ok) {
      // 429 and 403 mean the quota or the key is gone, and every form after this one is failing too.
      const quota = response.status === 429 || response.status === 403 ? " RESEND QUOTA OR KEY PROBLEM:" : "";
      console.error(`Resend rejected the ${mail.label}:${quota}`, response.status, await response.text());
    }
    return response.ok;
  } catch (error) {
    console.error(`Could not send the ${mail.label}:`, error);
    return false;
  }
}

/**
 * Emails a form submission to the events inbox through Resend, and sends the
 * person who filled it in a short acknowledgement (for the Discord form, the
 * invite instead, with no alert to the team). Callers check Turnstile first.
 * Daily caps keep a spam run from using up Resend's free tier.
 *
 * Env vars: RESEND_API_KEY (required), RESEND_FROM and APPLICATIONS_TO (optional).
 */
export async function notify(name: string, data: Submission, photo?: Attachment, limits: Limits | null = null) {
  // Kept only: no alert, no email to the sender.
  if (storeOnly.has(name)) return { acked: false };
  const form = forms[name];
  if (!form) {
    // Names only, never values: these logs are not the place for applicants' details.
    console.warn("No alert is configured for form:", name || "(unknown)", "fields:", Object.keys(data).join(", "));
    return { acked: false };
  }

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn("RESEND_API_KEY is not set; skipping the alert email.");
    return { acked: false };
  }

  const inbox = process.env.APPLICATIONS_TO ?? "events@quantumx.community";
  const sender = emailAddress(data.email);
  const day = limits?.day ?? null;

  const mails: (Letter & { to: string; replyTo?: string; label: string })[] = [];
  if (!form.alert) {
    // Nothing for the team on this form.
  } else if (!day || day.alerts < ALERTS_PER_DAY) {
    mails.push({ ...form.alert(data, photo), to: inbox, replyTo: sender, label: "alert" });
  } else {
    console.error(`DAILY ALERT CAP REACHED (${ALERTS_PER_DAY}): ${name} submission saved, not emailed.`);
  }

  const pool = form.pool ?? "acks";
  const label = pool === "acks" ? "acknowledgement" : "invite";
  if (!sender) {
    console.warn(`No usable email on the submission; skipping the ${label}.`);
  } else if (!limits) {
    console.warn(`No send limits to check; skipping the ${label}.`);
  } else if (limits.day[pool] >= CAPS[pool]) {
    console.warn(`Daily ${label} cap reached (${CAPS[pool]}); skipping it.`);
  } else if (limits.seen) {
    console.warn(`This address already had an ${label} today; skipping it.`);
  } else {
    // Replies to the acknowledgement should reach the team, not bounce back
    // to the sender's own address.
    mails.push({ ...form.ack(), to: sender, replyTo: inbox, label });
  }

  const sent = await Promise.all(mails.map((mail) => send(key, mail)));
  // The caller records this, so the daily caps count acknowledgements that went out.
  return { acked: mails.some((mail, i) => mail.to === sender && mail.label !== "alert" && sent[i]) };
}

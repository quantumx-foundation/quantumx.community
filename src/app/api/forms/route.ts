import { notify, passesTurnstile } from "../../../../netlify/lib/notify";
import { badLink, cleanFields, dbConfigured, FIELDS, FILES, ipHash, mailLimits, markAcked, photoAttachment, readPhoto, recentFrom, saveSubmission } from "@/server/intake";

/** Most submissions one network can send in an hour. Real people send one or two. */
const PER_HOUR = 10;

/**
 * Every form on the site posts here. It saves the submission to the shared
 * database (the admin portal's inbox), stores any photo in the storage bucket, then sends the
 * team alert and the sender's acknowledgement.
 *
 * Fetch callers get JSON. A plain HTML form post (JavaScript off) is sent
 * back to the page it came from with ?sent=1 or ?error=1.
 */
export async function POST(request: Request) {
  const html = !request.headers.get("accept")?.includes("application/json") && request.headers.get("sec-fetch-mode") === "navigate";
  const back = (ok: boolean, status: number, error?: string) => {
    if (html) {
      // Back to the page the form was on, but only on this site.
      const here = new URL(request.url);
      const from = new URL(request.headers.get("referer") || "/", here);
      const to = from.origin === here.origin ? from : new URL("/", here);
      to.searchParams.set(ok ? "sent" : "error", "1");
      return Response.redirect(to.toString(), 303);
    }
    return Response.json(ok ? { ok } : { ok, error }, { status });
  };

  if (!dbConfigured()) {
    console.error("DATABASE_URL is not set; a form submission could not be saved.");
    return back(false, 503, "Forms are down for a moment. Please email us instead.");
  }

  let raw: FormData;
  try {
    raw = await request.formData();
  } catch {
    return back(false, 400, "That didn't look like a form.");
  }

  const form = String(raw.get("form-name") ?? "");
  if (!(form in FIELDS)) return back(false, 400, "Unknown form.");
  // The honeypot: people never see it, bots fill it. Pretend it worked.
  if (String(raw.get("bot-field") ?? "")) return back(true, 200);

  const ip = (request.headers.get("x-nf-client-connection-ip") || request.headers.get("x-forwarded-for")?.split(",")[0] || "").trim();
  const hash = ipHash(ip || "unknown");
  if ((await recentFrom(hash)) >= PER_HOUR) return back(false, 429, "Too many forms from your network. Try again in an hour.");

  const data = cleanFields(form, raw);
  if (["chapter-application", "volunteer", "event-support", "speaker", "gig", "discord", "player"].includes(form) && !data.email) {
    return back(false, 400, "An email address is needed.");
  }
  if (["chapter-application", "volunteer"].includes(form) && (data.phone ?? "").replace(/\D/g, "").length < 7) {
    return back(false, 400, "A phone or WhatsApp number is needed.");
  }

  const link = badLink(form, data);
  if (link) return back(false, 400, "Links need to start with https://");

  let photo = null;
  for (const field of FILES[form] ?? []) {
    const read = await readPhoto(raw.get(field));
    if (read === "too-big") return back(false, 413, "That photo is too large. Please pick one under 7 MB.");
    photo = read;
  }
  if ((form === "volunteer" || form === "chapter-application") && !photo) return back(false, 400, "Please add a photo of yourself (JPG, PNG, HEIC or WebP).");

  // Last, as the token works once. A submission that fails it is still kept
  // (marked spam, in case it was a person) but its photo isn't stored.
  const turnstile = await passesTurnstile(String(raw.get("cf-turnstile-response") ?? "") || undefined);
  if (!turnstile) photo = null;

  let id: number;
  try {
    id = await saveSubmission({ form, data, photo, ipHash: hash, userAgent: request.headers.get("user-agent") ?? "", turnstile });
  } catch (error) {
    console.error(`Could not save a ${form} submission:`, error);
    return back(false, 500, "That didn't save. Please try again, or email us.");
  }

  // Emails go before the response: work left for after it can be cut off
  // when the function freezes. Each send gives up after 10 seconds, and a
  // failure here never fails the form, which is already saved.
  if (turnstile) {
    try {
      const limits = await mailLimits(form, id).catch((error) => {
        console.error("Could not count today's emails; sending the alert only:", error);
        return null;
      });
      const { acked } = await notify(form, data, photo ? photoAttachment(photo) : undefined, limits);
      if (acked) await markAcked(id);
    } catch (error) {
      console.error("notify failed:", error);
    }
  } else console.warn(`Turnstile check failed on a ${form} submission; saved as spam, no email sent.`);

  return back(true, 200);
}

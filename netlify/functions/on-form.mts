import type { FormSubmittedEvent } from "@netlify/functions";
import type { Submission } from "../lib/email";
import { imageExtension, MAX_PHOTO, notify, passesTurnstile, type Attachment } from "../lib/notify";

/** A field only that form has, for when Netlify hands over the fields without the form's name. */
const telltales: [field: string, form: string][] = [
  ["plan", "chapter-application"],
  ["organiser", "event-support"],
  ["availability", "volunteer"],
  ["role", "gig"],
  ["jobTitle", "speaker"],
  ["source", "discord"],
];

/**
 * The form's name and its fields. Netlify strips form-name from the fields
 * and keeps it as form_name on the submission, and the event may carry
 * either the fields alone or the whole submission with the fields under
 * data, so every shape is tried before falling back to telltale fields.
 */
function readSubmission(event: FormSubmittedEvent) {
  const outer = (event.data ?? {}) as Record<string, unknown>;
  const inner = outer.data && typeof outer.data === "object" ? (outer.data as Record<string, unknown>) : undefined;
  const data = (inner ?? outer) as Submission;
  const declared = outer.form_name ?? (event as unknown as Record<string, unknown>).form_name ?? data["form-name"];
  const name = typeof declared === "string" && declared ? declared : telltales.find(([field]) => field in data)?.[1] ?? "";
  return { name, data };
}

/**
 * Downloads a photo Netlify stored with the submission, ready to attach to
 * the alert. Netlify hands a file field over as an object with a url; a plain
 * string there was typed by hand, not uploaded, so it is never fetched.
 * Returns nothing on any trouble: the photo is still in Netlify either way.
 */
async function readPhoto(value: unknown): Promise<Attachment | undefined> {
  if (!value || typeof value !== "object") return undefined;
  const { url } = value as { url?: unknown };
  if (typeof url !== "string" || !url.startsWith("https://")) return undefined;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) {
      console.warn("Could not fetch the uploaded photo:", response.status);
      return undefined;
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > MAX_PHOTO) {
      console.warn("Uploaded photo is too large to attach:", bytes.length);
      return undefined;
    }
    const extension = imageExtension(bytes);
    if (!extension) {
      console.warn("The uploaded file is not an image we recognise; not attaching it.");
      return undefined;
    }
    return { filename: `photo.${extension}`, content: bytes.toString("base64") };
  } catch (error) {
    console.error("Could not fetch the uploaded photo:", error);
    return undefined;
  }
}

/**
 * Netlify Forms' submission-created hook. Kept while forms still post to
 * Netlify; quantumx.community's /api/forms route calls notify() directly
 * once forms are saved to the database instead.
 * Runs after Netlify has verified the submission, so it cannot be hit directly.
 */
const handlers = {
  async formSubmitted(event: FormSubmittedEvent) {
    const { name, data } = readSubmission(event);
    if (!(await passesTurnstile(data["cf-turnstile-response"]))) {
      console.warn(`Turnstile check failed on a ${name} submission; no email sent.`);
      return;
    }
    const photo = name === "volunteer" ? await readPhoto((data as Record<string, unknown>).headshot) : undefined;
    await notify(name, data, photo);
  },
};

export default handlers;

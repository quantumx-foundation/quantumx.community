"use client";

import Link from "next/link";
import { useState } from "react";
import { DiscordGate, unlockDiscord } from "./discord-gate";
import { Turnstile } from "./turnstile";
import { DEFAULT_DIAL_CODE, dialCodes, flag } from "@/lib/dial-codes";
import { FORM_ACTION, type Field, type FormSpec } from "@/lib/forms";
import { EVENTS_EMAIL } from "@/lib/site";

/** The look of every input, without the spacing, so composite fields can lay out their own. */
const fieldClass =
  "border border-line bg-bg px-4 py-3 text-fg outline-none transition-colors placeholder:text-muted/60 focus:border-purple";
const inputClass = `mt-3 w-full ${fieldClass}`;

/**
 * Pins a date input's earliest allowed day, counted from today in the
 * visitor's own timezone. Written to the DOM through a ref rather than
 * rendered: the server has a different clock, and a date in the markup would
 * not survive hydration.
 */
/**
 * Longest values the inputs accept. The function cuts anything longer (see
 * MAX_FIELD in netlify/lib/email.ts), so these only spare people a silent cut.
 */
const MAX_LENGTH = { textarea: 4000, url: 500, email: 254, other: 200 };

function maxLength(type: Field["type"]) {
  if (type === "textarea" || type === "url" || type === "email") return MAX_LENGTH[type];
  return MAX_LENGTH.other;
}

function limitDate(days: number | undefined) {
  if (!days) return undefined;
  return (node: HTMLInputElement | null) => {
    if (!node) return;
    const min = new Date();
    min.setDate(min.getDate() + days);
    node.min = `${min.getFullYear()}-${String(min.getMonth() + 1).padStart(2, "0")}-${String(min.getDate()).padStart(2, "0")}`;
  };
}

/** Netlify takes at most 8 MB in one submission; this leaves room for the text fields. */
const MAX_UPLOAD = 7 * 1024 * 1024;

/** Longest side of an uploaded photo once shrunk. Plenty for a face, and a few hundred KB as JPEG. */
const PHOTO_SIDE = 1200;

/**
 * Scales a photo down and re-encodes it as JPEG, so a phone camera's 10 MB
 * original fits under Netlify's limit. Hands back the original when the
 * browser cannot decode it (HEIC outside Safari, for one).
 */
async function shrinkPhoto(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, PHOTO_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) return file;
    // JPEG has no transparency: without a backdrop, a transparent PNG turns black.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "photo"}.jpg`, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

/** The country code picker's field name, folded into the phone number before sending. */
const dialField = (name: string) => `${name}-code`;

/**
 * Prefixes each phone number with the country code picked beside it, so the
 * stored value reads "+91 98765 43210". A number typed with its own "+" keeps it.
 */
function joinDialCodes(data: FormData, fields: Field[]) {
  for (const field of fields) {
    if (field.type !== "tel") continue;
    const code = String(data.get(dialField(field.name)) ?? "");
    data.delete(dialField(field.name));
    const number = String(data.get(field.name) ?? "").trim();
    if (number && !number.startsWith("+")) data.set(field.name, `${code} ${number}`);
  }
}

function Label({ field }: { field: Field }) {
  return (
    <>
      <span className="font-mono text-xs uppercase tracking-wider text-muted">
        {field.label}
        {field.required && <span className="text-purple"> *</span>}
      </span>
      {field.hint && <span className="mt-2 block text-sm text-muted">{field.hint}</span>}
    </>
  );
}

/** A checkbox label, with the "%s" in it turned into a link when the field has one. */
function Consent({ field }: { field: Field }) {
  const [before, after] = field.link ? field.label.split("%s") : [field.label, ""];
  return (
    <label className="flex items-start gap-3 sm:col-span-2">
      <input type="checkbox" name={field.name} required={field.required} value="yes" className="mt-1 size-4 accent-purple" />
      <span className="text-sm text-muted">
        {before}
        {field.link && (
          <>
            <Link href={field.link.href} className="text-purple underline decoration-dotted underline-offset-4">
              {field.link.text}
            </Link>
            {after}
          </>
        )}
        {field.required && <span className="text-purple"> *</span>}
      </span>
    </label>
  );
}

export function ApplyForm({ form }: { form: FormSpec }) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error" | "too-big" | "not-image">("idle");
  // The server's own reason when it gives one ("Too many forms from your network...").
  const [reason, setReason] = useState("");
  // Bumped after a failed send, so the Turnstile widget remounts with a fresh token.
  const [attempt, setAttempt] = useState(0);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    const data = new FormData(event.currentTarget);
    joinDialCodes(data, form.fields);
    const files = form.fields.filter((field) => field.type === "file");
    try {
      // A form with a file goes up as multipart, which Netlify needs for uploads.
      let body: FormData | string;
      if (files.length) {
        let size = 0;
        for (const field of files) {
          const file = data.get(field.name);
          if (!(file instanceof File) || !file.size) {
            data.delete(field.name);
            continue;
          }
          // accept="image/*" only filters the picker; "All files" still lets anything through.
          // HEIC can arrive with no type at all, so the extension counts too.
          if (!file.type.startsWith("image/") && !/\.(heic|heif)$/i.test(file.name)) {
            setStatus("not-image");
            return;
          }
          const photo = await shrinkPhoto(file);
          size += photo.size;
          data.set(field.name, photo);
        }
        if (size > MAX_UPLOAD) {
          setStatus("too-big");
          return;
        }
        body = data;
      } else {
        body = new URLSearchParams(data as unknown as Record<string, string>).toString();
      }
      const response = await fetch(FORM_ACTION, {
        method: "POST",
        headers: files.length ? undefined : { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        setReason(body?.error ?? "");
        throw new Error(String(response.status));
      }
      // They just gave us their email, so the Discord button needn't ask again.
      if (data.get("email")) unlockDiscord();
      setStatus("sent");
    } catch {
      setStatus("error");
      setAttempt((n) => n + 1);
    }
  }

  if (status === "sent") {
    return (
      <div className="border border-purple bg-panel p-8 sm:p-12">
        <p className="font-pixel text-3xl text-purple">{form.done.title}</p>
        <p className="mt-6 max-w-xl text-muted">{form.done.body}</p>
        <div className="mt-8">
          <DiscordGate source="form" />
        </div>
      </div>
    );
  }

  return (
    <form
      name={form.name}
      method="post"
      action={FORM_ACTION}
      data-netlify="true"
      netlify-honeypot="bot-field"
      onSubmit={onSubmit}
      className="border border-line bg-panel p-6 sm:p-10"
    >
      <input type="hidden" name="form-name" value={form.name} />
      <p hidden>
        <label>
          Leave this empty <input name="bot-field" tabIndex={-1} autoComplete="off" />
        </label>
      </p>

      <div className="grid gap-8 sm:grid-cols-2">
        {form.fields.map((field) => {
          if (field.type === "checkbox") return <Consent key={field.name} field={field} />;
          return (
            <label key={field.name} className={`block ${field.type === "textarea" ? "sm:col-span-2" : ""}`}>
              <Label field={field} />
              {field.type === "textarea" ? (
                <textarea name={field.name} required={field.required} placeholder={field.placeholder} maxLength={maxLength(field.type)} rows={5} className={inputClass} />
              ) : field.type === "tel" ? (
                <span className="mt-3 flex gap-2">
                  <select
                    name={dialField(field.name)}
                    aria-label="Country code"
                    defaultValue={DEFAULT_DIAL_CODE}
                    className={`select shrink-0 ${fieldClass}`}
                  >
                    {dialCodes.map(({ iso, country, code }) => (
                      <option key={iso} value={code} title={country}>
                        {flag(iso)} {code}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    name={field.name}
                    required={field.required}
                    placeholder={field.placeholder ?? "98765 43210"}
                    maxLength={maxLength(field.type)}
                    autoComplete="tel-national"
                    className={`w-full min-w-0 ${fieldClass}`}
                  />
                </span>
              ) : field.type === "file" ? (
                <input
                  type="file"
                  name={field.name}
                  required={field.required}
                  accept={field.accept}
                  className={`${inputClass} cursor-pointer file:mr-4 file:cursor-pointer file:border-0 file:bg-purple file:px-4 file:py-2 file:font-mono file:text-xs file:uppercase file:tracking-wider file:text-bg`}
                />
              ) : field.type === "select" ? (
                <select name={field.name} required={field.required} defaultValue="" className={`select ${inputClass}`}>
                  <option value="" disabled>
                    Pick one
                  </option>
                  {field.options?.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={field.type}
                  name={field.name}
                  required={field.required}
                  placeholder={field.placeholder}
                  min={field.min}
                  maxLength={maxLength(field.type)}
                  ref={limitDate(field.type === "date" ? field.minDaysAhead : undefined)}
                  className={inputClass}
                />
              )}
            </label>
          );
        })}
        <Turnstile key={attempt} />
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-6">
        <button
          type="submit"
          disabled={status === "sending"}
          className="inline-flex cursor-pointer items-center gap-3 border border-purple bg-purple px-7 py-4 font-pixel text-sm uppercase tracking-[0.2em] text-bg transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {status === "sending" ? "Sending..." : form.submit}
          <span aria-hidden>→</span>
        </button>
        <p className="text-sm text-muted">{form.note}</p>
      </div>

      <p aria-live="polite" className="mt-6 text-sm text-purple">
        {status === "not-image" && "That file isn't a photo. Please pick a JPG, PNG, HEIC or WebP image."}
        {status === "too-big" && "That photo is too large to send. Please pick one under 7 MB."}
        {status === "error" && (
          <>
            {reason || "That didn't send. Please try again."} You can also email us at{" "}
            <a href={`mailto:${EVENTS_EMAIL}`} className="underline decoration-dotted underline-offset-4">
              {EVENTS_EMAIL}
            </a>
            .
          </>
        )}
      </p>
    </form>
  );
}

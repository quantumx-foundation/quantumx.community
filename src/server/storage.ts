import "server-only";
import { AwsClient } from "aws4fetch";

/**
 * The admin portal's private Neon Object Storage bucket (S3 API, path-style).
 *
 * Netlify reserves AWS_* (Lambda sets its own keys), so hosted builds use
 * STORAGE_*; locally `neon env pull` writes AWS_*. All four come from one set,
 * so Lambda's keys are never mixed in.
 */
function config() {
  const env = process.env;
  const [endpoint, id, secret, region] = env.STORAGE_ENDPOINT
    ? [env.STORAGE_ENDPOINT, env.STORAGE_ACCESS_KEY_ID, env.STORAGE_SECRET_ACCESS_KEY, env.STORAGE_REGION]
    : [env.AWS_ENDPOINT_URL_S3, env.AWS_ACCESS_KEY_ID, env.AWS_SECRET_ACCESS_KEY, env.AWS_REGION];
  if (!endpoint || !id || !secret) return null;
  return { endpoint: endpoint.replace(/\/$/, ""), id, secret, region: region || "auto", bucket: env.STORAGE_BUCKET || "uploads" };
}

let client: AwsClient | null = null;

/** A signed request for one object, or null when storage isn't configured. */
export async function storageFetch(key: string, init: RequestInit = {}) {
  const c = config();
  if (!c) return null;
  client ??= new AwsClient({ accessKeyId: c.id, secretAccessKey: c.secret, service: "s3", region: c.region });
  const path = key.split("/").map(encodeURIComponent).join("/");
  // Sign, then send the body ourselves: client.fetch hands fetch a Request,
  // whose body Next's fetch streams without a length, and storage answers 501.
  const signed = await client.sign(`${c.endpoint}/${c.bucket}/${path}`, init);
  return fetch(signed.url, { method: signed.method, headers: signed.headers, body: init.body, cache: "no-store" });
}

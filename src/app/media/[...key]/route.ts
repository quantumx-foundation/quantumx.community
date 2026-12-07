import { storageFetch } from "@/server/storage";

/**
 * Public images for the site's listings (events, news, speakers), streamed
 * from the admin portal's bucket. Only keys under public/ are served: applicant
 * photos and other uploads in the same bucket are never reachable from here.
 * A key never changes content (a new image gets a new key), so the CDN may
 * keep each one for a year.
 */
export async function GET(_request: Request, { params }: RouteContext<"/media/[...key]">) {
  const key = (await params).key.join("/");
  if (!key.startsWith("public/") || key.split("/").some((part) => part === "" || part === "." || part === "..")) {
    return new Response("Not found", { status: 404 });
  }
  const response = await storageFetch(key);
  if (!response || response.status === 404 || response.status === 403) return new Response("Not found", { status: 404 });
  if (!response.ok || !response.body) return new Response("Image unavailable", { status: 502 });
  const type = response.headers.get("content-type") ?? "";
  if (!type.startsWith("image/")) return new Response("Not found", { status: 404 });
  return new Response(response.body, {
    headers: {
      "Content-Type": type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

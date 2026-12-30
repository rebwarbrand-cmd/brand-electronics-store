import { loadFeed } from "./feed.ts";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "apikey, authorization, content-type, x-client-info",
};

let pending: ReturnType<typeof loadFeed> | undefined;
let expires = 0;

// Public storefront feed. Only this server can read the Instagram token.
Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers });
  if (request.method !== "GET") return new Response(null, { status: 405, headers });
  const token = Deno.env.get("INSTAGRAM_ACCESS_TOKEN");
  if (!token) return Response.json({ error: "not_configured" }, { status: 503, headers });
  try {
    if (!pending || Date.now() >= expires) {
      expires = Date.now() + 300_000;
      pending = loadFeed(token).catch((error) => {
        expires = Date.now() + 30_000;
        throw error;
      });
    }
    return Response.json(await pending, { headers: { ...headers, "Cache-Control": "public, max-age=60" } });
  } catch {
    return Response.json({ error: "feed_unavailable" }, { status: 502, headers });
  }
});

// Vercel Function: proxies a small, allowlisted set of Last.fm calls and adds
// the API key server-side, so the key never reaches the browser.
// Requires the LASTFM_API_KEY environment variable (do NOT prefix it with VITE_).

const LASTFM_ENDPOINT = "https://ws.audioscrobbler.com/2.0/";

const ALLOWED_METHODS = new Set([
  "user.getinfo",
  "user.getrecenttracks",
  "user.gettopartists",
  "user.gettoptracks",
  "user.gettopalbums",
  "artist.gettoptags",
]);

const ALLOWED_PARAMS = new Set([
  "method",
  "user",
  "artist",
  "period",
  "limit",
  "page",
  "from",
  "to",
]);

const MAX_LIMIT = 200;
const MAX_PAGE = 100;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export default {
  async fetch(request) {
    if (request.method !== "GET") {
      return json({ error: 0, message: "Method not allowed" }, 405);
    }

    const apiKey = process.env.LASTFM_API_KEY;
    if (!apiKey) {
      return json({ error: 0, message: "Server is missing LASTFM_API_KEY" }, 500);
    }

    const incoming = new URL(request.url).searchParams;
    const method = incoming.get("method");
    if (!method || !ALLOWED_METHODS.has(method)) {
      return json({ error: 0, message: "Method not allowed" }, 400);
    }

    const outgoing = new URLSearchParams();
    for (const [key, value] of incoming) {
      if (ALLOWED_PARAMS.has(key)) outgoing.set(key, value);
    }

    // Clamp paging values so the endpoint can't be used for huge pulls.
    const limit = Number(outgoing.get("limit"));
    if (outgoing.has("limit") && !(limit >= 1 && limit <= MAX_LIMIT)) {
      outgoing.set("limit", String(MAX_LIMIT));
    }
    const page = Number(outgoing.get("page"));
    if (outgoing.has("page") && !(page >= 1 && page <= MAX_PAGE)) {
      return json({ error: 0, message: "Invalid page" }, 400);
    }

    outgoing.set("api_key", apiKey);
    outgoing.set("format", "json");

    let upstream;
    try {
      upstream = await fetch(`${LASTFM_ENDPOINT}?${outgoing.toString()}`);
    } catch {
      return json({ error: 0, message: "Could not reach Last.fm" }, 502);
    }

    return new Response(await upstream.text(), {
      status: upstream.status,
      headers: {
        "content-type": "application/json",
        "cache-control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  },
};

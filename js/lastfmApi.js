// Hosted mode: the browser talks to our own /api/lastfm Vercel Function,
// which adds the Last.fm API key server-side. No key lives in the client.

const PROXY_ENDPOINT = "/api/lastfm";

// Kept as exports so unified.js and match.js keep working unchanged.
export function getLastfmApiKey() {
  return "";
}

export function hasLastfmApiKey() {
  return true;
}

export function setLastfmApiKey() {}

export function buildLastfmUrl(params) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      searchParams.set(key, String(value));
    }
  });
  return `${PROXY_ENDPOINT}?${searchParams.toString()}`;
}

export function fetchLastfm(params) {
  return fetch(buildLastfmUrl(params));
}

// The old code opened a "paste your key" modal on key errors. In hosted mode a
// user can't fix that, so just tell them something went wrong.
export function openApiKeyModal(options = {}) {
  console.error("Last.fm request failed:", options.errorMessage || "unknown error");
  window.alert("Last.fm is unavailable right now. Please try again later.");
}

export function initApiKeyManager() {}

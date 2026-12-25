import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { mergeSeasonFixtures } from "./football-data.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const FALLBACK_PATH = resolve(here, "../matchday.json");
const PORT = Number(process.env.PORT || 10000);
const TOKEN = process.env.FOOTBALL_DATA_TOKEN || "";
const ALLOWED_ORIGIN = process.env.CORS_ORIGIN || "https://lazio-daily.onrender.com";
const REFRESH_INTERVAL = 6 * 60 * 60 * 1000;
let cachedCalendar = null;
let lastRefreshAt = null;
let lastRefreshError = null;
let refreshInFlight = null;

async function readFallback() {
  const fallbackUrl = process.env.FALLBACK_CALENDAR_URL || "https://lazio-daily.onrender.com/matchday.json";
  try {
    const response = await fetch(fallbackUrl, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (response.ok) {
      const remote = await response.json();
      if (remote.season === "2026/2027" && Array.isArray(remote.fixtures) && remote.fixtures.length === 38) return remote;
    }
  } catch { /* use the repository snapshot if the static site is unavailable */ }
  return JSON.parse(await readFile(FALLBACK_PATH, "utf8"));
}

async function refreshCalendar() {
  if (!TOKEN) throw new Error("FOOTBALL_DATA_TOKEN is not configured.");
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    const url = "https://api.football-data.org/v4/teams/110/matches?season=2026";
    const response = await fetch(url, {
      headers: { "X-Auth-Token": TOKEN, "Accept": "application/json" },
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) {
      const error = new Error("Football data provider returned HTTP " + response.status + ".");
      error.status = response.status;
      throw error;
    }
    const payload = await response.json();
    if (!Array.isArray(payload.matches)) throw new Error("Unexpected football-data.org response.");
    const fallback = await readFallback();
    const next = mergeSeasonFixtures(fallback, payload.matches);
    if (next.fixtures.length !== 38 || new Set(next.fixtures.map(item => item.roundNumber)).size !== 38) {
      throw new Error("Merged season calendar failed the 38-round integrity check.");
    }
    cachedCalendar = next;
    lastRefreshAt = next.fetchedAt;
    lastRefreshError = null;
    return next;
  })();
  try { return await refreshInFlight; }
  catch (error) { lastRefreshError = error.message; throw error; }
  finally { refreshInFlight = null; }
}

function sendJson(response, status, body, origin) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=300, stale-while-revalidate=1800",
    "Access-Control-Allow-Origin": origin,
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff"
  });
  response.end(JSON.stringify(body));
}

const server = createServer(async (request, response) => {
  const origin = request.headers.origin || ALLOWED_ORIGIN;
  if (origin !== ALLOWED_ORIGIN && origin !== "http://localhost:3000") {
    sendJson(response, 403, { error: "origin_not_allowed" }, ALLOWED_ORIGIN);
    return;
  }
  if (request.method === "OPTIONS") {
    response.writeHead(204, {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin"
    });
    response.end();
    return;
  }
  const path = new URL(request.url, "http://localhost").pathname;
  if (request.method === "GET" && path === "/healthz") {
    sendJson(response, 200, {
      status: "ok",
      providerConfigured: Boolean(TOKEN),
      hasCalendarCache: Boolean(cachedCalendar),
      lastRefreshAt,
      lastRefreshError
    }, origin);
    return;
  }
  if (request.method === "GET" && path === "/api/fixtures") {
    if (!cachedCalendar) {
      try { cachedCalendar = await readFallback(); }
      catch { sendJson(response, 503, { error: "calendar_unavailable" }, origin); return; }
    }
    const stale = !lastRefreshAt || Date.now() - Date.parse(lastRefreshAt) > REFRESH_INTERVAL;
    if (stale) {
      if (TOKEN) {
        try { await refreshCalendar(); }
        catch (error) {
          if (!cachedCalendar) { sendJson(response, 503, { error: "provider_unavailable" }, origin); return; }
        }
      } else {
        try { cachedCalendar = await readFallback(); lastRefreshAt = new Date().toISOString(); }
        catch { /* keep the last cached calendar */ }
      }
    }
    sendJson(response, 200, {
      ...cachedCalendar,
      refresh: {
        providerConfigured: Boolean(TOKEN),
        lastRefreshAt,
        stale: !lastRefreshAt || Date.now() - Date.parse(lastRefreshAt) > REFRESH_INTERVAL,
        ...(lastRefreshError ? { warning: "Latest provider refresh failed; showing last available calendar." } : {})
      }
    }, origin);
    return;
  }
  sendJson(response, 404, { error: "not_found" }, origin);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("LAZIO DAILY data API listening on " + PORT);
  readFallback().then(data => {
    cachedCalendar = data;
    lastRefreshAt = new Date().toISOString();
    if (TOKEN) refreshCalendar().catch(error => console.error("Initial fixture refresh failed:", error.message));
  }).catch(error => {
    lastRefreshError = "Static fallback could not be loaded: " + error.message;
  });
  setInterval(() => {
    if (TOKEN) refreshCalendar().catch(error => console.error("Scheduled fixture refresh failed:", error.message));
  }, REFRESH_INTERVAL).unref();
});

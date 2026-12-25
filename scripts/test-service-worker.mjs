import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Script, createContext } from "node:vm";

const source = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const handlers = {};
const origin = "https://lazio-daily.test";
const stored = new Map();
const cacheNames = new Set(["lazio-daily-shell-v0", "unrelated-cache"]);
const deleted = [];
let onlineResponse = null;

function keyOf(input) {
  if (typeof input === "string") return new URL(input, origin).href;
  return input.url;
}

const cache = {
  async addAll(paths) {
    for (const path of paths) stored.set(keyOf(path), new Response("cached " + path));
  },
  async put(request, response) {
    stored.set(keyOf(request), response.clone());
  },
  async match(request) {
    const response = stored.get(keyOf(request));
    return response ? response.clone() : undefined;
  }
};

const caches = {
  async open(name) {
    cacheNames.add(name);
    return cache;
  },
  async match(request) {
    return cache.match(request);
  },
  async keys() {
    return [...cacheNames];
  },
  async delete(name) {
    deleted.push(name);
    return cacheNames.delete(name);
  }
};

const self = {
  location: { origin },
  clients: { async claim() {} },
  async skipWaiting() {},
  addEventListener(type, callback) {
    handlers[type] = callback;
  }
};

const context = createContext({ self, caches, URL, Request, Response, fetch: async () => {
  if (onlineResponse) return onlineResponse.clone();
  throw new Error("Simulated offline connection");
} });
new Script(source, { filename: "sw.js" }).runInContext(context);

assert.equal(typeof handlers.install, "function", "Service worker install handler is missing.");
assert.equal(typeof handlers.activate, "function", "Service worker activate handler is missing.");
assert.equal(typeof handlers.fetch, "function", "Service worker fetch handler is missing.");

let installPromise;
handlers.install({ waitUntil(promise) { installPromise = promise; } });
await installPromise;
assert.ok(stored.has(origin + "/"), "The app entry page should be pre-cached.");
assert.ok(stored.has(origin + "/manifest.webmanifest"), "The manifest should be pre-cached.");
assert.ok(stored.has(origin + "/icon.svg"), "The app icon should be pre-cached.");
assert.ok(stored.has(origin + "/matchday.json"), "The official fixture data should be pre-cached.");

let activatePromise;
handlers.activate({ waitUntil(promise) { activatePromise = promise; } });
await activatePromise;
assert.ok(deleted.includes("lazio-daily-shell-v0"), "Old LAZIO DAILY cache versions should be removed.");
assert.ok(cacheNames.has("unrelated-cache"), "Unrelated site caches must be preserved.");

let offlineResponsePromise;
handlers.fetch({
  request: { url: origin + "/", method: "GET", mode: "navigate" },
  respondWith(promise) { offlineResponsePromise = promise; }
});
const offlineResponse = await offlineResponsePromise;
assert.equal(offlineResponse.status, 200, "Offline navigation should return the cached app.");

assert.equal(await offlineResponse.text(), "cached /", "Offline navigation should use the cached app shell.");

let fixtureResponsePromise;
handlers.fetch({
  request: { url: origin + "/matchday.json", method: "GET", mode: "cors" },
  respondWith(promise) { fixtureResponsePromise = promise; }
});
const offlineFixtureResponse = await fixtureResponsePromise;
assert.equal(await offlineFixtureResponse.text(), "cached /matchday.json", "Offline mode should serve the cached official fixture.");

onlineResponse = new Response('{"id":"updated-fixture"}', { status: 200 });
let refreshPromise;
handlers.fetch({
  request: { url: origin + "/matchday.json", method: "GET", mode: "cors" },
  respondWith(promise) { refreshPromise = promise; }
});
const refreshedFixture = await refreshPromise;
assert.equal(await refreshedFixture.text(), '{"id":"updated-fixture"}', "Online requests should refresh fixture data.");

onlineResponse = null;
let refreshedOfflinePromise;
handlers.fetch({
  request: { url: origin + "/matchday.json", method: "GET", mode: "cors" },
  respondWith(promise) { refreshedOfflinePromise = promise; }
});
const refreshedOfflineFixture = await refreshedOfflinePromise;
assert.equal(await refreshedOfflineFixture.text(), '{"id":"updated-fixture"}', "The refreshed fixture should remain available offline.");


let intercepted = false;
handlers.fetch({
  request: { url: "https://third-party.test/image.png", method: "GET", mode: "no-cors" },
  respondWith() { intercepted = true; }
});
assert.equal(intercepted, false, "Cross-origin requests must not be intercepted.");

intercepted = false;
handlers.fetch({
  request: { url: origin + "/submit", method: "POST", mode: "cors" },
  respondWith() { intercepted = true; }
});
assert.equal(intercepted, false, "Non-GET requests must not be cached.");

console.log("Service worker tests passed: install cache, safe activation cleanup, offline navigation, fixture refresh/fallback and request boundaries.");

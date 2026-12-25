import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Script } from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const manifest = JSON.parse(readFileSync(new URL("../manifest.webmanifest", import.meta.url), "utf8"));
const serviceWorker = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const fixture = JSON.parse(readFileSync(new URL("../matchday.json", import.meta.url), "utf8"));
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(match => match[1]);

assert.ok(scripts.length >= 2, "Expected game and localization scripts.");
new Script(serviceWorker, { filename: "sw.js" });
for (const [index, source] of scripts.entries()) {
  new Script(source, { filename: "inline-script-" + (index + 1) + ".js" });
}

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(new Set(ids).size, ids.length, "HTML ids must be unique.");
const idSet = new Set(ids);
const referencedIds = [...scripts.join("\n").matchAll(/\$\("([A-Za-z0-9_-]+)"\)/g)].map(match => match[1]);
for (const id of referencedIds) assert.ok(idSet.has(id), "Script references missing element #" + id);

for (const id of ["languageSelect", "startToday", "cardQuiz", "cardMemory", "cardPick", "collection", "modalBackdrop", "modalContinue", "xpTrack", "matchdayPanel", "matchdayTitle", "matchdayStatus", "matchdayHome", "matchdayAway", "matchdayCompetition", "matchdayDate", "matchdayVenue", "matchdayCountdown", "matchdayRitualBtn", "matchdayOfficialLink"]) {
  assert.ok(idSet.has(id), "Required app element #" + id + " is missing.");
}
for (const code of ["en", "ru", "it"]) assert.ok(html.includes('<option value="' + code + '">'), "Missing " + code + " language option.");
assert.ok(html.includes("const dictionaries={ru:"), "Russian translations must be present.");
assert.ok(html.includes("it:{"), "Italian translations must be present.");
assert.ok(html.includes("navigator.language"), "First visit should use the supported browser language.");
assert.ok(html.includes('localStorage.setItem("lazioDaily.lang",language)'), "Selected language should persist.");
assert.ok(html.includes("observer.observe(document.body"), "Dynamic UI changes should be translated.");
assert.ok(html.includes("state.xp+=10"), "Successful daily tasks should award XP.");
assert.ok(html.includes('$("modalContinue").classList.remove("hidden")'), "Feedback must stay visible until Continue.");
assert.ok(html.includes("state.days[day].quiz=true"), "Quiz completion must be saved.");
const quizStart = html.indexOf("const quizBank = [");
const quizEnd = html.indexOf("const picks =", quizStart);
assert.equal((html.slice(quizStart, quizEnd).match(/\{q:/g) || []).length, 16, "The daily quiz should contain 16 historical questions.");
const factsStart = html.indexOf("const facts=[");
const factsEnd = html.indexOf("];", factsStart);
assert.equal((html.slice(factsStart, factsEnd).match(/\{t:/g) || []).length, 7, "The daily memory bank should contain 7 facts.");
assert.ok(html.includes("dayNumber()%quizBank.length") && html.includes("dayNumber()%facts.length"), "Daily content rotation should use the stable date index.");
assert.ok(html.includes("Object.assign(dictionaries.ru,") && html.includes("Object.assign(dictionaries.it,"), "Expanded content must extend both translations.");
assert.ok(html.includes("Какой спортивной организацией изначально была «Лацио»?"), "New questions must be translated into Russian.");
assert.ok(html.includes("Come quale tipo di società nacque originariamente la Lazio?"), "New questions must be translated into Italian.");
assert.ok(html.includes("state.days[day]={quiz:state.days[day].quiz===true"), "Daily save data must be normalized.");
assert.ok(html.includes("@media(max-width:720px)"), "Mobile layout breakpoint is required.");
assert.ok(html.includes("safe-area-inset-bottom"), "Bottom navigation must respect mobile safe areas.");
assert.ok(html.includes("flex-wrap:wrap"), "Header controls must wrap on narrow screens.");
assert.ok(html.includes("matchdayCopy={"), "Matchday mode must provide localized interface copy.");
assert.ok(html.includes("JOIN MATCHDAY RITUAL") && html.includes("ПРОЙТИ РИТУАЛ МАТЧДЭЯ") && html.includes("PARTECIPA AL RITUALE"), "The matchday ritual must be available in all three languages.");
assert.ok(html.includes("state.matchdays[matchdayFixture.id]=String(i)"), "The matchday ritual choice must be saved per fixture.");
assert.ok(html.includes("setInterval(()=>{") && html.includes("renderMatchday();renderCalendar();") && html.includes("},60000)"), "The match countdown and upcoming fixture should refresh once per minute.");
assert.ok(html.includes('fetch("/matchday.json",{cache:"no-cache"})'), "The static fixture snapshot must remain the first-load fallback.");
assert.ok(html.includes('https://lazio-daily-data.onrender.com/api/fixtures'), "The app must use the server-side fixture API.");
assert.ok(html.includes("async function refreshSeasonFromApi()"), "The app must refresh fixtures from the server API.");
assert.ok(html.includes("AbortSignal.timeout(75000)"), "The API refresh must be bounded so a cold server cannot block the app.");
assert.ok(html.includes("applySeasonData(validateSeasonData(await response.json()))"), "Static and API calendars must share validation.");
assert.ok(!html.includes("FOOTBALL_DATA_TOKEN"), "Provider secrets must never appear in browser code.");
assert.ok(html.includes('source.hostname==="sslazio.it"||source.hostname.endsWith(".sslazio.it")'), "Only official Lazio domains may be used as fixture sources.");
assert.equal(fixture.season, "2026/2027");
assert.equal(fixture.competition, "Serie A");
assert.equal(fixture.fixtures.length, 38, "The calendar must contain all 38 league rounds.");
assert.equal(new Set(fixture.fixtures.map(item => item.roundNumber)).size, 38, "Every round must appear exactly once.");
assert.equal(fixture.fixtures[16].homeTeam, "Fiorentina");
assert.equal(fixture.fixtures[16].awayTeam, "Lazio");
assert.equal(fixture.fixtures[16].kickoff, "2027-01-02T14:00:00+01:00");
assert.equal(fixture.fixtures[16].timeZone, "Europe/Rome");
assert.equal(fixture.fixtures[16].date, "2027-01-02");
assert.equal(new URL(fixture.sourceUrl).hostname, "www.sslazio.it");
assert.ok(fixture.verifiedAt && fixture.note, "Season source and verification date must be documented.");
assert.ok(fixture.fixtures.slice(21).every(item => item.kickoff === null), "Unconfirmed kick-off times must remain null.");
assert.ok(fixture.fixtures.slice(0,16).every(item => item.status === "finished" && item.score), "Completed match results must be present.");
assert.ok(html.includes('id="calendarPanel"') && html.includes('id="fixtureList"') && html.includes('id="calendarFilter"'), "Full calendar UI and filter must exist.");
assert.ok(html.includes('data.fixtures.length!==38'), "Runtime validation must reject incomplete season calendars.");
assert.ok(html.includes('function renderCalendar()'), "Calendar rendering must be implemented.");
assert.ok(html.includes('fixtureStarted(f)'), "Date-only fixtures must not require fabricated kick-off times.");
assert.ok(html.includes('c.tbd'), "Unconfirmed times must be clearly labelled.");
assert.ok(html.includes('navigator.serviceWorker.register("/sw.js",{scope:"/"})'), "The page must register the offline service worker.");
assert.ok(idSet.has("networkStatus"), "A connection status element is required.");
assert.ok(html.includes('name="apple-mobile-web-app-capable"'), "iOS web-app metadata should be present.");
assert.ok(serviceWorker.includes('const APP_SHELL = ["/", "/manifest.webmanifest", "/icon.svg", "/matchday.json"]'), "The service worker must pre-cache the app shell and fixture data.");
assert.ok(serviceWorker.includes('url.pathname === "/matchday.json"'), "Fixture data should refresh from the network and fall back to cache offline.");
assert.ok(serviceWorker.includes('request.mode === "navigate"'), "Navigation should use a network-first offline fallback.");
assert.ok(serviceWorker.includes('url.origin !== self.location.origin'), "The service worker must ignore cross-origin requests.");
assert.ok(serviceWorker.includes('request.method !== "GET"'), "The service worker must not cache non-GET requests.");
assert.ok(serviceWorker.includes('key.startsWith("lazio-daily-shell-")'), "Versioned LAZIO DAILY caches should be cleaned up on activation.");
assert.equal(manifest.name, "LAZIO DAILY");
assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0);

console.log("LAZIO DAILY validation passed.");
console.log("Checked " + scripts.length + " inline scripts, " + ids.length + " unique element IDs, 3 language options, persistence, task feedback and mobile layout markers.");

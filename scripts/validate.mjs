import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Script } from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const manifest = JSON.parse(readFileSync(new URL("../manifest.webmanifest", import.meta.url), "utf8"));
const scripts = [...html.matchAll(/<script\\b[^>]*>([\\s\\S]*?)<\\/script>/gi)].map(match => match[1]);

assert.ok(scripts.length >= 2, "Expected the game logic and localization scripts.");
for (const [index, source] of scripts.entries()) {
  new Script(source, { filename: `inline-script-${index + 1}.js` });
}

const ids = [...html.matchAll(/\\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(new Set(ids).size, ids.length, "HTML ids must be unique.");
const idSet = new Set(ids);
const referencedIds = [...scripts.join("\\n").matchAll(/\\$\\("([A-Za-z0-9_-]+)"\\)/g)].map(match => match[1]);
for (const id of referencedIds) assert.ok(idSet.has(id), `Script references missing element #${id}`);

for (const id of ["languageSelect", "startToday", "cardQuiz", "cardMemory", "cardPick", "collection", "modalBackdrop", "modalContinue", "xpTrack"]) {
  assert.ok(idSet.has(id), `Required app element #${id} is missing.`);
}
for (const code of ["en", "ru", "it"]) assert.ok(html.includes(`<option value="${code}">`), `Missing ${code} language option.`);
assert.match(html, /const dictionaries=\\{ru:/, "Russian translations must be present.");
assert.match(html, /it:\\{/, "Italian translations must be present.");
assert.ok(html.includes("navigator.language"), "First visit should use the browser language when supported.");
assert.ok(html.includes('localStorage.setItem("lazioDaily.lang",language)'), "Selected language should persist.");
assert.ok(html.includes("observer.observe(document.body"), "Dynamic UI changes should be translated.");
assert.ok(html.includes('state.xp+=10'), "Successful daily tasks should award XP.");
assert.ok(html.includes('$("modalContinue").classList.remove("hidden")'), "Feedback must remain visible until Continue.");
assert.ok(html.includes("state.days[day].quiz=true"), "Quiz completion must be saved.");
assert.ok(html.includes("state.days[day]={quiz:state.days[day].quiz===true"), "Daily save data must be normalized before use.");
assert.match(html, /@media\\(max-width:720px\\)/, "Mobile layout breakpoint is required.");
assert.match(html, /safe-area-inset-bottom/, "Bottom navigation must respect mobile safe areas.");
assert.ok(html.includes("flex-wrap:wrap"), "Header controls must wrap on narrow screens.");
assert.equal(manifest.name, "LAZIO DAILY");
assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0);

console.log("LAZIO DAILY validation passed.");
console.log(`Checked ${scripts.length} inline scripts, ${ids.length} unique element IDs, 3 language options, app persistence, task feedback and mobile layout markers.`);

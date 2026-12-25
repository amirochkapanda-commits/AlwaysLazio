import assert from "node:assert/strict";
import { mapProviderMatch, mergeSeasonFixtures } from "../server/football-data.mjs";
import { readFile } from "node:fs/promises";

const fallback = JSON.parse(await readFile(new URL("../matchday.json", import.meta.url), "utf8"));
const providerMatch = {
  competition: { code: "SA" },
  matchday: 17,
  utcDate: "2027-01-02T13:00:00Z",
  status: "SCHEDULED",
  homeTeam: { name: "ACF Fiorentina", shortName: "Fiorentina" },
  awayTeam: { name: "SS Lazio", shortName: "Lazio" },
  venue: "Stadio Artemio Franchi",
  score: { fullTime: { home: null, away: null } }
};
const mapped = mapProviderMatch(providerMatch);
assert.equal(mapped.roundNumber, 17);
assert.equal(mapped.date, "2027-01-02");
assert.equal(mapped.kickoff, "2027-01-02T13:00:00Z");
assert.equal(mapped.homeTeam, "Fiorentina");
assert.equal(mapped.awayTeam, "Lazio");
assert.equal(mapped.venue, "Stadio Artemio Franchi");
assert.equal(mapped.score, undefined);
assert.equal(mapProviderMatch({ ...providerMatch, competition: { code: "CL" } }), null);

const finished = mapProviderMatch({
  ...providerMatch, status: "FINISHED",
  score: { fullTime: { home: 1, away: 2 } }
});
assert.deepEqual(finished.score, { home: 1, away: 2 });
const merged = mergeSeasonFixtures(fallback, [providerMatch, {
  ...providerMatch, matchday: 18, utcDate: "2027-01-06T18:45:00Z",
  homeTeam: { name: "SS Lazio", shortName: "Lazio" },
  awayTeam: { name: "FC Internazionale Milano", shortName: "Inter" }
}], "2026-12-26T12:00:00.000Z");
assert.equal(merged.fixtures.length, 38);
assert.equal(merged.fixtures[16].kickoff, "2027-01-02T13:00:00Z");
assert.equal(merged.fixtures[17].homeTeam, "Lazio");
assert.equal(merged.fixtures[17].awayTeam, "Inter");
assert.equal(merged.fixtures[16].status, "scheduled");
assert.equal(merged.provider, "football-data.org");
assert.throws(() => mergeSeasonFixtures({ ...fallback, fixtures: [] }, [providerMatch]));
console.log("Football-data mapping tests passed.");

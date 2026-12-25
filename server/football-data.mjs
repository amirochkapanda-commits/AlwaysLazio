const TEAM_ID = 110;
const COMPETITION_CODE = "SA";
const TIME_ZONE = "Europe/Rome";

function slug(value) {
  return String(value || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function dateInRome(isoDate) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date(isoDate));
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return values.year + "-" + values.month + "-" + values.day;
}

export function mapProviderMatch(match) {
  if (!match || match.competition?.code !== COMPETITION_CODE) return null;
  const roundNumber = Number(match.matchday);
  const homeTeam = match.homeTeam?.shortName || match.homeTeam?.name;
  const awayTeam = match.awayTeam?.shortName || match.awayTeam?.name;
  const utcDate = match.utcDate;
  if (!Number.isInteger(roundNumber) || roundNumber < 1 || roundNumber > 38 ||
      !homeTeam || !awayTeam || !utcDate || !Number.isFinite(Date.parse(utcDate))) return null;

  const statusMap = {
    FINISHED: "finished",
    IN_PLAY: "live",
    PAUSED: "live",
    SCHEDULED: "scheduled",
    TIMED: "scheduled",
    POSTPONED: "postponed",
    SUSPENDED: "postponed",
    CANCELLED: "cancelled"
  };
  const status = statusMap[match.status] || "scheduled";
  const scoreHome = match.score?.fullTime?.home;
  const scoreAway = match.score?.fullTime?.away;
  const hasScore = Number.isInteger(scoreHome) && Number.isInteger(scoreAway);
  const result = {
    id: "serie-a-2026-27-md" + roundNumber + "-" + slug(homeTeam) + "-" + slug(awayTeam),
    roundNumber,
    date: dateInRome(utcDate),
    homeTeam,
    awayTeam,
    kickoff: utcDate,
    timeZone: TIME_ZONE,
    competition: "Serie A",
    status,
    ...(match.venue ? { venue: match.venue } : {}),
    ...(status === "finished" && hasScore ? { score: { home: scoreHome, away: scoreAway } } : {})
  };
  return result;
}

export function mergeSeasonFixtures(fallback, providerMatches, fetchedAt = new Date().toISOString()) {
  if (!fallback || fallback.season !== "2026/2027" || !Array.isArray(fallback.fixtures) || fallback.fixtures.length !== 38 || new Set(fallback.fixtures.map(item => item.roundNumber)).size !== 38) {
    throw new Error("A valid static 2026/27 fallback calendar is required.");
  }
  const mapped = (Array.isArray(providerMatches) ? providerMatches : [])
    .map(mapProviderMatch).filter(Boolean);
  if (!mapped.length) throw new Error("The provider returned no valid Serie A fixtures.");
  const byRound = new Map(mapped.map(match => [match.roundNumber, match]));
  const fixtures = fallback.fixtures.map(original => {
    const current = byRound.get(original.roundNumber);
    if (!current) return original;
    return { ...original, ...current };
  });
  return {
    ...fallback,
    sourceName: "football-data.org · Serie A",
    provider: "football-data.org",
    providerUrl: "https://www.football-data.org/",
    fetchedAt,
    fixtures
  };
}

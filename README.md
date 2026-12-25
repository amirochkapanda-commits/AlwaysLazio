# LAZIO DAILY

A lightweight, mobile-first daily fan ritual for Lazio supporters.

## Features

- Daily club-history quiz with **16 historical questions** and answer explanations
- Daily Lazio memory reveal with a **7-fact rotation**
- Daily supporter pick
- XP, five progression levels, daily streaks and collectible memories
- Russian, English and Italian interface
- Browser-language detection on first visit, with a saved manual language choice
- Local progress persistence in the current browser
- Responsive layout, installable web-app manifest and offline app shell
- Service worker caches the main page and static app assets after the first online visit
- Offline indicator with Russian, English and Italian labels
- Matchday mode with the next verified Lazio fixture, localized countdown and a one-time supporter ritual
- Official club calendar link and source verification date; no fabricated live scores or results

## Historical content sources

Historical quiz and memory facts are checked against the [official S.S. Lazio club history](https://www.sslazio.it/en/club/storia-del-club/storia), the [official club crest history](https://www.sslazio.it/en/club/storia-del-club/stemma), the [official honours page](https://www.sslazio.it/en/club/storia-del-club/palmares) and [Lega Serie A historical material](https://www.legaseriea.it/serie-a/news/la-lazio-compie-126-anni).

## Run locally

Open `index.html` in a modern browser. No build step or package installation is required.

## Validate changes

Run:

```bash
node scripts/validate.mjs
node scripts/test-service-worker.mjs
```

The GitHub Actions workflow runs both checks on pushes and pull requests targeting `main`. The service-worker test simulates installation, cache cleanup, offline page loading and fixture-data refresh/fallback. The static validator checks the Matchday fixture schema, official source domain, multilingual labels and mobile layout markers.

## Deployment

The repository is connected to a Render Static Site. The publish directory is the repository root (`.`), and pushes to `main` trigger automatic deployment.

## Current limitations

Progress is stored only in the current device/browser. The app shell becomes available offline after the first successful online load and service-worker installation; live fixtures, scores and server sync are not available offline. There is no account system, cross-device synchronization or global leaderboard yet. The current Matchday fixture is a verified static snapshot from the official S.S. Lazio calendar in `matchday.json`; update that file when the club publishes a new schedule. Kick-off times can change. There is no live-score feed or automatic fixture provider, and results are intentionally not fabricated.

LAZIO DAILY is an unofficial fan project and is not affiliated with or endorsed by SS Lazio. Club names and historical references belong to their respective owners.

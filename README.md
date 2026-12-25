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
- Matchday mode with the next Lazio fixture, localized countdown when a kick-off time is confirmed, and a one-time supporter ritual
- Full in-app 2026/27 Serie A calendar with all 38 Lazio rounds, completed results, date/time display, and upcoming/results filters
- Official league/club calendar sources; unconfirmed kick-off times are shown as TBC rather than guessed
- Server-side football-data.org integration with a six-hour refresh interval and static/offline fallback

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

The GitHub Actions workflow runs the static validator, service-worker tests and football-data mapping tests on pushes and pull requests targeting `main`. The service-worker test simulates installation, cache cleanup, offline page loading and fixture-data refresh/fallback. The static validator checks all 38 season fixtures, unique rounds, completed results, unconfirmed-time handling, server API wiring, secret isolation, official source domains, multilingual labels and mobile layout markers.

## Deployment

The repository is connected to a Render Static Site. The publish directory is the repository root (`.`), and pushes to `main` trigger automatic deployment.

## Current limitations

Progress is stored only in the current device/browser. The app shell becomes available offline after the first successful online load and service-worker installation; live fixtures, scores and server sync are not available offline. There is no account system, cross-device synchronization or global leaderboard yet. The full 2026/27 Lazio Serie A schedule is stored in `matchday.json` and rendered inside the app. Results for completed rounds and confirmed dates are included. Kick-off times that have not been officially published remain `null` and display as TBC. This dataset remains the offline fallback. The `lazio-daily-data` Render web service can refresh it from football-data.org every six hours when `FOOTBALL_DATA_TOKEN` is configured. The free provider tier delays scores and schedule updates; this is not a live-score feed. If the provider is unavailable, the app keeps using the bundled snapshot.

LAZIO DAILY is an unofficial fan project and is not affiliated with or endorsed by SS Lazio. Club names and historical references belong to their respective owners.

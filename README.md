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
- Responsive layout, installable web-app manifest and offline app shell\n- Service worker caches the main page and static app assets after the first online visit\n- Offline indicator with Russian, English and Italian labels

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

The GitHub Actions workflow runs both checks on pushes and pull requests targeting `main`. The service-worker test simulates installation, cache cleanup and an offline page request.

## Deployment

The repository is connected to a Render Static Site. The publish directory is the repository root (`.`), and pushes to `main` trigger automatic deployment.

## Current limitations

Progress is stored only in the current device/browser. The app shell becomes available offline after the first successful online load and service-worker installation; live fixtures, scores and server sync are not available offline. There is no account system, cross-device synchronization or global leaderboard yet. Match fixtures and live scores are intentionally not fabricated.

LAZIO DAILY is an unofficial fan project and is not affiliated with or endorsed by SS Lazio. Club names and historical references belong to their respective owners.

# LAZIO DAILY

A lightweight, mobile-first daily fan ritual for Lazio supporters.

## Features

- Daily club-history quiz with answer explanations
- Daily Lazio memory reveal
- Daily supporter pick
- XP, five progression levels, daily streaks and collectible memories
- Russian, English and Italian interface
- Browser-language detection on first visit, with a saved manual language choice
- Local progress persistence in the current browser
- Responsive layout and installable web-app manifest

## Run locally

Open `index.html` in a modern browser. No build step or package installation is required.

## Validate changes

Run:

```bash
node scripts/validate.mjs
```

The GitHub Actions workflow runs the same dependency-free validation on pushes and pull requests targeting `main`.

## Deployment

The repository is connected to a Render Static Site. The publish directory is the repository root (`.`), and pushes to `main` trigger automatic deployment.

## Current limitations

Progress is stored only in the current device/browser. There is no account system, cross-device synchronization or global leaderboard yet. Match fixtures and live scores are intentionally not fabricated.

LAZIO DAILY is an unofficial fan project and is not affiliated with or endorsed by SS Lazio. Club names and historical references belong to their respective owners.

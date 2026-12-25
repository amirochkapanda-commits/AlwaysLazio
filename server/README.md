# LAZIO DAILY fixture API

This service is part of the existing AlwaysLazio repository and is deployed as the `lazio-daily-data` Render web service.

## Runtime

- Node.js 20+, built-in HTTP server and Fetch API; no runtime dependencies.
- Health endpoint: `GET /healthz`.
- Calendar endpoint: `GET /api/fixtures`.
- Allowed browser origin: `https://lazio-daily.onrender.com` (override with `CORS_ORIGIN` if the app domain changes).
- Provider: football-data.org v4, Lazio team ID 110, season start year 2026.
- Refresh interval: six hours; provider requests are never made by browser clients.
- Static `../matchday.json` is the fallback if the provider is not configured or is temporarily unavailable.

## Render environment

Set `FOOTBALL_DATA_TOKEN` in the Render dashboard for this web service. Never add the token to Git, frontend JavaScript, or the static site's environment. The API remains available with the bundled calendar before the token is configured.

Optional: set `CORS_ORIGIN` to the exact public origin of the static site. Set `FALLBACK_CALENDAR_URL` only if the static site's JSON URL changes.

## Local checks

```sh
node ../scripts/test-football-data.mjs
npm start
```

The free football-data.org tier includes Serie A fixtures and schedules but delays score/schedule updates and has a 10 requests/minute limit. The six-hour refresh interval stays well below that limit. The service does not provide live scores.

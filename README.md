# Bucc EV Planner

Plan long-distance EV trips using **only** Buc-ee's locations with open Tesla Superchargers.

## Features

- Trip planner with Tesla vehicle profiles and SoC controls
- Reachability map showing where you can drive from a starting point via Buc-ee's only
- Custom routing engine that treats Buc-ee's Superchargers as the only valid charging stops
- Interactive map of all open Buc-ee's Supercharger locations
- Google Maps export for planned trips
- Shareable trip URLs via query parameters

## Quick start

```bash
npm install
npm approve-scripts better-sqlite3   # first-time native module build
npm run sync-stations              # fetch latest OPEN Buc-ee's sites
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run sync-stations` | Sync OPEN Buc-ee's Superchargers from [supercharge.info](https://supercharge.info) |

## Configuration

Copy `.env.example` to `.env.local`:

```bash
OSRM_URL=https://router.project-osrm.org
```

For production, run a self-hosted OSRM instance to avoid rate limits.

## Example trips

These corridors work well with the current station network:

- Houston, TX → Dallas, TX (via Madisonville Buc-ee's)
- San Antonio, TX → Houston, TX
- Austin, TX → Fort Worth, TX

Many cross-country routes are **not feasible** — the app will explain why and show nearby Buc-ee's stations.

## Data sources

- **Supercharger locations:** [supercharge.info](https://supercharge.info/service/supercharge/allSites), filtered to OPEN Buc-ee's sites
- **Geocoding:** [Nominatim](https://nominatim.openstreetmap.org) (cached server-side)
- **Driving distances:** [OSRM](https://project-osrm.org)

## Project structure

```
app/           # Next.js pages and API routes
components/    # Map, planner form, trip results
lib/           # DB, routing engine, geocoding, vehicle profiles
scripts/       # Station sync utility
data/          # stations.json seed + SQLite cache
```
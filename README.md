# GoAssure — Safety-Focused Travel Planning Platform

GoAssure is a Next.js web application that helps travellers plan safer journeys. It provides route recommendations, real-time safety context, local fare estimates, accommodation search, emergency facility discovery, digital security checks, and community travel experiences — all with transparent data sourcing.

> **Important:** Fares, distances, and accommodation listings are labelled `ESTIMATED` or `DEMO`. Missing incident data does not mean a route is safe — always exercise personal judgement.

---

## Features

| Module | Route | Description |
|--------|-------|-------------|
| Home | `/` | Overview and quick links |
| Trip Planner | `/trip` | Plan a trip with safety-aware route ranking |
| Results | `/results` | Ranked route options on an interactive OSM map |
| Local Fares | `/fares` | Auto-rickshaw / e-rickshaw / taxi fare estimates |
| Safety Centre | `/safety` | Area safety advisory, travel-time warnings, news |
| News | `/news` | Safety-relevant news by location |
| Accommodation | `/accommodation` | Hotels/guesthouses via OpenStreetMap + community reviews |
| Emergency | `/emergency` | Nearby police stations, hospitals, national helplines |
| Security Check | `/security` | URL safety checker — HTTPS, SSRF guard, suspicious patterns |
| Experiences | `/experiences` | Community travel reviews — submit, browse, delete your own |
| Profile | `/profile` | Register / sign in, manage preferences |
| Guide | `/guide` | User documentation |
| Methodology | `/methodology` | Data sources and scoring explanation |

---

## Quick Start (No Database Needed)

```bash
git clone https://github.com/muskanuttam/goassure
cd goassure
npm install
npm run dev
```

The app auto-creates `.goassure-data/store.json` when no `DATABASE_URL` is set. All user data, reviews, and preferences are stored in that local file.

Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variables

Copy `.env.example` to `.env.local` and fill in the values you want. **All variables are optional** — the app works without any of them using local fallbacks.

| Variable | Required | Default / Fallback | Purpose |
|----------|----------|--------------------|---------|
| `DATABASE_URL` | No | Local JSON file | PostgreSQL connection string |
| `SESSION_SECRET` | Recommended | Dev default (insecure) | HMAC-SHA256 signing key for session cookies |
| `MAPBOX_ACCESS_TOKEN` | No | OSRM public API | Server-side route geometry |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | No | OSM tile layer | Client-side map tiles |
| `NEWS_API_KEY` | No | No news feed | Safety news from newsapi.org |
| `GOOGLE_SAFE_BROWSING_API_KEY` | No | Skipped | URL reputation (security check) |

### Setting SESSION_SECRET for production

```bash
openssl rand -hex 32
# paste output as SESSION_SECRET in .env.local
```

---

## Database Setup (PostgreSQL)

If you have PostgreSQL, set `DATABASE_URL` and run:

```bash
npx prisma migrate dev --name init   # creates tables
npx prisma generate                  # generates client
npm run dev
```

For deployment:

```bash
npx prisma migrate deploy
```

---

## Tech Stack

- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript (strict mode)
- **Database:** Prisma 6 + PostgreSQL — with automatic JSON fallback
- **Auth:** scrypt passwords + HMAC-SHA256 session cookies (HttpOnly)
- **Maps:** OpenStreetMap tiles + Mapbox/OSRM routing
- **Styling:** CSS Modules
- **Testing:** Vitest
- **Validation:** Zod

---

## Running Tests

```bash
npm test
```

All 21 tests should pass. Tests cover: auth & multi-user isolation, routing & fare labels, security URL checks, API endpoint integration.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/logout` | Sign out |
| GET | `/api/auth/me` | Current session + preferences |
| GET/POST | `/api/preferences` | User transport & priority preferences |
| POST | `/api/trips/search` | Location resolution + route ranking |
| GET/POST | `/api/trips/history` | Saved trips |
| POST | `/api/fares/estimate` | Local fare calculation |
| GET | `/api/accommodation` | Accommodation search (OSM + demo) |
| GET/POST/DELETE | `/api/reviews` | Community travel experiences |
| GET | `/api/emergency` | Nearby emergency facilities |
| GET | `/api/emergency/search` | Location search for emergency module |
| GET | `/api/locations/search` | Location autocomplete |
| POST | `/api/security-check` | URL safety analysis |
| GET | `/api/news` | Safety news |

---

## Data Transparency Policy

- **Fares** are labelled `ESTIMATED` (within local scope, distance known) or `DEMO` (outside local scope or distance unknown). The label `LIVE` is never used.
- **Routes** are labelled `MAPBOX_LIVE`, `OSRM_LIVE`, or `HAVERSINE_ESTIMATED` depending on the data source used.
- **Accommodation** listings come from OpenStreetMap or a clearly marked demo dataset.
- **Safety** information shows the source and timestamp wherever available. The absence of incident reports does not imply a route is safe.

---

## Development Branch

Active work branch: `feature/goassure-srs-completion`  
Original backup: `backup/pre-srs-completion`

---

## Project Information

**Course project — NIT Kurukshetra**  
Roll No: 125103044  
Branch: IT  
SRS requirements FR-1 through FR-57 implemented.

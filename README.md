# SafeTrip

**Travel smarter. Travel safer.**

A safety-first travel planning MVP scoped to a **10 km radius around NIT Kurukshetra, Haryana**. The app is intentionally built so real transport, routing, incident/news, accommodation, emergency and URL-reputation providers can replace the demo adapters without redesigning the UI.

## Local scope

The reference point is NIT Kurukshetra at approximately **29.94906, 76.817254**. The local product boundary is 10 km from that point. NIT's official site confirms its Kurukshetra, Haryana address; coordinate references are documented separately in the implementation notes.

## What works now

- Responsive SafeTrip landing page
- Trip planner with priorities and preferences
- Best Match / Safest / Cheapest / Fastest views
- Explainable safety-score modal
- Confidence + freshness language
- Local-fare estimate UI marked DEMO
- Safety alerts section marked DEMO
- Accommodation recommendation UI marked DEMO
- India emergency page with official 112 link
- Digital Security Check API for basic URL signals
- Prisma/PostgreSQL schema for production persistence
- API route boundaries for future live integrations
- Configurable scoring engine
- Explicit DEMO DATA labeling so fictional values are not presented as live facts

## Run

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

The UI works without a database because the current mode is explicitly demo mode.

## Production data integrations

### Maps / geocoding / routing

Set:

```env
NEXT_PUBLIC_MAPBOX_TOKEN=...
MAPBOX_ACCESS_TOKEN=...
```

The intended production adapter is Mapbox Search/Geocoding + Directions. Keep all privileged tokens server-side. Mapbox Directions supports driving, traffic-aware driving, walking and cycling profiles.

### Database

Set a managed PostgreSQL URL:

```env
DATABASE_URL=postgresql://...
```

Then:

```bash
npm run db:generate
npm run db:push
```

### News / incidents

Set:

```env
NEWS_API_KEY=...
```

Implement a provider adapter under `services/news` or `lib/api/news`. The ingestion pipeline should store source URL, publication time, location, category, confidence and evidence before any AI summarization.

### AI

Set:

```env
OPENAI_API_KEY=...
```

The AI layer must receive structured retrieved evidence and source URLs. It must never be the origin of an incident, price, review, emergency number or safety score.

### URL reputation

Set:

```env
GOOGLE_SAFE_BROWSING_API_KEY=...
```

The current `/api/security-check` only performs local syntactic checks. Add reputation and redirect analysis behind the same endpoint.

## Suggested production service modules

```text
services/
  transport/
    provider.ts
    mapbox.ts
    demo.ts
  incidents/
    provider.ts
    ingest.ts
    relevance.ts
  accommodation/
    provider.ts
    demo.ts
  emergency/
    provider.ts
  reputation/
    provider.ts
    google-safe-browsing.ts
  ai/
    grounded-summary.ts
```

## Safety scoring

Current engineering default:

- Safety: 50%
- Cost: 20%
- Time: 15%
- Comfort: 15%

These are **configurable engineering defaults, not scientifically validated risk probabilities**. Low-confidence safety data is penalized rather than silently treated as perfect.

## Important safety rule

Never convert absence of incident data into a claim that a location is safe. The UI should say:

> No relevant incidents were identified in the available sources.

not:

> This location is safe.

## Real-data boundary

Do not add fake train schedules, bus schedules, hotel availability, incidents, prices, reviews or safety scores. If a provider is unavailable, return `LIVE_DATA_UNAVAILABLE` and render an explicit unavailable state.

## Verification

```bash
npm run build
```

The application should compile without requiring a live API key. Production deployment should additionally run database migrations and integration tests against provider sandboxes.

## Emergency finder (duplicate project)

The emergency page now uses a simple mobile-first interface centered on the official Indian 112 service and verified nearby POI data.

- `CALL 112` uses `tel:112`; SafeTrip does not claim to place or complete the call.
- Nearby hospitals, police stations, pharmacies, ambulance stations (when mapped), and fire stations are retrieved from OpenStreetMap through Overpass.
- Device geolocation is requested only after the user taps **Use my location**.
- If permission is denied, the app does not guess the user's position. It offers an explicit place search for the supported NIT Kurukshetra area.
- Results include only source-provided names/coordinates; missing addresses or phone numbers are shown as unavailable instead of being invented.
- `View on Map` opens the source coordinates on OpenStreetMap.
- The API enforces the current MVP boundary of approximately 10 km around NIT Kurukshetra.
- The public Nominatim service has strict usage limits and does not permit autocomplete; the search in this MVP is deliberate, user-triggered place search only. For production scale, replace it with a provider you control or a commercial geocoder.

The OpenStreetMap services are best-effort public infrastructure. See the OSMF Nominatim and tile usage policies before production deployment.


## News feature

The News navigation item replaces Safety and uses a location-aware, server-side news provider. The feature does not ship fake current news.

- Live provider: NewsAPI `/v2/everything` for location/travel article discovery.
- Required server-side environment variable: `NEWS_API_KEY`. Never expose it as `NEXT_PUBLIC_*`.
- If the key is missing or the provider fails, SafeTrip shows an explicit unavailable message instead of demo/current-looking news.
- The home page requests browser location where possible. If location is unavailable, the News page uses the last destination saved by Plan a Trip; the News page also accepts `?area=` for an explicit destination.
- Current coordinates are reverse-geocoded server-side with OpenStreetMap Nominatim using a named User-Agent; the public service must not be used for autocomplete or heavy/systematic querying.
- News is filtered and ranked for travel impact, location relevance, seriousness, recency and source/authority hints.
- Best Match details use the Best Match destination rather than the user's current city.

## GoAssure

GoAssure is the repository name for this travel safety application. The project is also referred to as SafeTrip.

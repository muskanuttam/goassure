import { demoLocations, NIT_KKR } from './demo-data';
import { distanceKm } from './geo';

export type ResolvedLocation = {
  name: string;
  lat: number;
  lng: number;
  source: 'LOCAL_CATALOG' | 'MAPBOX' | 'NOMINATIM';
  withinLocalScope: boolean;
  distanceFromNitKm: number;
};

export const KNOWN_LOCATIONS: Array<{ name: string; aliases: string[]; lat: number; lng: number }> = [
  ...demoLocations.map((loc) => ({
    name: loc.name,
    aliases: [loc.name.toLowerCase()],
    lat: loc.lat,
    lng: loc.lng,
  })),
  { name: 'Kurukshetra University', aliases: ['kuk', 'kurukshetra university', 'ku kurukshetra'], lat: 29.9585, lng: 76.8195 },
  { name: 'Jyotisar', aliases: ['jyotisar', 'jyotisar tirth'], lat: 29.9612, lng: 76.7689 },
  { name: 'Sheikh Chilli Tomb', aliases: ['sheikh chilli tomb', 'sheikh chilli'], lat: 29.9781, lng: 76.8273 },
  { name: 'Sector 13 Kurukshetra', aliases: ['sector 13', 'sector 13 kurukshetra'], lat: 29.9742, lng: 76.8548 },
  { name: 'New Bus Stand Kurukshetra', aliases: ['bus stand kurukshetra', 'new bus stand', 'kurukshetra bus stand'], lat: 29.9708, lng: 76.8685 },
  { name: 'Pehowa', aliases: ['pehowa', 'pehowa kurukshetra'], lat: 29.9794, lng: 76.5824 },
  { name: 'Karnal', aliases: ['karnal', 'karnal haryana'], lat: 29.6857, lng: 76.9905 },
  { name: 'Ambala', aliases: ['ambala', 'ambala cantt', 'ambala cantonment'], lat: 30.3358, lng: 76.8375 },
  { name: 'Chandigarh', aliases: ['chandigarh', 'chandigarh railway station', 'isbt chandigarh'], lat: 30.7333, lng: 76.7794 },
  { name: 'New Delhi', aliases: ['new delhi', 'delhi', 'new delhi railway station'], lat: 28.6139, lng: 77.209 },
  { name: 'Panipat', aliases: ['panipat', 'panipat haryana'], lat: 29.3909, lng: 76.9635 },
];

export function isPlausibleLocationName(raw: string): boolean {
  const value = raw.trim();
  if (value.length < 2 || value.length > 120) return false;
  if (/^\d+$/.test(value)) return false; // Pure digits like "12345"
  if (!/[a-zA-Z\u0900-\u097F]/.test(value)) return false; // Must contain letters
  if (/^(.)\1{2,}$/i.test(value.replace(/\s+/g, ''))) return false; // Repeated chars like "aaaa"
  // Reject obvious keyboard mash without vowels on long single words (except known abbreviations like NIT/KUK)
  const words = value.split(/\s+/).filter(Boolean);
  if (words.length === 1 && words[0].length >= 6 && !/[aeiou]/i.test(words[0])) return false;
  return true;
}

export function resolveKnownLocation(query: string): ResolvedLocation | null {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return null;

  const exact = KNOWN_LOCATIONS.find(
    (loc) => loc.name.toLowerCase() === normalized || loc.aliases.includes(normalized)
  );
  const partial =
    exact ||
    KNOWN_LOCATIONS.find(
      (loc) =>
        normalized.length >= 4 &&
        (loc.name.toLowerCase().includes(normalized) ||
          loc.aliases.some((alias) => alias.includes(normalized) || normalized.includes(alias)))
    );

  if (!partial) return null;
  const dist = Number(distanceKm(NIT_KKR, { lat: partial.lat, lng: partial.lng }).toFixed(2));
  return {
    name: partial.name,
    lat: partial.lat,
    lng: partial.lng,
    source: 'LOCAL_CATALOG',
    withinLocalScope: dist <= NIT_KKR.radiusKm,
    distanceFromNitKm: dist,
  };
}

export async function searchLocationsServer(query: string, limit = 5): Promise<ResolvedLocation[]> {
  const clean = query.trim();
  if (!isPlausibleLocationName(clean)) return [];

  const localMatches = KNOWN_LOCATIONS.filter(
    (loc) =>
      loc.name.toLowerCase().includes(clean.toLowerCase()) ||
      loc.aliases.some((a) => a.includes(clean.toLowerCase()))
  ).map((loc): ResolvedLocation => {
    const dist = Number(distanceKm(NIT_KKR, { lat: loc.lat, lng: loc.lng }).toFixed(2));
    return {
      name: loc.name,
      lat: loc.lat,
      lng: loc.lng,
      source: 'LOCAL_CATALOG',
      withinLocalScope: dist <= NIT_KKR.radiusKm,
      distanceFromNitKm: dist,
    };
  });

  const mapboxToken = process.env.MAPBOX_ACCESS_TOKEN?.trim();
  if (mapboxToken) {
    try {
      const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(clean)}.json?access_token=${encodeURIComponent(mapboxToken)}&country=in&limit=${limit}`;
      const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(7000) });
      if (res.ok) {
        const data = (await res.json()) as {
          features?: Array<{ place_name?: string; center?: [number, number] }>;
        };
        const mapboxMatches: ResolvedLocation[] = (data.features || [])
          .filter((f) => f.place_name && Array.isArray(f.center) && f.center.length === 2)
          .map((f) => {
            const [lng, lat] = f.center!;
            const dist = Number(distanceKm(NIT_KKR, { lat, lng }).toFixed(2));
            return {
              name: f.place_name!,
              lat,
              lng,
              source: 'MAPBOX' as const,
              withinLocalScope: dist <= NIT_KKR.radiusKm,
              distanceFromNitKm: dist,
            };
          });
        if (mapboxMatches.length) return mapboxMatches;
      }
    } catch {
      // Fall through to Nominatim / local catalog
    }
  }

  try {
    const params = new URLSearchParams({
      q: clean,
      format: 'jsonv2',
      limit: String(limit),
      countrycodes: 'in',
    });
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
      headers: { 'User-Agent': 'GoAssure/1.0 (location-search)' },
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    });
    if (res.ok) {
      const results = (await res.json()) as Array<{ display_name: string; lat: string; lon: string }>;
      const remoteMatches: ResolvedLocation[] = (
        results
          .map((r) => {
            const lat = Number(r.lat);
            const lng = Number(r.lon);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
            const dist = Number(distanceKm(NIT_KKR, { lat, lng }).toFixed(2));
            return {
              name: r.display_name,
              lat,
              lng,
              source: 'NOMINATIM' as const,
              withinLocalScope: dist <= NIT_KKR.radiusKm,
              distanceFromNitKm: dist,
            };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null) as ResolvedLocation[]
      );
      if (remoteMatches.length) {
        // Put exact local match first if one exists, followed by remote matches
        return localMatches.length ? [localMatches[0], ...remoteMatches.slice(0, limit - 1)] : remoteMatches;
      }
    }
  } catch {
    // Offline or timeout fallback
  }

  return localMatches;
}

export async function resolveLocationServer(query: string): Promise<ResolvedLocation | null> {
  if (!isPlausibleLocationName(query)) return null;
  const known = resolveKnownLocation(query);
  if (known) return known;
  const results = await searchLocationsServer(query, 1);
  return results[0] || null;
}

import { distanceKm } from './geo';

export const NIT_KKR = {
  name: 'NIT Kurukshetra',
  lat: 29.94906,
  lng: 76.817254,
  radiusKm: 10,
} as const;

export type EmergencyCategory = 'hospital' | 'police' | 'pharmacy' | 'ambulance' | 'fire_station';

export type EmergencyFacility = {
  id: string;
  name: string;
  category: EmergencyCategory;
  latitude: number;
  longitude: number;
  address: string | null;
  phone: string | null;
  distanceKm: number;
  source: string;
  sourceUrl: string;
  mapUrl: string;
};

type OverpassElement = {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

const OVERPASS_DEFAULT = 'https://overpass-api.de/api/interpreter';
const USER_AGENT = 'SafeTrip/0.2 emergency-service-finder';

const categoryQueries: Record<EmergencyCategory, string> = {
  hospital: 'nwr["amenity"="hospital"](around:R,LAT,LNG);nwr["healthcare"="hospital"](around:R,LAT,LNG);',
  police: 'nwr["amenity"="police"](around:R,LAT,LNG);',
  pharmacy: 'nwr["amenity"="pharmacy"](around:R,LAT,LNG);',
  ambulance: 'nwr["amenity"="ambulance_station"](around:R,LAT,LNG);nwr["emergency"="ambulance_station"](around:R,LAT,LNG);',
  fire_station: 'nwr["amenity"="fire_station"](around:R,LAT,LNG);',
};

function escapeOverpassNumber(value: number) {
  if (!Number.isFinite(value)) throw new Error('Invalid coordinate');
  return value.toFixed(6);
}

function buildQuery(lat: number, lng: number, radiusMeters: number, category: EmergencyCategory) {
  const template = categoryQueries[category]
    .replaceAll('R', String(radiusMeters))
    .replaceAll('LAT', escapeOverpassNumber(lat))
    .replaceAll('LNG', escapeOverpassNumber(lng));
  return `[out:json][timeout:25];(${template});out center tags;`;
}

function cleanPhone(tags?: Record<string, string>) {
  return tags?.['contact:phone'] || tags?.phone || tags?.['contact:mobile'] || null;
}

function cleanAddress(tags?: Record<string, string>) {
  if (!tags) return null;
  const parts = [
    [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' '),
    tags['addr:suburb'],
    tags['addr:neighbourhood'],
    tags['addr:city'] || tags['addr:town'] || tags['addr:village'],
    tags['addr:state'],
    tags['addr:postcode'],
  ].filter(Boolean);
  return parts.length ? parts.join(', ') : null;
}

function elementPoint(element: OverpassElement) {
  if (element.type === 'node' && element.lat != null && element.lon != null) {
    return { lat: element.lat, lng: element.lon };
  }
  if (element.center) return { lat: element.center.lat, lng: element.center.lon };
  return null;
}

function toFacility(element: OverpassElement, category: EmergencyCategory, user: { lat: number; lng: number }): EmergencyFacility | null {
  const point = elementPoint(element);
  if (!point) return null;
  const tags = element.tags || {};
  const name = tags.name?.trim();
  if (!name) return null;
  const mapUrl = `https://www.openstreetmap.org/?mlat=${point.lat}&mlon=${point.lng}#map=18/${point.lat}/${point.lng}`;
  return {
    id: `osm-${element.type}-${element.id}`,
    name,
    category,
    latitude: point.lat,
    longitude: point.lng,
    address: cleanAddress(tags),
    phone: cleanPhone(tags),
    distanceKm: distanceKm(user, point),
    source: 'OpenStreetMap contributors',
    sourceUrl: 'https://www.openstreetmap.org/copyright',
    mapUrl,
  };
}

export async function fetchEmergencyFacilities(lat: number, lng: number, radiusKm = 10) {
  const endpoint = process.env.OVERPASS_API_URL || OVERPASS_DEFAULT;
  const radiusMeters = Math.min(Math.max(radiusKm, 0.5), 10) * 1000;
  const user = { lat, lng };
  const query = `[out:json][timeout:30];(
    nwr["amenity"="hospital"](around:${radiusMeters},${escapeOverpassNumber(lat)},${escapeOverpassNumber(lng)});
    nwr["healthcare"="hospital"](around:${radiusMeters},${escapeOverpassNumber(lat)},${escapeOverpassNumber(lng)});
    nwr["amenity"="police"](around:${radiusMeters},${escapeOverpassNumber(lat)},${escapeOverpassNumber(lng)});
    nwr["amenity"="pharmacy"](around:${radiusMeters},${escapeOverpassNumber(lat)},${escapeOverpassNumber(lng)});
    nwr["amenity"="ambulance_station"](around:${radiusMeters},${escapeOverpassNumber(lat)},${escapeOverpassNumber(lng)});
    nwr["emergency"="ambulance_station"](around:${radiusMeters},${escapeOverpassNumber(lat)},${escapeOverpassNumber(lng)});
    nwr["amenity"="fire_station"](around:${radiusMeters},${escapeOverpassNumber(lat)},${escapeOverpassNumber(lng)});
  );out center tags;`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'User-Agent': USER_AGENT,
    },
    body: `data=${encodeURIComponent(query)}`,
    cache: 'no-store',
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`Emergency data provider returned ${response.status}`);
  const json = (await response.json()) as { elements?: OverpassElement[] };

  const classify = (element: OverpassElement): EmergencyCategory | null => {
    const tags = element.tags || {};
    if (tags.amenity === 'hospital' || tags.healthcare === 'hospital') return 'hospital';
    if (tags.amenity === 'police') return 'police';
    if (tags.amenity === 'pharmacy') return 'pharmacy';
    if (tags.amenity === 'ambulance_station' || tags.emergency === 'ambulance_station') return 'ambulance';
    if (tags.amenity === 'fire_station') return 'fire_station';
    return null;
  };

  const deduped = new Map<string, EmergencyFacility>();
  for (const element of json.elements || []) {
    const category = classify(element);
    if (!category) continue;
    const facility = toFacility(element, category, user);
    if (facility) deduped.set(facility.id, facility);
  }

  return Array.from(deduped.values()).sort((a, b) => a.distanceKm - b.distanceKm);
}

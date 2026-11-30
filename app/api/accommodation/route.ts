import { NextRequest, NextResponse } from 'next/server';
import { demoHotels, NIT_KKR } from '@/lib/demo-data';
import { distanceKm } from '@/lib/geo';
import { isPlausibleLocationName, resolveLocationServer } from '@/lib/location';
import { listTravelReviews } from '@/lib/store';

export const runtime = 'nodejs';

type OverpassElement = {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

export type AccommodationItem = {
  id: string;
  name: string;
  stayType: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  address: string | null;
  phone: string | null;
  website: string | null;
  osmUrl: string;
  pricePerNight: number | null;
  rating: number | null;
  safetyNote: string;
  source: string;
  isDemo: boolean;
};

function sanitizeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function buildAddress(tags?: Record<string, string>): string | null {
  if (!tags) return null;
  const parts = [
    [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' '),
    tags['addr:suburb'] || tags['addr:neighbourhood'],
    tags['addr:city'] || tags['addr:town'] || tags['addr:village'],
    tags['addr:state'],
  ].filter(Boolean);
  return parts.length ? parts.join(', ') : null;
}

export async function GET(request: NextRequest) {
  const locationQuery = request.nextUrl.searchParams.get('location')?.trim() || '';
  const latParam = request.nextUrl.searchParams.get('lat');
  const lngParam = request.nextUrl.searchParams.get('lng');
  const radiusParam = Number(request.nextUrl.searchParams.get('radiusKm') || '10');
  const radiusKm = Number.isFinite(radiusParam) ? Math.min(Math.max(radiusParam, 1), 10) : 10;

  let targetLat = NIT_KKR.lat;
  let targetLng = NIT_KKR.lng;
  let targetLabel = NIT_KKR.name;
  let withinLocalScope = true;

  if (latParam != null && lngParam != null && latParam !== '' && lngParam !== '') {
    const lat = Number(latParam);
    const lng = Number(lngParam);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return NextResponse.json({ ok: false, error: 'Invalid coordinates provided.' }, { status: 400 });
    }
    targetLat = lat;
    targetLng = lng;
    targetLabel = locationQuery || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    withinLocalScope = distanceKm(NIT_KKR, { lat, lng }) <= NIT_KKR.radiusKm;
  } else if (locationQuery) {
    if (!isPlausibleLocationName(locationQuery)) {
      return NextResponse.json(
        { ok: false, error: `"${locationQuery}" is not a valid location name.` },
        { status: 400 }
      );
    }
    const resolved = await resolveLocationServer(locationQuery);
    if (!resolved) {
      return NextResponse.json(
        { ok: false, error: `Could not identify location "${locationQuery}". Try another place or landmark.` },
        { status: 422 }
      );
    }
    targetLat = resolved.lat;
    targetLng = resolved.lng;
    targetLabel = resolved.name;
    withinLocalScope = resolved.withinLocalScope;
  }

  const reviewResult = await listTravelReviews({ destination: targetLabel, serviceType: 'Accommodation', limit: 20 });

  const endpoint = process.env.OVERPASS_API_URL || 'https://overpass-api.de/api/interpreter';
  const radiusMeters = radiusKm * 1000;
  const query = `[out:json][timeout:20];(
    nwr["tourism"="hotel"](around:${radiusMeters},${targetLat.toFixed(6)},${targetLng.toFixed(6)});
    nwr["tourism"="guest_house"](around:${radiusMeters},${targetLat.toFixed(6)},${targetLng.toFixed(6)});
    nwr["tourism"="hostel"](around:${radiusMeters},${targetLat.toFixed(6)},${targetLng.toFixed(6)});
    nwr["tourism"="motel"](around:${radiusMeters},${targetLat.toFixed(6)},${targetLng.toFixed(6)});
  );out center tags;`;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'User-Agent': 'GoAssure/1.0 (accommodation-finder)',
      },
      body: `data=${encodeURIComponent(query)}`,
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    });

    if (!res.ok) throw new Error(`Overpass returned ${res.status}`);
    const data = (await res.json()) as { elements?: OverpassElement[] };

    const items: AccommodationItem[] = [];
    const seen = new Set<string>();
    for (const el of data.elements || []) {
      const tags = el.tags || {};
      const name = tags.name?.trim();
      if (!name) continue;
      const lat = el.type === 'node' ? el.lat : el.center?.lat;
      const lng = el.type === 'node' ? el.lon : el.center?.lon;
      if (lat == null || lng == null) continue;
      const key = `${name.toLowerCase()}-${lat.toFixed(3)}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const dist = Number(distanceKm({ lat: targetLat, lng: targetLng }, { lat, lng }).toFixed(2));
      const stayType =
        tags.tourism === 'guest_house'
          ? 'Guest House'
          : tags.tourism === 'hostel'
            ? 'Hostel'
            : tags.tourism === 'motel'
              ? 'Motel'
              : 'Hotel';

      items.push({
        id: `osm-${el.type}-${el.id}`,
        name,
        stayType,
        latitude: lat,
        longitude: lng,
        distanceKm: dist,
        address: buildAddress(tags),
        phone: tags['contact:phone'] || tags.phone || null,
        website: sanitizeExternalUrl(tags['contact:website'] || tags.website || tags.url),
        osmUrl: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`,
        pricePerNight: null, // OSM does not provide live hotel prices; never invented
        rating: null,
        safetyNote: 'Verified safety rating unavailable (check street lighting, reviews, and official listing details).',
        source: 'OpenStreetMap contributors',
        isDemo: false,
      });
    }

    items.sort((a, b) => a.distanceKm - b.distanceKm);

    return NextResponse.json(
      {
        ok: true,
        location: { name: targetLabel, lat: targetLat, lng: targetLng, withinLocalScope, radiusKm },
        providerStatus: 'OSM_LIVE',
        accommodations: items.slice(0, 30),
        demoFallback: demoHotels,
        reviews: reviewResult.reviews,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Accommodation lookup error', error);
    return NextResponse.json(
      {
        ok: true,
        location: { name: targetLabel, lat: targetLat, lng: targetLng, withinLocalScope, radiusKm },
        providerStatus: 'PROVIDER_UNAVAILABLE',
        message:
          'Live accommodation directory (OpenStreetMap Overpass) is temporarily unavailable. Demo placeholder stays are shown separately below for interface demonstration.',
        accommodations: [],
        demoFallback: demoHotels,
        reviews: reviewResult.reviews,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

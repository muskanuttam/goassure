import { NextRequest, NextResponse } from 'next/server';
import { NIT_KKR } from '@/lib/emergency';
import { distanceKm } from '@/lib/geo';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q')?.trim();
  if (!q || q.length < 3 || q.length > 120) {
    return NextResponse.json({ ok: false, message: 'Enter a place name or address (3–120 characters).' }, { status: 400 });
  }

  const params = new URLSearchParams({
    q: `${q}, Kurukshetra, Haryana, India`,
    format: 'jsonv2',
    limit: '5',
    countrycodes: 'in',
  });

  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
      headers: { 'User-Agent': 'SafeTrip/0.2 emergency-location-search' },
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Geocoder returned ${response.status}`);
    const results = (await response.json()) as Array<{ place_id: number; display_name: string; lat: string; lon: string }>;
    const locations = results
      .map(result => {
        const lat = Number(result.lat);
        const lng = Number(result.lon);
        return {
          id: String(result.place_id),
          name: result.display_name,
          lat,
          lng,
          distanceFromNitKm: Number(distanceKm(NIT_KKR, { lat, lng }).toFixed(2)),
        };
      })
      .filter(result => result.distanceFromNitKm <= NIT_KKR.radiusKm);

    return NextResponse.json({
      ok: true,
      locations,
      source: 'OpenStreetMap Nominatim',
      sourceUrl: 'https://operations.osmfoundation.org/policies/nominatim/',
    });
  } catch (error) {
    console.error('Emergency location search error', error);
    return NextResponse.json({ ok: false, message: 'Location search is temporarily unavailable. Please try again later.' }, { status: 503 });
  }
}

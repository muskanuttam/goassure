import { NextRequest, NextResponse } from 'next/server';
import { isPlausibleLocationName, searchLocationsServer } from '@/lib/location';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q')?.trim() || '';
  if (!q || q.length < 2 || q.length > 120 || !isPlausibleLocationName(q)) {
    return NextResponse.json(
      { ok: false, message: 'Enter a valid place name or address (2–120 characters).' },
      { status: 400 }
    );
  }

  try {
    const matches = await searchLocationsServer(q, 6);
    const locations = matches.map((loc, idx) => ({
      id: `${idx}-${loc.lat.toFixed(4)}-${loc.lng.toFixed(4)}`,
      name: loc.name,
      lat: loc.lat,
      lng: loc.lng,
      distanceFromNitKm: loc.distanceFromNitKm,
      withinLocalScope: loc.withinLocalScope,
      source: loc.source,
    }));

    return NextResponse.json({
      ok: true,
      locations,
      source: 'GoAssure location search (Local catalog / OpenStreetMap Nominatim)',
      sourceUrl: 'https://operations.osmfoundation.org/policies/nominatim/',
    });
  } catch (error) {
    console.error('Emergency location search error', error);
    return NextResponse.json(
      { ok: false, message: 'Location search is temporarily unavailable. Please try again later.' },
      { status: 503 }
    );
  }
}

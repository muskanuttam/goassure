import { NextRequest, NextResponse } from 'next/server';
import { fetchEmergencyFacilities, NIT_KKR } from '@/lib/emergency';
import { distanceKm } from '@/lib/geo';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const lat = Number(request.nextUrl.searchParams.get('lat'));
  const lng = Number(request.nextUrl.searchParams.get('lng'));
  const radiusParam = Number(request.nextUrl.searchParams.get('radiusKm') || String(NIT_KKR.radiusKm));
  const radiusKm = Number.isFinite(radiusParam) ? Math.min(Math.max(radiusParam, 1), 10) : NIT_KKR.radiusKm;

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_LOCATION', message: 'A valid latitude and longitude are required.' },
      { status: 400 }
    );
  }

  const fromNit = distanceKm({ lat: NIT_KKR.lat, lng: NIT_KKR.lng }, { lat, lng });
  const withinLocalScope = fromNit <= NIT_KKR.radiusKm;

  try {
    const facilities = await fetchEmergencyFacilities(lat, lng, radiusKm);
    return NextResponse.json(
      {
        ok: true,
        facilities,
        source: 'OpenStreetMap via Overpass API',
        sourceUrl: 'https://wiki.openstreetmap.org/wiki/Overpass_API',
        retrievedAt: new Date().toISOString(),
        scope: NIT_KKR,
        searchRadiusKm: radiusKm,
        withinLocalScope,
        distanceFromNitKm: Number(fromNit.toFixed(2)),
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Emergency provider error', error);
    return NextResponse.json(
      {
        ok: false,
        code: 'DATA_SOURCE_UNAVAILABLE',
        message: 'Verified nearby emergency-service data is temporarily unavailable from the configured data source.',
        source: 'OpenStreetMap via Overpass API',
        sourceUrl: 'https://wiki.openstreetmap.org/wiki/Overpass_API',
      },
      { status: 503 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { fetchEmergencyFacilities, NIT_KKR } from '@/lib/emergency';
import { distanceKm } from '@/lib/geo';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const lat = Number(request.nextUrl.searchParams.get('lat'));
  const lng = Number(request.nextUrl.searchParams.get('lng'));

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return NextResponse.json({ ok: false, code: 'INVALID_LOCATION', message: 'A valid latitude and longitude are required.' }, { status: 400 });
  }

  const fromNit = distanceKm({ lat: NIT_KKR.lat, lng: NIT_KKR.lng }, { lat, lng });
  if (fromNit > NIT_KKR.radiusKm) {
    return NextResponse.json({
      ok: false,
      code: 'OUTSIDE_MVP_AREA',
      message: `Emergency location lookup is currently scoped to approximately ${NIT_KKR.radiusKm} km around NIT Kurukshetra. Your selected location is outside that supported area.`,
      scope: NIT_KKR,
      distanceFromNitKm: Number(fromNit.toFixed(2)),
    }, { status: 422 });
  }

  try {
    const facilities = await fetchEmergencyFacilities(lat, lng, NIT_KKR.radiusKm);
    return NextResponse.json({
      ok: true,
      facilities,
      source: 'OpenStreetMap via Overpass API',
      sourceUrl: 'https://wiki.openstreetmap.org/wiki/Overpass_API',
      retrievedAt: new Date().toISOString(),
      scope: NIT_KKR,
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Emergency provider error', error);
    return NextResponse.json({
      ok: false,
      code: 'DATA_SOURCE_UNAVAILABLE',
      message: 'Verified nearby emergency-service data is temporarily unavailable from the configured data source.',
      source: 'OpenStreetMap via Overpass API',
      sourceUrl: 'https://wiki.openstreetmap.org/wiki/Overpass_API',
    }, { status: 503 });
  }
}

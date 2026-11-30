import { NextRequest, NextResponse } from 'next/server';
export const runtime = 'nodejs';
export async function GET(request: NextRequest) {
  const lat = Number(request.nextUrl.searchParams.get('lat'));
  const lng = Number(request.nextUrl.searchParams.get('lng'));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return NextResponse.json({ ok:false, message:'Valid coordinates are required.' }, {status:400});
  try {
    const url = new URL('https://nominatim.openstreetmap.org/reverse');
    url.searchParams.set('lat', String(lat)); url.searchParams.set('lon', String(lng)); url.searchParams.set('format','jsonv2'); url.searchParams.set('zoom','10');
    const response = await fetch(url, {headers:{'User-Agent':'SafeTrip/0.1 (travel-safety MVP)'}, cache:'no-store'});
    if (!response.ok) throw new Error('GEOCODING_FAILED');
    const data = await response.json(); const address = data.address || {};
    const area = address.city || address.town || address.municipality || address.county || address.state_district || address.state;
    if (!area) return NextResponse.json({ok:false,message:'The current location could not be resolved to a usable city or area.'},{status:404});
    return NextResponse.json({ok:true,area});
  } catch { return NextResponse.json({ok:false,message:'The current location could not be resolved right now.'},{status:503}); }
}

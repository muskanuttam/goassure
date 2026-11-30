import { NextRequest, NextResponse } from 'next/server';
import { isPlausibleLocationName, searchLocationsServer } from '@/lib/location';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q')?.trim() || '';
  if (!isPlausibleLocationName(q)) {
    return NextResponse.json(
      {
        ok: false,
        code: 'INVALID_LOCATION_QUERY',
        message: 'Enter a valid place name or address (at least 2 letters, not just numbers or symbols).',
      },
      { status: 400 }
    );
  }

  const scope = request.nextUrl.searchParams.get('scope') === 'local' ? 'local' : 'all';
  const locations = await searchLocationsServer(q, 6);
  const filtered = scope === 'local' ? locations.filter((loc) => loc.withinLocalScope) : locations;

  return NextResponse.json(
    {
      ok: true,
      query: q,
      scope,
      locations: filtered,
      source: filtered[0]?.source || 'NONE',
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { computeFareRows, kurukshetraFareProfile } from '@/lib/fare-data';
import { isPlausibleLocationName, resolveLocationServer } from '@/lib/location';
import { fetchRouteGeometry } from '@/lib/routing';

export const runtime = 'nodejs';

const fareRequestSchema = z.object({
  origin: z.string().trim().min(2).max(120),
  destination: z.string().trim().min(2).max(120),
  timing: z.enum(['normal', 'peak', 'night']).default('normal'),
});

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    const parsed = fareRequestSchema.parse(body);

    if (!isPlausibleLocationName(parsed.origin) || !isPlausibleLocationName(parsed.destination)) {
      return NextResponse.json(
        { ok: false, error: 'Enter valid starting and destination place names.' },
        { status: 400 }
      );
    }

    if (parsed.origin.toLowerCase() === parsed.destination.toLowerCase()) {
      return NextResponse.json(
        { ok: false, error: 'Starting location and destination must be different to estimate a fare.' },
        { status: 400 }
      );
    }

    const [originLoc, destLoc] = await Promise.all([
      resolveLocationServer(parsed.origin),
      resolveLocationServer(parsed.destination),
    ]);

    if (!originLoc || !destLoc) {
      return NextResponse.json(
        {
          ok: false,
          error: !originLoc
            ? `Could not identify starting location "${parsed.origin}".`
            : `Could not identify destination "${parsed.destination}".`,
        },
        { status: 422 }
      );
    }

    const routeGeo = await fetchRouteGeometry(originLoc, destLoc);
    const withinLocalScope = originLoc.withinLocalScope && destLoc.withinLocalScope;
    const rows = computeFareRows(routeGeo.distanceKm, parsed.timing, withinLocalScope);

    return NextResponse.json({
      ok: true,
      origin: originLoc,
      destination: destLoc,
      distanceKm: routeGeo.distanceKm,
      distanceSource: routeGeo.source,
      withinLocalScope,
      fareStatus: withinLocalScope ? 'ESTIMATED' : 'DEMO',
      profile: {
        location: withinLocalScope ? kurukshetraFareProfile.location : `${originLoc.name} → ${destLoc.name}`,
        source: kurukshetraFareProfile.source,
        methodology: kurukshetraFareProfile.methodology,
      },
      rows,
    });
  } catch (error) {
    const message = error instanceof z.ZodError ? error.issues[0]?.message : 'Invalid fare estimation request.';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}

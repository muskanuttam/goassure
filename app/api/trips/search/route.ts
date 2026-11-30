import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth';
import { NIT_KKR } from '@/lib/demo-data';
import { isPlausibleLocationName, resolveLocationServer } from '@/lib/location';
import { PriorityKey } from '@/lib/plan-data';
import { fetchRouteGeometry, rankRoutesForTrip } from '@/lib/routing';
import { listTravelReviews, saveTripForUser } from '@/lib/store';

export const runtime = 'nodejs';

const priorityEnum = z.enum(['safety', 'cost', 'time', 'comfort', 'reliability', 'transfers', 'reviews', 'night']);

const searchSchema = z.object({
  origin: z.string().trim().min(2).max(120),
  destination: z.string().trim().min(2).max(120),
  date: z.string().trim().max(20).optional().default(''),
  time: z.string().trim().max(20).optional().default(''),
  mode: z.string().trim().max(40).optional().default('Any'),
  travelType: z.string().trim().max(40).optional().default('Solo'),
  budget: z.union([z.number().positive(), z.string().trim(), z.null()]).optional(),
  priorities: z.array(priorityEnum).min(1).max(8).optional(),
  preferDaytime: z.boolean().optional().default(true),
  avoidIsolated: z.boolean().optional().default(true),
  avoidHighRisk: z.boolean().optional().default(true),
  preferRated: z.boolean().optional().default(true),
  preferPublic: z.boolean().optional().default(false),
  preferDirect: z.boolean().optional().default(false),
  saveHistory: z.boolean().optional().default(false),
});

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    const parsed = searchSchema.parse(body);

    if (!isPlausibleLocationName(parsed.origin)) {
      return NextResponse.json(
        {
          ok: false,
          code: 'INVALID_ORIGIN',
          error: `"${parsed.origin}" does not look like a valid starting location. Enter a recognizable place or address.`,
        },
        { status: 400 }
      );
    }

    if (!isPlausibleLocationName(parsed.destination)) {
      return NextResponse.json(
        {
          ok: false,
          code: 'INVALID_DESTINATION',
          error: `"${parsed.destination}" does not look like a valid destination. Enter a recognizable place or address.`,
        },
        { status: 400 }
      );
    }

    if (parsed.origin.toLowerCase() === parsed.destination.toLowerCase()) {
      return NextResponse.json(
        {
          ok: false,
          code: 'SAME_ORIGIN_DESTINATION',
          error: 'Starting location and destination must be different.',
        },
        { status: 400 }
      );
    }

    const [originLoc, destinationLoc] = await Promise.all([
      resolveLocationServer(parsed.origin),
      resolveLocationServer(parsed.destination),
    ]);

    if (!originLoc) {
      return NextResponse.json(
        {
          ok: false,
          code: 'LOCATION_NOT_FOUND',
          error: `Could not identify starting location "${parsed.origin}". Choose a suggested place or enter a clearer city/landmark name.`,
        },
        { status: 422 }
      );
    }

    if (!destinationLoc) {
      return NextResponse.json(
        {
          ok: false,
          code: 'LOCATION_NOT_FOUND',
          error: `Could not identify destination "${parsed.destination}". Choose a suggested place or enter a clearer city/landmark name.`,
        },
        { status: 422 }
      );
    }

    const budgetNum =
      typeof parsed.budget === 'number'
        ? parsed.budget
        : typeof parsed.budget === 'string' && parsed.budget !== ''
          ? Number(parsed.budget)
          : null;

    if (budgetNum != null && (!Number.isFinite(budgetNum) || budgetNum <= 0)) {
      return NextResponse.json(
        { ok: false, code: 'INVALID_BUDGET', error: 'Maximum budget must be greater than zero.' },
        { status: 400 }
      );
    }

    const priorities: PriorityKey[] =
      parsed.priorities && new Set(parsed.priorities).size >= 4
        ? ([...new Set(parsed.priorities)].slice(0, 4) as PriorityKey[])
        : ['safety', 'cost', 'time', 'reliability'];

    const routeGeo = await fetchRouteGeometry(originLoc, destinationLoc);
    const { advisory, ranked, modeUnavailableNote } = rankRoutesForTrip(
      {
        origin: originLoc.name,
        destination: destinationLoc.name,
        date: parsed.date,
        time: parsed.time,
        mode: parsed.mode,
        travelType: parsed.travelType,
        budget: budgetNum,
        priorities,
        preferDaytime: parsed.preferDaytime,
        avoidIsolated: parsed.avoidIsolated,
        avoidHighRisk: parsed.avoidHighRisk,
        preferRated: parsed.preferRated,
        preferPublic: parsed.preferPublic,
        preferDirect: parsed.preferDirect,
      },
      routeGeo.distanceKm,
      routeGeo.drivingMinutes
    );

    const reviewsResult = await listTravelReviews({ destination: parsed.destination, limit: 5 });

    if (parsed.saveHistory) {
      const session = await getCurrentSession();
      if (session) {
        await saveTripForUser(session.userId, {
          origin: parsed.origin,
          destination: parsed.destination,
          originLat: originLoc.lat,
          originLng: originLoc.lng,
          destinationLat: destinationLoc.lat,
          destinationLng: destinationLoc.lng,
          date: parsed.date,
          time: parsed.time,
          mode: parsed.mode,
          travelType: parsed.travelType,
          budget: budgetNum != null ? String(budgetNum) : '',
        }).catch(() => undefined);
      }
    }

    return NextResponse.json({
      ok: true,
      scope: NIT_KKR,
      within10KmScope: originLoc.withinLocalScope && destinationLoc.withinLocalScope,
      originPoint: originLoc,
      destinationPoint: destinationLoc,
      distanceKm: routeGeo.distanceKm,
      drivingMinutes: routeGeo.drivingMinutes,
      routeGeometry: routeGeo.geometry,
      routeSource: routeGeo.source,
      routeStatusLabel: routeGeo.statusLabel,
      fareDataStatus: 'ESTIMATED',
      safetyDataStatus: 'DEMO',
      advisory,
      modeUnavailableNote: modeUnavailableNote || null,
      rankedOptions: ranked,
      communityReviewsCount: reviewsResult.reviews.length,
      communityReviews: reviewsResult.reviews,
      safetyDisclaimer:
        'Safety scores and indicators are informational guidance based on available data and demo baselines — never a guarantee that a route is completely safe.',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: error.issues[0]?.message || 'Invalid trip request.' }, { status: 400 });
    }
    console.error('Trip search error', error);
    return NextResponse.json({ ok: false, error: 'Unable to process trip search right now.' }, { status: 500 });
  }
}

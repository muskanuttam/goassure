import { distanceKm } from './geo';
import { ResolvedLocation } from './location';
import { options as baseCatalog, PlanOption, PriorityKey, priorityLabels } from './plan-data';

export type TripSearchInput = {
  origin: string;
  destination: string;
  date?: string;
  time?: string;
  mode?: string;
  travelType?: string;
  budget?: number | null;
  priorities: PriorityKey[];
  preferDaytime: boolean;
  avoidIsolated: boolean;
  avoidHighRisk: boolean;
  preferRated: boolean;
  preferPublic: boolean;
  preferDirect: boolean;
};

export type RoutePoint = [number, number]; // [lat, lng]

export type RouteGeometryResult = {
  distanceKm: number;
  drivingMinutes: number;
  geometry: RoutePoint[];
  source: 'MAPBOX_LIVE' | 'OSRM_LIVE' | 'HAVERSINE_ESTIMATED';
  statusLabel: 'LIVE' | 'ESTIMATED';
};

export type RankedRouteOption = {
  option: PlanOption;
  score: number;
  withinBudget: boolean | null;
  matchReasons: string[];
  cautions: string[];
  applicable: boolean;
  applicabilityNote?: string;
};

export type TravelTimeAdvisory = {
  period: 'DAYTIME' | 'EVENING' | 'LATE_NIGHT' | 'UNSPECIFIED';
  hasWarning: boolean;
  headline: string;
  detail: string;
};

export function evaluateTravelTimeContext(time?: string, preferDaytime?: boolean): TravelTimeAdvisory {
  const clean = (time || '').trim();
  if (!clean || !/^\d{1,2}:\d{2}$/.test(clean)) {
    return {
      period: 'UNSPECIFIED',
      hasWarning: false,
      headline: 'Travel time not specified',
      detail: 'Late-night and early-morning journeys often have fewer public transport services and reduced visibility. Select a travel time for time-specific guidance.',
    };
  }
  const [hourStr] = clean.split(':');
  const hour = Number(hourStr);
  if (hour >= 21 || hour < 5) {
    return {
      period: 'LATE_NIGHT',
      hasWarning: true,
      headline: `Late-night travel warning (${clean})`,
      detail: preferDaytime
        ? 'Your selected time falls in late-night hours while your profile prefers daytime travel. Public transport frequency may be lower and staffed checkpoints or verified pickups are strongly advised.'
        : 'Late-night hours (21:00–05:00) typically have reduced public transport frequency and lower street activity. Prefer verified operators, well-lit boarding points, and share trip details with someone you trust.',
    };
  }
  if (hour >= 18 || hour < 7) {
    return {
      period: 'EVENING',
      hasWarning: true,
      headline: `Low-light travel advisory (${clean})`,
      detail: 'Evening or early-morning hours may experience reduced visibility and changing service frequency. Verify last-mile transport availability in advance.',
    };
  }
  return {
    period: 'DAYTIME',
    hasWarning: false,
    headline: `Daytime travel window (${clean})`,
    detail: 'Daytime hours generally have better service frequency and visibility, though local conditions still vary and are not guaranteed.',
  };
}

export async function fetchRouteGeometry(
  origin: ResolvedLocation,
  destination: ResolvedLocation
): Promise<RouteGeometryResult> {
  const straightKm = distanceKm(origin, destination);
  const fallbackKm = Number(Math.max(0.6, straightKm * 1.25).toFixed(2));
  const fallbackMinutes = Math.max(5, Math.round((fallbackKm / 26) * 60));
  const fallbackGeometry: RoutePoint[] = [
    [origin.lat, origin.lng],
    [(origin.lat + destination.lat) / 2 + 0.004, (origin.lng + destination.lng) / 2 - 0.004],
    [destination.lat, destination.lng],
  ];

  const mapboxToken = process.env.MAPBOX_ACCESS_TOKEN?.trim();
  if (mapboxToken) {
    try {
      const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?geometries=geojson&overview=simplified&access_token=${encodeURIComponent(mapboxToken)}`;
      const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(6000) });
      if (res.ok) {
        const data = (await res.json()) as {
          routes?: Array<{ distance?: number; duration?: number; geometry?: { coordinates?: Array<[number, number]> } }>;
        };
        const route = data.routes?.[0];
        if (route?.distance && route?.duration && route.geometry?.coordinates?.length) {
          return {
            distanceKm: Number((route.distance / 1000).toFixed(2)),
            drivingMinutes: Math.max(3, Math.round(route.duration / 60)),
            geometry: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
            source: 'MAPBOX_LIVE',
            statusLabel: 'LIVE',
          };
        }
      }
    } catch {
      // Fall through to OSRM / Haversine
    }
  }

  try {
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=simplified&geometries=geojson`;
    const res = await fetch(osrmUrl, {
      headers: { 'User-Agent': 'GoAssure/1.0 (route-lookup)' },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        code?: string;
        routes?: Array<{ distance?: number; duration?: number; geometry?: { coordinates?: Array<[number, number]> } }>;
      };
      const route = data.routes?.[0];
      if (data.code === 'Ok' && route?.distance && route?.duration && route.geometry?.coordinates?.length) {
        return {
          distanceKm: Number((route.distance / 1000).toFixed(2)),
          drivingMinutes: Math.max(3, Math.round(route.duration / 60)),
          geometry: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
          source: 'OSRM_LIVE',
          statusLabel: 'LIVE',
        };
      }
    }
  } catch {
    // Offline or OSRM unavailable; fall back to Haversine estimate
  }

  return {
    distanceKm: fallbackKm,
    drivingMinutes: fallbackMinutes,
    geometry: fallbackGeometry,
    source: 'HAVERSINE_ESTIMATED',
    statusLabel: 'ESTIMATED',
  };
}

function scaleOptionForDistance(base: PlanOption, routeKm: number, drivingMinutes: number, isNight: boolean): {
  option: PlanOption;
  applicable: boolean;
  applicabilityNote?: string;
} {
  const km = Math.max(0.8, routeKm);
  let fareMin = base.fareMin;
  let fareMax = base.fareMax;
  let duration = base.duration;
  let applicable = true;
  let applicabilityNote: string | undefined;

  const nightMult = isNight ? 1.18 : 1;

  switch (base.id) {
    case 'auto': {
      fareMin = Math.round((Math.max(30, km * 11) * nightMult) / 5) * 5;
      fareMax = Math.round((Math.max(50, km * 15) * nightMult) / 5) * 5;
      duration = Math.max(6, Math.round(drivingMinutes * 1.15));
      if (km > 35) {
        applicable = false;
        applicabilityNote = `Auto / E-rickshaw is typically limited to short local distances (this trip is ~${km.toFixed(1)} km).`;
      }
      break;
    }
    case 'cab': {
      fareMin = Math.round((Math.max(80, 40 + km * 13) * nightMult) / 10) * 10;
      fareMax = Math.round((Math.max(120, 60 + km * 18) * nightMult) / 10) * 10;
      duration = Math.max(5, drivingMinutes);
      break;
    }
    case 'shared': {
      fareMin = Math.round((Math.max(40, km * 6.5) * nightMult) / 5) * 5;
      fareMax = Math.round((Math.max(70, km * 9.5) * nightMult) / 5) * 5;
      duration = Math.max(8, Math.round(drivingMinutes * 1.25));
      if (km > 60) {
        applicable = false;
        applicabilityNote = 'Shared local cabs are generally limited to shorter local corridors.';
      }
      break;
    }
    case 'govbus': {
      fareMin = Math.max(15, Math.round((10 + km * 1.8) / 5) * 5);
      fareMax = Math.max(30, Math.round((20 + km * 2.6) / 5) * 5);
      duration = Math.max(10, Math.round(drivingMinutes * 1.35) + 8);
      break;
    }
    case 'privatebus': {
      fareMin = Math.max(30, Math.round((20 + km * 2.3) / 5) * 5);
      fareMax = Math.max(50, Math.round((35 + km * 3.2) / 5) * 5);
      duration = Math.max(10, Math.round(drivingMinutes * 1.25) + 6);
      if (km < 8) {
        applicabilityNote = 'Private AC coaches primarily serve longer intercity stops rather than short local hops.';
      }
      break;
    }
    case 'localtrain': {
      fareMin = Math.max(10, Math.round((10 + km * 0.9) / 5) * 5);
      fareMax = Math.max(25, Math.round((20 + km * 1.6) / 5) * 5);
      duration = Math.max(15, Math.round(km * 1.6 + 15));
      if (km < 4) {
        applicable = false;
        applicabilityNote = 'Rail is not practical for journeys under 4 km.';
      }
      break;
    }
    case 'express': {
      fareMin = Math.max(120, Math.round((90 + km * 2.2) / 10) * 10);
      fareMax = Math.max(200, Math.round((150 + km * 3.4) / 10) * 10);
      duration = Math.max(25, Math.round(km * 1.05 + 25));
      if (km < 25) {
        applicable = false;
        applicabilityNote = `Express rail is designed for intercity distances (>25 km); this route is ~${km.toFixed(1)} km.`;
      }
      break;
    }
  }

  return {
    option: { ...base, fareMin, fareMax, duration },
    applicable,
    applicabilityNote,
  };
}

function matchesSelectedMode(option: PlanOption, modeFilter: string): boolean {
  if (!modeFilter || modeFilter === 'Any') return true;
  if (modeFilter === 'Train') return option.mode === 'Rail';
  if (modeFilter === 'Bus') return option.mode === 'Bus';
  if (modeFilter === 'Taxi/Cab') return option.id === 'cab' || option.id === 'shared';
  if (modeFilter === 'Local transport') return option.id === 'auto' || option.id === 'shared' || option.id === 'govbus';
  if (modeFilter === 'Metro') return false; // No metro exists in Kurukshetra local scope
  return true;
}

export function rankRoutesForTrip(
  input: TripSearchInput,
  routeKm: number,
  drivingMinutes: number
): {
  advisory: TravelTimeAdvisory;
  ranked: RankedRouteOption[];
  modeUnavailableNote?: string;
} {
  const advisory = evaluateTravelTimeContext(input.time, input.preferDaytime);
  const isNight = advisory.period === 'LATE_NIGHT';
  const order = input.priorities.length >= 4 ? input.priorities : (['safety', 'cost', 'time', 'reliability'] as PriorityKey[]);

  const scaled = baseCatalog.map((opt) => scaleOptionForDistance(opt, routeKm, drivingMinutes, isNight));
  const modeFilter = input.mode || 'Any';

  let modeUnavailableNote: string | undefined;
  if (modeFilter === 'Metro') {
    modeUnavailableNote = 'No metro network is configured or available for this local corridor. Showing alternative modes instead.';
  }

  const candidates =
    modeFilter !== 'Any' && modeFilter !== 'Metro'
      ? scaled.filter((item) => matchesSelectedMode(item.option, modeFilter))
      : scaled;

  const listToScore = candidates.length ? candidates : scaled;

  const weights: Record<PriorityKey, number> = {
    safety: 0,
    cost: 0,
    time: 0,
    comfort: 0,
    reliability: 0,
    transfers: 0,
    reviews: 0,
    night: 0,
  };
  order.forEach((k, i) => {
    weights[k] = Math.max(0.08, (order.length - i) * 0.16);
  });

  const maxFare = Math.max(...listToScore.map((x) => x.option.fareMax), 1);
  const minFare = Math.min(...listToScore.map((x) => x.option.fareMin), 0);
  const maxTime = Math.max(...listToScore.map((x) => x.option.duration), 1);
  const minTime = Math.min(...listToScore.map((x) => x.option.duration), 0);
  const maxTransfers = Math.max(...listToScore.map((x) => x.option.transfers), 1);

  const ranked = listToScore
    .map(({ option, applicable, applicabilityNote }): RankedRouteOption => {
      const costVal = maxFare === minFare ? 1 : 1 - (option.fareMin - minFare) / (maxFare - minFare);
      const timeVal = maxTime === minTime ? 1 : 1 - (option.duration - minTime) / (maxTime - minTime);

      // Adjust safety signal conservatively at night for unverified/open local options
      let adjustedSafety = option.safetyValue / 10;
      if (isNight && !option.verified) adjustedSafety = Math.max(0.35, adjustedSafety - 0.16);
      if (isNight && option.verified) adjustedSafety = Math.max(0.55, adjustedSafety - 0.05);

      const vals: Record<PriorityKey, number> = {
        safety: adjustedSafety,
        cost: costVal,
        time: timeVal,
        comfort: adjustedSafety * 0.25 + (option.rating / 5) * 0.75,
        reliability: option.reliabilityValue / 10,
        transfers: 1 - option.transfers / maxTransfers,
        reviews: option.rating / 5,
        night: isNight ? (option.verified ? 0.82 : 0.45) : option.daytime ? 1 : 0.55,
      };

      const totalWeight = order.reduce((s, k) => s + weights[k], 0) || 1;
      let rawScore = (order.reduce((s, k) => s + vals[k] * weights[k], 0) / totalWeight) * 100;

      const matchReasons: string[] = [];
      const cautions: string[] = [];

      // Preference bonuses/penalties
      if (input.preferPublic && (option.mode === 'Rail' || option.mode === 'Bus')) {
        rawScore += 5;
        matchReasons.push('Matches public transport preference');
      }
      if (input.preferDirect && option.transfers === 0) {
        rawScore += 4;
        matchReasons.push('Direct route (0 transfers)');
      }
      if (input.avoidIsolated && option.verified) {
        rawScore += 3;
        matchReasons.push('Verified pickup / main-road corridor');
      } else if (input.avoidIsolated && !option.verified) {
        rawScore -= 6;
        cautions.push('Less structured pickup; avoid isolated waiting spots');
      }
      if (input.avoidHighRisk && option.safety === 'Moderate') {
        rawScore -= 4;
      }
      if (input.preferRated && option.rating >= 4.2) {
        rawScore += 4;
        matchReasons.push(`Higher user rating (${option.rating}/5 in demo data)`);
      }

      if (isNight && !option.verified) {
        rawScore -= 8;
        cautions.push('Unverified local option is less suitable for late-night travel');
      }

      let withinBudget: boolean | null = null;
      if (input.budget != null && input.budget > 0) {
        withinBudget = option.fareMin <= input.budget;
        if (option.fareMax <= input.budget) {
          rawScore += 6;
          matchReasons.push(`Within ₹${input.budget} budget`);
        } else if (option.fareMin <= input.budget) {
          rawScore += 1;
          cautions.push(`Upper fare estimate (₹${option.fareMax}) may exceed ₹${input.budget}`);
        } else {
          rawScore -= 14;
          cautions.push(`Estimated minimum fare (₹${option.fareMin}) exceeds ₹${input.budget} budget`);
        }
      }

      if (!applicable) {
        rawScore -= 25;
        if (applicabilityNote) cautions.push(applicabilityNote);
      }

      if (input.travelType === 'Solo' && isNight && option.verified) {
        matchReasons.push('Preferred over unverified street pickups for solo night travel');
      }

      const priorityTop = order
        .slice(0, 2)
        .map((k) => priorityLabels[k])
        .join(' & ');
      if (!matchReasons.length) {
        matchReasons.push(`Aligned with your top priorities (${priorityTop})`);
      }

      const score = Math.max(5, Math.min(99, Math.round(rawScore)));
      return {
        option,
        score,
        withinBudget,
        matchReasons: [...new Set([...matchReasons, ...option.reasons])].slice(0, 5),
        cautions: [...new Set([...cautions, ...option.limitations])],
        applicable,
        applicabilityNote,
      };
    })
    .sort((a, b) => Number(b.applicable) - Number(a.applicable) || b.score - a.score);

  return { advisory, ranked, modeUnavailableNote };
}

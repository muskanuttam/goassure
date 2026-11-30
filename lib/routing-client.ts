/**
 * Client-safe exports from the routing module.
 * Self-contained — no fetch(), no Node.js built-ins, no server-only imports.
 * Use this in 'use client' components instead of '@/lib/routing'.
 */

export type RoutePoint = [number, number]; // [lat, lng]

export type TravelTimeAdvisory = {
  period: 'DAYTIME' | 'EVENING' | 'LATE_NIGHT' | 'UNSPECIFIED';
  hasWarning: boolean;
  headline: string;
  detail: string;
};

export type { PlanOption } from './plan-data';
import type { PlanOption } from './plan-data';

export type RankedRouteOption = {
  option: PlanOption;
  score: number;
  withinBudget: boolean | null;
  matchReasons: string[];
  cautions: string[];
  applicable: boolean;
  applicabilityNote?: string;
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
    headline: `Daytime travel (${clean})`,
    detail: 'Daytime hours generally have better public transport frequency and visibility. Standard safety precautions apply.',
  };
}

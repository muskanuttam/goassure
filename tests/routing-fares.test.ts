import { describe, expect, it } from 'vitest';
import { computeFareRows } from '../lib/fare-data';
import { isPlausibleLocationName, resolveKnownLocation } from '../lib/location';
import { evaluateTravelTimeContext, rankRoutesForTrip } from '../lib/routing';

describe('Location validation, route recommendations, and fare estimation', () => {
  it('validates location names and resolves known local and regional places', () => {
    expect(isPlausibleLocationName('NIT Kurukshetra')).toBe(true);
    expect(isPlausibleLocationName('Delhi')).toBe(true);
    expect(isPlausibleLocationName('123456')).toBe(false);
    expect(isPlausibleLocationName('aaaaaaa')).toBe(false);
    expect(isPlausibleLocationName('a')).toBe(false);

    const nit = resolveKnownLocation('NIT Kurukshetra');
    expect(nit?.withinLocalScope).toBe(true);
    const delhi = resolveKnownLocation('New Delhi');
    expect(delhi?.withinLocalScope).toBe(false);
  });

  it('changes route rankings based on user priorities, budget, and travel time', () => {
    const costFirst = rankRoutesForTrip(
      {
        origin: 'NIT Kurukshetra',
        destination: 'Kurukshetra Railway Station',
        time: '14:00',
        mode: 'Any',
        travelType: 'Solo',
        budget: 100,
        priorities: ['cost', 'time', 'safety', 'reliability'],
        preferDaytime: true,
        avoidIsolated: false,
        avoidHighRisk: false,
        preferRated: false,
        preferPublic: true,
        preferDirect: false,
      },
      7,
      18
    );

    const safetyFirst = rankRoutesForTrip(
      {
        origin: 'NIT Kurukshetra',
        destination: 'Kurukshetra Railway Station',
        time: '23:15',
        mode: 'Any',
        travelType: 'Solo',
        budget: 500,
        priorities: ['safety', 'reliability', 'comfort', 'night'],
        preferDaytime: true,
        avoidIsolated: true,
        avoidHighRisk: true,
        preferRated: true,
        preferPublic: false,
        preferDirect: true,
      },
      7,
      18
    );

    expect(costFirst.advisory.hasWarning).toBe(false);
    expect(safetyFirst.advisory.hasWarning).toBe(true);
    expect(safetyFirst.advisory.period).toBe('LATE_NIGHT');

    // Local Bus is lowest cost within ₹100; Standard Cab / verified options lead for solo late-night safety
    expect(costFirst.ranked[0].option.fareMin).toBeLessThanOrEqual(100);
    expect(safetyFirst.ranked[0].option.verified).toBe(true);
  });

  it('emits late-night and evening advisories accurately', () => {
    expect(evaluateTravelTimeContext('22:30', true).period).toBe('LATE_NIGHT');
    expect(evaluateTravelTimeContext('19:15', true).period).toBe('EVENING');
    expect(evaluateTravelTimeContext('11:00', true).period).toBe('DAYTIME');
  });

  it('estimates fares for auto, e-rickshaw, and taxi without ever labeling them LIVE', () => {
    const rows = computeFareRows(7.2, 'normal', true);
    const auto = rows.find((r) => r.id === 'auto');
    const erick = rows.find((r) => r.id === 'e-rickshaw');
    const taxi = rows.find((r) => r.id === 'taxi');
    const metro = rows.find((r) => r.id === 'metro');

    expect(auto?.rowStatus).toBe('ESTIMATED');
    expect(erick?.rowStatus).toBe('ESTIMATED');
    expect(taxi?.rowStatus).toBe('ESTIMATED');
    expect(metro?.rowStatus).toBe('UNAVAILABLE');
    expect(rows.some((r) => r.rowStatus === 'LIVE')).toBe(false);
  });
});

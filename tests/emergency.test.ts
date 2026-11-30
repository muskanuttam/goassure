import { describe, expect, it } from 'vitest';
import { distanceKm } from '../lib/geo';
import { NIT_KKR } from '../lib/emergency';

describe('emergency location scope', () => {
  it('uses the NIT Kurukshetra reference point', () => {
    expect(NIT_KKR.name).toBe('NIT Kurukshetra');
    expect(NIT_KKR.radiusKm).toBe(10);
  });

  it('calculates zero distance at the same point', () => {
    expect(distanceKm(NIT_KKR, NIT_KKR)).toBe(0);
  });
});

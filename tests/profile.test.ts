import { describe, expect, it } from 'vitest';
import { DEFAULT_PROFILE, normalizeProfile } from '../lib/profile';

describe('GoAssure profile preferences', () => {
  it('provides four distinct default ranking priorities', () => {
    expect(DEFAULT_PROFILE.priorities).toEqual(['safety', 'cost', 'time', 'reliability']);
    expect(new Set(DEFAULT_PROFILE.priorities).size).toBe(4);
  });

  it('restores defaults when stored priorities are invalid or duplicated', () => {
    const profile = normalizeProfile({ priorities: ['safety', 'safety', 'unknown', 'time'] });
    expect(profile.priorities).toEqual(DEFAULT_PROFILE.priorities);
  });

  it('keeps valid saved preferences and limits display name length', () => {
    const profile = normalizeProfile({
      displayName: 'A'.repeat(80),
      preferredTransport: 'Bus',
      priorities: ['cost', 'safety', 'time', 'reviews'],
      preferDaytime: false,
    });
    expect(profile.displayName).toHaveLength(60);
    expect(profile.preferredTransport).toBe('Bus');
    expect(profile.priorities).toEqual(['cost', 'safety', 'time', 'reviews']);
    expect(profile.preferDaytime).toBe(false);
  });
});

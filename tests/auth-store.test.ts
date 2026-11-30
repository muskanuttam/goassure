import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSessionToken, hashPassword, verifyPassword, verifySessionToken } from '../lib/auth';
import {
  createTravelReview,
  createUserAccount,
  deleteTravelReviewByOwner,
  findUserForLogin,
  getTripsForUser,
  getUserPreferencesById,
  listTravelReviews,
  saveTripForUser,
  saveUserPreferencesById,
} from '../lib/store';
import { DEFAULT_PROFILE } from '../lib/profile';

let tempDir = '';

beforeAll(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'goassure-test-'));
  process.env.GOASSURE_DATA_DIR = tempDir;
  process.env.DATABASE_URL = '';
});

afterAll(() => {
  delete process.env.GOASSURE_DATA_DIR;
  if (tempDir && fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

describe('Auth, multi-user isolation, and persistence store', () => {
  it('hashes and verifies passwords with scrypt and detects tampering on session tokens', () => {
    const hash = hashPassword('SecurePass123!');
    expect(verifyPassword('SecurePass123!', hash)).toBe(true);
    expect(verifyPassword('WrongPass123!', hash)).toBe(false);

    const token = createSessionToken({ userId: 'u1', email: 'u1@example.com', name: 'User One' });
    const verified = verifySessionToken(token);
    expect(verified?.userId).toBe('u1');
    expect(verifySessionToken(`${token}tamper`)).toBeNull();
  });

  it('registers users, prevents duplicates, and isolates preferences and trips per user', async () => {
    const alice = await createUserAccount({
      email: 'alice@example.com',
      name: 'Alice',
      passwordHash: hashPassword('Password123'),
    });
    const bob = await createUserAccount({
      email: 'bob@example.com',
      name: 'Bob',
      passwordHash: hashPassword('Password456'),
    });

    await expect(
      createUserAccount({
        email: 'ALICE@example.com',
        name: 'Duplicate Alice',
        passwordHash: hashPassword('Password789'),
      })
    ).rejects.toThrow('EMAIL_ALREADY_EXISTS');

    const loginRecord = await findUserForLogin('alice@example.com');
    expect(loginRecord?.id).toBe(alice.user.id);

    await saveUserPreferencesById(alice.user.id, {
      ...DEFAULT_PROFILE,
      displayName: 'Alice S.',
      preferredTransport: 'Train',
      maxBudget: '400',
    });

    const alicePrefs = await getUserPreferencesById(alice.user.id);
    const bobPrefs = await getUserPreferencesById(bob.user.id);

    expect(alicePrefs.preferences.preferredTransport).toBe('Train');
    expect(alicePrefs.preferences.maxBudget).toBe('400');
    expect(bobPrefs.preferences.preferredTransport).toBe('Any');
    expect(bobPrefs.preferences.maxBudget).toBe('');

    await saveTripForUser(alice.user.id, {
      origin: 'NIT Kurukshetra',
      destination: 'Brahma Sarovar',
      originLat: 29.949,
      originLng: 76.817,
      destinationLat: 29.974,
      destinationLng: 76.83,
      date: '2026-12-05',
      time: '10:00',
      mode: 'Auto-rickshaw',
      travelType: 'Solo',
      budget: '150',
    });

    const aliceTrips = await getTripsForUser(alice.user.id);
    const bobTrips = await getTripsForUser(bob.user.id);
    expect(aliceTrips.trips).toHaveLength(1);
    expect(bobTrips.trips).toHaveLength(0);
  });

  it('stores travel experiences, filters by destination, and restricts deletion to owner', async () => {
    const alice = await findUserForLogin('alice@example.com');
    const bob = await findUserForLogin('bob@example.com');

    const { review } = await createTravelReview({
      userId: alice!.id,
      authorName: 'Alice',
      destination: 'Kurukshetra Railway Station',
      origin: 'NIT Kurukshetra',
      routeMode: 'Auto-rickshaw',
      serviceType: 'Local Transport',
      rating: 4,
      safetyRating: 4,
      title: 'Smooth daytime auto ride',
      content: 'Driver agreed to standard fare and dropped at main gate.',
    });

    const list = await listTravelReviews({ destination: 'Railway Station' });
    expect(list.reviews.some((r) => r.id === review.id)).toBe(true);

    const forbiddenDelete = await deleteTravelReviewByOwner(review.id, bob!.id);
    expect(forbiddenDelete).toBe('FORBIDDEN');

    const ownerDelete = await deleteTravelReviewByOwner(review.id, alice!.id);
    expect(ownerDelete).toBe('DELETED');
  });
});

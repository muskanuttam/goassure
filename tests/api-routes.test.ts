import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { POST as registerPost } from '../app/api/auth/register/route';
import { POST as loginPost } from '../app/api/auth/login/route';
import { GET as prefsGet } from '../app/api/preferences/route';
import { POST as tripSearchPost } from '../app/api/trips/search/route';
import { POST as fareEstimatePost } from '../app/api/fares/estimate/route';
import { POST as securityPost } from '../app/api/security-check/route';
import { GET as reviewsGet, POST as reviewsPost } from '../app/api/reviews/route';
import { NextRequest } from 'next/server';

let tempDir = '';

beforeAll(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'goassure-api-test-'));
  process.env.GOASSURE_DATA_DIR = tempDir;
  process.env.DATABASE_URL = '';
});

afterAll(() => {
  delete process.env.GOASSURE_DATA_DIR;
  if (tempDir && fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

describe('API endpoint integration checks', () => {
  it('handles user registration and login and denies unauthenticated GET /api/preferences', async () => {
    const regReq = new Request('http://localhost/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test Student', email: 'student@nitkkr.ac.in', password: 'Password123' }),
    });
    const regRes = await registerPost(regReq);
    expect(regRes.status).toBe(201);
    const regJson = await regRes.json();
    expect(regJson.user.email).toBe('student@nitkkr.ac.in');

    const loginRes = await loginPost(
      new Request('http://localhost/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'student@nitkkr.ac.in', password: 'WrongPassword' }),
      })
    );
    expect(loginRes.status).toBe(401);

    const unauthPrefs = await prefsGet();
    expect(unauthPrefs.status).toBe(401);
  });

  it('validates trip locations and returns preference-ranked options on valid routes', async () => {
    const invalidRes = await tripSearchPost(
      new Request('http://localhost/api/trips/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ origin: '12345', destination: 'NIT Kurukshetra' }),
      })
    );
    expect(invalidRes.status).toBe(400);

    const validRes = await tripSearchPost(
      new Request('http://localhost/api/trips/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin: 'NIT Kurukshetra',
          destination: 'Kurukshetra Railway Station',
          time: '22:30',
          priorities: ['safety', 'cost', 'time', 'reliability'],
          budget: 300,
        }),
      })
    );
    expect(validRes.status).toBe(200);
    const data = await validRes.json();
    expect(data.ok).toBe(true);
    expect(data.rankedOptions.length).toBeGreaterThan(0);
    expect(data.advisory.hasWarning).toBe(true);
    expect(data.routeGeometry.length).toBeGreaterThanOrEqual(2);
  });

  it('estimates local fares and blocks SSRF targets in security check', async () => {
    const fareRes = await fareEstimatePost(
      new Request('http://localhost/api/fares/estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ origin: 'NIT Kurukshetra', destination: 'Brahma Sarovar', timing: 'normal' }),
      })
    );
    expect(fareRes.status).toBe(200);
    const fareData = await fareRes.json();
    expect(fareData.fareStatus).toBe('ESTIMATED');
    expect(fareData.rows.some((r: { id: string }) => r.id === 'e-rickshaw')).toBe(true);

    const ssrfRes = await securityPost(
      new Request('http://localhost/api/security-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: 'http://127.0.0.1:5432/' }),
      })
    );
    const ssrfData = await ssrfRes.json();
    expect(ssrfData.internalTarget).toBe(true);
    expect(ssrfData.verdict).toBe('HIGH RISK / UNSAFE TARGET');
  });

  it('validates and stores travel experiences while rejecting sensitive card patterns', async () => {
    const badRes = await reviewsPost(
      new Request('http://localhost/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination: 'Pipli',
          rating: 3,
          title: 'Paid with card',
          content: 'Do not use card 4111222233334444 here at night.',
        }),
      })
    );
    expect(badRes.status).toBe(400);

    const goodRes = await reviewsPost(
      new Request('http://localhost/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: 'Prachi',
          destination: 'Pipli',
          origin: 'NIT Kurukshetra',
          routeMode: 'Auto-rickshaw',
          serviceType: 'Route / Journey',
          rating: 5,
          safetyRating: 5,
          title: 'Clear highway signage',
          content: 'Well-lit bus stop area during evening rush hour with frequent e-rickshaws.',
        }),
      })
    );
    expect(goodRes.status).toBe(201);

    const listRes = await reviewsGet(new NextRequest('http://localhost/api/reviews?destination=Pipli'));
    const listData = await listRes.json();
    expect(listData.reviews.length).toBeGreaterThanOrEqual(1);
    expect(listData.reviews[0].destination).toBe('Pipli');
  });
});

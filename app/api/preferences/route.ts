import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth';
import { getUserPreferencesById, saveUserPreferencesById } from '@/lib/store';

export const runtime = 'nodejs';

const priority = z.enum(['safety', 'cost', 'time', 'comfort', 'reliability', 'transfers', 'reviews', 'night']);
const preferencesSchema = z.object({
  displayName: z.string().trim().max(60).default(''),
  preferredTransport: z.enum(['Any', 'Train', 'Bus', 'Taxi/Cab', 'Metro', 'Local transport']).default('Any'),
  budgetPreference: z.enum(['Budget focused', 'Balanced', 'Comfort focused']).default('Balanced'),
  comfort: z.enum(['Basic', 'Balanced', 'High comfort']).default('Balanced'),
  maxBudget: z.union([z.literal(''), z.string().regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid positive budget.')]).default(''),
  maxTransfers: z.enum(['Any', '0', 'Up to 1', 'Up to 2']).default('Any'),
  priorities: z.array(priority).length(4).refine((items) => new Set(items).size === items.length, 'Choose four different priorities.'),
  preferDaytime: z.boolean(),
  avoidIsolated: z.boolean(),
  avoidHighRisk: z.boolean(),
  preferRated: z.boolean(),
  preferPublic: z.boolean(),
  preferDirect: z.boolean(),
});

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Sign in required to access saved account preferences.' }, { status: 401 });
  }
  try {
    const result = await getUserPreferencesById(session.userId);
    return NextResponse.json({ ok: true, ...result }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Preferences read error', error);
    return NextResponse.json({ ok: false, error: 'Unable to load saved preferences.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    const preferences = preferencesSchema.parse(body);
    if (preferences.maxBudget && Number(preferences.maxBudget) <= 0) {
      return NextResponse.json({ ok: false, error: 'Maximum budget must be greater than zero.' }, { status: 400 });
    }

    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({
        ok: true,
        mode: 'BROWSER_LOCAL',
        authenticated: false,
        message: 'Preferences validated and saved in this browser. Sign in or create an account to persist across sessions.',
        preferences,
      });
    }

    const saved = await saveUserPreferencesById(session.userId, preferences);
    return NextResponse.json({
      ok: true,
      mode: saved.storageMode,
      authenticated: true,
      message:
        saved.storageMode === 'DATABASE'
          ? 'Profile and preferences saved to the database for your account.'
          : 'Profile and preferences saved to your account store.',
      preferences: saved.preferences,
    });
  } catch (error) {
    const message = error instanceof z.ZodError ? error.issues[0]?.message : 'Invalid preference request.';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}

import { NextResponse } from 'next/server';
import { z } from 'zod';

const priority = z.enum(['safety', 'cost', 'time', 'comfort', 'reliability', 'transfers', 'reviews', 'night']);
const preferencesSchema = z.object({
  displayName: z.string().trim().max(60).default(''),
  preferredTransport: z.enum(['Any', 'Train', 'Bus', 'Taxi/Cab', 'Metro', 'Local transport']).default('Any'),
  budgetPreference: z.enum(['Budget focused', 'Balanced', 'Comfort focused']).default('Balanced'),
  comfort: z.enum(['Basic', 'Balanced', 'High comfort']).default('Balanced'),
  maxBudget: z.union([z.literal(''), z.string().regex(/^\d+(\.\d{1,2})?$/)]).default(''),
  maxTransfers: z.enum(['Any', '0', 'Up to 1', 'Up to 2']).default('Any'),
  priorities: z.array(priority).length(4).refine((items) => new Set(items).size === items.length, 'Choose four different priorities.'),
  preferDaytime: z.boolean(),
  avoidIsolated: z.boolean(),
  avoidHighRisk: z.boolean(),
  preferRated: z.boolean(),
  preferPublic: z.boolean(),
  preferDirect: z.boolean(),
});

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    const preferences = preferencesSchema.parse(body);
    return NextResponse.json({
      ok: true,
      mode: 'BROWSER_LOCAL',
      message: 'Preferences validated. They are saved in this browser; account-based cloud sync is not enabled in this MVP.',
      preferences,
    });
  } catch (error) {
    const message = error instanceof z.ZodError ? error.issues[0]?.message : 'Invalid preference request.';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}

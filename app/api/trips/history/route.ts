import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth';
import { getTripsForUser, saveTripForUser } from '@/lib/store';

export const runtime = 'nodejs';

const tripHistorySchema = z.object({
  origin: z.string().trim().min(2).max(120),
  destination: z.string().trim().min(2).max(120),
  originLat: z.number().min(-90).max(90).default(29.94906),
  originLng: z.number().min(-180).max(180).default(76.817254),
  destinationLat: z.number().min(-90).max(90).default(29.9692),
  destinationLng: z.number().min(-180).max(180).default(76.8787),
  date: z.string().max(20).default(''),
  time: z.string().max(20).default(''),
  mode: z.string().max(40).default('Any'),
  travelType: z.string().max(40).default('Solo'),
  budget: z.string().max(20).default(''),
});

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Sign in required to view saved account trip history.' }, { status: 401 });
  }
  try {
    const result = await getTripsForUser(session.userId, 15);
    return NextResponse.json({ ok: true, ...result }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Trip history read error', error);
    return NextResponse.json({ ok: false, error: 'Unable to load trip history.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ ok: true, stored: false, mode: 'BROWSER_LOCAL' });
  }
  try {
    const body: unknown = await req.json();
    const parsed = tripHistorySchema.parse(body);
    const saved = await saveTripForUser(session.userId, parsed);
    return NextResponse.json({ ok: true, stored: true, ...saved }, { status: 201 });
  } catch (error) {
    const message = error instanceof z.ZodError ? error.issues[0]?.message : 'Invalid trip record.';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}

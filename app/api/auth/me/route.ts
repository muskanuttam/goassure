import { NextResponse } from 'next/server';
import { clearSessionCookie, getCurrentSession } from '@/lib/auth';
import { findSafeUserById, getStorageMode, getTripsForUser, getUserPreferencesById } from '@/lib/store';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const session = await getCurrentSession();
    const storageMode = getStorageMode();
    if (!session) {
      return NextResponse.json(
        { ok: true, authenticated: false, user: null, preferences: null, trips: [], storageMode },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const user = await findSafeUserById(session.userId);
    if (!user) {
      const response = NextResponse.json(
        { ok: true, authenticated: false, user: null, preferences: null, trips: [], storageMode },
        { headers: { 'Cache-Control': 'no-store' } }
      );
      clearSessionCookie(response);
      return response;
    }

    const [prefResult, tripsResult] = await Promise.all([
      getUserPreferencesById(user.id),
      getTripsForUser(user.id, 10),
    ]);

    return NextResponse.json(
      {
        ok: true,
        authenticated: true,
        user,
        preferences: prefResult.preferences,
        trips: tripsResult.trips,
        storageMode,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Auth session fetch error', error);
    return NextResponse.json({ ok: false, error: 'Unable to load session.' }, { status: 500 });
  }
}

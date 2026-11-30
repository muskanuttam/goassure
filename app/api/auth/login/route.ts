import { NextResponse } from 'next/server';
import { z } from 'zod';
import { attachSessionCookie, createSessionToken, verifyPassword } from '@/lib/auth';
import { findUserForLogin, getStorageMode } from '@/lib/store';

export const runtime = 'nodejs';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    const parsed = loginSchema.parse(body);
    const userRecord = await findUserForLogin(parsed.email);

    if (!userRecord || !verifyPassword(parsed.password, userRecord.passwordHash)) {
      return NextResponse.json({ ok: false, error: 'Invalid email or password.' }, { status: 401 });
    }

    const token = createSessionToken({
      userId: userRecord.id,
      email: userRecord.email,
      name: userRecord.name,
    });
    const response = NextResponse.json({
      ok: true,
      user: {
        id: userRecord.id,
        email: userRecord.email,
        name: userRecord.name,
        createdAt: userRecord.createdAt,
      },
      storageMode: getStorageMode(),
      message: 'Signed in successfully.',
    });
    attachSessionCookie(response, token);
    return response;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: error.issues[0]?.message || 'Invalid login request.' }, { status: 400 });
    }
    console.error('Login error', error);
    return NextResponse.json({ ok: false, error: 'Unable to sign in right now.' }, { status: 500 });
  }
}

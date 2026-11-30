import { NextResponse } from 'next/server';
import { z } from 'zod';
import { attachSessionCookie, createSessionToken, hashPassword } from '@/lib/auth';
import { createUserAccount } from '@/lib/store';

export const runtime = 'nodejs';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(60, 'Name must be 60 characters or less.'),
  email: z.string().trim().email('Enter a valid email address.').max(120),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(100),
});

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    const parsed = registerSchema.parse(body);
    const passwordHash = hashPassword(parsed.password);
    const { user, storageMode } = await createUserAccount({
      email: parsed.email,
      name: parsed.name,
      passwordHash,
    });

    const token = createSessionToken({ userId: user.id, email: user.email, name: user.name });
    const response = NextResponse.json(
      {
        ok: true,
        user,
        storageMode,
        message: 'Account created and signed in.',
      },
      { status: 201 }
    );
    attachSessionCookie(response, token);
    return response;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: error.issues[0]?.message || 'Invalid registration details.' }, { status: 400 });
    }
    if (error instanceof Error && error.message === 'EMAIL_ALREADY_EXISTS') {
      return NextResponse.json({ ok: false, error: 'An account with this email already exists. Please sign in instead.' }, { status: 409 });
    }
    console.error('Registration error', error);
    return NextResponse.json({ ok: false, error: 'Unable to create account right now.' }, { status: 500 });
  }
}

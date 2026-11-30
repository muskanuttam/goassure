import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth';
import { createTravelReview, deleteTravelReviewByOwner, findSafeUserById, listTravelReviews } from '@/lib/store';

export const runtime = 'nodejs';

const createReviewSchema = z.object({
  authorName: z.string().trim().min(2, 'Enter your name (at least 2 characters).').max(60).optional(),
  destination: z.string().trim().min(2, 'Destination or place name is required.').max(120),
  origin: z.string().trim().max(120).optional().nullable(),
  routeMode: z.string().trim().max(40).optional().nullable(),
  serviceType: z.enum(['Route / Journey', 'Accommodation', 'Local Transport', 'Booking / Website', 'Other']).default('Route / Journey'),
  problemCategory: z.string().trim().max(80).optional().nullable(),
  rating: z.coerce.number().int().min(1, 'Select a rating between 1 and 5.').max(5),
  safetyRating: z.coerce.number().int().min(1).max(5).optional().nullable(),
  title: z.string().trim().min(4, 'Add a brief headline (at least 4 characters).').max(120),
  content: z.string().trim().min(15, 'Share at least 15 characters describing your travel experience.').max(1500),
  travelDate: z.string().trim().max(20).optional().nullable(),
  timeOfDay: z.enum(['Morning', 'Afternoon', 'Evening', 'Night', '']).optional().nullable(),
});

function containsSensitivePattern(text: string): boolean {
  // Strip spaces and hyphens then look for a 13-19 digit run (card number pattern).
  // Use lookahead/lookbehind instead of \b because surrounding letters kill word-boundary.
  if (/(?<!\d)\d{13,19}(?!\d)/.test(text.replace(/[\s-]/g, ''))) return true;
  if (/\b(?:otp|pin|cvv|password)\s*[:=]?\s*\d{3,8}\b/i.test(text)) return true;
  return false;
}

export async function GET(request: NextRequest) {
  try {
    const destination = request.nextUrl.searchParams.get('destination') || undefined;
    const serviceType = request.nextUrl.searchParams.get('serviceType') || undefined;
    const routeMode = request.nextUrl.searchParams.get('routeMode') || undefined;
    const result = await listTravelReviews({ destination, serviceType, routeMode });
    return NextResponse.json({ ok: true, ...result }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Reviews fetch error', error);
    return NextResponse.json({ ok: false, error: 'Unable to load travel experiences right now.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    const parsed = createReviewSchema.parse(body);

    if (containsSensitivePattern(`${parsed.title} ${parsed.content}`)) {
      return NextResponse.json(
        {
          ok: false,
          error: 'For your privacy, remove numbers or text that resemble OTPs, PINs, passwords, or payment card numbers.',
        },
        { status: 400 }
      );
    }

    const session = await getCurrentSession();
    const sessionUser = session ? await findSafeUserById(session.userId) : null;
    const authorName = sessionUser?.name || parsed.authorName || 'Traveller';

    const saved = await createTravelReview({
      userId: sessionUser?.id || null,
      authorName,
      destination: parsed.destination,
      origin: parsed.origin || null,
      routeMode: parsed.routeMode || null,
      serviceType: parsed.serviceType,
      problemCategory: parsed.problemCategory && parsed.problemCategory !== 'None' ? parsed.problemCategory : null,
      rating: parsed.rating,
      safetyRating: parsed.safetyRating ?? null,
      title: parsed.title,
      content: parsed.content,
      travelDate: parsed.travelDate || null,
      timeOfDay: parsed.timeOfDay || null,
    });

    return NextResponse.json(
      {
        ok: true,
        ...saved,
        message: 'Thank you — your travel experience has been saved.',
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: error.issues[0]?.message || 'Please check all required review fields.' }, { status: 400 });
    }
    console.error('Review creation error', error);
    return NextResponse.json({ ok: false, error: 'Unable to save travel experience right now.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Sign in required to delete a review.' }, { status: 401 });
  }
  const id = request.nextUrl.searchParams.get('id')?.trim();
  if (!id) {
    return NextResponse.json({ ok: false, error: 'Review ID is required.' }, { status: 400 });
  }
  try {
    const result = await deleteTravelReviewByOwner(id, session.userId);
    if (result === 'NOT_FOUND') {
      return NextResponse.json({ ok: false, error: 'Review not found.' }, { status: 404 });
    }
    if (result === 'FORBIDDEN') {
      return NextResponse.json({ ok: false, error: 'You can only delete your own reviews.' }, { status: 403 });
    }
    return NextResponse.json({ ok: true, message: 'Review deleted.' });
  } catch (error) {
    console.error('Review delete error', error);
    return NextResponse.json({ ok: false, error: 'Unable to delete review.' }, { status: 500 });
  }
}

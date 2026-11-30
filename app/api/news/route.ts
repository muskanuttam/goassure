import { NextRequest, NextResponse } from 'next/server';
import { getTravelNews } from '@/lib/news';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const area = request.nextUrl.searchParams.get('area')?.trim() || '';
  if (!area || area.length < 2 || area.length > 120) {
    return NextResponse.json({ ok: false, code: 'LOCATION_REQUIRED', message: 'A city or destination is required for location-specific news.' }, { status: 400 });
  }
  try {
    const news = await getTravelNews(area);
    return NextResponse.json({ ok: true, area, news, retrievedAt: new Date().toISOString() });
  } catch (error) {
    const code = error instanceof Error && error.message === 'NEWS_API_NOT_CONFIGURED' ? 'LIVE_NEWS_NOT_CONFIGURED' : 'LIVE_NEWS_UNAVAILABLE';
    const message = code === 'LIVE_NEWS_NOT_CONFIGURED'
      ? 'Live news is not currently available because the news provider has not been configured.'
      : 'Live travel news is temporarily unavailable.';
    return NextResponse.json({ ok: false, code, message }, { status: 503 });
  }
}

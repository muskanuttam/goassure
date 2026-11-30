export type NewsCategory = 'Critical Travel Alerts' | 'Transport' | 'Weather & Natural Events' | 'Road & Traffic' | 'Emergency/Public Alerts' | 'Other Important Travel News';

export type TravelNewsItem = {
  id: string;
  title: string;
  summary: string;
  publishedAt: string;
  area: string;
  category: NewsCategory;
  sourceName: string;
  url: string;
  sourceUpdatedAt?: string;
  official: boolean;
  score: number;
};

const TRAVEL_TERMS = [
  'road closure', 'traffic disruption', 'traffic', 'accident', 'crash', 'train', 'rail', 'flight', 'airport',
  'public transport', 'bus service', 'metro', 'weather', 'flood', 'flooding', 'storm', 'cyclone', 'heatwave',
  'extreme weather', 'fire', 'disaster', 'emergency', 'curfew', 'restriction', 'protest', 'demonstration',
  'evacuation', 'travel advisory', 'transport disruption', 'infrastructure', 'bridge closure', 'landslide',
];

const SERIOUS_TERMS = [
  'closure', 'closed', 'disruption', 'accident', 'crash', 'flood', 'flooding', 'storm', 'cyclone', 'disaster',
  'emergency', 'curfew', 'evacuation', 'warning', 'alert', 'restriction', 'blocked', 'collapse', 'major',
];

const OFFICIAL_HINTS = [
  'gov', 'government', 'police', 'traffic', 'railway', 'railways', 'airport', 'met office', 'weather',
  'disaster', 'transport authority', 'municipal', 'district administration', 'ndma', 'imd', 'erss',
];

type NewsApiArticle = {
  title?: string | null;
  description?: string | null;
  url?: string | null;
  publishedAt?: string | null;
  author?: string | null;
  source?: { name?: string | null } | null;
};

function textOf(article: NewsApiArticle) {
  return `${article.title || ''} ${article.description || ''}`.toLowerCase();
}

function categoryFor(text: string): NewsCategory {
  if (/(curfew|evacuation|major emergency|disaster|travel advisory|movement restriction)/i.test(text) && /(closure|closed|disruption|warning|alert|blocked|major)/i.test(text)) return 'Critical Travel Alerts';
  if (/(flood|storm|cyclone|weather|heatwave|landslide|natural disaster)/i.test(text)) return 'Weather & Natural Events';
  if (/(road|traffic|crash|accident|bridge|highway)/i.test(text)) return 'Road & Traffic';
  if (/(train|rail|flight|airport|bus|metro|transport)/i.test(text)) return 'Transport';
  if (/(police|curfew|protest|demonstration|emergency|evacuation|warning|alert|restriction)/i.test(text)) return 'Emergency/Public Alerts';
  return 'Other Important Travel News';
}

function scoreArticle(article: NewsApiArticle, area: string) {
  const text = textOf(article);
  let score = 0;
  if (text.includes(area.toLowerCase())) score += 35;
  score += TRAVEL_TERMS.filter(term => text.includes(term)).length * 7;
  score += SERIOUS_TERMS.filter(term => text.includes(term)).length * 5;
  if (OFFICIAL_HINTS.some(term => `${article.source?.name || ''} ${article.author || ''}`.toLowerCase().includes(term))) score += 15;
  const published = Date.parse(article.publishedAt || '');
  if (Number.isFinite(published)) {
    const ageHours = Math.max(0, (Date.now() - published) / 36e5);
    if (ageHours <= 24) score += 20;
    else if (ageHours <= 72) score += 12;
    else if (ageHours <= 168) score += 5;
  }
  return score;
}

function dedupe(items: TravelNewsItem[]) {
  const seen = new Set<string>();
  return items.filter(item => {
    const key = item.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').slice(0, 10).join(' ');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function getTravelNews(area: string): Promise<TravelNewsItem[]> {
  const key = process.env.NEWS_API_KEY;
  if (!key) throw new Error('NEWS_API_NOT_CONFIGURED');
  const cleanArea = area.trim();
  if (!cleanArea) return [];

  const q = `"${cleanArea}" AND (road OR traffic OR accident OR train OR railway OR airport OR transport OR weather OR flood OR storm OR emergency OR curfew OR protest OR "travel advisory")`;
  const url = new URL('https://newsapi.org/v2/everything');
  url.searchParams.set('q', q);
  url.searchParams.set('language', 'en');
  url.searchParams.set('sortBy', 'publishedAt');
  url.searchParams.set('pageSize', '50');
  const from = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  url.searchParams.set('from', from.toISOString());
  
  const response = await fetch(url.toString(), { headers: { Accept: 'application/json', 'X-Api-Key': key }, cache: 'no-store' });
  if (!response.ok) throw new Error(`NEWS_PROVIDER_${response.status}`);
  const data = (await response.json()) as { status?: string; articles?: NewsApiArticle[] };
  if (data.status !== 'ok') throw new Error('NEWS_PROVIDER_ERROR');

  const items: TravelNewsItem[] = (data.articles || [])
    .filter((article): article is NewsApiArticle & { title: string; url: string } => Boolean(article?.title && article?.url && article.title !== '[Removed]'))
    .map((article, index): TravelNewsItem => {
      const text = textOf(article);
      const sourceName = article.source?.name || 'Unknown source';
      return {
        id: `${article.url}-${index}`,
        title: article.title,
        summary: article.description || 'Open the original source for the available details.',
        publishedAt: article.publishedAt || '',
        area: cleanArea,
        category: categoryFor(text),
        sourceName,
        url: article.url,
        official: OFFICIAL_HINTS.some(term => `${sourceName} ${article.author || ''}`.toLowerCase().includes(term)),
        score: scoreArticle(article, cleanArea),
      };
    })
    .filter((item) => item.score >= 25)
    .sort((a, b) => b.score - a.score || Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

  return dedupe(items).slice(0, 20);
}

export function isConfigured() { return Boolean(process.env.NEWS_API_KEY); }

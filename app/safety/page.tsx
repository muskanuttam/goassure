'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { Clock3, Database, Info, MapPin, MessageSquare, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { BestMatchNews } from '@/components/news-page-client';
import { KNOWN_LOCATIONS } from '@/lib/location-client';
import { evaluateTravelTimeContext } from '@/lib/routing-client';
import type { TravelReviewItem } from '@/lib/store';

export default function Safety() {
  const [area, setArea] = useState('NIT Kurukshetra');
  const [searchInput, setSearchInput] = useState('NIT Kurukshetra');
  const [travelTime, setTravelTime] = useState('');
  const [reviews, setReviews] = useState<TravelReviewItem[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  async function loadDestinationReviews(target: string) {
    setLoadingReviews(true);
    try {
      const res = await fetch(`/api/reviews?destination=${encodeURIComponent(target)}`, { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.ok) setReviews(data.reviews || []);
    } catch {
      // Ignore
    } finally {
      setLoadingReviews(false);
    }
  }

  useEffect(() => {
    const saved = window.localStorage.getItem('safetrip-news-destination')?.trim() || 'NIT Kurukshetra';
    setArea(saved);
    setSearchInput(saved);
    loadDestinationReviews(saved);
  }, []);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const clean = searchInput.trim();
    if (!clean) return;
    setArea(clean);
    loadDestinationReviews(clean);
  }

  const timeAdvisory = evaluateTravelTimeContext(travelTime, true);

  return (
    <div className="container section">
      <span className="eyebrow">
        <ShieldCheck size={15} /> Safety Information & Alerts
      </span>
      <h1 className="pageHead" style={{ paddingBottom: 5 }}>
        Evidence before confidence.
      </h1>
      <p className="sectionLead">
        GoAssure separates available incident news, travel-time advisories, and community reports from guarantees.
        Absence of incident data is never presented as proof that a route or area is completely safe.
      </p>

      <form
        onSubmit={handleSearch}
        className="card"
        style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 18 }}
      >
        <div className="field" style={{ flex: '1 1 240px' }}>
          <label htmlFor="safety-area">DESTINATION OR ROUTE AREA</label>
          <input
            id="safety-area"
            list="safety-places"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="e.g. Kurukshetra Railway Station"
          />
          <datalist id="safety-places">
            {KNOWN_LOCATIONS.map((loc) => (
              <option value={loc.name} key={loc.name} />
            ))}
          </datalist>
        </div>
        <div className="field" style={{ flex: '0 1 180px' }}>
          <label htmlFor="safety-time">PLANNED TRAVEL TIME</label>
          <input id="safety-time" type="time" value={travelTime} onChange={(e) => setTravelTime(e.target.value)} />
        </div>
        <button type="submit" className="button" style={{ height: 45 }}>
          <Search size={15} /> Check Safety Info
        </button>
      </form>

      <div
        className={timeAdvisory.hasWarning ? 'alert' : 'notice'}
        style={{ marginTop: 16, display: 'flex', gap: 12, alignItems: 'flex-start' }}
      >
        <ShieldAlert size={20} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <b>{timeAdvisory.headline}</b>
          <p style={{ margin: '4px 0' }}>{timeAdvisory.detail}</p>
          <small>
            Important: GoAssure never guarantees personal safety based on a score or missing incident records.
          </small>
        </div>
      </div>

      <div className="card" style={{ marginTop: 18 }}>
        <BestMatchNews area={area} />
      </div>

      <div className="card" style={{ marginTop: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 22 }}>Community safety notes for {area}</h2>
            <p className="muted small" style={{ margin: '4px 0 0' }}>
              User-submitted observations (unverified, subject to review).
            </p>
          </div>
          <Link href={`/experiences?destination=${encodeURIComponent(area)}`} className="button secondary">
            <MessageSquare size={15} /> Share travel experience
          </Link>
        </div>
        {loadingReviews ? (
          <p className="muted small" style={{ marginTop: 12 }}>Loading community reports…</p>
        ) : reviews.length > 0 ? (
          <div style={{ marginTop: 12 }}>
            {reviews.map((rev) => (
              <div key={rev.id} style={{ padding: '12px 0', borderTop: '1px solid var(--line)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13 }}>
                  <b>
                    {rev.title} · ★ {rev.rating}/5
                  </b>
                  <span className="muted">
                    <MapPin size={12} style={{ verticalAlign: '-2px' }} /> {rev.destination} ·{' '}
                    {new Date(rev.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p style={{ margin: '6px 0', fontSize: 13 }}>{rev.content}</p>
                <small className="muted">
                  Submitted by {rev.authorName} · {rev.serviceType}
                  {rev.timeOfDay ? ` · ${rev.timeOfDay}` : ''}
                </small>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted small" style={{ marginTop: 12 }}>
            No user-submitted safety notes for {area} yet. This does not mean no hazards exist.
          </p>
        )}
      </div>

      <div className="cards" style={{ marginTop: 18 }}>
        <div className="card">
          <Database />
          <h3>Source transparency</h3>
          <p className="muted">
            Live travel alerts come from NewsAPI when configured; otherwise GoAssure explicitly states when live news is unavailable.
          </p>
        </div>
        <div className="card">
          <Clock3 />
          <h3>Freshness & timing</h3>
          <p className="muted">
            Every news alert displays its publisher and timestamp, and late-night travel triggers explicit caution advisories.
          </p>
        </div>
        <div className="card">
          <Info />
          <h3>Confidence limits</h3>
          <p className="muted">
            Demo route scores carry LOW confidence and never assert that any journey is completely safe.
          </p>
        </div>
      </div>
    </div>
  );
}

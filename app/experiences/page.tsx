'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, MapPin, MessageSquare, Search, ShieldCheck, Star, Trash2 } from 'lucide-react';
import { KNOWN_LOCATIONS } from '@/lib/location-client';
import type { TravelReviewItem } from '@/lib/store';

export default function ExperiencesPage() {
  const [reviews, setReviews] = useState<TravelReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterDest, setFilterDest] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUserName, setCurrentUserName] = useState<string>('');

  const [form, setForm] = useState({
    authorName: '',
    origin: '',
    destination: '',
    routeMode: 'Auto-rickshaw',
    serviceType: 'Route / Journey',
    problemCategory: 'None',
    rating: '4',
    safetyRating: '4',
    title: '',
    content: '',
    travelDate: '',
    timeOfDay: 'Daytime',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState('');
  const [formError, setFormError] = useState('');

  const loadReviews = useCallback(async (dest: string, type: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (dest.trim()) params.set('destination', dest.trim());
      if (type !== 'All') params.set('serviceType', type);
      const res = await fetch(`/api/reviews?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.ok) setReviews(data.reviews || []);
    } catch {
      // Keep existing list
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const dest = params.get('destination') || '';
    const orig = params.get('origin') || '';
    if (dest || orig) {
      setForm((c) => ({ ...c, destination: dest, origin: orig }));
      setFilterDest(dest);
    }
    loadReviews(dest, 'All');

    fetch('/api/auth/me', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d.authenticated && d.user) {
          setCurrentUserId(d.user.id);
          setCurrentUserName(d.user.name || '');
        }
      })
      .catch(() => undefined);
  }, [loadReviews]);

  async function submitReview(event: FormEvent) {
    event.preventDefault();
    setFormError('');
    setFormMessage('');

    if (form.destination.trim().length < 2) {
      setFormError('Enter the destination or place for this experience.');
      return;
    }
    if (form.title.trim().length < 4) {
      setFormError('Enter a short headline (at least 4 characters).');
      return;
    }
    if (form.content.trim().length < 15) {
      setFormError('Describe your experience in at least 15 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const timeMapped =
        form.timeOfDay === 'Night'
          ? 'Night'
          : form.timeOfDay === 'Evening'
            ? 'Evening'
            : form.timeOfDay === 'Afternoon'
              ? 'Afternoon'
              : 'Morning';
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: currentUserName || form.authorName.trim() || undefined,
          origin: form.origin.trim() || null,
          destination: form.destination.trim(),
          routeMode: form.routeMode,
          serviceType: form.serviceType,
          problemCategory: form.problemCategory,
          rating: Number(form.rating),
          safetyRating: Number(form.safetyRating),
          title: form.title.trim(),
          content: form.content.trim(),
          travelDate: form.travelDate || null,
          timeOfDay: timeMapped,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setFormError(data.error || 'Could not save experience.');
        return;
      }
      setFormMessage(data.message || 'Experience saved!');
      setForm((c) => ({ ...c, title: '', content: '', problemCategory: 'None' }));
      await loadReviews(filterDest, filterType);
    } catch {
      setFormError('Unable to submit experience right now.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/reviews?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      setReviews((prev) => prev.filter((r) => r.id !== id));
    }
  }

  return (
    <div className="container section">
      <span className="eyebrow">
        <MessageSquare size={15} /> Travel Experiences & Reviews
      </span>
      <h1 className="pageHead" style={{ paddingBottom: 6 }}>
        Learn from real traveller experiences.
      </h1>
      <p className="sectionLead">
        Share practical observations about routes, transport modes, lighting, pricing, or stays. User reports are stored
        persistently and shown separately from official alerts — never fabricated.
      </p>

      <div className="twoCol" style={{ marginTop: 22, alignItems: 'start' }}>
        <form className="card" onSubmit={submitReview}>
          <h2 style={{ margin: '0 0 6px' }}>Share a travel experience</h2>
          <p className="small muted" style={{ margin: '0 0 14px' }}>
            {currentUserId ? (
              <>
                Posting as signed-in user <b>{currentUserName}</b>.
              </>
            ) : (
              <>
                Posting as guest (or <Link href="/profile" style={{ color: '#176b5b', fontWeight: 800 }}>sign in</Link> to manage your posts).
              </>
            )}
          </p>

          <div className="formGrid">
            {!currentUserId && (
              <div className="field span2">
                <label htmlFor="rev-name">YOUR NAME (OPTIONAL)</label>
                <input
                  id="rev-name"
                  value={form.authorName}
                  onChange={(e) => setForm((c) => ({ ...c, authorName: e.target.value }))}
                  placeholder="e.g. Rohan Verma"
                  maxLength={60}
                />
              </div>
            )}
            <div className="field">
              <label htmlFor="rev-origin">STARTING POINT (OPTIONAL)</label>
              <input
                id="rev-origin"
                list="exp-places"
                value={form.origin}
                onChange={(e) => setForm((c) => ({ ...c, origin: e.target.value }))}
                placeholder="e.g. NIT Kurukshetra"
              />
            </div>
            <div className="field">
              <label htmlFor="rev-dest">DESTINATION / PLACE *</label>
              <input
                id="rev-dest"
                list="exp-places"
                required
                value={form.destination}
                onChange={(e) => setForm((c) => ({ ...c, destination: e.target.value }))}
                placeholder="e.g. Kurukshetra Railway Station"
              />
            </div>
            <datalist id="exp-places">
              {KNOWN_LOCATIONS.map((loc) => (
                <option value={loc.name} key={loc.name} />
              ))}
            </datalist>

            <div className="field">
              <label htmlFor="rev-service">CATEGORY</label>
              <select
                id="rev-service"
                value={form.serviceType}
                onChange={(e) => setForm((c) => ({ ...c, serviceType: e.target.value }))}
              >
                <option>Route / Journey</option>
                <option>Local Transport</option>
                <option>Accommodation</option>
                <option>Booking / Website</option>
                <option>Other</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="rev-mode">TRANSPORT MODE</label>
              <select
                id="rev-mode"
                value={form.routeMode}
                onChange={(e) => setForm((c) => ({ ...c, routeMode: e.target.value }))}
              >
                <option>Auto-rickshaw</option>
                <option>E-rickshaw</option>
                <option>Bus</option>
                <option>Train</option>
                <option>Taxi / Cab</option>
                <option>Walking / Other</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="rev-rating">OVERALL RATING (1–5)</label>
              <select id="rev-rating" value={form.rating} onChange={(e) => setForm((c) => ({ ...c, rating: e.target.value }))}>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option value={n} key={n}>
                    {n} / 5
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="rev-safety">PERCEIVED SAFETY (1–5)</label>
              <select
                id="rev-safety"
                value={form.safetyRating}
                onChange={(e) => setForm((c) => ({ ...c, safetyRating: e.target.value }))}
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option value={n} key={n}>
                    {n} / 5
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="rev-tod">TIME OF DAY</label>
              <select
                id="rev-tod"
                value={form.timeOfDay}
                onChange={(e) => setForm((c) => ({ ...c, timeOfDay: e.target.value }))}
              >
                <option value="Morning">Morning</option>
                <option value="Afternoon">Afternoon</option>
                <option value="Evening">Evening</option>
                <option value="Night">Night</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="rev-date">TRAVEL DATE (OPTIONAL)</label>
              <input
                id="rev-date"
                type="date"
                value={form.travelDate}
                onChange={(e) => setForm((c) => ({ ...c, travelDate: e.target.value }))}
              />
            </div>
            <div className="field span2">
              <label htmlFor="rev-title">HEADLINE *</label>
              <input
                id="rev-title"
                required
                minLength={4}
                maxLength={120}
                value={form.title}
                onChange={(e) => setForm((c) => ({ ...c, title: e.target.value }))}
                placeholder="e.g. Well-lit bus stand exit around 7 PM"
              />
            </div>
            <div className="field span2">
              <label htmlFor="rev-content">EXPERIENCE DETAILS *</label>
              <textarea
                id="rev-content"
                required
                minLength={15}
                maxLength={1500}
                rows={4}
                style={{ padding: 11, border: '1px solid var(--line)', borderRadius: 10, font: 'inherit' }}
                value={form.content}
                onChange={(e) => setForm((c) => ({ ...c, content: e.target.value }))}
                placeholder="Share route conditions, fare paid, lighting, crowding, or helpful tips. Never share OTPs, passwords, or card numbers."
              />
            </div>
          </div>

          {formMessage && (
            <div className="safety" role="status" style={{ marginTop: 12 }}>
              <Check size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />
              {formMessage}
            </div>
          )}
          {formError && (
            <div className="emergencyNotice" role="alert" style={{ marginTop: 12 }}>
              {formError}
            </div>
          )}

          <button className="button" type="submit" disabled={submitting} style={{ marginTop: 14 }}>
            {submitting ? 'Saving…' : 'Submit Experience'}
          </button>
        </form>

        <div>
          <div className="card" style={{ marginBottom: 14 }}>
            <h2 style={{ margin: '0 0 10px', fontSize: 19 }}>Filter shared experiences</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadReviews(filterDest, filterType);
              }}
              style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
            >
              <input
                aria-label="Filter by destination"
                value={filterDest}
                onChange={(e) => setFilterDest(e.target.value)}
                placeholder="Destination or route..."
                style={{ flex: '1 1 160px', height: 42, border: '1px solid var(--line)', borderRadius: 10, padding: '0 11px' }}
              />
              <select
                aria-label="Filter by category"
                value={filterType}
                onChange={(e) => {
                  setFilterType(e.target.value);
                  loadReviews(filterDest, e.target.value);
                }}
                style={{ height: 42, border: '1px solid var(--line)', borderRadius: 10, padding: '0 10px', background: '#fff' }}
              >
                <option value="All">All categories</option>
                <option value="Route / Journey">Route / Journey</option>
                <option value="Local Transport">Local Transport</option>
                <option value="Accommodation">Accommodation</option>
                <option value="Booking / Website">Booking / Website</option>
              </select>
              <button type="submit" className="button secondary">
                <Search size={15} /> Filter
              </button>
            </form>
          </div>

          {loading ? (
            <div className="newsState">
              <div className="spinner" />
              <h3>Loading experiences…</h3>
            </div>
          ) : reviews.length === 0 ? (
            <div className="newsState">
              <ShieldCheck size={28} />
              <h3>No experiences found yet</h3>
              <p className="muted">
                No user-submitted experiences match your filter. GoAssure does not generate fake user reviews — submit a
                genuine experience on the left.
              </p>
            </div>
          ) : (
            <div className="list" style={{ marginTop: 0 }}>
              {reviews.map((rev) => (
                <article className="card" key={rev.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
                    <div>
                      <span className="badge">
                        USER SUBMITTED · {rev.serviceType}
                        {rev.routeMode ? ` · ${rev.routeMode}` : ''}
                      </span>
                      <h3 style={{ margin: '8px 0 4px' }}>{rev.title}</h3>
                    </div>
                    <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <b style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--brand2)' }}>
                        <Star size={14} /> {rev.rating}/5
                      </b>
                      {rev.safetyRating != null && (
                        <div className="small muted">Safety: {rev.safetyRating}/5</div>
                      )}
                    </div>
                  </div>
                  <p style={{ margin: '8px 0', lineHeight: 1.55 }}>{rev.content}</p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: 12 }} className="muted">
                    <span>
                      <MapPin size={12} style={{ verticalAlign: '-2px' }} />{' '}
                      {rev.origin ? `${rev.origin} → ${rev.destination}` : rev.destination}
                      {rev.timeOfDay ? ` · ${rev.timeOfDay}` : ''} · by <b>{rev.authorName}</b> (
                      {new Date(rev.createdAt).toLocaleDateString()})
                    </span>
                    {currentUserId && rev.userId === currentUserId && (
                      <button
                        type="button"
                        onClick={() => handleDelete(rev.id)}
                        style={{ border: 0, background: 'transparent', color: '#b83b42', cursor: 'pointer', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

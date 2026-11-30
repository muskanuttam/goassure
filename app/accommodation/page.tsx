'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  LocateFixed,
  MapPin,
  MessageSquare,
  Phone,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import type { AccommodationItem } from '@/app/api/accommodation/route';
import { demoHotels } from '@/lib/demo-data';
import { KNOWN_LOCATIONS } from '@/lib/location-client';
import { SELECTED_LOCATION_STORAGE_KEY } from '@/lib/profile';
import type { TravelReviewItem } from '@/lib/store';

type DemoHotel = (typeof demoHotels)[number];

type DisplayAccommodation = {
  id: string;
  name: string;
  stayType: string;
  distanceKm: number;
  address: string | null;
  phone: string | null;
  website: string | null;
  osmUrl: string | null;
  pricePerNight: number | null;
  rating: number | null;
  safetyScoreDemo: number | null;
  safetyNote: string;
  source: string;
  isDemo: boolean;
};

export default function Accommodation() {
  const [queryLocation, setQueryLocation] = useState('NIT Kurukshetra');
  const [resolvedLabel, setResolvedLabel] = useState('NIT Kurukshetra');
  const [providerStatus, setProviderStatus] = useState<'LOADING' | 'OSM_LIVE' | 'PROVIDER_UNAVAILABLE' | 'ERROR'>('LOADING');
  const [statusMessage, setStatusMessage] = useState('');
  const [liveItems, setLiveItems] = useState<AccommodationItem[]>([]);
  const [showDemoFallback, setShowDemoFallback] = useState(false);
  const [reviews, setReviews] = useState<TravelReviewItem[]>([]);

  const [sort, setSort] = useState('distance');
  const [stayTypeFilter, setStayTypeFilter] = useState('all');
  const [maxDistance, setMaxDistance] = useState('10');
  const [maxPrice, setMaxPrice] = useState('all');
  const [minRating, setMinRating] = useState('all');

  const [selected, setSelected] = useState<DisplayAccommodation | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);

  const loadAccommodations = useCallback(async (params: { location?: string; lat?: number; lng?: number }) => {
    setProviderStatus('LOADING');
    setStatusMessage('');
    try {
      const qs = new URLSearchParams({ radiusKm: '10' });
      if (params.lat != null && params.lng != null) {
        qs.set('lat', String(params.lat));
        qs.set('lng', String(params.lng));
        if (params.location) qs.set('location', params.location);
      } else if (params.location) {
        qs.set('location', params.location);
      }
      const res = await fetch(`/api/accommodation?${qs.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setProviderStatus('ERROR');
        setStatusMessage(data.error || 'Could not retrieve accommodation information for this location.');
        setLiveItems([]);
        return;
      }
      setResolvedLabel(data.location?.name || params.location || 'Selected location');
      setLiveItems(data.accommodations || []);
      setReviews(data.reviews || []);
      setProviderStatus(data.providerStatus === 'OSM_LIVE' ? 'OSM_LIVE' : 'PROVIDER_UNAVAILABLE');
      if (data.message) setStatusMessage(data.message);
      if (data.providerStatus !== 'OSM_LIVE' || (data.accommodations || []).length === 0) {
        setShowDemoFallback(true);
      }
    } catch {
      setProviderStatus('PROVIDER_UNAVAILABLE');
      setStatusMessage('Unable to contact accommodation directory right now.');
      setShowDemoFallback(true);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('destination')?.trim() || params.get('location')?.trim();
    let initial = fromQuery || '';
    if (!initial) {
      try {
        const stored = window.localStorage.getItem(SELECTED_LOCATION_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as { name?: string };
          if (parsed.name) initial = parsed.name;
        }
      } catch {
        // Ignore
      }
    }
    if (!initial) {
      initial = window.localStorage.getItem('safetrip-news-destination')?.trim() || 'NIT Kurukshetra';
    }
    setQueryLocation(initial);
    loadAccommodations({ location: initial });
  }, [loadAccommodations]);

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    if (!queryLocation.trim()) return;
    loadAccommodations({ location: queryLocation.trim() });
  }

  function handleUseMyLocation() {
    if (!navigator.geolocation) {
      setStatusMessage('Browser geolocation is unavailable. Enter a destination manually.');
      return;
    }
    setProviderStatus('LOADING');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setQueryLocation('Current device location');
        loadAccommodations({ lat: pos.coords.latitude, lng: pos.coords.longitude, location: 'Current device location' });
      },
      (err) => {
        setProviderStatus('ERROR');
        setStatusMessage(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission was denied. Enter a city or destination manually.'
            : 'Unable to obtain your current location.'
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }

  const combinedItems: DisplayAccommodation[] = useMemo(() => {
    if (liveItems.length > 0 && !showDemoFallback) {
      return liveItems.map((item) => ({
        id: item.id,
        name: item.name,
        stayType: item.stayType,
        distanceKm: item.distanceKm,
        address: item.address,
        phone: item.phone,
        website: item.website,
        osmUrl: item.osmUrl,
        pricePerNight: item.pricePerNight,
        rating: item.rating,
        safetyScoreDemo: null,
        safetyNote: item.safetyNote,
        source: item.source,
        isDemo: false,
      }));
    }
    if (liveItems.length > 0) {
      return liveItems.map((item) => ({
        id: item.id,
        name: item.name,
        stayType: item.stayType,
        distanceKm: item.distanceKm,
        address: item.address,
        phone: item.phone,
        website: item.website,
        osmUrl: item.osmUrl,
        pricePerNight: item.pricePerNight,
        rating: item.rating,
        safetyScoreDemo: null,
        safetyNote: item.safetyNote,
        source: item.source,
        isDemo: false,
      }));
    }
    if (!showDemoFallback) return [];
    return demoHotels.map((d: DemoHotel) => ({
      id: d.id,
      name: d.name,
      stayType: 'Hotel',
      distanceKm: d.distance,
      address: 'Demo placeholder location',
      phone: null,
      website: null,
      osmUrl: null,
      pricePerNight: d.price,
      rating: d.rating,
      safetyScoreDemo: d.safety,
      safetyNote: 'DEMO DATA — illustrative example only; live safety score and availability are unavailable.',
      source: 'GoAssure demo dataset',
      isDemo: true,
    }));
  }, [liveItems, showDemoFallback]);

  const filtered = useMemo(() => {
    let items = [...combinedItems];
    if (stayTypeFilter !== 'all') {
      items = items.filter((h) => h.stayType.toLowerCase() === stayTypeFilter.toLowerCase());
    }
    const maxDistNum = Number(maxDistance);
    if (Number.isFinite(maxDistNum)) {
      items = items.filter((h) => h.distanceKm <= maxDistNum);
    }
    if (maxPrice !== 'all') {
      items = items.filter((h) => {
        if (h.pricePerNight == null) return true; // Keep real OSM items when price is unavailable, clearly marked
        return maxPrice === 'low' ? h.pricePerNight <= 1200 : maxPrice === 'mid' ? h.pricePerNight <= 1700 : h.pricePerNight > 1700;
      });
    }
    if (minRating !== 'all') {
      items = items.filter((h) => (h.rating == null ? true : h.rating >= Number(minRating)));
    }
    if (sort === 'distance') items.sort((a, b) => a.distanceKm - b.distanceKm);
    if (sort === 'price') items.sort((a, b) => (a.pricePerNight ?? 999999) - (b.pricePerNight ?? 999999));
    if (sort === 'reviews') items.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    if (sort === 'recommended')
      items.sort((a, b) => (b.safetyScoreDemo ?? 0) - (a.safetyScoreDemo ?? 0) || a.distanceKm - b.distanceKm);
    return items;
  }, [combinedItems, stayTypeFilter, maxDistance, maxPrice, minRating, sort]);

  return (
    <div className="container accommodationPage">
      <div className="pageHead accommodationHead">
        <div>
          <span className="eyebrow">
            <ShieldCheck size={15} /> Accommodation Recommendations
          </span>
          <h1>Choose a stay near your destination.</h1>
          <p className="sectionLead">
            Searches nearby hotels, guest houses, and hostels within 10 km using OpenStreetMap. Live prices and official
            booking ratings are marked <b>UNAVAILABLE</b> unless provided by a connected hotel API.
          </p>
        </div>
        <div className="scopeMini">
          <MapPin size={16} />
          <span>10 km search around {resolvedLabel}</span>
        </div>
      </div>

      {/* Location search bar */}
      <form
        onSubmit={handleSearch}
        style={{
          display: 'flex',
          gap: 10,
          flexWrap: 'wrap',
          background: '#fff',
          border: '1px solid var(--line)',
          borderRadius: 16,
          padding: 14,
          marginBottom: 14,
          alignItems: 'center',
        }}
      >
        <div style={{ flex: '1 1 260px' }}>
          <input
            aria-label="Search destination for accommodation"
            list="accommodation-places"
            value={queryLocation}
            onChange={(e) => setQueryLocation(e.target.value)}
            placeholder="Enter destination (e.g. Kurukshetra Railway Station, Chandigarh)"
            style={{ width: '100%', height: 44, border: '1px solid var(--line)', borderRadius: 10, padding: '0 12px' }}
          />
          <datalist id="accommodation-places">
            {KNOWN_LOCATIONS.map((loc) => (
              <option value={loc.name} key={loc.name} />
            ))}
          </datalist>
        </div>
        <button type="submit" className="button">
          <Search size={16} /> Search Stays
        </button>
        <button type="button" className="button secondary" onClick={handleUseMyLocation}>
          <LocateFixed size={16} /> Use my location
        </button>
      </form>

      <section className="accommodationToolbar" aria-label="Accommodation filters">
        <div className="toolbarTitle">
          <SlidersHorizontal size={17} />
          <b>Filter & sort</b>
        </div>
        <label>
          Sort
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="distance">Distance: nearest first</option>
            <option value="recommended">Safety context / recommended</option>
            <option value="price">Price: low to high (when available)</option>
            <option value="reviews">Rating: highest first</option>
          </select>
        </label>
        <label>
          Stay Type
          <select value={stayTypeFilter} onChange={(e) => setStayTypeFilter(e.target.value)}>
            <option value="all">All stays</option>
            <option value="Hotel">Hotel</option>
            <option value="Guest House">Guest House</option>
            <option value="Hostel">Hostel</option>
          </select>
        </label>
        <label>
          Max Distance
          <select value={maxDistance} onChange={(e) => setMaxDistance(e.target.value)}>
            <option value="10">Up to 10 km</option>
            <option value="5">Up to 5 km</option>
            <option value="2">Up to 2 km</option>
          </select>
        </label>
        <label>
          Price (Demo / API)
          <select value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)}>
            <option value="all">Any</option>
            <option value="low">Up to ₹1,200</option>
            <option value="mid">Up to ₹1,700</option>
            <option value="high">₹1,701+</option>
          </select>
        </label>
        <label>
          Min Rating
          <select value={minRating} onChange={(e) => setMinRating(e.target.value)}>
            <option value="all">Any</option>
            <option value="4.5">4.5+</option>
            <option value="4">4.0+</option>
          </select>
        </label>
      </section>

      {statusMessage && (
        <div className="dataNotice" style={{ marginBottom: 14 }}>
          <AlertTriangle size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
          {statusMessage}
        </div>
      )}

      {providerStatus === 'OSM_LIVE' && liveItems.length === 0 && (
        <div className="dataNotice" style={{ marginBottom: 14 }}>
          No mapped accommodations were returned by OpenStreetMap within 10 km of <b>{resolvedLabel}</b>. Showing clearly
          marked <b>DEMO DATA</b> placeholders below for interface review.
        </div>
      )}

      <div className="accommodationLayout">
        <section>
          <div className="resultsCount">
            {providerStatus === 'LOADING' ? 'Searching nearby stays…' : `${filtered.length} option${filtered.length !== 1 ? 's' : ''} shown`}{' '}
            <span>· around {resolvedLabel}</span>
          </div>

          {providerStatus === 'LOADING' ? (
            <div className="newsState">
              <div className="spinner" />
              <h2>Loading nearby accommodations…</h2>
            </div>
          ) : filtered.length ? (
            <div className="accommodationGrid">
              {filtered.map((h) => (
                <HotelCard key={h.id} hotel={h} onSelect={() => setSelected(h)} />
              ))}
            </div>
          ) : (
            <div className="emptyState">
              <h3>No stays match those filters.</h3>
              <p>Relax a filter, increase distance to 10 km, or search another destination.</p>
            </div>
          )}

          {/* Community reviews for accommodations around this location */}
          <div className="card" style={{ marginTop: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <h3 style={{ margin: 0 }}>Community accommodation reviews ({reviews.length})</h3>
                <p className="small muted" style={{ margin: '4px 0 0' }}>
                  User-submitted accommodation reports for {resolvedLabel}.
                </p>
              </div>
              <button className="button secondary" type="button" onClick={() => setReviewOpen(true)}>
                <MessageSquare size={15} /> Add accommodation review
              </button>
            </div>
            {reviews.length > 0 ? (
              <div style={{ marginTop: 12 }}>
                {reviews.map((rev) => (
                  <div key={rev.id} style={{ padding: '10px 0', borderTop: '1px solid var(--line)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                      <b>
                        {rev.title} · ★ {rev.rating}/5
                      </b>
                      <span className="muted">
                        {rev.authorName} · {new Date(rev.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p style={{ margin: '6px 0', fontSize: 13 }}>{rev.content}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="small muted" style={{ marginTop: 10 }}>
                No user reviews submitted yet for accommodations near {resolvedLabel}.
              </p>
            )}
          </div>
        </section>

        <aside className="card compareCard">
          <span className="demo">{liveItems.length ? 'OSM DIRECTORY' : 'DEMO FALLBACK'}</span>
          <h2>Data transparency</h2>
          <div className="compareLine">
            <span>Place names & coords</span>
            <b>{liveItems.length ? 'LIVE (OSM)' : 'DEMO'}</b>
          </div>
          <div className="compareLine">
            <span>Live nightly prices</span>
            <b>UNAVAILABLE</b>
          </div>
          <div className="compareLine">
            <span>Verified safety score</span>
            <b>UNAVAILABLE</b>
          </div>
          <div className="compareLine">
            <span>Provider / Map links</span>
            <b>{liveItems.length ? 'AVAILABLE' : 'UNAVAILABLE'}</b>
          </div>
          <p className="small muted">
            GoAssure never invents live hotel prices, ratings, or availability. Always verify rates and safety details on
            the external provider or official website before booking.
          </p>
          <button className="button secondary" onClick={() => setReviewOpen(true)}>
            <MessageSquare size={16} /> Share stay experience
          </button>
        </aside>
      </div>

      {selected && (
        <HotelDetails
          hotel={selected}
          destinationLabel={resolvedLabel}
          onClose={() => setSelected(null)}
          onReview={() => {
            setSelected(null);
            setReviewOpen(true);
          }}
        />
      )}
      {reviewOpen && (
        <ReviewModal
          destination={resolvedLabel}
          onClose={() => setReviewOpen(false)}
          onCreated={(rev) => setReviews((prev) => [rev, ...prev])}
        />
      )}
    </div>
  );
}

function HotelCard({ hotel, onSelect }: { hotel: DisplayAccommodation; onSelect: () => void }) {
  return (
    <article className="hotelCard">
      <div className="hotelCardTop">
        <span className="demo">{hotel.isDemo ? 'DEMO DATA' : `OSM · ${hotel.stayType.toUpperCase()}`}</span>
        <span className="hotelDistance">
          <MapPin size={13} /> {hotel.distanceKm.toFixed(1)} km
        </span>
      </div>
      <h2>{hotel.name}</h2>
      <p className="hotelAddress">{hotel.address || 'Address not listed in OpenStreetMap'}</p>
      <div className="hotelStats">
        <div>
          <small>Price / night</small>
          <b>{hotel.pricePerNight != null ? `₹${hotel.pricePerNight}` : 'Unavailable'}</b>
        </div>
        <div>
          <small>Rating</small>
          <b>
            <Star size={14} /> {hotel.rating != null ? `${hotel.rating}/5` : 'Unavailable'}
          </b>
        </div>
        <div>
          <small>Safety feed</small>
          <b>{hotel.isDemo ? 'Demo only' : 'Unverified'}</b>
        </div>
      </div>
      <div className="actions">
        <button className="button" onClick={onSelect}>
          View details
        </button>
        {(hotel.website || hotel.osmUrl) && (
          <a
            className="button secondary"
            href={hotel.website || hotel.osmUrl || '#'}
            target="_blank"
            rel="noreferrer"
          >
            External link <ExternalLink size={14} />
          </a>
        )}
      </div>
      <small className="cardFootnote">Source: {hotel.source}</small>
    </article>
  );
}

function HotelDetails({
  hotel,
  destinationLabel,
  onClose,
  onReview,
}: {
  hotel: DisplayAccommodation;
  destinationLabel: string;
  onClose: () => void;
  onReview: () => void;
}) {
  return (
    <div className="modalBackdrop" role="dialog" aria-modal="true" aria-labelledby="hotel-details-title">
      <div className="modal detailModal">
        <div className="modalHead">
          <div>
            <span className="demo">{hotel.isDemo ? 'DEMO DATA' : 'OPENSTREETMAP DIRECTORY'}</span>
            <h2 id="hotel-details-title">{hotel.name}</h2>
          </div>
          <button className="iconButton" onClick={onClose} aria-label="Close accommodation details">
            <X />
          </button>
        </div>
        <div className="detailGrid">
          <div>
            <h3>Location</h3>
            <p className="muted">Address: {hotel.address || 'Not provided by source'}</p>
            <p className="muted">
              Distance from {destinationLabel}: <b>{hotel.distanceKm.toFixed(2)} km</b>
            </p>
          </div>
          <div>
            <h3>Contact & External Links</h3>
            {hotel.phone ? (
              <p className="muted">
                <Phone size={13} /> {hotel.phone}
              </p>
            ) : (
              <p className="muted">Phone: Unavailable in source</p>
            )}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
              {hotel.website && (
                <a className="button secondary" href={hotel.website} target="_blank" rel="noreferrer">
                  Official website (external) <ExternalLink size={14} />
                </a>
              )}
              {hotel.osmUrl && (
                <a className="button ghost" href={hotel.osmUrl} target="_blank" rel="noreferrer">
                  View on OpenStreetMap <ExternalLink size={14} />
                </a>
              )}
            </div>
          </div>
          <div>
            <h3>Pricing & Availability</h3>
            <p className="muted">
              {hotel.pricePerNight != null
                ? `DEMO illustrative price: ₹${hotel.pricePerNight}/night`
                : 'UNAVAILABLE — live room pricing requires a connected booking provider.'}
            </p>
          </div>
          <div>
            <h3>Safety Note</h3>
            <p className="muted">{hotel.safetyNote}</p>
          </div>
        </div>
        <div className="reviewPanel">
          <div className="reviewPanelHead">
            <div>
              <h3>Share feedback about this stay</h3>
              <p className="small muted">Help future travellers by sharing verified personal observations.</p>
            </div>
          </div>
          <button className="button" style={{ marginTop: 10 }} onClick={onReview}>
            <MessageSquare size={16} /> Add your review
          </button>
        </div>
      </div>
    </div>
  );
}

function ReviewModal({
  destination,
  onClose,
  onCreated,
}: {
  destination: string;
  onClose: () => void;
  onCreated: (review: TravelReviewItem) => void;
}) {
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState('4');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [problemCategory, setProblemCategory] = useState('None');
  const [travelDate, setTravelDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: authorName.trim() || undefined,
          destination,
          serviceType: 'Accommodation',
          problemCategory,
          rating: Number(rating),
          title,
          content,
          travelDate,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Could not submit review.');
        return;
      }
      if (data.review) onCreated(data.review);
      setSubmitted(true);
    } catch {
      setError('Unable to submit review right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modalBackdrop" role="dialog" aria-modal="true" aria-labelledby="review-title">
      <div className="modal reviewModal">
        <div className="modalHead">
          <div>
            <span className="eyebrow">
              <MessageSquare size={15} /> Accommodation experience
            </span>
            <h2 id="review-title">Share your experience near {destination}</h2>
          </div>
          <button className="iconButton" onClick={onClose} aria-label="Close review form">
            <X />
          </button>
        </div>
        {submitted ? (
          <div className="successState">
            <ShieldCheck size={30} />
            <h3>Experience saved</h3>
            <p>Your review has been saved to GoAssure as user-submitted community feedback.</p>
            <button className="button" onClick={onClose}>
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="reviewForm">
            <label>
              Your Name (optional if signed in)
              <input value={authorName} onChange={(e) => setAuthorName(e.target.value)} placeholder="e.g. Priya S." maxLength={60} />
            </label>
            <label>
              Headline
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Clean, well-lit entrance near station" required minLength={4} maxLength={120} />
            </label>
            <label>
              Rating
              <select value={rating} onChange={(e) => setRating(e.target.value)} required>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option value={n} key={n}>
                    {n}/5
                  </option>
                ))}
              </select>
            </label>
            <label>
              Issue category (optional)
              <select value={problemCategory} onChange={(e) => setProblemCategory(e.target.value)}>
                <option>None</option>
                <option>Safety / lighting concern</option>
                <option>Hidden charge</option>
                <option>Incorrect listing</option>
                <option>Cancellation / refund</option>
              </select>
            </label>
            <label style={{ gridColumn: '1 / -1' }}>
              Review details (min 15 characters)
              <textarea
                required
                minLength={15}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Describe safety, lighting, staff support, or any issues. Never enter OTPs, passwords, or card numbers."
              />
            </label>
            <label>
              Date of stay (optional)
              <input type="date" value={travelDate} onChange={(e) => setTravelDate(e.target.value)} />
            </label>
            <label className="privacyCheck">
              <input type="checkbox" required /> I confirm this reflects my real experience and contains no sensitive personal data.
            </label>
            {error && (
              <div className="emergencyNotice" role="alert" style={{ gridColumn: '1 / -1' }}>
                {error}
              </div>
            )}
            <button className="button" type="submit" disabled={submitting}>
              {submitting ? 'Saving…' : 'Submit Experience'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

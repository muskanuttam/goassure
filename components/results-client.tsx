'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Clock3,
  Hotel,
  MapPin,
  MessageSquare,
  Route,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Star,
  X,
} from 'lucide-react';
import { allPriorities, PlanOption, PriorityKey, priorityLabels } from '@/lib/plan-data';
import type { RankedRouteOption, RoutePoint, TravelTimeAdvisory } from '@/lib/routing-client';
import type { TravelReviewItem } from '@/lib/store';
import { LocalFareEstimates } from './local-fare-estimates';
import { BestMatchNews } from './news-page-client';
import { SafeTripMap } from './safe-trip-map';
import styles from './plan-safe-trip.module.css';

const categories = [
  ['All', 'All'],
  ['Rail', 'Rail'],
  ['Bus', 'Bus'],
  ['Cab', 'Cabs & Local Rides'],
] as const;

const subcats: Record<string, string[]> = {
  Rail: ['All rail', 'Local · Passenger', 'Express · Chair Car'],
  Bus: ['All bus', 'AC · Government', 'AC · Private'],
  Cab: ['All cabs', 'Standard · App Cab', 'Shared · Ride', 'Auto · Local Ride'],
};

const money = (a: number, b: number) => `₹${a}–₹${b}`;
const duration = (m: number) => `${Math.floor(m / 60)}h ${m % 60 ? `${m % 60}m` : ''}`.trim();
const priorityFromQuery = (q: Record<string, string | undefined>) =>
  allPriorities.map((_, i) => q[`priority${i + 1}`] as PriorityKey).filter(Boolean);

type TripSearchPayload = {
  ok: boolean;
  error?: string;
  within10KmScope?: boolean;
  originPoint?: { name: string; lat: number; lng: number; withinLocalScope: boolean };
  destinationPoint?: { name: string; lat: number; lng: number; withinLocalScope: boolean };
  distanceKm?: number;
  drivingMinutes?: number;
  routeGeometry?: RoutePoint[];
  routeSource?: string;
  routeStatusLabel?: 'LIVE' | 'ESTIMATED';
  fareDataStatus?: string;
  safetyDataStatus?: string;
  advisory?: TravelTimeAdvisory;
  modeUnavailableNote?: string | null;
  rankedOptions?: RankedRouteOption[];
  communityReviews?: TravelReviewItem[];
  safetyDisclaimer?: string;
};

export function ResultsClient({ query }: { query: Record<string, string | undefined> }) {
  const order =
    priorityFromQuery(query).length >= 3
      ? priorityFromQuery(query)
      : (['safety', 'cost', 'time', 'reliability'] as PriorityKey[]);

  const origin = query.origin || 'NIT Kurukshetra';
  const destination = query.destination || 'Kurukshetra Railway Station';
  const initialCategory =
    query.mode === 'Train' ? 'Rail' : query.mode === 'Bus' ? 'Bus' : query.mode === 'Taxi/Cab' ? 'Cab' : 'All';

  const [category, setCategory] = useState(initialCategory);
  const [sub, setSub] = useState('All');
  const [tab, setTab] = useState('Best Match');
  const [compare, setCompare] = useState<string[]>([]);
  const [modal, setModal] = useState<{ kind: 'reviews' | 'safety' | 'incidents'; option: PlanOption } | null>(null);

  const [loading, setLoading] = useState(true);
  const [payload, setPayload] = useState<TripSearchPayload | null>(null);
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setFetchError('');
      try {
        const res = await fetch('/api/trips/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            origin,
            destination,
            date: query.date || '',
            time: query.time || '',
            mode: query.mode || 'Any',
            travelType: query.travelType || 'Solo',
            budget: query.budget || null,
            priorities: order,
            preferDaytime: query.preferDaytime !== 'false',
            avoidIsolated: query.avoidIsolated !== 'false',
            avoidHighRisk: query.avoidHighRisk !== 'false',
            preferRated: query.preferRated !== 'false',
            preferPublic: query.preferPublic === 'true',
            preferDirect: query.preferDirect === 'true',
          }),
        });
        const data = (await res.json()) as TripSearchPayload;
        if (!active) return;
        if (!res.ok || !data.ok) {
          setFetchError(data.error || 'Could not load route options for this journey.');
          setPayload(null);
        } else {
          setPayload(data);
        }
      } catch {
        if (active) setFetchError('Unable to reach the routing service right now.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [origin, destination, query.date, query.time, query.mode, query.travelType, query.budget, order.join(',')]);

  const rankedList = useMemo(() => payload?.rankedOptions || [], [payload?.rankedOptions]);
  const filtered = useMemo(
    () =>
      rankedList.filter(
        (item) => (category === 'All' || item.option.mode === category) && (sub === 'All' || item.option.subcategory === sub)
      ),
    [rankedList, category, sub]
  );

  let visible = filtered;
  if (tab === 'Safest') visible = [...filtered].sort((a, b) => b.option.safetyValue - a.option.safetyValue);
  if (tab === 'Cheapest') visible = [...filtered].sort((a, b) => a.option.fareMin - b.option.fareMin);
  if (tab === 'Fastest') visible = [...filtered].sort((a, b) => a.option.duration - b.option.duration);

  const best = visible[0];
  const compareOptions = rankedList.map((r) => r.option).filter((o) => compare.includes(o.id));
  const toggle = (id: string) =>
    setCompare((x) => (x.includes(id) ? x.filter((v) => v !== id) : x.length < 3 ? [...x, id] : x));

  const editTripParams = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => {
    if (v != null) editTripParams.set(k, v);
  });

  if (loading) {
    return (
      <div className={styles.results}>
        <div className="container section">
          <div className="newsState">
            <div className="spinner" />
            <h2>Calculating route & safety comparison…</h2>
            <p className="muted">
              Resolving {origin} → {destination} and ranking options by your priorities.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (fetchError || !payload) {
    return (
      <div className={styles.results}>
        <div className="container section">
          <div className="newsState newsUnavailable">
            <AlertTriangle size={28} />
            <h2>Route options could not be prepared</h2>
            <p>{fetchError || 'Please check your starting location and destination.'}</p>
            <div style={{ marginTop: 16 }}>
              <Link href={`/trip?${editTripParams.toString()}`} className="button">
                <ArrowLeft size={16} /> Return to Trip Planner
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.results}>
      <div className="container">
        <div className={styles.resultHeader}>
          <div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
              <span className={styles.demo}>
                ROUTE: {payload.routeStatusLabel || 'ESTIMATED'} · FARES: ESTIMATED · SAFETY: DEMO BASELINE
              </span>
              <Link href={`/trip?${editTripParams.toString()}`} className={styles.smallBtn}>
                <ArrowLeft size={12} /> Edit trip / preferences
              </Link>
            </div>
            <h1>
              {payload.originPoint?.name || origin} → {payload.destinationPoint?.name || destination}
            </h1>
            <p>
              {query.date || 'Flexible date'} {query.time ? `· ${query.time}` : ''} · {query.travelType || 'Solo'} · Budget{' '}
              {query.budget ? `₹${query.budget}` : 'not set'} ·{' '}
              {payload.distanceKm != null ? `Approx. ${payload.distanceKm.toFixed(1)} km` : ''}
            </p>
          </div>
          <div className={styles.explain}>
            <ShieldCheck size={15} /> Priorities:{' '}
            <b>{order.slice(0, 3).map((x) => priorityLabels[x]).join(' → ')}</b>
          </div>
        </div>

        <div className={styles.card}>
          <SafeTripMap
            origin={payload.originPoint?.name || origin}
            destination={payload.destinationPoint?.name || destination}
            originCoords={payload.originPoint}
            destinationCoords={payload.destinationPoint}
            routeGeometry={payload.routeGeometry}
            distanceKm={payload.distanceKm}
            drivingMinutes={payload.drivingMinutes}
            routeSource={payload.routeSource}
          />
        </div>

        {/* Travel-time warning & responsible safety notice (FR-17 to FR-22) */}
        <div
          className={payload.advisory?.hasWarning ? 'alert' : 'notice'}
          style={{ marginBottom: 16, display: 'flex', gap: 12, alignItems: 'flex-start' }}
        >
          {payload.advisory?.hasWarning ? <ShieldAlert size={20} style={{ flexShrink: 0, marginTop: 2 }} /> : <ShieldCheck size={20} style={{ flexShrink: 0, marginTop: 2 }} />}
          <div>
            <b>{payload.advisory?.headline || 'Safety & Data Transparency'}</b>
            <p style={{ margin: '4px 0' }}>{payload.advisory?.detail}</p>
            <small>{payload.safetyDisclaimer}</small>
          </div>
        </div>

        {payload.modeUnavailableNote && (
          <div className="emergencyNotice" style={{ marginBottom: 16 }}>
            <b>Mode availability notice:</b> {payload.modeUnavailableNote}
          </div>
        )}

        <div className={styles.resultsGrid}>
          <main className={styles.mainCol}>
            <div className={styles.card}>
              <div className={styles.sectionTitle}>
                <div>
                  <h3>Travel Recommendations</h3>
                  <p>
                    Ranked using your priorities ({order.map((x) => priorityLabels[x]).join(' → ')}), budget, and safety preferences.
                  </p>
                </div>
              </div>
              <div className={styles.tabs}>
                {['Best Match', 'Safest', 'Cheapest', 'Fastest'].map((t) => (
                  <button
                    className={`${styles.tab} ${tab === t ? styles.active : ''}`}
                    key={t}
                    onClick={() => setTab(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className={styles.categories}>
                {categories.map(([id, label]) => (
                  <button
                    key={id}
                    className={`${styles.cat} ${category === id ? styles.active : ''}`}
                    onClick={() => {
                      setCategory(id);
                      setSub('All');
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {category !== 'All' && (
                <div className={styles.subcats}>
                  {subcats[category].map((s) => (
                    <button
                      key={s}
                      className={sub === s || (s.toLowerCase().startsWith('all') && sub === 'All') ? styles.active : ''}
                      onClick={() => setSub(s.toLowerCase().startsWith('all') ? 'All' : s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {best && (
              <div className={`${styles.card} ${styles.best}`}>
                <div className={styles.bestTop}>
                  <div>
                    <span className={styles.badge}>★ {tab === 'Best Match' ? 'BEST MATCH FOR YOU' : `TOP ${tab.toUpperCase()}`}</span>
                    <h3>{best.option.provider}</h3>
                    <span className={styles.sub}>
                      {best.option.mode} · {best.option.type} · {duration(best.option.duration)} ·{' '}
                      {best.withinBudget === true ? 'Within budget' : best.withinBudget === false ? 'Above max budget' : 'Budget flexible'}
                    </span>
                  </div>
                  <div>
                    <b style={{ fontSize: 22, color: '#176b5b' }}>{best.score}%</b>
                    <span className={styles.sub}> preference match</span>
                  </div>
                </div>
                <div className={styles.metrics}>
                  <div className={styles.metric}>
                    <small>Safety indicator (demo)</small>
                    <b>{best.option.safety}</b>
                  </div>
                  <div className={styles.metric}>
                    <small>Estimated fare</small>
                    <b>{money(best.option.fareMin, best.option.fareMax)}</b>
                  </div>
                  <div className={styles.metric}>
                    <small>Est. travel time</small>
                    <b>{duration(best.option.duration)}</b>
                  </div>
                  <div className={styles.metric}>
                    <small>Reliability (demo)</small>
                    <b>{best.option.reliability}</b>
                  </div>
                </div>
                <p className={styles.sub}>
                  Ordered by <b>{order.slice(0, 3).map((x) => priorityLabels[x]).join(', ')}</b>. Safety indicators reflect
                  available baseline signals and do not guarantee safety.
                </p>
                <div className={styles.reasons}>
                  {best.matchReasons.map((x) => (
                    <span className={styles.reason} key={x}>
                      ✓ {x}
                    </span>
                  ))}
                </div>
                <div className={styles.limits}>
                  <b>CAUTIONS & LIMITATIONS</b>
                  <br />
                  {best.cautions.map((x) => (
                    <span key={x}>× {x}</span>
                  ))}
                </div>
                <div className={styles.actions}>
                  <button className={styles.smallBtn} onClick={() => setModal({ kind: 'reviews', option: best.option })}>
                    <Star size={12} /> Demo reviews {best.option.rating}/5 ({best.option.reviews})
                  </button>
                  <button className={styles.smallBtn} onClick={() => setModal({ kind: 'safety', option: best.option })}>
                    <ShieldCheck size={12} /> Safety evidence · {best.option.safety}
                  </button>
                  <button className={styles.smallBtn} onClick={() => setModal({ kind: 'incidents', option: best.option })}>
                    <Route size={12} /> Incident History
                  </button>
                </div>
              </div>
            )}

            <LocalFareEstimates
              origin={payload.originPoint?.name || origin}
              destination={payload.destinationPoint?.name || destination}
              initialDistanceKm={payload.distanceKm ?? null}
              initialTimeMode={payload.advisory?.period === 'LATE_NIGHT' ? 'night' : 'normal'}
            />

            {visible
              .filter((r) => r.option.id !== best?.option.id)
              .map(({ option: o, score, withinBudget, matchReasons, cautions, applicable, applicabilityNote }) => (
                <div className={styles.card} key={o.id} style={!applicable ? { opacity: 0.78 } : undefined}>
                  <div className={styles.cardTop}>
                    <div>
                      <span className={styles.badge}>
                        {o.mode} · {score}% match
                      </span>
                      <h3>{o.provider}</h3>
                      <span className={styles.sub}>
                        {o.type} · {o.subcategory}
                        {withinBudget === true ? ' · Within budget' : withinBudget === false ? ' · Over budget' : ''}
                      </span>
                    </div>
                    <label className={styles.check}>
                      <input type="checkbox" checked={compare.includes(o.id)} onChange={() => toggle(o.id)} /> Compare
                    </label>
                  </div>
                  {applicabilityNote && (
                    <div className="emergencyNotice" style={{ marginTop: 10 }}>
                      {applicabilityNote}
                    </div>
                  )}
                  <div className={styles.metrics}>
                    <div className={styles.metric}>
                      <small>Estimated fare</small>
                      <b>{money(o.fareMin, o.fareMax)}</b>
                    </div>
                    <div className={styles.metric}>
                      <small>Est. time</small>
                      <b>{duration(o.duration)}</b>
                    </div>
                    <div className={styles.metric}>
                      <small>Safety (demo)</small>
                      <b>{o.safety}</b>
                    </div>
                    <div className={styles.metric}>
                      <small>Reliability</small>
                      <b>{o.reliability}</b>
                    </div>
                  </div>
                  {matchReasons.length > 0 && (
                    <div className={styles.reasons}>
                      {matchReasons.slice(0, 2).map((reason) => (
                        <span className={styles.reason} key={reason}>
                          ✓ {reason}
                        </span>
                      ))}
                    </div>
                  )}
                  {cautions.length > 0 && (
                    <p className="small muted" style={{ marginTop: 8 }}>
                      Note: {cautions[0]}
                    </p>
                  )}
                  <div className={styles.actions}>
                    <button className={styles.smallBtn} onClick={() => setModal({ kind: 'reviews', option: o })}>
                      Reviews
                    </button>
                    <button className={styles.smallBtn} onClick={() => setModal({ kind: 'safety', option: o })}>
                      Safety evidence
                    </button>
                    <button className={styles.smallBtn} onClick={() => setModal({ kind: 'incidents', option: o })}>
                      Incident History
                    </button>
                  </div>
                </div>
              ))}

            {!visible.length && (
              <div className={styles.card}>
                <b>No transport options match these filters.</b>
                <p className={styles.sub}>Try another category or reset to All modes.</p>
              </div>
            )}

            {/* Destination safety news & community experiences (FR-17, FR-49, FR-51) */}
            <div className={styles.card}>
              <BestMatchNews area={payload.destinationPoint?.name || destination} />
            </div>

            <div className={styles.card}>
              <div className={styles.sectionTitle}>
                <div>
                  <h3>Traveller experiences for {destination}</h3>
                  <p>User-submitted observations (unverified community reports, not official safety guarantees).</p>
                </div>
                <Link
                  href={`/experiences?destination=${encodeURIComponent(destination)}&origin=${encodeURIComponent(origin)}`}
                  className={styles.smallBtn}
                >
                  <MessageSquare size={12} /> Share or view all
                </Link>
              </div>
              {payload.communityReviews && payload.communityReviews.length > 0 ? (
                <div style={{ marginTop: 12 }}>
                  {payload.communityReviews.map((rev) => (
                    <div className={styles.review} key={rev.id}>
                      <div className={styles.reviewTop}>
                        <b>
                          {rev.title} · ★ {rev.rating}/5
                        </b>
                        <span>
                          {rev.authorName} · {new Date(rev.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p>{rev.content}</p>
                      <small>
                        USER SUBMITTED · {rev.serviceType}
                        {rev.routeMode ? ` · ${rev.routeMode}` : ''}
                        {rev.timeOfDay ? ` · ${rev.timeOfDay}` : ''}
                      </small>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted small" style={{ marginTop: 10 }}>
                  No community travel experiences recorded yet for {destination}.{' '}
                  <Link
                    href={`/experiences?destination=${encodeURIComponent(destination)}&origin=${encodeURIComponent(origin)}`}
                    style={{ color: '#176b5b', fontWeight: 800 }}
                  >
                    Be the first to share one →
                  </Link>
                </p>
              )}
            </div>
          </main>

          <aside className={styles.sideCol}>
            <div className={styles.card}>
              <h3 className={styles.sideTitle}>Compare Options</h3>
              <p className={styles.sideLead}>Select up to three options. The comparison updates instantly.</p>
              {rankedList.map(({ option: o }) => (
                <label className={styles.compareRow} key={o.id}>
                  <input type="checkbox" checked={compare.includes(o.id)} onChange={() => toggle(o.id)} />
                  <span>{o.type}</span>
                </label>
              ))}
              {compareOptions.length > 0 && (
                <div className={styles.compareTable}>
                  {compareOptions.map((o) => (
                    <div className={styles.compareCell} key={o.id}>
                      <b>{o.type}</b>
                      <span>{money(o.fareMin, o.fareMax)}</span>
                      <br />
                      <span>
                        {duration(o.duration)} · {o.safety}
                      </span>
                      <br />
                      <span>
                        {o.reliability} reliability · {o.transfers} transfer{o.transfers === 1 ? '' : 's'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={styles.card}>
              <h3 className={styles.sideTitle}>Quick Journey Actions</h3>
              <div className={styles.routeSummary}>
                <div className={styles.summaryLine}>
                  <span>From</span>
                  <b>{origin}</b>
                </div>
                <div className={styles.summaryLine}>
                  <span>To</span>
                  <b>{destination}</b>
                </div>
                <div className={styles.summaryLine}>
                  <span>Distance</span>
                  <b>{payload.distanceKm ? `~${payload.distanceKm.toFixed(1)} km` : '—'}</b>
                </div>
                <div className={styles.summaryLine}>
                  <span>Top Priority</span>
                  <b>{priorityLabels[order[0]]}</b>
                </div>
                {best && (
                  <>
                    <div className={styles.summaryLine}>
                      <span>Best Match</span>
                      <b>{best.option.type}</b>
                    </div>
                    <div className={styles.summaryLine}>
                      <span>Est. Fare</span>
                      <b>{money(best.option.fareMin, best.option.fareMax)}</b>
                    </div>
                  </>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
                <a className={styles.smallBtn} href="#local-fares" style={{ textAlign: 'center' }}>
                  Compare local fares ↓
                </a>
                <Link
                  href={`/accommodation?destination=${encodeURIComponent(destination)}`}
                  className={styles.smallBtn}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}
                >
                  <Hotel size={13} /> Nearby stays at destination
                </Link>
                <Link
                  href={`/emergency?lat=${payload.destinationPoint?.lat || ''}&lng=${payload.destinationPoint?.lng || ''}&label=${encodeURIComponent(destination)}`}
                  className={styles.smallBtn}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}
                >
                  <Siren size={13} /> Emergency help near destination
                </Link>
              </div>
            </div>

            <div className={styles.card}>
              <h3 className={styles.sideTitle}>Data sources & scope</h3>
              <p className="small muted" style={{ margin: 0, lineHeight: 1.5 }}>
                Route geometry: <b>{payload.routeSource}</b>
                <br />
                Local zone check:{' '}
                <b>{payload.within10KmScope ? 'Within 10 km NIT Kurukshetra scope' : 'Outside 10 km NIT KKR local zone'}</b>
                <br />
                <Clock3 size={11} style={{ verticalAlign: '-1px' }} /> Always verify live schedules & fares with the transport operator.
              </p>
            </div>
          </aside>
        </div>
      </div>
      {modal && <DetailModal modal={modal} close={() => setModal(null)} />}
    </div>
  );
}

function DetailModal({
  modal,
  close,
}: {
  modal: { kind: 'reviews' | 'safety' | 'incidents'; option: PlanOption };
  close: () => void;
}) {
  const o = modal.option;
  return (
    <div className={styles.modalBackdrop} onClick={close}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHead}>
          <div>
            <span className={styles.badge}>
              {modal.kind === 'reviews' ? 'DEMO REVIEWS' : modal.kind === 'safety' ? 'SAFETY EVIDENCE' : 'INCIDENT HISTORY'}
            </span>
            <h3>
              {modal.kind === 'reviews'
                ? `${o.rating}/5 from ${o.reviews} demo reviews`
                : modal.kind === 'safety'
                  ? `${o.safety} safety · evidence behind the recommendation`
                  : 'Reported/demo incidents for this option'}
            </h3>
          </div>
          <button className={styles.close} onClick={close}>
            <X size={17} />
          </button>
        </div>
        {modal.kind === 'reviews' && (
          <>
            {(o.reviewsData.length
              ? o.reviewsData
              : [
                  {
                    reviewer: 'Demo reviewer',
                    rating: o.rating,
                    date: 'Demo baseline',
                    text: 'Illustrative review used for the GoAssure demonstration.',
                    safety: 'Safety feedback is illustrative.',
                    comfort: 'Comfort feedback is illustrative.',
                  },
                ]
            ).map((r) => (
              <div className={styles.review} key={r.reviewer}>
                <div className={styles.reviewTop}>
                  <b>
                    {r.reviewer} · ★ {r.rating}
                  </b>
                  <span>{r.date}</span>
                </div>
                <p>{r.text}</p>
                <small>
                  Safety: {r.safety} · Comfort: {r.comfort}
                </small>
              </div>
            ))}
          </>
        )}
        {modal.kind === 'safety' && (
          <div className={styles.detailGrid}>
            {[
              ['Route Safety', o.routeSafety],
              ['Operator Verification', o.verified ? 'Verified in demo' : 'Not verified in demo'],
              ['CCTV / Monitoring', o.cctv],
              ['Emergency Support', o.emergency],
              ['Night Travel', o.night],
              ['Reliability', `${o.reliability} (${o.reliabilityValue}/10)`],
            ].map(([a, b]) => (
              <div className={styles.detailBox} key={a}>
                <b>{a}</b>
                <span>{b}</span>
              </div>
            ))}
          </div>
        )}
        {modal.kind === 'incidents' && (
          <div>
            {o.incidents.map((i) => (
              <div className={styles.review} key={i.date + i.type}>
                <div className={styles.reviewTop}>
                  <b>
                    {i.type} · {i.severity}
                  </b>
                  <span>{i.date}</span>
                </div>
                <p>
                  {i.location} · {i.status}
                </p>
                <small>{i.context}</small>
              </div>
            ))}
          </div>
        )}
        <p className={styles.sideLead} style={{ marginTop: 14 }}>
          Demo information is illustrative evidence for comparison, never a guarantee of current safety or live conditions.
        </p>
      </div>
    </div>
  );
}

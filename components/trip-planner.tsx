'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, LocateFixed, ShieldCheck } from 'lucide-react';
import { isPlausibleLocationName, KNOWN_LOCATIONS } from '@/lib/location-client';
import { allPriorities, priorityLabels, PriorityKey } from '@/lib/plan-data';
import {
  addTripToHistory,
  normalizeProfile,
  readProfile,
  readTripDraft,
  SELECTED_LOCATION_STORAGE_KEY,
  writeProfile,
  writeTripDraft,
} from '@/lib/profile';
import styles from './plan-safe-trip.module.css';

const defaults: PriorityKey[] = ['safety', 'cost', 'time', 'reliability'];
const defaultExtras = {
  preferDaytime: true,
  avoidIsolated: true,
  avoidHighRisk: true,
  preferRated: true,
  preferPublic: false,
  preferDirect: false,
};

export function TripPlanner() {
  const router = useRouter();
  const [form, setForm] = useState({
    origin: 'NIT Kurukshetra',
    destination: 'Kurukshetra Railway Station',
    date: '',
    time: '',
    mode: 'Any',
    travelType: 'Solo',
    budget: '',
  });
  const [priorities, setPriorities] = useState<PriorityKey[]>(defaults);
  const [extras, setExtras] = useState(defaultExtras);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      const params = new URLSearchParams(window.location.search);
      const hasQuery = params.has('origin') || params.has('destination');
      const draft = readTripDraft();
      const localProfile = readProfile();

      let effectiveProfile = localProfile;
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated && data.preferences) {
            effectiveProfile = normalizeProfile(data.preferences);
            writeProfile(effectiveProfile);
          }
        }
      } catch {
        // Keep browser-local profile
      }

      if (!active) return;

      if (hasQuery) {
        const queryPriorities = [
          params.get('priority1'),
          params.get('priority2'),
          params.get('priority3'),
          params.get('priority4'),
        ].filter((p): p is PriorityKey => allPriorities.includes(p as PriorityKey));

        setForm({
          origin: params.get('origin') || draft?.origin || 'NIT Kurukshetra',
          destination: params.get('destination') || draft?.destination || 'Kurukshetra Railway Station',
          date: params.get('date') || '',
          time: params.get('time') || '',
          mode: params.get('mode') || effectiveProfile.preferredTransport,
          travelType: params.get('travelType') || 'Solo',
          budget: params.get('budget') ?? effectiveProfile.maxBudget,
        });
        setPriorities(new Set(queryPriorities).size === 4 ? queryPriorities : effectiveProfile.priorities);
        setExtras({
          preferDaytime: params.has('preferDaytime') ? params.get('preferDaytime') === 'true' : effectiveProfile.preferDaytime,
          avoidIsolated: params.has('avoidIsolated') ? params.get('avoidIsolated') === 'true' : effectiveProfile.avoidIsolated,
          avoidHighRisk: params.has('avoidHighRisk') ? params.get('avoidHighRisk') === 'true' : effectiveProfile.avoidHighRisk,
          preferRated: params.has('preferRated') ? params.get('preferRated') === 'true' : effectiveProfile.preferRated,
          preferPublic: params.has('preferPublic') ? params.get('preferPublic') === 'true' : effectiveProfile.preferPublic,
          preferDirect: params.has('preferDirect') ? params.get('preferDirect') === 'true' : effectiveProfile.preferDirect,
        });
      } else if (draft) {
        setForm({
          origin: draft.origin,
          destination: draft.destination,
          date: draft.date,
          time: draft.time,
          mode: draft.mode || effectiveProfile.preferredTransport,
          travelType: draft.travelType || 'Solo',
          budget: draft.budget ?? effectiveProfile.maxBudget,
        });
        setPriorities(
          Array.isArray(draft.priorities) && new Set(draft.priorities).size === 4
            ? draft.priorities
            : effectiveProfile.priorities
        );
        setExtras({
          preferDaytime: draft.preferDaytime,
          avoidIsolated: draft.avoidIsolated,
          avoidHighRisk: draft.avoidHighRisk,
          preferRated: draft.preferRated,
          preferPublic: draft.preferPublic,
          preferDirect: draft.preferDirect,
        });
      } else {
        setPriorities(effectiveProfile.priorities);
        setExtras({
          preferDaytime: effectiveProfile.preferDaytime,
          avoidIsolated: effectiveProfile.avoidIsolated,
          avoidHighRisk: effectiveProfile.avoidHighRisk,
          preferRated: effectiveProfile.preferRated,
          preferPublic: effectiveProfile.preferPublic,
          preferDirect: effectiveProfile.preferDirect,
        });
        setForm((current) => ({
          ...current,
          mode: effectiveProfile.preferredTransport,
          budget: effectiveProfile.maxBudget || current.budget,
        }));
      }
      setProfileLoaded(true);
    }

    hydrate();
    return () => {
      active = false;
    };
  }, []);

  // Preserve entered journey details automatically across navigation
  useEffect(() => {
    if (!profileLoaded) return;
    writeTripDraft({
      ...form,
      priorities,
      ...extras,
    });
  }, [form, priorities, extras, profileLoaded]);

  const choices = (index: number) =>
    allPriorities.filter((item) => item === priorities[index] || !priorities.includes(item));

  const set = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));

  const setPriority = (index: number, value: PriorityKey) =>
    setPriorities((current) => {
      const next = [...current];
      next[index] = value;
      return next;
    });

  function applySavedProfileDefaults() {
    const profile = readProfile();
    setPriorities(profile.priorities);
    setExtras({
      preferDaytime: profile.preferDaytime,
      avoidIsolated: profile.avoidIsolated,
      avoidHighRisk: profile.avoidHighRisk,
      preferRated: profile.preferRated,
      preferPublic: profile.preferPublic,
      preferDirect: profile.preferDirect,
    });
    setForm((current) => ({
      ...current,
      mode: profile.preferredTransport,
      budget: profile.maxBudget || '',
    }));
    setStatusMessage('Restored your saved profile defaults.');
  }

  function useCurrentOrigin() {
    setError('');
    setStatusMessage('');
    if (!navigator.geolocation) {
      setError('Location access is not available in this browser. Enter your starting location manually.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch(
            `/api/news/location?lat=${encodeURIComponent(pos.coords.latitude)}&lng=${encodeURIComponent(pos.coords.longitude)}`,
            { cache: 'no-store' }
          );
          const data = await res.json();
          if (!res.ok || !data.ok || !data.area) {
            throw new Error(data.message || 'Could not resolve your coordinates to a place name.');
          }
          set('origin', data.area);
          setStatusMessage(`Starting point updated from your device location: ${data.area}`);
        } catch (geoErr) {
          setError(
            geoErr instanceof Error
              ? geoErr.message
              : 'Could not identify your current place name. Please enter it manually.'
          );
        } finally {
          setLocating(false);
        }
      },
      (geoError) => {
        setLocating(false);
        setError(
          geoError.code === geoError.PERMISSION_DENIED
            ? 'Location permission was denied. GoAssure will not guess your position — enter your starting location manually.'
            : 'Unable to read your current location. Enter your starting location manually.'
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatusMessage('');

    const originTrimmed = form.origin.trim();
    const destTrimmed = form.destination.trim();

    if (!originTrimmed || !destTrimmed) {
      setError('Please enter both a starting point and destination.');
      return;
    }
    if (!isPlausibleLocationName(originTrimmed)) {
      setError(`"${originTrimmed}" does not appear to be a valid starting location. Enter a recognizable place or landmark.`);
      return;
    }
    if (!isPlausibleLocationName(destTrimmed)) {
      setError(`"${destTrimmed}" does not appear to be a valid destination. Enter a recognizable place or landmark.`);
      return;
    }
    if (originTrimmed.toLowerCase() === destTrimmed.toLowerCase()) {
      setError('Starting point and destination must be different.');
      return;
    }
    if (new Set(priorities).size !== 4) {
      setError('Please choose a different priority in each field.');
      return;
    }
    if (form.budget && (!Number.isFinite(Number(form.budget)) || Number(form.budget) <= 0)) {
      setError('Enter a valid budget greater than zero, or leave it blank.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const validateRes = await fetch('/api/trips/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin: originTrimmed,
          destination: destTrimmed,
          date: form.date,
          time: form.time,
          mode: form.mode,
          travelType: form.travelType,
          budget: form.budget || null,
          priorities,
          ...extras,
          saveHistory: true,
        }),
      });
      const data = await validateRes.json();
      if (!validateRes.ok || !data.ok) {
        setError(data.error || 'Could not process this trip request. Check your locations and try again.');
        return;
      }

      addTripToHistory({
        origin: originTrimmed,
        destination: destTrimmed,
        date: form.date,
        time: form.time,
        mode: form.mode,
        travelType: form.travelType,
        budget: form.budget,
      });

      const params = new URLSearchParams({
        ...form,
        origin: originTrimmed,
        destination: destTrimmed,
      });
      priorities.forEach((priority, index) => params.set(`priority${index + 1}`, priority));
      Object.entries(extras).forEach(([key, value]) => params.set(key, String(value)));
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('safetrip-news-destination', destTrimmed);
        window.localStorage.setItem(
          SELECTED_LOCATION_STORAGE_KEY,
          JSON.stringify({
            name: data.destinationPoint?.name || destTrimmed,
            lat: data.destinationPoint?.lat,
            lng: data.destinationPoint?.lng,
          })
        );
      }
      router.push(`/results?${params.toString()}`);
    } catch {
      setError('Unable to reach the trip search service right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className={styles.wrap} onSubmit={submit}>
      <div className={styles.head}>
        <div>
          <span className={styles.demo}>LOCAL SCOPE: 10 KM AROUND NIT KURUKSHETRA · OTHER LOCATIONS SUPPORTED</span>
          <h2>Plan a safe trip</h2>
          <p>Compare travel options using safety evidence, your priorities, travel time, and estimated fares.</p>
        </div>
        <div className={styles.icon}>
          <ShieldCheck size={21} />
        </div>
      </div>

      <div className={styles.formGrid}>
        <div className={styles.field}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label htmlFor="trip-origin">STARTING POINT</label>
            <button
              type="button"
              onClick={useCurrentOrigin}
              disabled={locating}
              style={{
                border: 0,
                background: 'transparent',
                color: '#176b5b',
                fontSize: 11,
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <LocateFixed size={12} /> {locating ? 'Locating…' : 'Use my location'}
            </button>
          </div>
          <input
            id="trip-origin"
            value={form.origin}
            onChange={(event) => set('origin', event.target.value)}
            list="plan-places"
            required
            maxLength={120}
            placeholder="Enter starting point or city"
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="trip-destination">DESTINATION</label>
          <input
            id="trip-destination"
            value={form.destination}
            onChange={(event) => set('destination', event.target.value)}
            list="plan-places"
            required
            maxLength={120}
            placeholder="Enter destination or landmark"
          />
        </div>
        <datalist id="plan-places">
          {KNOWN_LOCATIONS.map((loc) => (
            <option value={loc.name} key={loc.name} />
          ))}
        </datalist>
        <div className={styles.field}>
          <label htmlFor="trip-date">DATE</label>
          <input
            id="trip-date"
            type="date"
            min={new Date().toISOString().slice(0, 10)}
            value={form.date}
            onChange={(event) => set('date', event.target.value)}
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="trip-time">TIME</label>
          <input id="trip-time" type="time" value={form.time} onChange={(event) => set('time', event.target.value)} />
        </div>
        <div className={styles.field}>
          <label htmlFor="trip-mode">TRAVEL MODE</label>
          <select id="trip-mode" value={form.mode} onChange={(event) => set('mode', event.target.value)}>
            <option>Any</option>
            <option>Train</option>
            <option>Bus</option>
            <option>Taxi/Cab</option>
            <option>Metro</option>
            <option>Local transport</option>
          </select>
        </div>
        <div className={styles.field}>
          <label htmlFor="trip-type">TRAVEL TYPE</label>
          <select id="trip-type" value={form.travelType} onChange={(event) => set('travelType', event.target.value)}>
            <option>Solo</option>
            <option>Couple</option>
            <option>Family</option>
            <option>Group</option>
          </select>
        </div>
        <div className={`${styles.field} ${styles.span2}`}>
          <label htmlFor="trip-budget">
            MAXIMUM BUDGET <span className={styles.muted}>OPTIONAL · ₹</span>
          </label>
          <input
            id="trip-budget"
            type="number"
            min="1"
            step="1"
            placeholder="e.g. 500"
            value={form.budget}
            onChange={(event) => set('budget', event.target.value)}
          />
        </div>
      </div>

      <div className={styles.prioritySection}>
        <div className={styles.sectionTitle}>
          <div>
            <h3>What matters most for this journey?</h3>
            <p>Choose four different priorities in order. Adjusting them here only affects this trip.</p>
          </div>
          <button type="button" className={styles.smallBtn} onClick={applySavedProfileDefaults}>
            Reset to profile defaults
          </button>
        </div>
        <div className={styles.priorityGrid}>
          {priorities.map((priority, index) => (
            <div className={styles.priorityField} key={index}>
              <label>PRIORITY {index + 1}{index === 0 ? ' · MOST IMPORTANT' : ''}</label>
              <select
                value={priority}
                onChange={(event) => setPriority(index, event.target.value as PriorityKey)}
              >
                {choices(index).map((item) => (
                  <option value={item} key={item}>
                    {priorityLabels[item]}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
        <div className={styles.explain}>
          <ShieldCheck size={15} /> Recommendations use your order:{' '}
          <b>{priorities.slice(0, 3).map((item) => priorityLabels[item]).join(' → ')}</b>.
        </div>
      </div>

      <div className={styles.prioritySection}>
        <div className={styles.sectionTitle}>
          <div>
            <h3>Additional safety preferences</h3>
            <p>These adjust option ranking and highlight route cautions.</p>
          </div>
        </div>
        <div className={styles.checks}>
          {Object.entries({
            preferDaytime: 'Prefer daytime travel',
            avoidIsolated: 'Avoid isolated routes',
            avoidHighRisk: 'Avoid high-risk areas',
            preferRated: 'Prefer highly reviewed operators',
            preferPublic: 'Prefer public transport',
            preferDirect: 'Prefer direct routes',
          }).map(([key, label]) => (
            <label className={styles.check} key={key}>
              <input
                type="checkbox"
                checked={extras[key as keyof typeof extras]}
                onChange={(event) => setExtras((current) => ({ ...current, [key]: event.target.checked }))}
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      {statusMessage && (
        <div className={styles.explain} role="status">
          <ShieldCheck size={15} /> {statusMessage}
        </div>
      )}
      {error && (
        <div className="emergencyNotice" role="alert" style={{ marginTop: 12 }}>
          {error}
        </div>
      )}

      <div className={styles.footer}>
        <span className={styles.note}>
          {profileLoaded ? 'Saved profile preferences applied. ' : ''}
          Safety indicators and fares are informational guidance, never guarantees or confirmed live fares.
        </span>
        <button className={styles.button} type="submit" disabled={submitting}>
          {submitting ? 'Finding routes…' : 'Find Safe Travel Options'} <ArrowRight size={17} />
        </button>
      </div>
    </form>
  );
}

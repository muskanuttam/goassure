'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { allPriorities, priorityLabels, PriorityKey } from '@/lib/plan-data';
import { addTripToHistory, readProfile } from '@/lib/profile';
import styles from './plan-safe-trip.module.css';

const defaults: PriorityKey[] = ['safety', 'cost', 'time', 'reliability'];
const defaultExtras = { preferDaytime: true, avoidIsolated: true, avoidHighRisk: true, preferRated: true, preferPublic: false, preferDirect: false };

export function TripPlanner() {
  const router = useRouter();
  const [form, setForm] = useState({ origin: 'NIT Kurukshetra', destination: 'Kurukshetra Railway Station', date: '', time: '', mode: 'Any', travelType: 'Solo', budget: '' });
  const [priorities, setPriorities] = useState<PriorityKey[]>(defaults);
  const [extras, setExtras] = useState(defaultExtras);
  const [error, setError] = useState('');
  const [profileLoaded, setProfileLoaded] = useState(false);

  useEffect(() => {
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
      budget: profile.maxBudget || current.budget,
    }));
    setProfileLoaded(true);
  }, []);

  const choices = (index: number) => allPriorities.filter((item) => item === priorities[index] || !priorities.includes(item));
  const set = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const setPriority = (index: number, value: PriorityKey) => setPriorities((current) => {
    const next = [...current];
    next[index] = value;
    return next;
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.origin.trim() || !form.destination.trim()) {
      setError('Please enter both a starting point and destination.');
      return;
    }
    if (form.origin.trim().toLowerCase() === form.destination.trim().toLowerCase()) {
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
    addTripToHistory({
      origin: form.origin.trim(), destination: form.destination.trim(), date: form.date,
      time: form.time, mode: form.mode, travelType: form.travelType, budget: form.budget,
    });
    const params = new URLSearchParams({ ...form, origin: form.origin.trim(), destination: form.destination.trim() });
    priorities.forEach((priority, index) => params.set(`priority${index + 1}`, priority));
    Object.entries(extras).forEach(([key, value]) => params.set(key, String(value)));
    if (typeof window !== 'undefined') window.localStorage.setItem('safetrip-news-destination', form.destination.trim());
    router.push(`/results?${params.toString()}`);
  }

  return <form className={styles.wrap} onSubmit={submit}>
    <div className={styles.head}>
      <div><span className={styles.demo}>LOCAL DEMO MODE · 10 KM AROUND NIT KURUKSHETRA</span><h2>Plan a safe trip</h2><p>Compare travel options using safety evidence, your priorities and estimated local fares.</p></div>
      <div className={styles.icon}><ShieldCheck size={21} /></div>
    </div>
    <div className={styles.formGrid}>
      <div className={styles.field}><label htmlFor="trip-origin">STARTING POINT</label><input id="trip-origin" value={form.origin} onChange={(event) => set('origin', event.target.value)} list="plan-places" required maxLength={120} /></div>
      <div className={styles.field}><label htmlFor="trip-destination">DESTINATION</label><input id="trip-destination" value={form.destination} onChange={(event) => set('destination', event.target.value)} list="plan-places" required maxLength={120} /></div>
      <datalist id="plan-places"><option value="NIT Kurukshetra" /><option value="Kurukshetra Railway Station" /><option value="Brahma Sarovar" /><option value="Thanesar" /><option value="Pipli" /></datalist>
      <div className={styles.field}><label htmlFor="trip-date">DATE</label><input id="trip-date" type="date" min={new Date().toISOString().slice(0, 10)} value={form.date} onChange={(event) => set('date', event.target.value)} /></div>
      <div className={styles.field}><label htmlFor="trip-time">TIME</label><input id="trip-time" type="time" value={form.time} onChange={(event) => set('time', event.target.value)} /></div>
      <div className={styles.field}><label htmlFor="trip-mode">TRAVEL MODE</label><select id="trip-mode" value={form.mode} onChange={(event) => set('mode', event.target.value)}><option>Any</option><option>Train</option><option>Bus</option><option>Taxi/Cab</option><option>Metro</option><option>Local transport</option></select></div>
      <div className={styles.field}><label htmlFor="trip-type">TRAVEL TYPE</label><select id="trip-type" value={form.travelType} onChange={(event) => set('travelType', event.target.value)}><option>Solo</option><option>Couple</option><option>Family</option><option>Group</option></select></div>
      <div className={`${styles.field} ${styles.span2}`}><label htmlFor="trip-budget">MAXIMUM BUDGET <span className={styles.muted}>OPTIONAL · ₹</span></label><input id="trip-budget" type="number" min="1" step="1" placeholder="e.g. 500" value={form.budget} onChange={(event) => set('budget', event.target.value)} /></div>
    </div>

    <div className={styles.prioritySection}>
      <div className={styles.sectionTitle}><div><h3>What matters most?</h3><p>Choose four different priorities in order. Your saved profile preferences are loaded automatically.</p></div><ShieldCheck size={19} /></div>
      <div className={styles.priorityGrid}>{priorities.map((priority, index) => <div className={styles.priorityField} key={index}><label>PRIORITY {index + 1}{index === 0 ? ' · MOST IMPORTANT' : ''}</label><select value={priority} onChange={(event) => setPriority(index, event.target.value as PriorityKey)}>{choices(index).map((item) => <option value={item} key={item}>{priorityLabels[item]}</option>)}</select></div>)}</div>
      <div className={styles.explain}><ShieldCheck size={15} /> Recommendations use your order: <b>{priorities.slice(0, 3).map((item) => priorityLabels[item]).join(' → ')}</b>.</div>
    </div>

    <div className={styles.prioritySection}>
      <div className={styles.sectionTitle}><div><h3>Additional safety preferences</h3><p>These refine the recommendation without replacing your priority order.</p></div></div>
      <div className={styles.checks}>{Object.entries({ preferDaytime: 'Prefer daytime travel', avoidIsolated: 'Avoid isolated routes', avoidHighRisk: 'Avoid high-risk areas', preferRated: 'Prefer highly reviewed operators', preferPublic: 'Prefer public transport', preferDirect: 'Prefer direct routes' }).map(([key, label]) => <label className={styles.check} key={key}><input type="checkbox" checked={extras[key as keyof typeof extras]} onChange={(event) => setExtras((current) => ({ ...current, [key]: event.target.checked }))} />{label}</label>)}</div>
    </div>
    {error && <div className={styles.explain} role="alert">{error}</div>}
    <div className={styles.footer}><span className={styles.note}>{profileLoaded ? 'Your saved profile preferences are applied. ' : ''}Safety indicators and fares are demo estimates, not guarantees or live quotes.</span><button className={styles.button} type="submit">Find Safe Travel Options <ArrowRight size={17} /></button></div>
  </form>;
}

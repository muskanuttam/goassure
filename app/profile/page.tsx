'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { Check, Edit3, ShieldCheck, SlidersHorizontal, Clock3, MapPin, ArrowRight } from 'lucide-react';
import { allPriorities, priorityLabels, PriorityKey } from '@/lib/plan-data';
import { DEFAULT_PROFILE, ProfilePreferences, readProfile, readTripHistory, TripHistoryItem, writeProfile } from '@/lib/profile';
import styles from '@/components/plan-safe-trip.module.css';

const priorityChoices = (current: PriorityKey[], index: number) => allPriorities.filter((item) => item === current[index] || !current.includes(item));

export default function Profile() {
  const [editing, setEditing] = useState(false);
  const [prefs, setPrefs] = useState<ProfilePreferences>(DEFAULT_PROFILE);
  const [trips, setTrips] = useState<TripHistoryItem[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPrefs(readProfile());
    setTrips(readTripHistory());
  }, []);

  const update = <K extends keyof ProfilePreferences>(key: K, value: ProfilePreferences[K]) => {
    setPrefs((current) => ({ ...current, [key]: value }));
  };

  const updatePriority = (index: number, value: PriorityKey) => {
    setPrefs((current) => {
      const priorities = [...current.priorities];
      priorities[index] = value;
      return { ...current, priorities };
    });
  };

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');
    if (prefs.maxBudget && (!Number.isFinite(Number(prefs.maxBudget)) || Number(prefs.maxBudget) <= 0)) {
      setError('Enter a valid maximum budget greater than zero, or leave it blank.');
      return;
    }
    if (new Set(prefs.priorities).size !== 4) {
      setError('Choose four different travel priorities.');
      return;
    }

    setSaving(true);
    try {
      const response = await fetch('/api/preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(prefs),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Please check your profile details.');
      writeProfile(prefs);
      setMessage('Preferences saved in this browser. The Trip Planner will use them next time.');
      setEditing(false);
    } catch (saveError) {
      // The profile is intentionally browser-local in this MVP; preserve the user's changes
      // even if the optional server validation request cannot be reached.
      try {
        writeProfile(prefs);
        setMessage('Preferences saved in this browser. Cloud account sync is not enabled in this MVP.');
        setEditing(false);
      } catch {
        setError(saveError instanceof Error ? saveError.message : 'Could not save preferences in this browser.');
      }
    } finally {
      setSaving(false);
    }
  }

  return <div className="container section">
    <div className={styles.head}>
      <div><span className={styles.demo}>YOUR GOASSURE PROFILE</span><h1 style={{ margin: '10px 0 6px' }}>Your travel preferences</h1><p className="muted">Set your default travel choices once. The Trip Planner will use them automatically, and you can still change them for an individual journey.</p></div>
      <div className={styles.icon}><ShieldCheck size={22} /></div>
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.5fr) minmax(260px,.8fr)', gap: 18, marginTop: 22 }}>
      <form className={styles.wrap} onSubmit={save}>
        <div className={styles.sectionTitle}>
          <div><h3>Profile details</h3><p>Only a display name is requested. Account registration is not enabled in this MVP.</p></div>
          <button className={styles.smallBtn} type="button" onClick={() => { setEditing((value) => !value); setMessage(''); setError(''); }}><Edit3 size={12} />{editing ? 'Cancel editing' : 'Edit Profile'}</button>
        </div>
        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label htmlFor="profile-name">DISPLAY NAME <span className={styles.muted}>OPTIONAL</span></label>
            <input id="profile-name" maxLength={60} disabled={!editing} value={prefs.displayName} placeholder="How should we address you?" onChange={(event) => update('displayName', event.target.value)} />
          </div>
          <div className={styles.field}>
            <label htmlFor="profile-transport">PREFERRED TRANSPORT</label>
            <select id="profile-transport" disabled={!editing} value={prefs.preferredTransport} onChange={(event) => update('preferredTransport', event.target.value)}>
              {['Any', 'Train', 'Bus', 'Taxi/Cab', 'Metro', 'Local transport'].map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor="profile-budget-style">BUDGET PREFERENCE</label>
            <select id="profile-budget-style" disabled={!editing} value={prefs.budgetPreference} onChange={(event) => update('budgetPreference', event.target.value as ProfilePreferences['budgetPreference'])}>
              <option>Budget focused</option><option>Balanced</option><option>Comfort focused</option>
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor="profile-comfort">COMFORT LEVEL</label>
            <select id="profile-comfort" disabled={!editing} value={prefs.comfort} onChange={(event) => update('comfort', event.target.value as ProfilePreferences['comfort'])}>
              <option>Basic</option><option>Balanced</option><option>High comfort</option>
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor="profile-max-budget">DEFAULT MAXIMUM BUDGET · ₹</label>
            <input id="profile-max-budget" type="number" min="1" step="1" disabled={!editing} value={prefs.maxBudget} placeholder="Leave blank for no limit" onChange={(event) => update('maxBudget', event.target.value)} />
          </div>
          <div className={styles.field}>
            <label htmlFor="profile-transfers">MAXIMUM TRANSFERS</label>
            <select id="profile-transfers" disabled={!editing} value={prefs.maxTransfers} onChange={(event) => update('maxTransfers', event.target.value as ProfilePreferences['maxTransfers'])}>
              <option>Any</option><option>0</option><option>Up to 1</option><option>Up to 2</option>
            </select>
          </div>
        </div>

        <div className={styles.prioritySection}>
          <div className={styles.sectionTitle}><div><h3>Travel priorities</h3><p>These are the default ranking priorities shown in the Trip Planner.</p></div><SlidersHorizontal size={18} /></div>
          <div className={styles.priorityGrid}>{prefs.priorities.map((priority, index) => <div className={styles.priorityField} key={index}><label>PRIORITY {index + 1}{index === 0 ? ' · MOST IMPORTANT' : ''}</label><select disabled={!editing} value={priority} onChange={(event) => updatePriority(index, event.target.value as PriorityKey)}>{priorityChoices(prefs.priorities, index).map((item) => <option value={item} key={item}>{priorityLabels[item]}</option>)}</select></div>)}</div>
        </div>

        <div className={styles.prioritySection}>
          <div className={styles.sectionTitle}><div><h3>Safety preferences</h3><p>Choose the travel conditions you generally prefer.</p></div></div>
          <div className={styles.checks}>
            {([
              ['preferDaytime', 'Prefer daytime travel'], ['avoidIsolated', 'Avoid isolated routes'], ['avoidHighRisk', 'Avoid high-risk areas'],
              ['preferRated', 'Prefer highly reviewed operators'], ['preferPublic', 'Prefer public transport'], ['preferDirect', 'Prefer direct routes'],
            ] as const).map(([key, label]) => <label className={styles.check} key={key}><input type="checkbox" disabled={!editing} checked={prefs[key]} onChange={(event) => update(key, event.target.checked)} />{label}</label>)}
          </div>
        </div>

        {editing && <div className={styles.footer}><span className={styles.note}>Saved preferences stay in this browser. No account or cloud sync is configured.</span><button className={styles.button} type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Preferences'}</button></div>}
        {message && <div className={styles.explain} role="status"><Check size={15} />{message}</div>}
        {error && <div className={styles.explain} role="alert">{error}</div>}
      </form>

      <aside>
        <div className={styles.card}>
          <h3 className={styles.sideTitle}>Recent trips</h3>
          <p className={styles.sideLead}>Your last 10 trip searches are saved in this browser for quick reference.</p>
          {trips.length ? <div className={styles.routeSummary}>{trips.map((trip) => <div key={trip.id} style={{ padding: '9px 0', borderBottom: '1px solid #edf0f3' }}>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 11, fontWeight: 750 }}><MapPin size={13} />{trip.origin} → {trip.destination}</div>
            <div className={styles.summaryLine} style={{ marginTop: 5 }}><span>{trip.mode} · {trip.travelType}</span><b>{trip.budget ? `₹${trip.budget}` : 'No budget set'}</b></div>
            <div className={styles.summaryLine}><span><Clock3 size={11} style={{ verticalAlign: '-2px' }} /> {trip.date || 'Flexible date'} {trip.time ? `· ${trip.time}` : ''}</span><span>{new Date(trip.createdAt).toLocaleDateString()}</span></div>
            <Link href={`/trip`} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 5, fontSize: 10, color: '#176b5b', fontWeight: 800 }}>Plan another trip <ArrowRight size={12} /></Link>
          </div>)}</div> : <p className={styles.sideLead}>No trips saved yet. Your searches will appear here after you use Plan a Trip.</p>}
        </div>
        <div className={styles.card}>
          <h3 className={styles.sideTitle}>Emergency information</h3>
          <p className={styles.sideLead}>For emergencies in India, call the official emergency number.</p>
          <div className={styles.explain}><ShieldCheck size={15} /><span>Emergency number: <b>112</b></span></div>
          <Link href="/emergency" className={styles.smallBtn} style={{ display: 'inline-flex', marginTop: 10 }}>Find nearby help</Link>
        </div>
        <div className={styles.card}>
          <h3 className={styles.sideTitle}>Privacy and storage</h3>
          <p className={styles.sideLead}>This MVP stores profile preferences and recent trip searches in your current browser only. Clearing browser site data will remove them. No account-based cloud profile is currently connected.</p>
        </div>
      </aside>
    </div>
  </div>;
}

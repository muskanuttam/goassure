'use client';

import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock3,
  Edit3,
  LogIn,
  LogOut,
  MapPin,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { allPriorities, priorityLabels, PriorityKey } from '@/lib/plan-data';
import {
  DEFAULT_PROFILE,
  normalizeProfile,
  ProfilePreferences,
  readProfile,
  readTripHistory,
  TripHistoryItem,
  writeProfile,
} from '@/lib/profile';
import styles from '@/components/plan-safe-trip.module.css';

type AuthUser = {
  id: string;
  email: string;
  name: string;
  createdAt: string;
};

const priorityChoices = (current: PriorityKey[], index: number) =>
  allPriorities.filter((item) => item === current[index] || !current.includes(item));

export default function Profile() {
  const [editing, setEditing] = useState(false);
  const [prefs, setPrefs] = useState<ProfilePreferences>(DEFAULT_PROFILE);
  const [trips, setTrips] = useState<TripHistoryItem[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [authLoading, setAuthLoading] = useState(true);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [storageMode, setStorageMode] = useState<'DATABASE' | 'LOCAL_STORE'>('LOCAL_STORE');
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [authMessage, setAuthMessage] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const loadSession = useCallback(async () => {
    setAuthLoading(true);
    const localPrefs = readProfile();
    const localTrips = readTripHistory();
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.ok && data.authenticated && data.user) {
        setAuthUser(data.user);
        setStorageMode(data.storageMode || 'LOCAL_STORE');
        const serverPrefs = normalizeProfile(data.preferences || localPrefs);
        setPrefs(serverPrefs);
        writeProfile(serverPrefs);
        setTrips(Array.isArray(data.trips) && data.trips.length ? data.trips : localTrips);
      } else {
        setAuthUser(null);
        setStorageMode(data.storageMode || 'LOCAL_STORE');
        setPrefs(localPrefs);
        setTrips(localTrips);
      }
    } catch {
      setAuthUser(null);
      setPrefs(localPrefs);
      setTrips(localTrips);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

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

  async function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError('');
    setAuthMessage('');

    if (!authForm.email.trim() || !authForm.password) {
      setAuthError('Enter both your email and password.');
      return;
    }
    if (authTab === 'register' && authForm.name.trim().length < 2) {
      setAuthError('Enter your name (at least 2 characters).');
      return;
    }
    if (authTab === 'register' && authForm.password.length < 8) {
      setAuthError('Password must be at least 8 characters.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const endpoint = authTab === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        authTab === 'register'
          ? { name: authForm.name.trim(), email: authForm.email.trim(), password: authForm.password }
          : { email: authForm.email.trim(), password: authForm.password };
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        setAuthError(result.error || 'Authentication failed.');
        return;
      }
      setAuthForm({ name: '', email: '', password: '' });
      setAuthMessage(result.message || 'Signed in successfully.');
      await loadSession();
    } catch {
      setAuthError('Unable to reach authentication service.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleLogout() {
    setAuthError('');
    setAuthMessage('');
    await fetch('/api/auth/logout', { method: 'POST' });
    setAuthUser(null);
    setAuthMessage('Signed out. Browser-local guest preferences remain active on this device.');
    setTrips(readTripHistory());
  }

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
      setMessage(result.message || 'Preferences saved. The Trip Planner will use them automatically.');
      setEditing(false);
    } catch (saveError) {
      if (authUser) {
        setError(saveError instanceof Error ? saveError.message : 'Could not save preferences to your account.');
      } else {
        try {
          writeProfile(prefs);
          setMessage('Preferences saved in this browser.');
          setEditing(false);
        } catch {
          setError(saveError instanceof Error ? saveError.message : 'Could not save preferences in this browser.');
        }
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="container section">
      <div className={styles.head}>
        <div>
          <span className={styles.demo}>YOUR GOASSURE PROFILE</span>
          <h1 style={{ margin: '10px 0 6px' }}>Account & travel preferences</h1>
          <p className="muted">
            Sign in to save your profile and trip history securely to your account, or configure guest preferences in this browser.
          </p>
        </div>
        <div className={styles.icon}>
          <ShieldCheck size={22} />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.5fr) minmax(260px,.8fr)', gap: 18, marginTop: 22 }} className="profileLayoutGrid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <section className={styles.wrap} aria-label="Account access">
            <div className={styles.sectionTitle}>
              <div>
                <h3>{authUser ? `Signed in as ${authUser.name || authUser.email}` : 'Account access (optional)'}</h3>
                <p>
                  {authUser
                    ? `Your preferences and trip history are isolated to ${authUser.email} (${storageMode === 'DATABASE' ? 'PostgreSQL database' : 'server account store'}).`
                    : 'Create an account or sign in to sync preferences across sessions and keep your travel data private.'}
                </p>
              </div>
              {authUser ? (
                <button className={styles.smallBtn} type="button" onClick={handleLogout}>
                  <LogOut size={13} /> Sign out
                </button>
              ) : (
                <div className={styles.tabs} style={{ marginBottom: 0 }}>
                  <button
                    type="button"
                    className={`${styles.tab} ${authTab === 'login' ? styles.active : ''}`}
                    onClick={() => {
                      setAuthTab('login');
                      setAuthError('');
                    }}
                  >
                    <LogIn size={12} /> Sign in
                  </button>
                  <button
                    type="button"
                    className={`${styles.tab} ${authTab === 'register' ? styles.active : ''}`}
                    onClick={() => {
                      setAuthTab('register');
                      setAuthError('');
                    }}
                  >
                    <UserPlus size={12} /> Register
                  </button>
                </div>
              )}
            </div>

            {authLoading ? (
              <p className="muted small" style={{ marginTop: 12 }}>Checking session…</p>
            ) : authUser ? (
              <div className={styles.explain} style={{ marginTop: 14 }}>
                <UserCheck size={16} />
                <span>
                  Authenticated as <b>{authUser.name}</b> ({authUser.email}) · Storage: <b>{storageMode === 'DATABASE' ? 'DATABASE' : 'LOCAL_STORE'}</b>
                </span>
              </div>
            ) : (
              <form onSubmit={handleAuthSubmit} style={{ marginTop: 14 }}>
                <div className={styles.formGrid}>
                  {authTab === 'register' && (
                    <div className={`${styles.field} ${styles.span2}`}>
                      <label htmlFor="auth-name">FULL NAME</label>
                      <input
                        id="auth-name"
                        required
                        minLength={2}
                        maxLength={60}
                        placeholder="e.g. Astha Sharma"
                        value={authForm.name}
                        onChange={(e) => setAuthForm((c) => ({ ...c, name: e.target.value }))}
                      />
                    </div>
                  )}
                  <div className={styles.field}>
                    <label htmlFor="auth-email">EMAIL ADDRESS</label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={authForm.email}
                      onChange={(e) => setAuthForm((c) => ({ ...c, email: e.target.value }))}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="auth-password">PASSWORD {authTab === 'register' ? '(MIN 8 CHARS)' : ''}</label>
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={authTab === 'register' ? 8 : 1}
                      placeholder="••••••••"
                      value={authForm.password}
                      onChange={(e) => setAuthForm((c) => ({ ...c, password: e.target.value }))}
                    />
                  </div>
                </div>
                <div className={styles.footer} style={{ marginTop: 14, paddingTop: 14 }}>
                  <span className={styles.note}>Passwords are salted and hashed with scrypt. Sessions use HttpOnly signed cookies.</span>
                  <button className={styles.button} type="submit" disabled={authSubmitting}>
                    {authSubmitting ? 'Please wait…' : authTab === 'register' ? 'Create Account' : 'Sign In'}
                  </button>
                </div>
              </form>
            )}
            {authMessage && (
              <div className={styles.explain} role="status" style={{ marginTop: 12 }}>
                <Check size={15} /> {authMessage}
              </div>
            )}
            {authError && (
              <div className="emergencyNotice" role="alert" style={{ marginTop: 12 }}>
                {authError}
              </div>
            )}
          </section>

          <form className={styles.wrap} onSubmit={save}>
            <div className={styles.sectionTitle}>
              <div>
                <h3>Profile & default travel preferences</h3>
                <p>The Trip Planner applies these automatically; you can still override them per journey.</p>
              </div>
              <button
                className={styles.smallBtn}
                type="button"
                onClick={() => {
                  setEditing((value) => !value);
                  setMessage('');
                  setError('');
                }}
              >
                <Edit3 size={12} />
                {editing ? 'Cancel editing' : 'Edit Profile'}
              </button>
            </div>

            <div className={styles.formGrid}>
              <div className={styles.field}>
                <label htmlFor="profile-name">DISPLAY NAME <span className={styles.muted}>OPTIONAL</span></label>
                <input
                  id="profile-name"
                  maxLength={60}
                  disabled={!editing}
                  value={prefs.displayName}
                  placeholder="How should we address you?"
                  onChange={(event) => update('displayName', event.target.value)}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="profile-transport">PREFERRED TRANSPORT</label>
                <select
                  id="profile-transport"
                  disabled={!editing}
                  value={prefs.preferredTransport}
                  onChange={(event) => update('preferredTransport', event.target.value)}
                >
                  {['Any', 'Train', 'Bus', 'Taxi/Cab', 'Metro', 'Local transport'].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>
              <div className={styles.field}>
                <label htmlFor="profile-budget-style">BUDGET PREFERENCE</label>
                <select
                  id="profile-budget-style"
                  disabled={!editing}
                  value={prefs.budgetPreference}
                  onChange={(event) => update('budgetPreference', event.target.value as ProfilePreferences['budgetPreference'])}
                >
                  <option>Budget focused</option>
                  <option>Balanced</option>
                  <option>Comfort focused</option>
                </select>
              </div>
              <div className={styles.field}>
                <label htmlFor="profile-comfort">COMFORT LEVEL</label>
                <select
                  id="profile-comfort"
                  disabled={!editing}
                  value={prefs.comfort}
                  onChange={(event) => update('comfort', event.target.value as ProfilePreferences['comfort'])}
                >
                  <option>Basic</option>
                  <option>Balanced</option>
                  <option>High comfort</option>
                </select>
              </div>
              <div className={styles.field}>
                <label htmlFor="profile-max-budget">DEFAULT MAXIMUM BUDGET · ₹</label>
                <input
                  id="profile-max-budget"
                  type="number"
                  min="1"
                  step="1"
                  disabled={!editing}
                  value={prefs.maxBudget}
                  placeholder="Leave blank for no limit"
                  onChange={(event) => update('maxBudget', event.target.value)}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="profile-transfers">MAXIMUM TRANSFERS</label>
                <select
                  id="profile-transfers"
                  disabled={!editing}
                  value={prefs.maxTransfers}
                  onChange={(event) => update('maxTransfers', event.target.value as ProfilePreferences['maxTransfers'])}
                >
                  <option>Any</option>
                  <option>0</option>
                  <option>Up to 1</option>
                  <option>Up to 2</option>
                </select>
              </div>
            </div>

            <div className={styles.prioritySection}>
              <div className={styles.sectionTitle}>
                <div>
                  <h3>Travel priorities</h3>
                  <p>Default ranking order used when comparing route recommendations.</p>
                </div>
                <SlidersHorizontal size={18} />
              </div>
              <div className={styles.priorityGrid}>
                {prefs.priorities.map((priority, index) => (
                  <div className={styles.priorityField} key={index}>
                    <label>PRIORITY {index + 1}{index === 0 ? ' · MOST IMPORTANT' : ''}</label>
                    <select
                      disabled={!editing}
                      value={priority}
                      onChange={(event) => updatePriority(index, event.target.value as PriorityKey)}
                    >
                      {priorityChoices(prefs.priorities, index).map((item) => (
                        <option value={item} key={item}>
                          {priorityLabels[item]}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.prioritySection}>
              <div className={styles.sectionTitle}>
                <div>
                  <h3>Safety preferences</h3>
                  <p>Choose the travel conditions you generally prefer.</p>
                </div>
              </div>
              <div className={styles.checks}>
                {(
                  [
                    ['preferDaytime', 'Prefer daytime travel'],
                    ['avoidIsolated', 'Avoid isolated routes'],
                    ['avoidHighRisk', 'Avoid high-risk areas'],
                    ['preferRated', 'Prefer highly reviewed operators'],
                    ['preferPublic', 'Prefer public transport'],
                    ['preferDirect', 'Prefer direct routes'],
                  ] as const
                ).map(([key, label]) => (
                  <label className={styles.check} key={key}>
                    <input
                      type="checkbox"
                      disabled={!editing}
                      checked={prefs[key]}
                      onChange={(event) => update(key, event.target.checked)}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>

            {editing && (
              <div className={styles.footer}>
                <span className={styles.note}>
                  {authUser
                    ? 'Changes are saved to your signed-in GoAssure account and mirrored locally.'
                    : 'Guest changes stay in this browser until you sign in.'}
                </span>
                <button className={styles.button} type="submit" disabled={saving}>
                  {saving ? 'Saving…' : 'Save Preferences'}
                </button>
              </div>
            )}
            {message && (
              <div className={styles.explain} role="status">
                <Check size={15} />
                {message}
              </div>
            )}
            {error && (
              <div className="emergencyNotice" role="alert">
                {error}
              </div>
            )}
          </form>
        </div>

        <aside>
          <div className={styles.card}>
            <h3 className={styles.sideTitle}>Recent trips</h3>
            <p className={styles.sideLead}>
              {authUser ? 'Your saved account trip searches.' : 'Your last 10 trip searches in this browser.'}
            </p>
            {trips.length ? (
              <div className={styles.routeSummary}>
                {trips.map((trip) => (
                  <div key={trip.id} style={{ padding: '9px 0', borderBottom: '1px solid #edf0f3' }}>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 11, fontWeight: 750 }}>
                      <MapPin size={13} />
                      {trip.origin} → {trip.destination}
                    </div>
                    <div className={styles.summaryLine} style={{ marginTop: 5 }}>
                      <span>{trip.mode} · {trip.travelType}</span>
                      <b>{trip.budget ? `₹${trip.budget}` : 'No budget set'}</b>
                    </div>
                    <div className={styles.summaryLine}>
                      <span>
                        <Clock3 size={11} style={{ verticalAlign: '-2px' }} /> {trip.date || 'Flexible date'}{' '}
                        {trip.time ? `· ${trip.time}` : ''}
                      </span>
                      <span>{new Date(trip.createdAt).toLocaleDateString()}</span>
                    </div>
                    <Link
                      href={`/results?origin=${encodeURIComponent(trip.origin)}&destination=${encodeURIComponent(trip.destination)}&mode=${encodeURIComponent(trip.mode)}&travelType=${encodeURIComponent(trip.travelType)}&budget=${encodeURIComponent(trip.budget)}&date=${encodeURIComponent(trip.date)}&time=${encodeURIComponent(trip.time)}`}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 5, fontSize: 10, color: '#176b5b', fontWeight: 800 }}
                    >
                      View route options <ArrowRight size={12} />
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <p className={styles.sideLead}>No trips saved yet. Your searches will appear here after you use Plan a Trip.</p>
            )}
          </div>
          <div className={styles.card}>
            <h3 className={styles.sideTitle}>Emergency information</h3>
            <p className={styles.sideLead}>For emergencies in India, call the official emergency number.</p>
            <div className={styles.explain}>
              <ShieldCheck size={15} />
              <span>
                Emergency number: <b>112</b>
              </span>
            </div>
            <Link href="/emergency" className={styles.smallBtn} style={{ display: 'inline-flex', marginTop: 10 }}>
              Find nearby help
            </Link>
          </div>
          <div className={styles.card}>
            <h3 className={styles.sideTitle}>Privacy & data isolation</h3>
            <p className={styles.sideLead}>
              {authUser
                ? 'Your account preferences and trip history are accessible only to your authenticated session.'
                : 'Guest mode stores preferences in your current browser only. Register or sign in to keep personal data separate per user.'}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

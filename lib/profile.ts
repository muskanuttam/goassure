import type { PriorityKey } from './plan-data';

export const PROFILE_STORAGE_KEY = 'goassure-profile';
export const TRIP_HISTORY_STORAGE_KEY = 'goassure-trip-history';
export const TRIP_DRAFT_STORAGE_KEY = 'goassure-trip-draft';
export const SELECTED_LOCATION_STORAGE_KEY = 'goassure-selected-location';

export type ProfilePreferences = {
  displayName: string;
  preferredTransport: string;
  budgetPreference: 'Budget focused' | 'Balanced' | 'Comfort focused';
  comfort: 'Basic' | 'Balanced' | 'High comfort';
  maxBudget: string;
  maxTransfers: 'Any' | '0' | 'Up to 1' | 'Up to 2';
  priorities: PriorityKey[];
  preferDaytime: boolean;
  avoidIsolated: boolean;
  avoidHighRisk: boolean;
  preferRated: boolean;
  preferPublic: boolean;
  preferDirect: boolean;
};

export type TripHistoryItem = {
  id: string;
  origin: string;
  destination: string;
  date: string;
  time: string;
  mode: string;
  travelType: string;
  budget: string;
  createdAt: string;
};

export const DEFAULT_PROFILE: ProfilePreferences = {
  displayName: '',
  preferredTransport: 'Any',
  budgetPreference: 'Balanced',
  comfort: 'Balanced',
  maxBudget: '',
  maxTransfers: 'Any',
  priorities: ['safety', 'cost', 'time', 'reliability'],
  preferDaytime: true,
  avoidIsolated: true,
  avoidHighRisk: true,
  preferRated: true,
  preferPublic: false,
  preferDirect: false,
};

const priorityKeys: PriorityKey[] = ['safety', 'cost', 'time', 'comfort', 'reliability', 'transfers', 'reviews', 'night'];

export function normalizeProfile(value: unknown): ProfilePreferences {
  if (!value || typeof value !== 'object') return { ...DEFAULT_PROFILE, priorities: [...DEFAULT_PROFILE.priorities] };
  const input = value as Partial<ProfilePreferences>;
  const selected = Array.isArray(input.priorities)
    ? input.priorities.filter((key): key is PriorityKey => priorityKeys.includes(key as PriorityKey))
    : DEFAULT_PROFILE.priorities;
  const uniquePriorities = [...new Set(selected)].slice(0, 4);
  const transports = ['Any', 'Train', 'Bus', 'Taxi/Cab', 'Metro', 'Local transport'];
  const budgetPreferences = ['Budget focused', 'Balanced', 'Comfort focused'] as const;
  const comfortLevels = ['Basic', 'Balanced', 'High comfort'] as const;
  const transferLimits = ['Any', '0', 'Up to 1', 'Up to 2'] as const;
  const validBudget = typeof input.maxBudget === 'string' && (input.maxBudget === '' || /^\d+(\.\d{1,2})?$/.test(input.maxBudget)) ? input.maxBudget : '';
  return {
    ...DEFAULT_PROFILE,
    displayName: typeof input.displayName === 'string' ? input.displayName.slice(0, 60) : '',
    preferredTransport: transports.includes(input.preferredTransport || '') ? input.preferredTransport! : DEFAULT_PROFILE.preferredTransport,
    budgetPreference: budgetPreferences.includes(input.budgetPreference as (typeof budgetPreferences)[number]) ? input.budgetPreference! : DEFAULT_PROFILE.budgetPreference,
    comfort: comfortLevels.includes(input.comfort as (typeof comfortLevels)[number]) ? input.comfort! : DEFAULT_PROFILE.comfort,
    maxBudget: validBudget,
    maxTransfers: transferLimits.includes(input.maxTransfers as (typeof transferLimits)[number]) ? input.maxTransfers! : DEFAULT_PROFILE.maxTransfers,
    priorities: uniquePriorities.length === 4 ? uniquePriorities : [...DEFAULT_PROFILE.priorities],
    preferDaytime: typeof input.preferDaytime === 'boolean' ? input.preferDaytime : DEFAULT_PROFILE.preferDaytime,
    avoidIsolated: typeof input.avoidIsolated === 'boolean' ? input.avoidIsolated : DEFAULT_PROFILE.avoidIsolated,
    avoidHighRisk: typeof input.avoidHighRisk === 'boolean' ? input.avoidHighRisk : DEFAULT_PROFILE.avoidHighRisk,
    preferRated: typeof input.preferRated === 'boolean' ? input.preferRated : DEFAULT_PROFILE.preferRated,
    preferPublic: typeof input.preferPublic === 'boolean' ? input.preferPublic : DEFAULT_PROFILE.preferPublic,
    preferDirect: typeof input.preferDirect === 'boolean' ? input.preferDirect : DEFAULT_PROFILE.preferDirect,
  };
}

export function readProfile(): ProfilePreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_PROFILE, priorities: [...DEFAULT_PROFILE.priorities] };
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    return raw ? normalizeProfile(JSON.parse(raw)) : { ...DEFAULT_PROFILE, priorities: [...DEFAULT_PROFILE.priorities] };
  } catch {
    return { ...DEFAULT_PROFILE, priorities: [...DEFAULT_PROFILE.priorities] };
  }
}

export function writeProfile(profile: ProfilePreferences): void {
  if (typeof window !== 'undefined') window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(normalizeProfile(profile)));
}

export function readTripHistory(): TripHistoryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(TRIP_HISTORY_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item): item is TripHistoryItem => !!item && typeof item === 'object' && typeof (item as TripHistoryItem).id === 'string').slice(0, 10) : [];
  } catch {
    return [];
  }
}

export function addTripToHistory(trip: Omit<TripHistoryItem, 'id' | 'createdAt'>): void {
  if (typeof window === 'undefined') return;
  const item: TripHistoryItem = { ...trip, id: `${Date.now()}`, createdAt: new Date().toISOString() };
  const next = [item, ...readTripHistory()].slice(0, 10);
  window.localStorage.setItem(TRIP_HISTORY_STORAGE_KEY, JSON.stringify(next));
}

export type TripDraft = {
  origin: string;
  destination: string;
  date: string;
  time: string;
  mode: string;
  travelType: string;
  budget: string;
  priorities: PriorityKey[];
  preferDaytime: boolean;
  avoidIsolated: boolean;
  avoidHighRisk: boolean;
  preferRated: boolean;
  preferPublic: boolean;
  preferDirect: boolean;
};

export function readTripDraft(): TripDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(TRIP_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TripDraft>;
    if (typeof parsed.origin !== 'string' || typeof parsed.destination !== 'string') return null;
    return parsed as TripDraft;
  } catch {
    return null;
  }
}

export function writeTripDraft(draft: TripDraft): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(TRIP_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}

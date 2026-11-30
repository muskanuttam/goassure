import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Prisma } from '@prisma/client';
import { getPrisma } from './prisma';
import { DEFAULT_PROFILE, normalizeProfile, ProfilePreferences, TripHistoryItem } from './profile';
import type { PriorityKey } from './plan-data';

export type StorageMode = 'DATABASE' | 'LOCAL_STORE';

export type SafeUser = {
  id: string;
  email: string;
  name: string;
  createdAt: string;
};

export type StoredUserRecord = SafeUser & {
  passwordHash: string;
};

export type TravelReviewItem = {
  id: string;
  userId: string | null;
  authorName: string;
  destination: string;
  origin: string | null;
  routeMode: string | null;
  serviceType: string;
  problemCategory: string | null;
  rating: number;
  safetyRating: number | null;
  title: string;
  content: string;
  travelDate: string | null;
  timeOfDay: string | null;
  status: string;
  createdAt: string;
};

type LocalDatabaseShape = {
  users: StoredUserRecord[];
  preferences: Record<string, ProfilePreferences>;
  trips: Array<TripHistoryItem & { userId: string }>;
  reviews: TravelReviewItem[];
  securityChecks: Array<{
    id: string;
    url: string;
    https: boolean;
    validDomain: boolean;
    punycode: boolean;
    shortened: boolean;
    verdict: string;
    checkedAt: string;
  }>;
};

function getDataFilePath(): string {
  const dir = process.env.GOASSURE_DATA_DIR || path.join(process.cwd(), '.goassure-data');
  return path.join(dir, 'store.json');
}

function readLocalStore(): LocalDatabaseShape {
  const filePath = getDataFilePath();
  const empty: LocalDatabaseShape = { users: [], preferences: {}, trips: [], reviews: [], securityChecks: [] };
  try {
    if (!fs.existsSync(filePath)) return empty;
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalDatabaseShape>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      preferences: parsed.preferences && typeof parsed.preferences === 'object' ? parsed.preferences : {},
      trips: Array.isArray(parsed.trips) ? parsed.trips : [],
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      securityChecks: Array.isArray(parsed.securityChecks) ? parsed.securityChecks : [],
    };
  } catch {
    return empty;
  }
}

function writeLocalStore(data: LocalDatabaseShape): void {
  const filePath = getDataFilePath();
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, filePath);
}

export function getStorageMode(): StorageMode {
  return getPrisma() ? 'DATABASE' : 'LOCAL_STORE';
}

function priorityWeightsFromOrder(order: PriorityKey[]) {
  const rankWeight = (key: PriorityKey) => {
    const idx = order.indexOf(key);
    if (idx === 0) return 0.5;
    if (idx === 1) return 0.25;
    if (idx === 2) return 0.15;
    if (idx === 3) return 0.1;
    return 0.08;
  };
  return {
    safetyWeight: rankWeight('safety'),
    costWeight: rankWeight('cost'),
    timeWeight: rankWeight('time'),
    comfortWeight: rankWeight('comfort'),
    reliabilityWeight: rankWeight('reliability'),
  };
}

export async function createUserAccount(input: {
  email: string;
  name: string;
  passwordHash: string;
}): Promise<{ user: SafeUser; storageMode: StorageMode }> {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  const prisma = getPrisma();

  if (prisma) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new Error('EMAIL_ALREADY_EXISTS');
    }
    const created = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash: input.passwordHash,
        preferences: {
          create: {
            displayName: name,
            preferredTransport: DEFAULT_PROFILE.preferredTransport,
            budgetPreference: DEFAULT_PROFILE.budgetPreference,
            comfortLevel: DEFAULT_PROFILE.comfort,
            maxTransfers: DEFAULT_PROFILE.maxTransfers,
            prioritiesJson: DEFAULT_PROFILE.priorities,
            ...priorityWeightsFromOrder(DEFAULT_PROFILE.priorities),
            preferDaytime: DEFAULT_PROFILE.preferDaytime,
            avoidIsolated: DEFAULT_PROFILE.avoidIsolated,
            avoidHighRisk: DEFAULT_PROFILE.avoidHighRisk,
            preferRated: DEFAULT_PROFILE.preferRated,
            preferPublic: DEFAULT_PROFILE.preferPublic,
            preferDirect: DEFAULT_PROFILE.preferDirect,
          },
        },
      },
    });
    return {
      user: {
        id: created.id,
        email: created.email || email,
        name: created.name || name,
        createdAt: created.createdAt.toISOString(),
      },
      storageMode: 'DATABASE',
    };
  }

  const store = readLocalStore();
  if (store.users.some((u) => u.email.toLowerCase() === email)) {
    throw new Error('EMAIL_ALREADY_EXISTS');
  }
  const user: StoredUserRecord = {
    id: `usr_${crypto.randomUUID()}`,
    email,
    name,
    passwordHash: input.passwordHash,
    createdAt: new Date().toISOString(),
  };
  store.users.push(user);
  store.preferences[user.id] = normalizeProfile({ ...DEFAULT_PROFILE, displayName: name });
  writeLocalStore(store);

  return {
    user: { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt },
    storageMode: 'LOCAL_STORE',
  };
}

export async function findUserForLogin(emailInput: string): Promise<StoredUserRecord | null> {
  const email = emailInput.trim().toLowerCase();
  const prisma = getPrisma();

  if (prisma) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.email || !user.passwordHash) return null;
    return {
      id: user.id,
      email: user.email,
      name: user.name || '',
      passwordHash: user.passwordHash,
      createdAt: user.createdAt.toISOString(),
    };
  }

  const store = readLocalStore();
  return store.users.find((u) => u.email.toLowerCase() === email) || null;
}

export async function findSafeUserById(userId: string): Promise<SafeUser | null> {
  const prisma = getPrisma();
  if (prisma) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, createdAt: true },
    });
    if (!user || !user.email) return null;
    return {
      id: user.id,
      email: user.email,
      name: user.name || '',
      createdAt: user.createdAt.toISOString(),
    };
  }

  const store = readLocalStore();
  const found = store.users.find((u) => u.id === userId);
  if (!found) return null;
  return { id: found.id, email: found.email, name: found.name, createdAt: found.createdAt };
}

export async function getUserPreferencesById(userId: string): Promise<{
  preferences: ProfilePreferences;
  storageMode: StorageMode;
}> {
  const prisma = getPrisma();
  if (prisma) {
    const [user, pref] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { name: true } }),
      prisma.userPreference.findUnique({ where: { userId } }),
    ]);
    if (!pref) {
      return {
        preferences: normalizeProfile({ ...DEFAULT_PROFILE, displayName: user?.name || '' }),
        storageMode: 'DATABASE',
      };
    }
    return {
      preferences: normalizeProfile({
        displayName: pref.displayName || user?.name || '',
        preferredTransport: pref.preferredTransport,
        budgetPreference: pref.budgetPreference,
        comfort: pref.comfortLevel,
        maxBudget: pref.maxBudget != null ? String(pref.maxBudget) : '',
        maxTransfers: pref.maxTransfers,
        priorities: Array.isArray(pref.prioritiesJson) ? pref.prioritiesJson : DEFAULT_PROFILE.priorities,
        preferDaytime: pref.preferDaytime,
        avoidIsolated: pref.avoidIsolated,
        avoidHighRisk: pref.avoidHighRisk,
        preferRated: pref.preferRated,
        preferPublic: pref.preferPublic,
        preferDirect: pref.preferDirect,
      }),
      storageMode: 'DATABASE',
    };
  }

  const store = readLocalStore();
  const user = store.users.find((u) => u.id === userId);
  const existing = store.preferences[userId];
  return {
    preferences: normalizeProfile(existing || { ...DEFAULT_PROFILE, displayName: user?.name || '' }),
    storageMode: 'LOCAL_STORE',
  };
}

export async function saveUserPreferencesById(
  userId: string,
  input: ProfilePreferences
): Promise<{ preferences: ProfilePreferences; storageMode: StorageMode }> {
  const normalized = normalizeProfile(input);
  const prisma = getPrisma();

  if (prisma) {
    const weights = priorityWeightsFromOrder(normalized.priorities);
    const maxBudgetValue = normalized.maxBudget ? Number(normalized.maxBudget) : null;
    await prisma.userPreference.upsert({
      where: { userId },
      create: {
        userId,
        displayName: normalized.displayName,
        preferredTransport: normalized.preferredTransport,
        budgetPreference: normalized.budgetPreference,
        comfortLevel: normalized.comfort,
        maxTransfers: normalized.maxTransfers,
        prioritiesJson: normalized.priorities,
        ...weights,
        preferDaytime: normalized.preferDaytime,
        avoidIsolated: normalized.avoidIsolated,
        avoidHighRisk: normalized.avoidHighRisk,
        preferRated: normalized.preferRated,
        preferPublic: normalized.preferPublic,
        preferDirect: normalized.preferDirect,
        maxBudget: maxBudgetValue,
      },
      update: {
        displayName: normalized.displayName,
        preferredTransport: normalized.preferredTransport,
        budgetPreference: normalized.budgetPreference,
        comfortLevel: normalized.comfort,
        maxTransfers: normalized.maxTransfers,
        prioritiesJson: normalized.priorities,
        ...weights,
        preferDaytime: normalized.preferDaytime,
        avoidIsolated: normalized.avoidIsolated,
        avoidHighRisk: normalized.avoidHighRisk,
        preferRated: normalized.preferRated,
        preferPublic: normalized.preferPublic,
        preferDirect: normalized.preferDirect,
        maxBudget: maxBudgetValue,
      },
    });
    if (normalized.displayName) {
      await prisma.user.update({
        where: { id: userId },
        data: { name: normalized.displayName },
      });
    }
    return { preferences: normalized, storageMode: 'DATABASE' };
  }

  const store = readLocalStore();
  store.preferences[userId] = normalized;
  const userIdx = store.users.findIndex((u) => u.id === userId);
  if (userIdx !== -1 && normalized.displayName) {
    store.users[userIdx].name = normalized.displayName;
  }
  writeLocalStore(store);
  return { preferences: normalized, storageMode: 'LOCAL_STORE' };
}

export async function saveTripForUser(
  userId: string,
  trip: {
    origin: string;
    destination: string;
    originLat: number;
    originLng: number;
    destinationLat: number;
    destinationLng: number;
    date: string;
    time: string;
    mode: string;
    travelType: string;
    budget: string;
  }
): Promise<{ trip: TripHistoryItem; storageMode: StorageMode }> {
  const prisma = getPrisma();
  const parsedTravelAt = trip.date ? new Date(`${trip.date}T${trip.time || '09:00'}:00`) : new Date();
  const travelAt = Number.isNaN(parsedTravelAt.getTime()) ? new Date() : parsedTravelAt;

  if (prisma) {
    const created = await prisma.trip.create({
      data: {
        userId,
        originName: trip.origin,
        destinationName: trip.destination,
        originLat: trip.originLat,
        originLng: trip.originLng,
        destinationLat: trip.destinationLat,
        destinationLng: trip.destinationLng,
        travelAt,
        mode: trip.mode,
        travelType: trip.travelType,
        budget: trip.budget ? Number(trip.budget) : null,
      },
    });
    return {
      trip: {
        id: created.id,
        origin: created.originName,
        destination: created.destinationName,
        date: trip.date,
        time: trip.time,
        mode: created.mode,
        travelType: created.travelType,
        budget: created.budget != null ? String(created.budget) : '',
        createdAt: created.createdAt.toISOString(),
      },
      storageMode: 'DATABASE',
    };
  }

  const store = readLocalStore();
  const item: TripHistoryItem & { userId: string } = {
    id: `trp_${crypto.randomUUID()}`,
    userId,
    origin: trip.origin,
    destination: trip.destination,
    date: trip.date,
    time: trip.time,
    mode: trip.mode,
    travelType: trip.travelType,
    budget: trip.budget,
    createdAt: new Date().toISOString(),
  };
  store.trips = [item, ...store.trips].slice(0, 100);
  writeLocalStore(store);

  const { userId: _omit, ...publicTrip } = item;
  void _omit;
  return { trip: publicTrip, storageMode: 'LOCAL_STORE' };
}

export async function getTripsForUser(userId: string, limit = 10): Promise<{
  trips: TripHistoryItem[];
  storageMode: StorageMode;
}> {
  const prisma = getPrisma();
  if (prisma) {
    const rows = await prisma.trip.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return {
      trips: rows.map((row) => ({
        id: row.id,
        origin: row.originName,
        destination: row.destinationName,
        date: row.travelAt.toISOString().slice(0, 10),
        time: row.travelAt.toISOString().slice(11, 16),
        mode: row.mode,
        travelType: row.travelType,
        budget: row.budget != null ? String(row.budget) : '',
        createdAt: row.createdAt.toISOString(),
      })),
      storageMode: 'DATABASE',
    };
  }

  const store = readLocalStore();
  const trips = store.trips
    .filter((t) => t.userId === userId)
    .slice(0, limit)
    .map(({ userId: _omit, ...rest }) => {
      void _omit;
      return rest;
    });
  return { trips, storageMode: 'LOCAL_STORE' };
}

export async function listTravelReviews(filters?: {
  destination?: string;
  serviceType?: string;
  routeMode?: string;
  limit?: number;
}): Promise<{ reviews: TravelReviewItem[]; storageMode: StorageMode }> {
  const prisma = getPrisma();
  const dest = filters?.destination?.trim().toLowerCase() || '';
  const serviceType = filters?.serviceType?.trim() || '';
  const routeMode = filters?.routeMode?.trim() || '';
  const limit = Math.min(Math.max(filters?.limit || 50, 1), 100);

  if (prisma) {
    const where: Prisma.TravelReviewWhereInput = { status: 'PUBLISHED' };
    if (dest) where.destination = { contains: dest, mode: 'insensitive' };
    if (serviceType && serviceType !== 'All') where.serviceType = serviceType;
    if (routeMode && routeMode !== 'All') where.routeMode = routeMode;

    const rows = await prisma.travelReview.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return {
      reviews: rows.map((r) => ({
        id: r.id,
        userId: r.userId,
        authorName: r.authorName,
        destination: r.destination,
        origin: r.origin,
        routeMode: r.routeMode,
        serviceType: r.serviceType,
        problemCategory: r.problemCategory,
        rating: r.rating,
        safetyRating: r.safetyRating,
        title: r.title,
        content: r.content,
        travelDate: r.travelDate,
        timeOfDay: r.timeOfDay,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
      })),
      storageMode: 'DATABASE',
    };
  }

  const store = readLocalStore();
  const filtered = store.reviews
    .filter((r) => r.status === 'PUBLISHED')
    .filter((r) => !dest || r.destination.toLowerCase().includes(dest) || (r.origin || '').toLowerCase().includes(dest))
    .filter((r) => !serviceType || serviceType === 'All' || r.serviceType === serviceType)
    .filter((r) => !routeMode || routeMode === 'All' || r.routeMode === routeMode)
    .slice(0, limit);
  return { reviews: filtered, storageMode: 'LOCAL_STORE' };
}

export async function createTravelReview(input: {
  userId: string | null;
  authorName: string;
  destination: string;
  origin?: string | null;
  routeMode?: string | null;
  serviceType: string;
  problemCategory?: string | null;
  rating: number;
  safetyRating?: number | null;
  title: string;
  content: string;
  travelDate?: string | null;
  timeOfDay?: string | null;
}): Promise<{ review: TravelReviewItem; storageMode: StorageMode }> {
  const prisma = getPrisma();
  if (prisma) {
    const created = await prisma.travelReview.create({
      data: {
        userId: input.userId,
        authorName: input.authorName,
        destination: input.destination,
        origin: input.origin || null,
        routeMode: input.routeMode || null,
        serviceType: input.serviceType,
        problemCategory: input.problemCategory || null,
        rating: input.rating,
        safetyRating: input.safetyRating ?? null,
        title: input.title,
        content: input.content,
        travelDate: input.travelDate || null,
        timeOfDay: input.timeOfDay || null,
        status: 'PUBLISHED',
      },
    });
    return {
      review: {
        id: created.id,
        userId: created.userId,
        authorName: created.authorName,
        destination: created.destination,
        origin: created.origin,
        routeMode: created.routeMode,
        serviceType: created.serviceType,
        problemCategory: created.problemCategory,
        rating: created.rating,
        safetyRating: created.safetyRating,
        title: created.title,
        content: created.content,
        travelDate: created.travelDate,
        timeOfDay: created.timeOfDay,
        status: created.status,
        createdAt: created.createdAt.toISOString(),
      },
      storageMode: 'DATABASE',
    };
  }

  const store = readLocalStore();
  const review: TravelReviewItem = {
    id: `rev_${crypto.randomUUID()}`,
    userId: input.userId,
    authorName: input.authorName,
    destination: input.destination,
    origin: input.origin || null,
    routeMode: input.routeMode || null,
    serviceType: input.serviceType,
    problemCategory: input.problemCategory || null,
    rating: input.rating,
    safetyRating: input.safetyRating ?? null,
    title: input.title,
    content: input.content,
    travelDate: input.travelDate || null,
    timeOfDay: input.timeOfDay || null,
    status: 'PUBLISHED',
    createdAt: new Date().toISOString(),
  };
  store.reviews = [review, ...store.reviews];
  writeLocalStore(store);
  return { review, storageMode: 'LOCAL_STORE' };
}

export async function deleteTravelReviewByOwner(reviewId: string, userId: string): Promise<'DELETED' | 'NOT_FOUND' | 'FORBIDDEN'> {
  const prisma = getPrisma();
  if (prisma) {
    const existing = await prisma.travelReview.findUnique({ where: { id: reviewId } });
    if (!existing) return 'NOT_FOUND';
    if (!existing.userId || existing.userId !== userId) return 'FORBIDDEN';
    await prisma.travelReview.delete({ where: { id: reviewId } });
    return 'DELETED';
  }

  const store = readLocalStore();
  const existing = store.reviews.find((r) => r.id === reviewId);
  if (!existing) return 'NOT_FOUND';
  if (!existing.userId || existing.userId !== userId) return 'FORBIDDEN';
  store.reviews = store.reviews.filter((r) => r.id !== reviewId);
  writeLocalStore(store);
  return 'DELETED';
}

export async function recordSecurityCheck(input: {
  url: string;
  https: boolean;
  validDomain: boolean;
  punycode: boolean;
  shortened: boolean;
  verdict: string;
  details: Record<string, unknown>;
}): Promise<void> {
  const prisma = getPrisma();
  try {
    if (prisma) {
      await prisma.securityCheck.create({
        data: {
          url: input.url,
          https: input.https,
          validDomain: input.validDomain,
          punycode: input.punycode,
          shortened: input.shortened,
          reputationStatus: process.env.GOOGLE_SAFE_BROWSING_API_KEY ? 'CHECKED' : 'LOCAL_HEURISTIC_ONLY',
          verdict: input.verdict,
          detailsJson: input.details as Prisma.InputJsonValue,
        },
      });
      return;
    }

    const store = readLocalStore();
    store.securityChecks = [
      {
        id: `sec_${crypto.randomUUID()}`,
        url: input.url,
        https: input.https,
        validDomain: input.validDomain,
        punycode: input.punycode,
        shortened: input.shortened,
        verdict: input.verdict,
        checkedAt: new Date().toISOString(),
      },
      ...store.securityChecks,
    ].slice(0, 50);
    writeLocalStore(store);
  } catch {
    // Recording check history should never fail the user's security check response.
  }
}

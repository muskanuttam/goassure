export type FareStatus = 'DEMO' | 'ESTIMATED' | 'LIVE' | 'UNAVAILABLE';

export type LocalFareProfile = {
  id: string;
  location: string;
  currency: 'INR';
  status: FareStatus;
  lastUpdated: string;
  source: string;
  methodology: string;
  modes: FareMode[];
};

export type FareMode = {
  id: string;
  name: string;
  icon: string;
  typicalMin: number | null;
  typicalMax: number | null;
  minFare: number | null;
  perKm: number | null;
  routeMultiplier?: number;
  peakMultiplier?: number;
  nightMultiplier?: number;
  waitingPerHour?: number | null;
  extraNotes: string[];
  locallyRelevant: boolean;
  available: boolean;
};

// Replace this profile with a verified local fare dataset/provider when available.
// These values are deliberately marked DEMO and must never be presented as live fares.
export const kurukshetraFareProfile: LocalFareProfile = {
  id: 'kurukshetra-10km-demo',
  location: 'NIT Kurukshetra · 10 km local zone',
  currency: 'INR',
  status: 'DEMO',
  lastUpdated: 'Demo dataset',
  source: 'SafeTrip demo methodology',
  methodology: 'Illustrative local ranges used to demonstrate the fare-comparison and anti-overcharging workflow. Replace with verified local fare data before real travel use.',
  modes: [
    { id: 'taxi', name: 'Taxi / Cab', icon: '🚕', typicalMin: 120, typicalMax: 180, minFare: 80, perKm: 14, peakMultiplier: 1.15, nightMultiplier: 1.2, waitingPerHour: 100, extraNotes: ['Waiting may apply', 'Toll/parking may be extra'], locallyRelevant: true, available: true },
    { id: 'auto', name: 'Auto-rickshaw', icon: '🛺', typicalMin: 80, typicalMax: 120, minFare: 30, perKm: 12, peakMultiplier: 1.1, nightMultiplier: 1.15, waitingPerHour: 60, extraNotes: ['Confirm fare before departure', 'Meter availability varies'], locallyRelevant: true, available: true },
    { id: 'bus', name: 'Local Bus', icon: '🚌', typicalMin: 20, typicalMax: 40, minFare: 15, perKm: 2.5, peakMultiplier: 1, nightMultiplier: 1, waitingPerHour: null, extraNotes: ['Route-specific ticketing'], locallyRelevant: true, available: true },
    { id: 'metro', name: 'Metro', icon: '🚆', typicalMin: null, typicalMax: null, minFare: null, perKm: null, extraNotes: ['No metro fare is configured for this local zone'], locallyRelevant: false, available: false },
    { id: 'local-train', name: 'Local Train', icon: '🚆', typicalMin: 10, typicalMax: 30, minFare: 10, perKm: 1.5, peakMultiplier: 1, nightMultiplier: 1, waitingPerHour: null, extraNotes: ['Use only when a suitable rail connection exists'], locallyRelevant: false, available: false },
    { id: 'bike', name: 'Bike / Scooter', icon: '🏍️', typicalMin: 70, typicalMax: 140, minFare: 50, perKm: 5, peakMultiplier: 1, nightMultiplier: 1.1, waitingPerHour: null, extraNotes: ['Rental pricing varies by provider'], locallyRelevant: true, available: true },
    { id: 'bicycle', name: 'Bicycle', icon: '🚲', typicalMin: 20, typicalMax: 60, minFare: 20, perKm: 2, peakMultiplier: 1, nightMultiplier: 1, waitingPerHour: null, extraNotes: ['Rental availability varies'], locallyRelevant: true, available: true },
    { id: 'car', name: 'Car / Private vehicle', icon: '🚗', typicalMin: 80, typicalMax: 160, minFare: 0, perKm: 9, peakMultiplier: 1, nightMultiplier: 1, waitingPerHour: null, extraNotes: ['Fuel-only illustration; parking/tolls extra'], locallyRelevant: true, available: true },
    { id: 'intercity-bus', name: 'Intercity Bus', icon: '🚌', typicalMin: 120, typicalMax: 300, minFare: 80, perKm: 2.5, peakMultiplier: 1, nightMultiplier: 1, waitingPerHour: null, extraNotes: ['Not intended for every local trip'], locallyRelevant: false, available: true },
    { id: 'train', name: 'Train', icon: '🚆', typicalMin: 40, typicalMax: 120, minFare: 30, perKm: 1.5, peakMultiplier: 1, nightMultiplier: 1, waitingPerHour: null, extraNotes: ['Actual fare depends on service/class'], locallyRelevant: false, available: true },
  ],
};

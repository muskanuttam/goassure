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

export type ComputedFareRow = FareMode & {
  routeFare: number | null;
  estimatedMin: number | null;
  estimatedMax: number | null;
  displayRange: string;
  rowStatus: FareStatus;
};

// Replace this profile with a verified local fare dataset/provider when available.
// These values are deliberately marked DEMO/ESTIMATED and must never be presented as confirmed live fares.
export const kurukshetraFareProfile: LocalFareProfile = {
  id: 'kurukshetra-10km-demo',
  location: 'NIT Kurukshetra · 10 km local zone',
  currency: 'INR',
  status: 'DEMO',
  lastUpdated: 'Configured local rate rules',
  source: 'GoAssure local fare rulebook (demo baseline)',
  methodology:
    'Illustrative local rate rules (base fare + per-km multiplier) used to calculate estimated ranges. Never treat DEMO or ESTIMATED values as confirmed live operator quotes.',
  modes: [
    {
      id: 'auto',
      name: 'Auto-rickshaw',
      icon: '🛺',
      typicalMin: 80,
      typicalMax: 120,
      minFare: 30,
      perKm: 12,
      peakMultiplier: 1.1,
      nightMultiplier: 1.15,
      waitingPerHour: 60,
      extraNotes: ['Confirm fare before departure', 'Meter availability varies'],
      locallyRelevant: true,
      available: true,
    },
    {
      id: 'e-rickshaw',
      name: 'E-rickshaw',
      icon: '🔋',
      typicalMin: 40,
      typicalMax: 90,
      minFare: 20,
      perKm: 9,
      peakMultiplier: 1.1,
      nightMultiplier: 1.2,
      waitingPerHour: 40,
      extraNotes: ['Shared per-seat rates can be lower', 'Best for short local corridors'],
      locallyRelevant: true,
      available: true,
    },
    {
      id: 'taxi',
      name: 'Taxi / Cab',
      icon: '🚕',
      typicalMin: 120,
      typicalMax: 180,
      minFare: 80,
      perKm: 14,
      peakMultiplier: 1.15,
      nightMultiplier: 1.2,
      waitingPerHour: 100,
      extraNotes: ['Waiting charges may apply', 'Toll/parking may be extra'],
      locallyRelevant: true,
      available: true,
    },
    {
      id: 'bus',
      name: 'Local Bus',
      icon: '🚌',
      typicalMin: 20,
      typicalMax: 40,
      minFare: 15,
      perKm: 2.5,
      peakMultiplier: 1,
      nightMultiplier: 1,
      waitingPerHour: null,
      extraNotes: ['Route-specific ticketing', 'Fixed stops'],
      locallyRelevant: true,
      available: true,
    },
    {
      id: 'metro',
      name: 'Metro',
      icon: '🚆',
      typicalMin: null,
      typicalMax: null,
      minFare: null,
      perKm: null,
      extraNotes: ['No metro fare is configured for this local zone'],
      locallyRelevant: false,
      available: false,
    },
    {
      id: 'local-train',
      name: 'Local Train',
      icon: '🚆',
      typicalMin: 10,
      typicalMax: 30,
      minFare: 10,
      perKm: 1.5,
      peakMultiplier: 1,
      nightMultiplier: 1,
      waitingPerHour: null,
      extraNotes: ['Use only when a suitable rail connection exists'],
      locallyRelevant: false,
      available: false,
    },
    {
      id: 'bike',
      name: 'Bike / Scooter',
      icon: '🏍️',
      typicalMin: 70,
      typicalMax: 140,
      minFare: 50,
      perKm: 5,
      peakMultiplier: 1,
      nightMultiplier: 1.1,
      waitingPerHour: null,
      extraNotes: ['Rental pricing varies by provider'],
      locallyRelevant: true,
      available: true,
    },
    {
      id: 'bicycle',
      name: 'Bicycle',
      icon: '🚲',
      typicalMin: 20,
      typicalMax: 60,
      minFare: 20,
      perKm: 2,
      peakMultiplier: 1,
      nightMultiplier: 1,
      waitingPerHour: null,
      extraNotes: ['Rental availability varies'],
      locallyRelevant: true,
      available: true,
    },
    {
      id: 'car',
      name: 'Car / Private vehicle',
      icon: '🚗',
      typicalMin: 80,
      typicalMax: 160,
      minFare: 0,
      perKm: 9,
      peakMultiplier: 1,
      nightMultiplier: 1,
      waitingPerHour: null,
      extraNotes: ['Fuel-only illustration; parking/tolls extra'],
      locallyRelevant: true,
      available: true,
    },
    {
      id: 'intercity-bus',
      name: 'Intercity Bus',
      icon: '🚌',
      typicalMin: 120,
      typicalMax: 300,
      minFare: 80,
      perKm: 2.5,
      peakMultiplier: 1,
      nightMultiplier: 1,
      waitingPerHour: null,
      extraNotes: ['Not intended for every local trip'],
      locallyRelevant: false,
      available: true,
    },
    {
      id: 'train',
      name: 'Train',
      icon: '🚆',
      typicalMin: 40,
      typicalMax: 120,
      minFare: 30,
      perKm: 1.5,
      peakMultiplier: 1,
      nightMultiplier: 1,
      waitingPerHour: null,
      extraNotes: ['Actual fare depends on service/class'],
      locallyRelevant: false,
      available: true,
    },
  ],
};

function roundTo5(value: number): number {
  return Math.round(value / 5) * 5;
}

export function computeFareRows(
  routeDistanceKm: number | null,
  timing: 'normal' | 'peak' | 'night',
  withinLocalScope = true
): ComputedFareRow[] {
  return kurukshetraFareProfile.modes.map((mode) => {
    if (!mode.available || mode.perKm == null) {
      return {
        ...mode,
        routeFare: null,
        estimatedMin: null,
        estimatedMax: null,
        displayRange: 'Unavailable / not configured',
        rowStatus: 'UNAVAILABLE',
      };
    }

    if (routeDistanceKm == null || !Number.isFinite(routeDistanceKm) || routeDistanceKm <= 0) {
      const hasTypical = mode.typicalMin != null && mode.typicalMax != null;
      return {
        ...mode,
        routeFare: null,
        estimatedMin: mode.typicalMin,
        estimatedMax: mode.typicalMax,
        displayRange: hasTypical ? `₹${mode.typicalMin}–₹${mode.typicalMax}` : 'Route distance needed',
        rowStatus: 'DEMO',
      };
    }

    const multiplier =
      timing === 'peak' ? mode.peakMultiplier || 1 : timing === 'night' ? mode.nightMultiplier || 1 : 1;
    const baseline = Math.max(mode.minFare || 0, routeDistanceKm * mode.perKm) * multiplier;
    const estMin = Math.max(mode.minFare || 10, roundTo5(baseline * 0.85));
    const estMax = Math.max(estMin + 10, roundTo5(baseline * 1.2));

    return {
      ...mode,
      routeFare: Math.round(baseline),
      estimatedMin: estMin,
      estimatedMax: estMax,
      displayRange: `₹${estMin}–₹${estMax}`,
      rowStatus: withinLocalScope ? 'ESTIMATED' : 'DEMO',
    };
  });
}

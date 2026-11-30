export type Priority = 1 | 2 | 3 | 4 | 5;
export type Confidence = 'HIGH' | 'MEDIUM' | 'LOW';

export type TripPreferences = {
  safety: Priority;
  cost: Priority;
  time: Priority;
  comfort: Priority;
  preferDaytime: boolean;
  avoidIsolated: boolean;
  avoidHighRisk: boolean;
  preferRated: boolean;
  preferPublic: boolean;
  preferDirect: boolean;
};

export type SafetyBasis = {
  incidentHistory: number;
  routeEnvironment: number;
  operatorService: number;
  reviews: number;
  timeFactor: number;
  dataConfidence: number;
  reasons: string[];
  caveats: string[];
};

export type TravelOption = {
  id: string;
  providerName: string;
  mode: string;
  cost: number | null;
  durationMinutes: number | null;
  comfortScore: number;
  reviewScore: number;
  safetyScore: number | null;
  safetyConfidence: Confidence | 'UNAVAILABLE';
  safetyBasis: SafetyBasis | null;
  source: 'DEMO' | 'LIVE';
  sourceUrl?: string;
};

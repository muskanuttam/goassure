import { TravelOption } from './types';

export const NIT_KKR = {
  name: 'NIT Kurukshetra',
  lat: 29.94906,
  lng: 76.817254,
  radiusKm: 10,
};

export const demoLocations = [
  { name: 'NIT Kurukshetra', lat: 29.94906, lng: 76.817254 },
  { name: 'Kurukshetra Railway Station', lat: 29.9692, lng: 76.8787 },
  { name: 'Brahma Sarovar', lat: 29.9745, lng: 76.8308 },
  { name: 'Thanesar', lat: 29.9873, lng: 76.8232 },
  { name: 'Pipli', lat: 29.9996, lng: 76.8538 },
];

export const demoOptions: TravelOption[] = [
  {
    id: 'demo-train-1', providerName: 'Local Rail Option (demo)', mode: 'Train', cost: 80, durationMinutes: 35,
    comfortScore: 8.4, reviewScore: 8.1, safetyScore: 8.6, safetyConfidence: 'LOW', source: 'DEMO',
    safetyBasis: {
      incidentHistory: 8.4, routeEnvironment: 8.2, operatorService: 8.6, reviews: 8.1, timeFactor: 9,
      dataConfidence: 4, reasons: ['Short route', 'Public transport preference supported', 'Daytime assumption in demo scenario'],
      caveats: ['DEMO DATA — no live incident feed connected', 'Schedule and fare are fictional examples'],
    }
  },
  {
    id: 'demo-cab-1', providerName: 'App Cab (demo)', mode: 'Taxi/Cab', cost: 220, durationMinutes: 25,
    comfortScore: 9.1, reviewScore: 8.6, safetyScore: 8.2, safetyConfidence: 'LOW', source: 'DEMO',
    safetyBasis: {
      incidentHistory: 8.0, routeEnvironment: 8.1, operatorService: 8.4, reviews: 8.6, timeFactor: 8.2,
      dataConfidence: 4, reasons: ['Door-to-door travel', 'Shorter travel time', 'Higher comfort score'],
      caveats: ['DEMO DATA — operator identity and live trip tracking are not connected'],
    }
  },
  {
    id: 'demo-auto-1', providerName: 'Auto-rickshaw (demo)', mode: 'Local transport', cost: 120, durationMinutes: 32,
    comfortScore: 6.8, reviewScore: 7.2, safetyScore: 7.5, safetyConfidence: 'LOW', source: 'DEMO',
    safetyBasis: {
      incidentHistory: 7.3, routeEnvironment: 7.4, operatorService: 7.2, reviews: 7.2, timeFactor: 8.0,
      dataConfidence: 3, reasons: ['Low estimated cost', 'Short route'],
      caveats: ['DEMO DATA — local fare varies and no current fare feed is connected'],
    }
  },
];

export const demoAlerts = [
  {
    id: 'demo-alert-1', severity: 'CAUTION', category: 'Data availability',
    title: 'Live incident feed is not connected',
    description: 'SafeTrip cannot currently verify recent incidents for this route. This is not evidence that the route is safe.',
    date: 'Demo status', source: 'SafeTrip system',
  },
  {
    id: 'demo-alert-2', severity: 'INFO', category: 'Local transport',
    title: 'Local fare is an estimate',
    description: 'Any local transport price shown in demo mode is illustrative and should not be treated as a current fare.',
    date: 'Demo status', source: 'SafeTrip system',
  },
];

export const demoHotels = [
  { id: 'hotel-1', name: 'Demo Stay A', price: 1500, rating: 4.4, safety: 8.6, confidence: 'LOW', distance: 1.4, demo: true },
  { id: 'hotel-2', name: 'Demo Stay B', price: 1100, rating: 4.1, safety: 8.1, confidence: 'LOW', distance: 2.3, demo: true },
  { id: 'hotel-3', name: 'Demo Stay C', price: 1900, rating: 4.6, safety: 8.8, confidence: 'LOW', distance: 2.8, demo: true },
];


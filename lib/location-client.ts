/**
 * Client-safe location data and helpers.
 * Self-contained — no fetch(), no Node.js built-ins, no server-only imports.
 * Use this in 'use client' components instead of '@/lib/location'.
 */

export const KNOWN_LOCATIONS: Array<{ name: string; aliases: string[]; lat: number; lng: number }> = [
  { name: 'NIT Kurukshetra', aliases: ['nit kurukshetra', 'nit kkr', 'national institute of technology kurukshetra'], lat: 29.94906, lng: 76.8168 },
  { name: 'Kurukshetra University', aliases: ['kuk', 'kurukshetra university', 'ku kurukshetra'], lat: 29.9585, lng: 76.8195 },
  { name: 'Kurukshetra', aliases: ['kurukshetra', 'kurukshetra city'], lat: 29.9695, lng: 76.8783 },
  { name: 'Thanesar', aliases: ['thanesar', 'thaneesar'], lat: 29.9695, lng: 76.8783 },
  { name: 'Pehowa', aliases: ['pehowa', 'pehowa kurukshetra'], lat: 29.9794, lng: 76.5824 },
  { name: 'Shahabad Markanda', aliases: ['shahabad', 'shahabad markanda'], lat: 30.1704, lng: 76.9103 },
  { name: 'Ladwa', aliases: ['ladwa', 'ladwa kurukshetra'], lat: 29.9995, lng: 77.0411 },
  { name: 'Pipli', aliases: ['pipli', 'pehowa road'], lat: 29.9166, lng: 76.7813 },
  { name: 'Jyotisar', aliases: ['jyotisar', 'jyotisar tirth'], lat: 29.9612, lng: 76.7689 },
  { name: 'Sheikh Chilli Tomb', aliases: ['sheikh chilli tomb', 'sheikh chilli'], lat: 29.9781, lng: 76.8273 },
  { name: 'New Bus Stand Kurukshetra', aliases: ['bus stand kurukshetra', 'new bus stand', 'kurukshetra bus stand'], lat: 29.9708, lng: 76.8685 },
  { name: 'Sector 13 Kurukshetra', aliases: ['sector 13', 'sector 13 kurukshetra'], lat: 29.9742, lng: 76.8548 },
  { name: 'Karnal', aliases: ['karnal', 'karnal haryana'], lat: 29.6857, lng: 76.9905 },
  { name: 'Ambala', aliases: ['ambala', 'ambala cantt', 'ambala cantonment'], lat: 30.3358, lng: 76.8375 },
  { name: 'Chandigarh', aliases: ['chandigarh', 'chandigarh railway station', 'isbt chandigarh'], lat: 30.7333, lng: 76.7794 },
  { name: 'New Delhi', aliases: ['new delhi', 'delhi', 'new delhi railway station'], lat: 28.6139, lng: 77.209 },
  { name: 'Panipat', aliases: ['panipat', 'panipat haryana'], lat: 29.3909, lng: 76.9635 },
];

export function isPlausibleLocationName(raw: string): boolean {
  const value = raw.trim();
  if (value.length < 2 || value.length > 120) return false;
  if (/^\d+$/.test(value)) return false;
  if (!/[a-zA-Z\u0900-\u097F]/.test(value)) return false;
  if (/^(.)\1{2,}$/i.test(value.replace(/\s+/g, ''))) return false;
  const words = value.split(/\s+/).filter(Boolean);
  if (words.length === 1 && words[0].length >= 6 && !/[aeiou]/i.test(words[0])) return false;
  return true;
}

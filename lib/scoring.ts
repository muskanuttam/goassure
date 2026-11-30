import { TravelOption, TripPreferences } from './types';

const clamp = (n: number, min = 0, max = 10) => Math.min(max, Math.max(min, n));

export function priorityToWeight(priority: number) {
  return priority / 15;
}

export function normalizeInverse(value: number | null, values: number[]) {
  if (value == null || values.length === 0) return 0.5;
  const finite = values.filter((v) => Number.isFinite(v));
  const min = Math.min(...finite);
  const max = Math.max(...finite);
  if (max === min) return 1;
  return 1 - (value - min) / (max - min);
}

export function suitability(option: TravelOption, options: TravelOption[], prefs: TripPreferences) {
  const safety = option.safetyScore == null ? 0 : option.safetyScore / 10;
  const cost = normalizeInverse(option.cost, options.map(o => o.cost ?? 0));
  const time = normalizeInverse(option.durationMinutes, options.map(o => o.durationMinutes ?? 0));
  const comfort = clamp(option.comfortScore) / 10;
  const reviews = clamp(option.reviewScore) / 10;

  // Engineering defaults: safety gets a floor and is never silently treated as perfect when unavailable.
  const baseWeights = {
    safety: 0.50,
    cost: 0.20,
    time: 0.15,
    comfort: 0.15,
  };
  const p = {
    safety: priorityToWeight(prefs.safety),
    cost: priorityToWeight(prefs.cost),
    time: priorityToWeight(prefs.time),
    comfort: priorityToWeight(prefs.comfort),
  };
  const weighted = Object.entries(baseWeights).reduce((sum, [key, base]) => sum + base * (p[key as keyof typeof p] || 0.1), 0);
  const scale = Object.values(p).reduce((a, b) => a + b, 0) || 1;
  const safetyWeight = (baseWeights.safety * (p.safety || 0.1)) / weighted;
  const costWeight = (baseWeights.cost * (p.cost || 0.1)) / weighted;
  const timeWeight = (baseWeights.time * (p.time || 0.1)) / weighted;
  const comfortWeight = (baseWeights.comfort * (p.comfort || 0.1)) / weighted;

  const raw = safety * safetyWeight + cost * costWeight + time * timeWeight + comfort * comfortWeight;
  const reviewBoost = reviews * 0.05;
  const safetyConfidenceFactor = option.safetyConfidence === 'HIGH' ? 1 : option.safetyConfidence === 'MEDIUM' ? 0.92 : option.safetyConfidence === 'LOW' ? 0.78 : 0.45;
  const score = Math.round(clamp((raw + reviewBoost) * 100 * safetyConfidenceFactor));

  const reasons = [
    ...(option.safetyScore != null ? [`Safety score ${option.safetyScore.toFixed(1)}/10`] : ['Safety data unavailable']),
    ...(option.cost != null ? ['Fits the current cost comparison'] : []),
    ...(option.durationMinutes != null ? ['Travel time included in ranking'] : []),
    ...(option.reviewScore ? [`Review signal ${option.reviewScore.toFixed(1)}/10`] : []),
  ].slice(0, 4);

  return { score, reasons, weights: { safetyWeight, costWeight, timeWeight, comfortWeight, scale } };
}

export function rankOptions(options: TravelOption[], prefs: TripPreferences) {
  return [...options]
    .map(option => ({ option, ranking: suitability(option, options, prefs) }))
    .sort((a, b) => b.ranking.score - a.ranking.score);
}

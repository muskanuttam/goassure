'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowUpRight, Clock3, IndianRupee, Info, ShieldCheck } from 'lucide-react';
import { demoLocations } from '@/lib/demo-data';
import { distanceKm } from '@/lib/geo';
import { FareMode, kurukshetraFareProfile } from '@/lib/fare-data';

type Props = { origin?: string; destination?: string };

type FareRow = FareMode & { routeFare: number | null; displayRange: string };

function money(value: number | null) {
  return value == null ? '—' : `₹${Math.round(value)}`;
}

export function LocalFareEstimates({ origin, destination }: Props) {
  const [selectedId, setSelectedId] = useState('taxi');
  const [time, setTime] = useState<'normal' | 'peak' | 'night'>('normal');
  const [quotedFare, setQuotedFare] = useState('');

  const routeDistance = useMemo(() => {
    const a = demoLocations.find(x => x.name.toLowerCase() === (origin || '').toLowerCase());
    const b = demoLocations.find(x => x.name.toLowerCase() === (destination || '').toLowerCase());
    if (!a || !b) return null;
    // Demo road-distance approximation. A routing API should replace this multiplier.
    return Math.max(0.5, distanceKm(a, b) * 1.2);
  }, [origin, destination]);

  const rows: FareRow[] = useMemo(() => kurukshetraFareProfile.modes.map(mode => {
    if (!mode.available || routeDistance == null || mode.perKm == null) {
      return { ...mode, routeFare: null, displayRange: mode.available ? 'Route distance unavailable' : 'Not configured locally' };
    }
    const multiplier = time === 'peak' ? (mode.peakMultiplier || 1) : time === 'night' ? (mode.nightMultiplier || 1) : 1;
    const routeFare = Math.max(mode.minFare || 0, routeDistance * mode.perKm) * multiplier;
    const range = `${money(Math.max(mode.minFare || 0, mode.typicalMin || routeFare * .85))}–${money(mode.typicalMax || routeFare * 1.15)}`;
    return { ...mode, routeFare, displayRange: range };
  }), [routeDistance, time]);

  const selected = rows.find(x => x.id === selectedId) || rows[0];
  const quote = Number(quotedFare);
  const comparison = useMemo(() => {
    if (!Number.isFinite(quote) || quote <= 0 || !selected?.routeFare) return null;
    const baseline = selected.routeFare;
    const ratio = quote / baseline;
    if (ratio <= 1.15) return { tone: 'good', label: 'Within expected range', detail: 'The quoted fare is close to the current SafeTrip estimate.' };
    if (ratio <= 1.5) return { tone: 'warn', label: 'Slightly above expected range', detail: 'Ask what extra charges are included before accepting.' };
    return { tone: 'danger', label: 'Significantly above expected range', detail: 'This quote is substantially higher than the illustrative local estimate.' };
  }, [quote, selected]);

  return <section className="fareSection" id="local-fares">
    <div className="fareHeader">
      <div>
        <div className="sectionKicker">LOCAL FARE ESTIMATES</div>
        <h2>Know the expected local price before you travel.</h2>
        <p>Use fare context to compare transport and spot possible overcharging. Estimates are location-specific and should not be treated as guaranteed current fares.</p>
      </div>
      <div className="fareStatus"><span className="demo">DEMO</span><b>{kurukshetraFareProfile.location}</b><small>{kurukshetraFareProfile.source} · {kurukshetraFareProfile.lastUpdated}</small></div>
    </div>

    <div className="fareControls">
      <div><span className="controlLabel">Selected route</span><strong>{origin || 'Origin'} → {destination || 'Destination'}</strong><small>{routeDistance ? `Approx. ${routeDistance.toFixed(1)} km demo road distance` : 'Route distance unavailable until a map/routing provider is connected.'}</small></div>
      <div className="fareTime"><span className="controlLabel">Fare timing</span><div className="segmented">{(['normal','peak','night'] as const).map(value => <button type="button" key={value} className={time === value ? 'selected' : ''} onClick={() => setTime(value)}><Clock3 size={13}/>{value === 'normal' ? 'Normal' : value === 'peak' ? 'Peak hour' : 'Night'}</button>)}</div></div>
    </div>

    <div className="fareModeGrid">
      {rows.map(row => <button type="button" key={row.id} className={`fareMode ${selectedId === row.id ? 'active' : ''}`} onClick={() => setSelectedId(row.id)}>
        <span className="fareEmoji">{row.icon}</span><span className="fareModeName">{row.name}</span><strong>{row.displayRange}</strong><small>{row.routeFare ? `Trip estimate ${money(row.routeFare)}` : row.available ? 'Route estimate unavailable' : 'Not configured locally'}</small>
      </button>)}
    </div>

    <div className="fareDetailGrid">
      <div className="fareDetailCard">
        <div className="fareDetailTop"><div><span className="sectionKicker">SELECTED MODE</span><h3>{selected.icon} {selected.name}</h3></div><span className="demo">{kurukshetraFareProfile.status}</span></div>
        <div className="fareBig"><div><small>Typical local fare</small><strong>{selected.displayRange}</strong></div><div><small>Estimated for this trip</small><strong>{money(selected.routeFare)}</strong></div></div>
        <div className="fareFacts"><div><span>Minimum fare</span><b>{money(selected.minFare)}</b></div><div><span>Approx. per km</span><b>{selected.perKm ? `₹${selected.perKm}/km` : '—'}</b></div><div><span>Waiting</span><b>{selected.waitingPerHour ? `₹${selected.waitingPerHour}/hr` : 'Varies'}</b></div></div>
        <div className="fareExtras"><b>Possible additional charges</b>{selected.extraNotes.map(note => <span key={note}>• {note}</span>)}</div>
      </div>

      <div className="fareCheckCard">
        <div><span className="sectionKicker">ANTI-OVERCHARGING CHECK</span><h3>Is this fare reasonable?</h3><p>Enter what a driver/operator quoted you. SafeTrip compares it with the selected mode's current estimate.</p></div>
        <div className="quoteInput"><IndianRupee size={16}/><input type="number" min="0" placeholder="Enter quoted fare" value={quotedFare} onChange={e => setQuotedFare(e.target.value)}/></div>
        {comparison ? <div className={`fareVerdict ${comparison.tone}`}><div>{comparison.tone === 'good' ? '✓' : comparison.tone === 'warn' ? '⚠' : '!'}</div><div><strong>{comparison.label}</strong><p>{comparison.detail}</p></div></div> : <div className="fareHint"><Info size={16}/><span>Example: if the expected range is ₹150–₹200 and someone asks for ₹400, SafeTrip will flag the quote as significantly above the estimate.</span></div>}
        <div className="scamTips"><b><ShieldCheck size={15}/> Fare safety tips</b><span>Ask for the fare before starting.</span><span>Confirm tolls, parking and waiting charges.</span><span>Prefer metered or app-based transport where available.</span><span>Keep the estimate visible while negotiating.</span></div>
      </div>
    </div>

    <div className="fareMethod"><AlertTriangle size={15}/><div><b>Data transparency</b><span>{kurukshetraFareProfile.methodology}</span></div><a href="/methodology">Methodology <ArrowUpRight size={13}/></a></div>
  </section>;
}

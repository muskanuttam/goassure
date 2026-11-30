'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowUpRight, Clock3, IndianRupee, Info, Search, ShieldCheck } from 'lucide-react';
import { computeFareRows, ComputedFareRow, kurukshetraFareProfile } from '@/lib/fare-data';
import { KNOWN_LOCATIONS } from '@/lib/location-client';

type Props = {
  origin?: string;
  destination?: string;
  initialDistanceKm?: number | null;
  initialTimeMode?: 'normal' | 'peak' | 'night';
  allowLocationInputs?: boolean;
};

function money(value: number | null) {
  return value == null ? '—' : `₹${Math.round(value)}`;
}

export function LocalFareEstimates({
  origin: initialOrigin = 'NIT Kurukshetra',
  destination: initialDestination = 'Kurukshetra Railway Station',
  initialDistanceKm = null,
  initialTimeMode = 'normal',
  allowLocationInputs = true,
}: Props) {
  const [originInput, setOriginInput] = useState(initialOrigin);
  const [destInput, setDestInput] = useState(initialDestination);
  const [selectedId, setSelectedId] = useState('auto');
  const [time, setTime] = useState<'normal' | 'peak' | 'night'>(initialTimeMode);
  const [quotedFare, setQuotedFare] = useState('');

  const [distanceKm, setDistanceKm] = useState<number | null>(initialDistanceKm);
  const [distanceSource, setDistanceSource] = useState<string>('LOCAL_RULEBOOK');
  const [withinLocalScope, setWithinLocalScope] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [rowsOverride, setRowsOverride] = useState<ComputedFareRow[] | null>(null);

  useEffect(() => {
    setOriginInput(initialOrigin);
    setDestInput(initialDestination);
    setDistanceKm(initialDistanceKm);
    setRowsOverride(null);
  }, [initialOrigin, initialDestination, initialDistanceKm]);

  const rows: ComputedFareRow[] = useMemo(() => {
    if (rowsOverride && distanceKm != null) {
      return computeFareRows(distanceKm, time, withinLocalScope);
    }
    return computeFareRows(distanceKm, time, withinLocalScope);
  }, [rowsOverride, distanceKm, time, withinLocalScope]);

  async function calculateFares(event?: FormEvent) {
    if (event) event.preventDefault();
    setError('');
    if (!originInput.trim() || !destInput.trim()) {
      setError('Enter both starting location and destination.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/fares/estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin: originInput.trim(),
          destination: destInput.trim(),
          timing: time,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Could not calculate fare estimate for those locations.');
        return;
      }
      setDistanceKm(data.distanceKm);
      setDistanceSource(data.distanceSource);
      setWithinLocalScope(Boolean(data.withinLocalScope));
      setRowsOverride(data.rows);
    } catch {
      setError('Unable to reach the fare estimation service right now.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialDistanceKm == null && initialOrigin && initialDestination) {
      calculateFares();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = rows.find((x) => x.id === selectedId) || rows[0];
  const quote = Number(quotedFare);
  const comparison = useMemo(() => {
    if (!Number.isFinite(quote) || quote <= 0 || !selected?.routeFare) return null;
    const baseline = selected.routeFare;
    const ratio = quote / baseline;
    if (ratio <= 1.15)
      return {
        tone: 'good',
        label: 'Within expected range',
        detail: `The quoted fare (₹${quote}) is close to the current GoAssure estimate (approx. ₹${baseline}).`,
      };
    if (ratio <= 1.5)
      return {
        tone: 'warn',
        label: 'Slightly above expected range',
        detail: 'Ask what extra charges (waiting, luggage, night surcharge) are included before accepting.',
      };
    return {
      tone: 'danger',
      label: 'Significantly above expected range',
      detail: 'This quote is substantially higher than the local estimate. Consider another operator or confirm meter/rate card.',
    };
  }, [quote, selected]);

  const overallBadge: 'ESTIMATED' | 'DEMO' | 'UNAVAILABLE' =
    distanceKm == null ? 'DEMO' : withinLocalScope ? 'ESTIMATED' : 'DEMO';

  return (
    <section className="fareSection" id="local-fares">
      <div className="fareHeader">
        <div>
          <div className="sectionKicker">LOCAL FARE ESTIMATES</div>
          <h2>Know the expected local price before you travel.</h2>
          <p>
            Compare Auto-rickshaw, E-rickshaw, Taxi/Cab, and Local Bus estimates, and check any quoted price for possible
            overcharging. Calculated values are labeled <b>ESTIMATED</b> or <b>DEMO</b> — never <b>LIVE</b>.
          </p>
        </div>
        <div className="fareStatus">
          <span className="demo">{overallBadge}</span>
          <b>{withinLocalScope ? kurukshetraFareProfile.location : 'Outside 10 km local zone (rule-based demo)'}</b>
          <small>
            {kurukshetraFareProfile.source} · {kurukshetraFareProfile.lastUpdated}
          </small>
        </div>
      </div>

      {allowLocationInputs && (
        <form
          onSubmit={calculateFares}
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr auto',
            gap: 10,
            marginTop: 14,
            background: '#fff',
            padding: 13,
            borderRadius: 15,
            border: '1px solid var(--line)',
            alignItems: 'end',
          }}
          className="fareRouteForm"
        >
          <div className="field">
            <label htmlFor="fare-origin">FROM</label>
            <input
              id="fare-origin"
              list="fare-places"
              value={originInput}
              onChange={(e) => setOriginInput(e.target.value)}
              placeholder="Starting location"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="fare-destination">TO</label>
            <input
              id="fare-destination"
              list="fare-places"
              value={destInput}
              onChange={(e) => setDestInput(e.target.value)}
              placeholder="Destination"
              required
            />
          </div>
          <datalist id="fare-places">
            {KNOWN_LOCATIONS.map((loc) => (
              <option value={loc.name} key={loc.name} />
            ))}
          </datalist>
          <button type="submit" className="button" disabled={loading} style={{ height: 45 }}>
            <Search size={15} /> {loading ? 'Calculating…' : 'Calculate Fares'}
          </button>
        </form>
      )}

      {error && (
        <div className="emergencyNotice" role="alert" style={{ marginTop: 12 }}>
          {error}
        </div>
      )}

      <div className="fareControls">
        <div>
          <span className="controlLabel">Selected route</span>
          <strong>
            {originInput || 'Origin'} → {destInput || 'Destination'}
          </strong>
          <small>
            {distanceKm != null
              ? `Approx. ${distanceKm.toFixed(1)} km (${distanceSource === 'HAVERSINE_ESTIMATED' ? 'estimated road distance' : 'routing distance'})`
              : 'Enter valid locations above to calculate distance-based estimates.'}
          </small>
        </div>
        <div className="fareTime">
          <span className="controlLabel">Fare timing</span>
          <div className="segmented">
            {(['normal', 'peak', 'night'] as const).map((value) => (
              <button
                type="button"
                key={value}
                className={time === value ? 'selected' : ''}
                onClick={() => setTime(value)}
              >
                <Clock3 size={13} />
                {value === 'normal' ? 'Normal' : value === 'peak' ? 'Peak hour' : 'Night'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="fareModeGrid">
        {rows.map((row) => (
          <button
            type="button"
            key={row.id}
            className={`fareMode ${selectedId === row.id ? 'active' : ''}`}
            onClick={() => setSelectedId(row.id)}
          >
            <span className="fareEmoji">{row.icon}</span>
            <span className="fareModeName">{row.name}</span>
            <strong>{row.displayRange}</strong>
            <small>
              <span style={{ fontWeight: 800 }}>{row.rowStatus}</span>
              {row.routeFare ? ` · Midpoint ${money(row.routeFare)}` : ''}
            </small>
          </button>
        ))}
      </div>

      <div className="fareDetailGrid">
        <div className="fareDetailCard">
          <div className="fareDetailTop">
            <div>
              <span className="sectionKicker">SELECTED MODE</span>
              <h3>
                {selected.icon} {selected.name}
              </h3>
            </div>
            <span className="demo">{selected.rowStatus}</span>
          </div>
          <div className="fareBig">
            <div>
              <small>Estimated range ({selected.rowStatus})</small>
              <strong>{selected.displayRange}</strong>
            </div>
            <div>
              <small>Estimated midpoint</small>
              <strong>{money(selected.routeFare)}</strong>
            </div>
          </div>
          <div className="fareFacts">
            <div>
              <span>Minimum fare</span>
              <b>{money(selected.minFare)}</b>
            </div>
            <div>
              <span>Approx. per km</span>
              <b>{selected.perKm ? `₹${selected.perKm}/km` : '—'}</b>
            </div>
            <div>
              <span>Waiting</span>
              <b>{selected.waitingPerHour ? `₹${selected.waitingPerHour}/hr` : 'Varies'}</b>
            </div>
          </div>
          <div className="fareExtras">
            <b>Possible additional charges & notes</b>
            {selected.extraNotes.map((note) => (
              <span key={note}>• {note}</span>
            ))}
          </div>
        </div>

        <div className="fareCheckCard">
          <div>
            <span className="sectionKicker">ANTI-OVERCHARGING CHECK</span>
            <h3>Is this quoted fare reasonable?</h3>
            <p>Enter what a driver or operator quoted you. GoAssure compares it against the estimated local range.</p>
          </div>
          <div className="quoteInput">
            <IndianRupee size={16} />
            <input
              type="number"
              min="0"
              placeholder="Enter quoted fare (₹)"
              value={quotedFare}
              onChange={(e) => setQuotedFare(e.target.value)}
            />
          </div>
          {comparison ? (
            <div className={`fareVerdict ${comparison.tone}`}>
              <div>{comparison.tone === 'good' ? '✓' : comparison.tone === 'warn' ? '⚠' : '!'}</div>
              <div>
                <strong>{comparison.label}</strong>
                <p>{comparison.detail}</p>
              </div>
            </div>
          ) : (
            <div className="fareHint">
              <Info size={16} />
              <span>
                {selected.available
                  ? `Enter any quoted price for ${selected.name} to compare with the ${selected.rowStatus} baseline.`
                  : `${selected.name} is not configured for this local area. Select Auto-rickshaw, E-rickshaw, Taxi, or Bus.`}
              </span>
            </div>
          )}
          <div className="scamTips">
            <b>
              <ShieldCheck size={15} /> Fare safety tips
            </b>
            <span>Confirm the total fare or meter usage before starting.</span>
            <span>Verify luggage, waiting, and night surcharges upfront.</span>
            <span>Never treat DEMO or ESTIMATED values as official government meters.</span>
          </div>
        </div>
      </div>

      <div className="fareMethod">
        <AlertTriangle size={15} />
        <div>
          <b>Data transparency ({overallBadge})</b>
          <span>{kurukshetraFareProfile.methodology}</span>
        </div>
        <a href="/methodology">
          Methodology <ArrowUpRight size={13} />
        </a>
      </div>
    </section>
  );
}

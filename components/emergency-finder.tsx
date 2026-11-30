'use client';

import { useEffect, useState } from 'react';
import {
  Cross,
  ExternalLink,
  Flame,
  LocateFixed,
  MapPin,
  Phone,
  Search,
  ShieldAlert,
  Siren,
  Stethoscope,
  Store,
} from 'lucide-react';

type Category = 'hospital' | 'police' | 'pharmacy' | 'ambulance' | 'fire_station';
type Facility = {
  id: string;
  name: string;
  category: Category;
  latitude: number;
  longitude: number;
  address: string | null;
  phone: string | null;
  distanceKm: number;
  source: string;
  sourceUrl: string;
  mapUrl: string;
};
type SearchLocation = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  distanceFromNitKm: number;
  withinLocalScope?: boolean;
};

const categories: Array<{ id: Category; label: string; icon: React.ReactNode }> = [
  { id: 'hospital', label: 'Hospitals', icon: <Stethoscope size={19} /> },
  { id: 'police', label: 'Police stations', icon: <Siren size={19} /> },
  { id: 'pharmacy', label: 'Pharmacies', icon: <Store size={19} /> },
  { id: 'ambulance', label: 'Ambulance / medical', icon: <Cross size={19} /> },
  { id: 'fire_station', label: 'Fire stations', icon: <Flame size={19} /> },
];

const INDIA_EMERGENCY_NUMBERS = [
  { label: 'National Emergency (All-in-One)', number: '112' },
  { label: 'Police', number: '100' },
  { label: 'Ambulance / Medical', number: '108' },
  { label: 'Fire Brigade', number: '101' },
  { label: 'Women Helpline', number: '1091' },
  { label: 'Railway Helpline', number: '139' },
];

function categoryLabel(category: Category) {
  return categories.find((item) => item.id === category)?.label || category;
}

function formatDistance(value: number) {
  return value < 1 ? `${Math.round(value * 1000)} m` : `${value.toFixed(1)} km`;
}

export function EmergencyFinder() {
  const [status, setStatus] = useState<'idle' | 'locating' | 'loading' | 'ready' | 'error'>('idle');
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category>('police');
  const [message, setMessage] = useState('');
  const [locationLabel, setLocationLabel] = useState('Your location');
  const [withinLocalScope, setWithinLocalScope] = useState(true);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState<SearchLocation[]>([]);
  const [searching, setSearching] = useState(false);

  const loadNearby = async (lat: number, lng: number, label = 'Your location') => {
    setStatus('loading');
    setMessage('');
    try {
      const response = await fetch(
        `/api/emergency?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&radiusKm=10`,
        { cache: 'no-store' }
      );
      const data = await response.json();
      if (!response.ok || !data.ok) {
        setFacilities([]);
        setStatus('error');
        setMessage(data.message || 'Verified nearby emergency-service data is unavailable.');
        return;
      }
      setFacilities(data.facilities || []);
      setLocationLabel(label);
      setWithinLocalScope(Boolean(data.withinLocalScope));
      setStatus('ready');
    } catch {
      setFacilities([]);
      setStatus('error');
      setMessage('Verified nearby emergency-service data is temporarily unavailable.');
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const latParam = Number(params.get('lat'));
    const lngParam = Number(params.get('lng'));
    const labelParam = params.get('label')?.trim();

    if (params.has('lat') && params.has('lng') && Number.isFinite(latParam) && Number.isFinite(lngParam)) {
      loadNearby(latParam, lngParam, labelParam || 'Selected destination');
      return;
    }

    if (!navigator.geolocation) {
      setStatus('error');
      setMessage('This browser does not provide location access. Search for a city or landmark below.');
      return;
    }

    setStatus('locating');
    setMessage('Requesting your current location so nearby police stations and hospitals within 10 km can be shown…');

    navigator.geolocation.getCurrentPosition(
      (position) => loadNearby(position.coords.latitude, position.coords.longitude, 'Your current location'),
      (error) => {
        setStatus('error');
        setMessage(
          error.code === error.PERMISSION_DENIED
            ? 'Location permission was denied. GoAssure will not guess or hardcode your position. Search any location manually below.'
            : 'Your device location could not be determined. Search any location manually below.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setStatus('error');
      setMessage('This browser does not provide location access. Search for a location manually below.');
      return;
    }
    setStatus('locating');
    setMessage('Requesting your location permission…');
    navigator.geolocation.getCurrentPosition(
      (position) => loadNearby(position.coords.latitude, position.coords.longitude, 'Your current location'),
      (error) => {
        setStatus('error');
        setMessage(
          error.code === error.PERMISSION_DENIED
            ? 'Location access was denied. GoAssure will not guess your position. Search for any city or landmark manually below.'
            : 'Your location could not be determined. Search for a location manually below.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const searchLocation = async () => {
    if (search.trim().length < 2) return;
    setSearching(true);
    setMessage('');
    try {
      const response = await fetch(`/api/emergency/search?q=${encodeURIComponent(search.trim())}`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.message || 'Search failed');
      setSearchResults(data.locations || []);
      if (!(data.locations || []).length) {
        setMessage('No matching location was found. Try adding a city or state name.');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Location search is unavailable.');
    } finally {
      setSearching(false);
    }
  };

  const visible = facilities.filter((item) => item.category === selectedCategory);

  return (
    <div className="emergencyFinder">
      <section className="emergencyCallCard" aria-labelledby="emergency-title">
        <div className="emergencyCallIcon" aria-hidden="true">
          <ShieldAlert size={28} />
        </div>
        <div>
          <p className="eyebrow emergencyEyebrow">Emergency assistance</p>
          <h1 id="emergency-title">Need urgent help?</h1>
          <p>
            In an actual emergency in India, contact the official <b>112</b> emergency service immediately. GoAssure is an
            informational directory and does not dispatch responders.
          </p>
        </div>
        <a className="call112" href="tel:112" aria-label="Call 112 using your phone">
          <Phone size={25} aria-hidden="true" />
          CALL 112
        </a>
        <p className="callHint">
          Tapping CALL 112 opens your device dialer. GoAssure does not place or verify emergency calls.
        </p>
        <a className="officialLink" href="https://112.gov.in/" target="_blank" rel="noreferrer">
          Official India 112 portal <ExternalLink size={14} />
        </a>
      </section>

      {/* Official Indian Emergency Numbers (FR-39) */}
      <section className="card" aria-label="Important official emergency contact numbers">
        <h2 style={{ margin: '0 0 6px', fontSize: 19 }}>Important official emergency numbers (India)</h2>
        <p className="small muted" style={{ margin: '0 0 12px' }}>
          Official Government of India helplines. Dial the appropriate service directly in an emergency.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 10 }}>
          {INDIA_EMERGENCY_NUMBERS.map((item) => (
            <a
              key={item.number}
              href={`tel:${item.number}`}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 12px',
                border: '1px solid var(--line)',
                borderRadius: 12,
                background: '#fafcfb',
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)' }}>{item.label}</span>
              <b style={{ fontSize: 16, color: '#a93440' }}>{item.number}</b>
            </a>
          ))}
        </div>
      </section>

      <section className="locationPanel" aria-labelledby="nearby-help-title">
        <div className="sectionHeadingRow">
          <div>
            <h2 id="nearby-help-title">Nearby police stations, hospitals & emergency facilities</h2>
            <p className="muted">
              Searches within a 10 km radius around your current location or any manually entered place using OpenStreetMap
              Overpass data.
            </p>
          </div>
          <button
            className="button"
            type="button"
            onClick={useCurrentLocation}
            disabled={status === 'locating' || status === 'loading'}
          >
            <LocateFixed size={18} /> {status === 'locating' ? 'Locating…' : 'Use my location'}
          </button>
        </div>

        <div className="locationSearch" role="search">
          <label htmlFor="emergency-location-search">Search any location (NIT Kurukshetra area or elsewhere)</label>
          <div className="searchRow">
            <input
              id="emergency-location-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') searchLocation();
              }}
              placeholder="e.g. Kurukshetra Railway Station, Brahma Sarovar, Karnal, Chandigarh"
            />
            <button
              className="button secondary"
              type="button"
              onClick={searchLocation}
              disabled={searching || search.trim().length < 2}
            >
              <Search size={17} /> {searching ? 'Searching…' : 'Search'}
            </button>
          </div>
          {searchResults.length > 0 && (
            <div className="searchResults" aria-label="Location search results">
              {searchResults.map((result) => (
                <button
                  type="button"
                  key={result.id}
                  className="searchResult"
                  onClick={() => {
                    setSearchResults([]);
                    loadNearby(result.lat, result.lng, result.name);
                  }}
                >
                  <MapPin size={17} />
                  <span>{result.name}</span>
                  <small>
                    {result.withinLocalScope
                      ? `${result.distanceFromNitKm.toFixed(1)} km from NIT KKR (local scope)`
                      : `${result.distanceFromNitKm.toFixed(1)} km from NIT KKR`}
                  </small>
                </button>
              ))}
            </div>
          )}
        </div>

        {message && (
          <div className="emergencyNotice" role="alert">
            {message}
          </div>
        )}

        {status === 'idle' && (
          <div className="locationEmpty">
            <LocateFixed size={30} />
            <h3>Ready to search nearby services</h3>
            <p>Allow location access or search for a destination above to find nearby police stations and hospitals.</p>
          </div>
        )}
        {status === 'loading' && (
          <div className="locationEmpty">
            <div className="spinner" aria-hidden="true" />
            <h3>Finding nearby emergency facilities (10 km radius)…</h3>
            <p>Querying OpenStreetMap Overpass API.</p>
          </div>
        )}
        {status === 'error' && !facilities.length && (
          <div className="locationEmpty">
            <ShieldAlert size={30} />
            <h3>Nearby results are unavailable</h3>
            <p>GoAssure never invents a hospital, police station, address, or phone number. Use official number 112 in an emergency.</p>
          </div>
        )}

        {status === 'ready' && (
          <>
            <div className="selectedLocation">
              <MapPin size={17} />
              <span>
                10 km search around <strong>{locationLabel}</strong>
              </span>
              <span className="sourceBadge">
                {withinLocalScope ? 'NIT KKR 10 km local scope · OpenStreetMap' : 'Outside NIT KKR zone · OpenStreetMap'}
              </span>
            </div>
            <div className="emergencyCategories" role="tablist" aria-label="Emergency help categories">
              {categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className={`emergencyCategory ${selectedCategory === category.id ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(category.id)}
                  role="tab"
                  aria-selected={selectedCategory === category.id}
                >
                  {category.icon}
                  <span>
                    {category.label} ({facilities.filter((f) => f.category === category.id).length})
                  </span>
                </button>
              ))}
            </div>
            {visible.length === 0 ? (
              <div className="categoryEmpty">
                <h3>No mapped {categoryLabel(selectedCategory).toLowerCase()} returned within 10 km</h3>
                <p>
                  This means no matching records were returned by OpenStreetMap for this query. It does <strong>not</strong>{' '}
                  mean none exist nearby. Call 112 in an emergency.
                </p>
              </div>
            ) : (
              <div className="facilityList">
                {visible.map((facility) => (
                  <article className="facilityCard" key={facility.id}>
                    <div className="facilityTop">
                      <div>
                        <span className="facilityType">{categoryLabel(facility.category)}</span>
                        <h3>{facility.name}</h3>
                      </div>
                      <strong className="distance">{formatDistance(facility.distanceKm)}</strong>
                    </div>
                    <p className="facilityAddress">{facility.address || 'Full street address not provided by OpenStreetMap.'}</p>
                    <div className="facilityActions">
                      <a className="button secondary" href={facility.mapUrl} target="_blank" rel="noreferrer">
                        <MapPin size={17} /> View on Map (external)
                      </a>
                      {facility.phone ? (
                        <a className="button ghost" href={`tel:${facility.phone.replace(/[^+\d]/g, '')}`}>
                          <Phone size={17} /> {facility.phone}
                        </a>
                      ) : (
                        <span className="phoneUnavailable">Phone number not listed in source</span>
                      )}
                    </div>
                    <p className="sourceLine">
                      Source:{' '}
                      <a href={facility.sourceUrl} target="_blank" rel="noreferrer">
                        {facility.source}
                      </a>
                    </p>
                  </article>
                ))}
              </div>
            )}
            <p className="dataNote">
              Location data is provided by OpenStreetMap contributors and may be incomplete or out of date. Always verify
              critical details and call 112 in an emergency.
            </p>
          </>
        )}
      </section>
    </div>
  );
}

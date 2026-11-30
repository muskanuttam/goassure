'use client';

import { useEffect, useState } from 'react';
import { Cross, MapPin, Phone, Search, ShieldAlert, Siren, Stethoscope, Store, Flame, LocateFixed, ExternalLink } from 'lucide-react';

type Category = 'hospital' | 'police' | 'pharmacy' | 'ambulance' | 'fire_station';
type Facility = {
  id: string; name: string; category: Category; latitude: number; longitude: number;
  address: string | null; phone: string | null; distanceKm: number; source: string; sourceUrl: string; mapUrl: string;
};
type SearchLocation = { id: string; name: string; lat: number; lng: number; distanceFromNitKm: number };

const categories: Array<{ id: Category; label: string; icon: React.ReactNode }> = [
  { id: 'hospital', label: 'Hospitals', icon: <Stethoscope size={19} /> },
  { id: 'police', label: 'Police stations', icon: <Siren size={19} /> },
  { id: 'pharmacy', label: 'Pharmacies', icon: <Store size={19} /> },
  { id: 'ambulance', label: 'Ambulance / medical', icon: <Cross size={19} /> },
  { id: 'fire_station', label: 'Fire stations', icon: <Flame size={19} /> },
];

function categoryLabel(category: Category) {
  return categories.find(item => item.id === category)?.label || category;
}

function formatDistance(value: number) {
  return value < 1 ? `${Math.round(value * 1000)} m` : `${value.toFixed(1)} km`;
}

export function EmergencyFinder() {
  const [status, setStatus] = useState<'idle' | 'locating' | 'loading' | 'ready' | 'error'>('idle');
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category>('hospital');
  const [message, setMessage] = useState('');
  const [locationLabel, setLocationLabel] = useState('Your location');
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState<SearchLocation[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!navigator.geolocation) {
      setStatus('error');
      setMessage('This browser does not provide location access. SafeTrip cannot automatically load nearby emergency services.');
      return;
    }

    setStatus('locating');
    setMessage('Getting your current location so nearby emergency services can be shown automatically…');

    navigator.geolocation.getCurrentPosition(
      position => loadNearby(position.coords.latitude, position.coords.longitude),
      error => {
        setStatus('error');
        setMessage(error.code === error.PERMISSION_DENIED
          ? 'Location access was denied. SafeTrip cannot determine your nearby services without your location. You can still use the search helper below.'
          : 'Your location could not be determined. SafeTrip cannot show location-based emergency services until your location is available.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
    // The location request intentionally runs once when the Emergency page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadNearby = async (lat: number, lng: number, label = 'Your location') => {
    setStatus('loading');
    setMessage('');
    try {
      const response = await fetch(`/api/emergency?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        setFacilities([]);
        setStatus('error');
        setMessage(data.message || 'Verified nearby emergency-service data is unavailable.');
        return;
      }
      setFacilities(data.facilities || []);
      setLocationLabel(label);
      setStatus('ready');
    } catch {
      setFacilities([]);
      setStatus('error');
      setMessage('Verified nearby emergency-service data is temporarily unavailable.');
    }
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setStatus('error');
      setMessage('This browser does not provide location access. Search for a place in the supported NIT Kurukshetra area instead.');
      return;
    }
    setStatus('locating');
    setMessage('Requesting your location permission…');
    navigator.geolocation.getCurrentPosition(
      position => loadNearby(position.coords.latitude, position.coords.longitude),
      error => {
        setStatus('error');
        setMessage(error.code === error.PERMISSION_DENIED
          ? 'Location access was denied. SafeTrip cannot determine your location or invent it. Search for a location in the supported NIT Kurukshetra area instead.'
          : 'Your location could not be determined. Search for a location in the supported NIT Kurukshetra area instead.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const searchLocation = async () => {
    if (search.trim().length < 3) return;
    setSearching(true);
    setMessage('');
    try {
      const response = await fetch(`/api/emergency/search?q=${encodeURIComponent(search.trim())}`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.message || 'Search failed');
      setSearchResults(data.locations || []);
      if (!(data.locations || []).length) setMessage('No matching location was found in the supported NIT Kurukshetra area.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Location search is unavailable.');
    } finally {
      setSearching(false);
    }
  };

  const visible = facilities.filter(item => item.category === selectedCategory);

  return (
    <div className="emergencyFinder">
      <section className="emergencyCallCard" aria-labelledby="emergency-title">
        <div className="emergencyCallIcon" aria-hidden="true"><ShieldAlert size={28} /></div>
        <div>
          <p className="eyebrow emergencyEyebrow">Emergency assistance</p>
          <h1 id="emergency-title">Need urgent help?</h1>
          <p>For an emergency in India, use the official 112 service. SafeTrip does not make or place the call itself.</p>
        </div>
        <a className="call112" href="tel:112" aria-label="Call 112 using your phone">
          <Phone size={25} aria-hidden="true" />
          CALL 112
        </a>
        <p className="callHint">Tapping this button opens your device's phone-calling function. It does not confirm that a call was made.</p>
        <a className="officialLink" href="https://112.gov.in/" target="_blank" rel="noreferrer">Official India 112 information <ExternalLink size={14} /></a>
      </section>

      <section className="locationPanel" aria-labelledby="nearby-help-title">
        <div className="sectionHeadingRow">
          <div>
            <h2 id="nearby-help-title">Nearby emergency help</h2>
            <p className="muted">SafeTrip automatically uses your device location to show nearby hospitals, police stations, pharmacies, ambulance services and fire stations. Only verified results returned by the configured data source are shown.</p>
          </div>
          <button className="button" type="button" onClick={useCurrentLocation} disabled={status === 'locating' || status === 'loading'}>
            <LocateFixed size={18} /> {status === 'locating' ? 'Locating…' : 'Use my location'}
          </button>
        </div>

        <div className="locationSearch" role="search">
          <label htmlFor="emergency-location-search">Optional: search another location in the NIT Kurukshetra area</label>
          <div className="searchRow">
            <input id="emergency-location-search" value={search} onChange={event => setSearch(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') searchLocation(); }} placeholder="e.g. Kurukshetra Railway Station" />
            <button className="button secondary" type="button" onClick={searchLocation} disabled={searching || search.trim().length < 3}><Search size={17} /> {searching ? 'Searching…' : 'Search'}</button>
          </div>
          {searchResults.length > 0 && <div className="searchResults" aria-label="Location search results">
            {searchResults.map(result => (
              <button type="button" key={result.id} className="searchResult" onClick={() => { setSearchResults([]); loadNearby(result.lat, result.lng, result.name); }}>
                <MapPin size={17} /><span>{result.name}</span><small>{result.distanceFromNitKm.toFixed(1)} km from NIT</small>
              </button>
            ))}
          </div>}
        </div>

        {message && <div className="emergencyNotice" role="alert">{message}</div>}

        {status === 'idle' && <div className="locationEmpty"><LocateFixed size={30} /><h3>Getting your nearby services ready…</h3><p>SafeTrip will use your device location automatically when location access is available.</p></div>}
        {status === 'loading' && <div className="locationEmpty"><div className="spinner" aria-hidden="true" /><h3>Finding verified nearby services…</h3><p>SafeTrip is querying the configured emergency-service data source.</p></div>}
        {status === 'error' && !facilities.length && <div className="locationEmpty"><ShieldAlert size={30} /><h3>Nearby results are unavailable</h3><p>SafeTrip will not invent a hospital, police station, pharmacy, address, phone number or map coordinate.</p></div>}

        {status === 'ready' && <>
          <div className="selectedLocation"><MapPin size={17} /><span>Results around <strong>{locationLabel}</strong></span><span className="sourceBadge">OpenStreetMap data</span></div>
          <div className="emergencyCategories" role="tablist" aria-label="Emergency help categories">
            {categories.map(category => <button key={category.id} type="button" className={`emergencyCategory ${selectedCategory === category.id ? 'active' : ''}`} onClick={() => setSelectedCategory(category.id)} role="tab" aria-selected={selectedCategory === category.id}>{category.icon}<span>{category.label}</span></button>)}
          </div>
          {visible.length === 0 ? <div className="categoryEmpty"><h3>No verified nearby {categoryLabel(selectedCategory).toLowerCase()} were found</h3><p>This means no matching locations were returned by the available data source. It does <strong>not</strong> mean there are none.</p></div> : <div className="facilityList">
            {visible.map(facility => <article className="facilityCard" key={facility.id}>
              <div className="facilityTop"><div><span className="facilityType">{categoryLabel(facility.category)}</span><h3>{facility.name}</h3></div><strong className="distance">{formatDistance(facility.distanceKm)}</strong></div>
              <p className="facilityAddress">{facility.address || 'Full address not provided by the data source.'}</p>
              <div className="facilityActions">
                <a className="button secondary" href={facility.mapUrl} target="_blank" rel="noreferrer"><MapPin size={17} /> View on Map</a>
                {facility.phone ? <a className="button ghost" href={`tel:${facility.phone.replace(/[^+\d]/g, '')}`}><Phone size={17} /> Call</a> : <span className="phoneUnavailable">Verified phone number unavailable</span>}
              </div>
              <p className="sourceLine">Source: <a href={facility.sourceUrl} target="_blank" rel="noreferrer">{facility.source}</a></p>
            </article>)}
          </div>}
          <p className="dataNote">Location data is provided by OpenStreetMap contributors and may be incomplete or out of date. Always verify critical information during an emergency.</p>
        </>}
      </section>
    </div>
  );
}

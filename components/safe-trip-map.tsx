'use client';

import { useMemo, useRef, useState } from 'react';
import { Compass, ExternalLink, Layers, LocateFixed, MapPin, Minus, Plus, Route, ShieldCheck } from 'lucide-react';
import type { RoutePoint } from '@/lib/routing-client';
import styles from './plan-safe-trip.module.css';

type MapMarker = {
  id: string;
  label: string;
  lat: number;
  lng: number;
  kind: 'origin' | 'destination' | 'poi';
  detail?: string;
};

type Props = {
  origin: string;
  destination: string;
  originCoords?: { lat: number; lng: number };
  destinationCoords?: { lat: number; lng: number };
  routeGeometry?: RoutePoint[];
  distanceKm?: number | null;
  drivingMinutes?: number | null;
  routeSource?: string;
  extraMarkers?: MapMarker[];
};

const TILE_SIZE = 256;

function lngToTileX(lng: number, zoom: number) {
  return ((lng + 180) / 360) * Math.pow(2, zoom);
}

function latToTileY(lat: number, zoom: number) {
  const rad = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * Math.pow(2, zoom);
}

function computeInitialZoom(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const latDiff = Math.abs(a.lat - b.lat);
  const lngDiff = Math.abs(a.lng - b.lng);
  const maxDiff = Math.max(latDiff, lngDiff);
  if (maxDiff < 0.015) return 14;
  if (maxDiff < 0.04) return 13;
  if (maxDiff < 0.1) return 12;
  if (maxDiff < 0.25) return 11;
  if (maxDiff < 0.6) return 9;
  if (maxDiff < 1.5) return 8;
  return 7;
}

export function SafeTripMap({
  origin,
  destination,
  originCoords = { lat: 29.94906, lng: 76.817254 },
  destinationCoords = { lat: 29.9692, lng: 76.8787 },
  routeGeometry,
  distanceKm,
  drivingMinutes,
  routeSource = 'HAVERSINE_ESTIMATED',
  extraMarkers = [],
}: Props) {
  const initialCenter = useMemo(
    () => ({
      lat: (originCoords.lat + destinationCoords.lat) / 2,
      lng: (originCoords.lng + destinationCoords.lng) / 2,
    }),
    [originCoords.lat, originCoords.lng, destinationCoords.lat, destinationCoords.lng]
  );
  const initialZoom = useMemo(
    () => computeInitialZoom(originCoords, destinationCoords),
    [originCoords, destinationCoords]
  );

  const [zoom, setZoom] = useState(initialZoom);
  const [center, setCenter] = useState(initialCenter);
  const [schematicMode, setSchematicMode] = useState(false);
  const [tileErrors, setTileErrors] = useState(0);
  const [selectedMarker, setSelectedMarker] = useState<MapMarker | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; startCenter: { lat: number; lng: number } } | null>(null);

  const width = 760;
  const height = 360;

  const project = (lat: number, lng: number) => {
    const cx = lngToTileX(center.lng, zoom) * TILE_SIZE;
    const cy = latToTileY(center.lat, zoom) * TILE_SIZE;
    const px = lngToTileX(lng, zoom) * TILE_SIZE;
    const py = latToTileY(lat, zoom) * TILE_SIZE;
    return {
      x: width / 2 + (px - cx),
      y: height / 2 + (py - cy),
    };
  };

  const tiles = useMemo(() => {
    if (schematicMode) return [];
    const centerTileX = lngToTileX(center.lng, zoom);
    const centerTileY = latToTileY(center.lat, zoom);
    const maxTile = Math.pow(2, zoom);
    const halfCols = Math.ceil(width / TILE_SIZE / 2) + 1;
    const halfRows = Math.ceil(height / TILE_SIZE / 2) + 1;
    const baseTileX = Math.floor(centerTileX);
    const baseTileY = Math.floor(centerTileY);
    const offsetX = width / 2 - (centerTileX - baseTileX) * TILE_SIZE;
    const offsetY = height / 2 - (centerTileY - baseTileY) * TILE_SIZE;

    const list: Array<{ key: string; url: string; left: number; top: number }> = [];
    for (let dx = -halfCols; dx <= halfCols; dx++) {
      for (let dy = -halfRows; dy <= halfRows; dy++) {
        const tx = (((baseTileX + dx) % maxTile) + maxTile) % maxTile;
        const ty = baseTileY + dy;
        if (ty < 0 || ty >= maxTile) continue;
        list.push({
          key: `${zoom}-${tx}-${ty}`,
          url: `https://tile.openstreetmap.org/${zoom}/${tx}/${ty}.png`,
          left: offsetX + dx * TILE_SIZE,
          top: offsetY + dy * TILE_SIZE,
        });
      }
    }
    return list;
  }, [center.lat, center.lng, zoom, schematicMode]);

  const points: RoutePoint[] = useMemo(() => {
    if (routeGeometry && routeGeometry.length >= 2) return routeGeometry;
    return [
      [originCoords.lat, originCoords.lng],
      [destinationCoords.lat, destinationCoords.lng],
    ];
  }, [routeGeometry, originCoords.lat, originCoords.lng, destinationCoords.lat, destinationCoords.lng]);

  const pathD = useMemo(() => {
    return points
      .map(([lat, lng], idx) => {
        const { x, y } = project(lat, lng);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, center.lat, center.lng, zoom]);

  const originPixel = project(originCoords.lat, originCoords.lng);
  const destPixel = project(destinationCoords.lat, destinationCoords.lng);

  const markers: MapMarker[] = [
    {
      id: 'origin',
      label: origin,
      lat: originCoords.lat,
      lng: originCoords.lng,
      kind: 'origin',
      detail: `Starting point · ${originCoords.lat.toFixed(4)}, ${originCoords.lng.toFixed(4)}`,
    },
    {
      id: 'destination',
      label: destination,
      lat: destinationCoords.lat,
      lng: destinationCoords.lng,
      kind: 'destination',
      detail: `Destination · ${destinationCoords.lat.toFixed(4)}, ${destinationCoords.lng.toFixed(4)}`,
    },
    ...extraMarkers,
  ];

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    dragRef.current = { startX: e.clientX, startY: e.clientY, startCenter: { ...center } };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const scale = Math.pow(2, zoom) * TILE_SIZE;
    const lngPerPx = 360 / scale;
    const latRad = (dragRef.current.startCenter.lat * Math.PI) / 180;
    const latPerPx = (360 * Math.cos(latRad)) / scale;
    setCenter({
      lat: Math.max(-80, Math.min(80, dragRef.current.startCenter.lat + dy * latPerPx)),
      lng: dragRef.current.startCenter.lng - dx * lngPerPx,
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const osmDirectionsUrl = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${originCoords.lat}%2C${originCoords.lng}%3B${destinationCoords.lat}%2C${destinationCoords.lng}`;

  const sourceBadge =
    routeSource === 'MAPBOX_LIVE'
      ? 'LIVE · Mapbox Directions'
      : routeSource === 'OSRM_LIVE'
        ? 'LIVE · OSRM / OpenStreetMap'
        : 'ESTIMATED · Haversine fallback';

  return (
    <div
      className={styles.mapBox}
      aria-label={`Interactive route map from ${origin} to ${destination}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{ cursor: 'grab', touchAction: 'none', userSelect: 'none' }}
    >
      <div className={styles.mapGrid} />

      {!schematicMode && (
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
          {tiles.map((tile) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={tile.key}
              src={tile.url}
              alt=""
              width={TILE_SIZE}
              height={TILE_SIZE}
              onError={() => {
                setTileErrors((c) => {
                  if (c + 1 >= 4) setSchematicMode(true);
                  return c + 1;
                });
              }}
              style={{
                position: 'absolute',
                left: `calc(50% - ${width / 2 - tile.left}px)`,
                top: `calc(50% - ${height / 2 - tile.top}px)`,
                width: TILE_SIZE,
                height: TILE_SIZE,
                opacity: 0.92,
              }}
            />
          ))}
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        <path
          d={pathD}
          fill="none"
          stroke="#ffffff"
          strokeWidth={7}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.85}
        />
        <path
          d={pathD}
          fill="none"
          stroke="#176b5b"
          strokeWidth={4}
          strokeDasharray={routeSource === 'HAVERSINE_ESTIMATED' ? '8 6' : undefined}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {markers.map((marker) => {
        const pos =
          marker.id === 'origin'
            ? originPixel
            : marker.id === 'destination'
              ? destPixel
              : project(marker.lat, marker.lng);
        return (
          <button
            key={marker.id}
            type="button"
            onClick={() => setSelectedMarker(marker)}
            className={`${styles.mapPin} ${marker.kind === 'destination' ? styles.destinationPin : ''}`}
            style={{
              left: `calc(50% + ${pos.x - width / 2}px)`,
              top: `calc(50% + ${pos.y - height / 2}px)`,
              border: '2px solid #fff',
              cursor: 'pointer',
              zIndex: marker.kind === 'poi' ? 2 : 4,
              background: marker.kind === 'poi' ? '#a56a00' : undefined,
            }}
            title={marker.label}
          >
            <MapPin size={14} />
            <span>{marker.kind === 'origin' ? 'START' : marker.kind === 'destination' ? 'END' : marker.label}</span>
          </button>
        );
      })}

      {/* Map controls */}
      <div
        style={{
          position: 'absolute',
          left: 12,
          top: 12,
          display: 'flex',
          gap: 6,
          zIndex: 8,
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          className={styles.smallBtn}
          aria-label="Zoom in"
          onClick={() => setZoom((z) => Math.min(17, z + 1))}
          style={{ padding: '6px 9px', background: 'rgba(255,255,255,0.95)' }}
        >
          <Plus size={14} />
        </button>
        <button
          type="button"
          className={styles.smallBtn}
          aria-label="Zoom out"
          onClick={() => setZoom((z) => Math.max(5, z - 1))}
          style={{ padding: '6px 9px', background: 'rgba(255,255,255,0.95)' }}
        >
          <Minus size={14} />
        </button>
        <button
          type="button"
          className={styles.smallBtn}
          aria-label="Reset map view"
          onClick={() => {
            setCenter(initialCenter);
            setZoom(initialZoom);
          }}
          style={{ padding: '6px 9px', background: 'rgba(255,255,255,0.95)' }}
        >
          <LocateFixed size={14} /> Fit route
        </button>
        <button
          type="button"
          className={styles.smallBtn}
          onClick={() => {
            setTileErrors(0);
            setSchematicMode((v) => !v);
          }}
          style={{ padding: '6px 9px', background: 'rgba(255,255,255,0.95)' }}
        >
          <Layers size={14} /> {schematicMode ? 'Map tiles' : 'Grid view'}
        </button>
      </div>

      <div className={styles.mapNotice} style={{ zIndex: 8 }}>
        {schematicMode ? 'Schematic fallback view' : sourceBadge}
        {distanceKm != null ? ` · ~${distanceKm.toFixed(1)} km` : ''}
        {drivingMinutes != null ? ` · ~${drivingMinutes} min drive` : ''}
      </div>

      {selectedMarker && (
        <div
          className={styles.mapLabel}
          style={{
            left: 12,
            bottom: 54,
            maxWidth: 320,
            zIndex: 9,
            background: '#fff',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
            <b>{selectedMarker.label}</b>
            <button
              type="button"
              onClick={() => setSelectedMarker(null)}
              style={{ border: 0, background: 'transparent', cursor: 'pointer', fontWeight: 800, color: '#607083' }}
            >
              ×
            </button>
          </div>
          <small>{selectedMarker.detail}</small>
        </div>
      )}

      <div className={styles.mapLegend} style={{ zIndex: 8, alignItems: 'center' }}>
        <span>
          <Route size={13} /> Drag to pan · click pins for details
        </span>
        <span>
          <ShieldCheck size={13} /> {tileErrors >= 4 || schematicMode ? 'Offline grid mode' : '© OpenStreetMap contributors'}
        </span>
        <a
          href={osmDirectionsUrl}
          target="_blank"
          rel="noreferrer"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#176b5b', fontWeight: 800 }}
        >
          <Compass size={12} /> Open in OpenStreetMap <ExternalLink size={11} />
        </a>
      </div>
    </div>
  );
}

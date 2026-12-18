import React, { useEffect, useMemo } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  useMap,
} from '@vis.gl/react-google-maps';
import type { DiscoveredCompetitor } from '../types/business';
import type { GeoBounds, LocationScopeMode } from '../engine/locationBoundary';

interface GoogleCompetitorMapProps {
  apiKey: string;
  center: { lat: number; lng: number } | null;
  bounds?: GeoBounds | null;
  scopeMode?: LocationScopeMode;
  radiusMeters?: number;
  areaLabel?: string;
  competitors: DiscoveredCompetitor[];
  selectedId?: string | null;
  onSelectCompetitor?: (competitor: DiscoveredCompetitor) => void;
  heightClass?: string;
}

const BoundaryOverlay: React.FC<{
  center: { lat: number; lng: number };
  bounds?: GeoBounds | null;
  scopeMode: LocationScopeMode;
  radiusMeters: number;
}> = ({ center, bounds, scopeMode, radiusMeters }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || typeof google === 'undefined' || !google.maps) return;

    let overlay: google.maps.Rectangle | google.maps.Circle | null = null;

    if (scopeMode === 'bounds' && bounds) {
      overlay = new google.maps.Rectangle({
        map,
        bounds: {
          north: bounds.north,
          south: bounds.south,
          east: bounds.east,
          west: bounds.west,
        },
        strokeColor: '#172538',
        strokeOpacity: 0.72,
        strokeWeight: 1.5,
        fillColor: '#172538',
        fillOpacity: 0.05,
        clickable: false,
      });
      const b = overlay.getBounds();
      if (b) map.fitBounds(b, 28);
    } else {
      overlay = new google.maps.Circle({
        map,
        center,
        radius: Math.max(300, radiusMeters),
        strokeColor: '#172538',
        strokeOpacity: 0.72,
        strokeWeight: 1.5,
        fillColor: '#172538',
        fillOpacity: 0.05,
        clickable: false,
      });
      const b = overlay.getBounds();
      if (b) map.fitBounds(b, 28);
    }

    return () => {
      if (overlay) overlay.setMap(null);
    };
  }, [map, center.lat, center.lng, bounds?.north, bounds?.south, bounds?.east, bounds?.west, scopeMode, radiusMeters]);

  return null;
};

/**
 * Clean, light-theme boundary map displaying strictly in-area listings.
 * Uses Google Maps JS API via `@vis.gl/react-google-maps` with `AdvancedMarker`.
 * Never renders Google Places markers on non-Google map tiles.
 */
export const GoogleCompetitorMap: React.FC<GoogleCompetitorMapProps> = ({
  apiKey,
  center,
  bounds,
  scopeMode = 'bounds',
  radiusMeters = 2500,
  areaLabel = 'Searched area',
  competitors,
  selectedId,
  onSelectCompetitor,
  heightClass = 'h-[260px]',
}) => {
  const mappable = useMemo(
    () =>
      competitors.filter(
        (c) =>
          typeof c.lat === 'number' &&
          typeof c.lng === 'number' &&
          Number.isFinite(c.lat) &&
          Number.isFinite(c.lng)
      ),
    [competitors]
  );

  if (!center) {
    return (
      <div
        className={`${heightClass} w-full rounded-[6px] border border-[#E3E8E3] bg-[#F5F6F2] flex items-center justify-center px-4 text-center`}
      >
        <p className="text-[13px] text-[#566374]">
          Enter a neighbourhood, city, or PIN code to display the searched boundary.
        </p>
      </div>
    );
  }

  // Schematic coordinate-frame fallback when Google Maps JS key is not available (no third-party map tiles)
  if (!apiKey) {
    const padLat = bounds ? Math.max((bounds.north - bounds.south) * 0.15, 0.004) : 0.02;
    const padLng = bounds ? Math.max((bounds.east - bounds.west) * 0.15, 0.004) : 0.02;
    const minLat = bounds ? bounds.south - padLat : center.lat - padLat;
    const maxLat = bounds ? bounds.north + padLat : center.lat + padLat;
    const minLng = bounds ? bounds.west - padLng : center.lng - padLng;
    const maxLng = bounds ? bounds.east + padLng : center.lng + padLng;
    const spanLat = Math.max(0.0001, maxLat - minLat);
    const spanLng = Math.max(0.0001, maxLng - minLng);
    const toX = (lng: number) => 20 + ((lng - minLng) / spanLng) * 360;
    const toY = (lat: number) => 140 - ((lat - minLat) / spanLat) * 120;

    return (
      <div className={`${heightClass} w-full rounded-[6px] border border-[#E3E8E3] bg-[#F5F6F2] relative overflow-hidden`}>
        <svg viewBox="0 0 400 160" className="w-full h-full" role="img" aria-label={`Boundary plot for ${areaLabel}`}>
          {bounds && scopeMode === 'bounds' ? (
            <rect
              x={toX(bounds.west)}
              y={toY(bounds.north)}
              width={Math.max(8, toX(bounds.east) - toX(bounds.west))}
              height={Math.max(8, toY(bounds.south) - toY(bounds.north))}
              fill="#172538"
              fillOpacity={0.05}
              stroke="#172538"
              strokeWidth={1}
              strokeDasharray="4 3"
            />
          ) : (
            <circle
              cx={toX(center.lng)}
              cy={toY(center.lat)}
              r={44}
              fill="#172538"
              fillOpacity={0.05}
              stroke="#172538"
              strokeWidth={1}
              strokeDasharray="4 3"
            />
          )}
          <circle cx={toX(center.lng)} cy={toY(center.lat)} r={4} fill="#0C1420" />
          {mappable.map((c) => {
            const isSel = c.id === selectedId;
            return (
              <circle
                key={c.id}
                cx={toX(c.lng as number)}
                cy={toY(c.lat as number)}
                r={isSel ? 5.5 : 3.5}
                fill={isSel ? '#16B8A6' : c.competitorType === 'direct' ? '#172538' : '#566374'}
                stroke="#FFFFFF"
                strokeWidth={1}
              />
            );
          })}
        </svg>
        <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[11px] text-[#566374] pointer-events-none">
          <span>{areaLabel} · schematic boundary (map tiles unavailable)</span>
          <span className="tabular-nums">{mappable.length} plotted</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`${heightClass} w-full rounded-[6px] border border-[#E3E8E3] overflow-hidden bg-white`}>
      <APIProvider apiKey={apiKey} libraries={['marker']}>
        <GoogleMap
          defaultCenter={center}
          defaultZoom={13}
          mapId="DEMO_MAP_ID"
          colorScheme="LIGHT"
          disableDefaultUI={true}
          zoomControl={true}
          gestureHandling="cooperative"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          className="w-full h-full"
        >
          <BoundaryOverlay
            center={center}
            bounds={bounds}
            scopeMode={scopeMode}
            radiusMeters={radiusMeters}
          />

          {/* Resolved area centre marker */}
          <AdvancedMarker position={center} title={`${areaLabel} centre`}>
            <div
              className="w-3 h-3 rounded-full bg-[#0C1420] border-2 border-white shadow-sm"
              aria-label={`${areaLabel} centre`}
            />
          </AdvancedMarker>

          {/* In-area competitor markers */}
          {mappable.map((c) => {
            const isSel = c.id === selectedId;
            return (
              <AdvancedMarker
                key={c.id}
                position={{ lat: c.lat as number, lng: c.lng as number }}
                title={`${c.name}${c.publicRating !== null ? ` (${c.publicRating.toFixed(1)})` : ''}`}
                onClick={() => onSelectCompetitor?.(c)}
              >
                <div
                  className={`rounded-full border border-white transition-transform cursor-pointer ${
                    isSel
                      ? 'w-4 h-4 bg-[#16B8A6] scale-110 shadow'
                      : c.competitorType === 'direct'
                        ? 'w-2.5 h-2.5 bg-[#172538]'
                        : 'w-2.5 h-2.5 bg-[#566374]'
                  }`}
                />
              </AdvancedMarker>
            );
          })}
        </GoogleMap>
      </APIProvider>
    </div>
  );
};

import React, { useEffect, useMemo } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  useMap,
} from '@vis.gl/react-google-maps';
import { motion, useReducedMotion } from 'motion/react';
import type { DiscoveredCompetitor } from '../types/business';
import type { GeoBounds, LocationScopeMode } from '../engine/locationBoundary';
import { MOTION_EASE_ENTER } from './motion';

interface GoogleCompetitorMapProps {
  apiKey: string;
  center: { lat: number; lng: number } | null;
  bounds?: GeoBounds | null;
  scopeMode?: LocationScopeMode;
  radiusMeters?: number;
  areaLabel?: string;
  competitors: DiscoveredCompetitor[];
  outsideCompetitors?: DiscoveredCompetitor[];
  searchKey?: string;
  zeroResultMessage?: string;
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
        strokeColor: '#18243A',
        strokeOpacity: 0.78,
        strokeWeight: 1.5,
        fillColor: '#13B8A6',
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
        strokeColor: '#18243A',
        strokeOpacity: 0.78,
        strokeWeight: 1.5,
        fillColor: '#13B8A6',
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
 * Boundary draws first; in-area markers appear with 50ms stagger.
 * Outside-area places are muted, dashed, labelled "Outside", and never counted.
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
  outsideCompetitors = [],
  searchKey = 'init',
  zeroResultMessage,
  selectedId,
  onSelectCompetitor,
  heightClass = 'h-[260px]',
}) => {
  const reduced = useReducedMotion();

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

  const mappableOutside = useMemo(
    () =>
      outsideCompetitors.filter(
        (c) =>
          typeof c.lat === 'number' &&
          typeof c.lng === 'number' &&
          Number.isFinite(c.lat) &&
          Number.isFinite(c.lng)
      ),
    [outsideCompetitors]
  );

  const mapSummary = `Area map for ${areaLabel}: ${mappable.length} in-area ${
    mappable.length === 1 ? 'listing' : 'listings'
  } plotted${
    mappableOutside.length > 0
      ? `; ${mappableOutside.length} outside-area ${
          mappableOutside.length === 1 ? 'place' : 'places'
        } shown muted and excluded from counts`
      : ''
  }.`;

  if (!center) {
    return (
      <div
        className={`${heightClass} w-full rounded-[12px] border border-[#E2E6EC] bg-[#F5F6F8] flex items-center justify-center px-4 text-center`}
      >
        <p className="text-[13px] text-[#4E5A6B]">
          Enter a neighbourhood, city, or PIN code to display the searched boundary.
        </p>
      </div>
    );
  }

  // Schematic coordinate-frame fallback when Google Maps JS key is not available (no third-party map tiles)
  if (!apiKey) {
    const padLat = bounds ? Math.max((bounds.north - bounds.south) * 0.42, 0.006) : 0.025;
    const padLng = bounds ? Math.max((bounds.east - bounds.west) * 0.42, 0.006) : 0.025;
    const minLat = bounds ? bounds.south - padLat : center.lat - padLat;
    const maxLat = bounds ? bounds.north + padLat : center.lat + padLat;
    const minLng = bounds ? bounds.west - padLng : center.lng - padLng;
    const maxLng = bounds ? bounds.east + padLng : center.lng + padLng;
    const spanLat = Math.max(0.0001, maxLat - minLat);
    const spanLng = Math.max(0.0001, maxLng - minLng);
    const toX = (lng: number) => 24 + ((lng - minLng) / spanLng) * 352;
    const toY = (lat: number) => 136 - ((lat - minLat) / spanLat) * 116;

    const isRect = Boolean(bounds && scopeMode === 'bounds');
    const bx = bounds ? toX(bounds.west) : 120;
    const by = bounds ? toY(bounds.north) : 34;
    const bw = bounds ? Math.max(40, toX(bounds.east) - toX(bounds.west)) : 160;
    const bh = bounds ? Math.max(40, toY(bounds.south) - toY(bounds.north)) : 88;
    const rectPerim = 2 * (bw + bh);
    const cxCenter = toX(center.lng);
    const cyCenter = toY(center.lat);
    const circleR = 46;
    const circlePerim = 2 * Math.PI * circleR;

    // Place outside markers strictly in the outer margin strip along their bearing from center
    const outsidePoints = mappableOutside.slice(0, 6).map((c, idx) => {
      const rawX = toX(c.lng as number);
      const rawY = toY(c.lat as number);
      const angle = Math.atan2(rawY - cyCenter, rawX - cxCenter) + (idx % 2 === 0 ? 0 : 0.18);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      let ox: number;
      let oy: number;
      if (isRect) {
        const halfW = bw / 2 + 18;
        const halfH = bh / 2 + 16;
        const midX = bx + bw / 2;
        const midY = by + bh / 2;
        const scale = Math.min(
          Math.abs(cos) > 0.01 ? halfW / Math.abs(cos) : 999,
          Math.abs(sin) > 0.01 ? halfH / Math.abs(sin) : 999
        );
        ox = midX + cos * scale;
        oy = midY + sin * scale;
      } else {
        ox = cxCenter + cos * (circleR + 20);
        oy = cyCenter + sin * (circleR + 20);
      }
      ox = Math.max(22, Math.min(378, ox));
      oy = Math.max(18, Math.min(126, oy));
      return { c, ox, oy };
    });

    const isZero = mappable.length === 0;
    const emptyMsg = zeroResultMessage || `No listings found inside ${areaLabel}.`;

    return (
      <div
        className={`${heightClass} w-full rounded-[12px] border border-[#E2E6EC] bg-[#F5F6F8] relative overflow-hidden`}
      >
        <svg
          key={searchKey}
          viewBox="0 0 400 160"
          className="w-full h-full"
          role="img"
          aria-label={`Boundary plot for ${areaLabel}`}
        >
          <desc>{mapSummary}</desc>
          {/* Faint coordinate reference lines */}
          <g stroke="#E2E6EC" strokeWidth={0.75} aria-hidden="true">
            <line x1={0} x2={400} y1={52} y2={52} />
            <line x1={0} x2={400} y1={104} y2={104} />
            <line x1={133} x2={133} y1={0} y2={160} />
            <line x1={266} x2={266} y1={0} y2={160} />
          </g>

          {/* Resolved boundary draws FIRST via stroke-dashoffset */}
          {isRect ? (
            <>
              <motion.rect
                x={bx}
                y={by}
                width={bw}
                height={bh}
                rx={4}
                fill="#13B8A6"
                initial={reduced ? { opacity: 0.06 } : { opacity: 0 }}
                animate={{ opacity: isZero ? 0.03 : 0.07 }}
                transition={{ duration: 0.4, delay: 0.25, ease: MOTION_EASE_ENTER }}
              />
              <motion.rect
                x={bx}
                y={by}
                width={bw}
                height={bh}
                rx={4}
                fill="none"
                stroke="#18243A"
                strokeWidth={1.5}
                strokeDasharray={rectPerim}
                initial={reduced ? { strokeDashoffset: 0 } : { strokeDashoffset: rectPerim }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 0.65, ease: MOTION_EASE_ENTER }}
              />
            </>
          ) : (
            <>
              <motion.circle
                cx={cxCenter}
                cy={cyCenter}
                r={circleR}
                fill="#13B8A6"
                initial={reduced ? { opacity: 0.06 } : { opacity: 0 }}
                animate={{ opacity: isZero ? 0.03 : 0.07 }}
                transition={{ duration: 0.4, delay: 0.25, ease: MOTION_EASE_ENTER }}
              />
              <motion.circle
                cx={cxCenter}
                cy={cyCenter}
                r={circleR}
                fill="none"
                stroke="#18243A"
                strokeWidth={1.5}
                strokeDasharray={circlePerim}
                initial={reduced ? { strokeDashoffset: 0 } : { strokeDashoffset: circlePerim }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 0.65, ease: MOTION_EASE_ENTER }}
              />
            </>
          )}

          {/* Resolved area centre dot */}
          <circle cx={cxCenter} cy={cyCenter} r={3.5} fill="#10131B" />

          {/* Outside-area markers: muted, dashed, labelled "Outside", never counted */}
          {outsidePoints.map(({ c, ox, oy }) => (
            <g
              key={`out-${c.id}`}
              opacity={0.7}
              onClick={() => onSelectCompetitor?.(c)}
              className="cursor-pointer"
            >
              <title>{`${c.name} — Outside area (not counted)`}</title>
              <circle
                cx={ox}
                cy={oy}
                r={3.8}
                fill="#FFFFFF"
                fillOpacity={0.7}
                stroke="#647184"
                strokeWidth={1.2}
                strokeDasharray="2 2"
              />
              <text
                x={ox}
                y={oy - 6}
                textAnchor="middle"
                fontSize={7.5}
                fontWeight={500}
                fontFamily="var(--font-sans)"
                fill="#5D697A"
              >
                Outside
              </text>
            </g>
          ))}

          {/* In-area markers appear AFTER boundary with 50ms stagger */}
          {mappable.map((c, i) => {
            const isSel = c.id === selectedId;
            const mx = Math.max(24, Math.min(376, toX(c.lng as number)));
            const my = Math.max(18, Math.min(132, toY(c.lat as number)));
            return (
              <g key={c.id} transform={`translate(${mx}, ${my})`}>
                <motion.circle
                  cx={0}
                  cy={0}
                  r={isSel ? 5.5 : 4}
                  fill={isSel ? '#13B8A6' : c.competitorType === 'direct' ? '#10131B' : '#4E5A6B'}
                  stroke="#FFFFFF"
                  strokeWidth={1.25}
                  style={{ transformOrigin: '0 0' }}
                  initial={reduced ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.45 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{
                    duration: 0.22,
                    delay: reduced ? 0 : 0.55 + Math.min(i, 20) * 0.05,
                    ease: MOTION_EASE_ENTER,
                  }}
                  onClick={() => onSelectCompetitor?.(c)}
                  className="cursor-pointer"
                >
                  <title>{c.name}</title>
                </motion.circle>
              </g>
            );
          })}
        </svg>

        {/* Zero-result: single scan line sweep + plain message */}
        {isZero && (
          <>
            <div
              key={`scan-${searchKey}`}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-4 inset-x-0 scan-line-once"
            >
              <div className="h-full w-10 bg-gradient-to-r from-transparent via-[#13B8A6]/35 to-transparent border-r border-[#13B8A6]/70" />
            </div>
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 pb-4">
              <p className="rounded-[8px] bg-white/92 border border-[#E2E6EC] px-3.5 py-2 text-[12.5px] font-medium text-[#10131B] text-center max-w-xs">
                {emptyMsg}
              </p>
            </div>
          </>
        )}

        <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between gap-2 text-[11px] text-[#4E5A6B] pointer-events-none">
          <span className="truncate">{areaLabel} · schematic boundary (map tiles unavailable)</span>
          <span className="tabular-nums font-medium shrink-0">{mappable.length} in area</span>
        </div>
        <p data-chart-summary="area-map" className="sr-only">
          {mapSummary}
        </p>
      </div>
    );
  }

  const isZero = mappable.length === 0;
  const emptyMsg = zeroResultMessage || `No listings found inside ${areaLabel}.`;

  return (
    <div className={`${heightClass} w-full rounded-[12px] border border-[#E2E6EC] overflow-hidden bg-white relative`}>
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
              className="w-3 h-3 rounded-full bg-[#10131B] border-2 border-white shadow-sm"
              aria-label={`${areaLabel} centre`}
            />
          </AdvancedMarker>

          {/* Outside-area markers: muted, dashed, labelled, never counted */}
          {mappableOutside.map((c) => (
            <AdvancedMarker
              key={`out-${c.id}`}
              position={{ lat: c.lat as number, lng: c.lng as number }}
              title={`${c.name} (Outside area — not counted)`}
              onClick={() => onSelectCompetitor?.(c)}
            >
              <div className="flex flex-col items-center gap-0.5 opacity-65 cursor-pointer">
                <span className="px-1 py-0.2 rounded bg-white/85 border border-dashed border-[#647184] text-[9px] font-medium text-[#4E5A6B] leading-tight">
                  Outside
                </span>
                <div className="w-2.5 h-2.5 rounded-full border border-dashed border-[#647184] bg-white/75" />
              </div>
            </AdvancedMarker>
          ))}

          {/* In-area competitor markers with 50ms stagger */}
          {mappable.map((c, i) => {
            const isSel = c.id === selectedId;
            return (
              <AdvancedMarker
                key={`${searchKey}-${c.id}`}
                position={{ lat: c.lat as number, lng: c.lng as number }}
                title={`${c.name}${c.publicRating !== null ? ` (${c.publicRating.toFixed(1)})` : ''}`}
                onClick={() => onSelectCompetitor?.(c)}
              >
                <div
                  style={{
                    animationDelay: reduced ? '0ms' : `${300 + Math.min(i, 20) * 50}ms`,
                  }}
                  className={`rounded-full border border-white transition-transform cursor-pointer marker-pop-once ${
                    isSel
                      ? 'w-4 h-4 bg-[#13B8A6] scale-110 shadow'
                      : c.competitorType === 'direct'
                        ? 'w-2.5 h-2.5 bg-[#10131B]'
                        : 'w-2.5 h-2.5 bg-[#4E5A6B]'
                  }`}
                />
              </AdvancedMarker>
            );
          })}
        </GoogleMap>
      </APIProvider>

      {isZero && (
        <>
          <div
            key={`scan-${searchKey}`}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 inset-x-0 scan-line-once"
          >
            <div className="h-full w-12 bg-gradient-to-r from-transparent via-[#13B8A6]/35 to-transparent border-r border-[#13B8A6]/70" />
          </div>
          <div className="pointer-events-none absolute inset-x-3 top-3 flex justify-center">
            <p className="rounded-[8px] bg-white/95 border border-[#E2E6EC] px-3 py-1.5 text-[12px] font-medium text-[#10131B] text-center">
              {emptyMsg}
            </p>
          </div>
        </>
      )}

      <p data-chart-summary="area-map" className="sr-only">
        {mapSummary}
      </p>
    </div>
  );
};

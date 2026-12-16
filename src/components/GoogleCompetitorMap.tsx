import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMap,
} from '@vis.gl/react-google-maps';
import { ExternalLink, Globe, Layers, MapPin, Navigation, Star } from 'lucide-react';
import { DiscoveredCompetitor, GeographicActivityCell } from '../types/business';

interface GoogleCompetitorMapProps {
  center: { lat: number; lng: number };
  radiusMeters: number;
  areaLabel: string;
  businessName: string;
  competitors: DiscoveredCompetitor[];
  selectedCompetitorId: string | null;
  pickMode?: boolean;
  activityCells?: GeographicActivityCell[];
  surveyedCellIds?: string[];
  selectedCellId?: string | null;
  onSelectCell?: (cellId: string | null) => void;
  onSelectCompetitor: (id: string | null) => void;
  onMapClick?: (coords: { lat: number; lng: number }) => void;
}

const RadiusCircleOverlay: React.FC<{
  lat: number;
  lng: number;
  radiusMeters: number;
}> = ({ lat, lng, radiusMeters }) => {
  const map = useMap();
  const circleRef = useRef<google.maps.Circle | null>(null);

  useEffect(() => {
    if (!map) return;
    if (!circleRef.current) {
      circleRef.current = new google.maps.Circle({
        map,
        center: { lat, lng },
        radius: radiusMeters,
        strokeColor: '#13B8A6',
        strokeOpacity: 0.85,
        strokeWeight: 2,
        fillColor: '#13B8A6',
        fillOpacity: 0.08,
        clickable: false,
      });
    } else {
      circleRef.current.setCenter({ lat, lng });
      circleRef.current.setRadius(radiusMeters);
      circleRef.current.setMap(map);
    }

    return () => {
      circleRef.current?.setMap(null);
      circleRef.current = null;
    };
  }, [map, lat, lng, radiusMeters]);

  return null;
};

function getActivityCellStyle(
  band: GeographicActivityCell['potentialBand'],
  isSelected: boolean,
  isSurveyed: boolean
) {
  let fillColor = '#64748B';
  let strokeColor = '#94A3B8';
  let fillOpacity = 0.14;

  if (band === 'High') {
    fillColor = '#10B981';
    strokeColor = '#34D399';
    fillOpacity = 0.24;
  } else if (band === 'Medium') {
    fillColor = '#F59E0B';
    strokeColor = '#FBBF24';
    fillOpacity = 0.2;
  } else if (band === 'Low') {
    fillColor = '#38BDF8';
    strokeColor = '#7DD3FC';
    fillOpacity = 0.16;
  }

  if (isSurveyed) {
    strokeColor = '#FFFFFF';
    fillOpacity += 0.08;
  }

  return {
    fillColor,
    fillOpacity: isSelected ? Math.min(0.45, fillOpacity + 0.14) : fillOpacity,
    strokeColor: isSelected ? '#FFFFFF' : strokeColor,
    strokeOpacity: isSelected || isSurveyed ? 0.95 : 0.55,
    strokeWeight: isSelected ? 2.5 : isSurveyed ? 2 : 1,
  };
}

const ActivityGridOverlay: React.FC<{
  cells: GeographicActivityCell[];
  surveyedCellIds: string[];
  selectedCellId: string | null;
  visible: boolean;
  onSelectCell?: (cellId: string) => void;
}> = ({ cells, surveyedCellIds, selectedCellId, visible, onSelectCell }) => {
  const map = useMap();
  const rectanglesRef = useRef<google.maps.Rectangle[]>([]);
  const onSelectRef = useRef(onSelectCell);
  onSelectRef.current = onSelectCell;

  useEffect(() => {
    // Cleanup prior overlays cleanly
    rectanglesRef.current.forEach((rect) => rect.setMap(null));
    rectanglesRef.current = [];

    if (!map || !visible || cells.length === 0) return;

    const created: google.maps.Rectangle[] = [];
    const listeners: google.maps.MapsEventListener[] = [];

    for (const cell of cells) {
      const isSelected = cell.cellId === selectedCellId;
      const isSurveyed = surveyedCellIds.includes(cell.cellId);
      const style = getActivityCellStyle(cell.potentialBand, isSelected, isSurveyed);

      const rect = new google.maps.Rectangle({
        map,
        bounds: cell.bounds,
        ...style,
        clickable: true,
        zIndex: isSelected ? 3 : 1,
      });

      const listener = rect.addListener('click', () => {
        onSelectRef.current?.(cell.cellId);
      });

      created.push(rect);
      listeners.push(listener);
    }

    rectanglesRef.current = created;

    return () => {
      listeners.forEach((l) => l.remove());
      created.forEach((rect) => rect.setMap(null));
      rectanglesRef.current = [];
    };
  }, [map, cells, surveyedCellIds, selectedCellId, visible]);

  return null;
};

const MapAutoFitter: React.FC<{
  lat: number;
  lng: number;
  radiusMeters: number;
}> = ({ lat, lng, radiusMeters }) => {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    const zoom =
      radiusMeters <= 600
        ? 15
        : radiusMeters <= 1200
          ? 14
          : radiusMeters <= 3200
            ? 13
            : radiusMeters <= 6000
              ? 12
              : 11;
    map.panTo({ lat, lng });
    map.setZoom(zoom);
  }, [map, lat, lng, radiusMeters]);
  return null;
};

function getPinColors(type: DiscoveredCompetitor['competitorType']) {
  if (type === 'direct') {
    return { background: '#EF4444', borderColor: '#7F1D1D', glyphColor: '#FFFFFF' };
  }
  if (type === 'indirect') {
    return { background: '#38BDF8', borderColor: '#0369A1', glyphColor: '#0B1120' };
  }
  return { background: '#94A3B8', borderColor: '#334155', glyphColor: '#0B1120' };
}

export const GoogleCompetitorMap: React.FC<GoogleCompetitorMapProps> = ({
  center,
  radiusMeters,
  areaLabel,
  businessName,
  competitors,
  selectedCompetitorId,
  pickMode = false,
  activityCells = [],
  surveyedCellIds = [],
  selectedCellId = null,
  onSelectCell,
  onSelectCompetitor,
  onMapClick,
}) => {
  const [showCenterInfo, setShowCenterInfo] = useState(false);
  const [showPeersLayer, setShowPeersLayer] = useState(true);
  const [showActivityLayer, setShowActivityLayer] = useState(true);
  const [internalSelectedCellId, setInternalSelectedCellId] = useState<string | null>(null);

  const effectiveSelectedCellId = selectedCellId ?? internalSelectedCellId;
  const handleSelectCell = (id: string | null) => {
    setInternalSelectedCellId(id);
    onSelectCell?.(id);
  };

  const mappableCompetitors = useMemo(
    () =>
      competitors.filter(
        (c) => typeof c.lat === 'number' && typeof c.lng === 'number'
      ),
    [competitors]
  );

  const selectedComp = useMemo(
    () => mappableCompetitors.find((c) => c.id === selectedCompetitorId) || null,
    [mappableCompetitors, selectedCompetitorId]
  );

  const selectedCell = useMemo(
    () => activityCells.find((c) => c.cellId === effectiveSelectedCellId) || null,
    [activityCells, effectiveSelectedCellId]
  );

  const radiusLabel =
    radiusMeters >= 1000 ? `${(radiusMeters / 1000).toFixed(1)} km` : `${radiusMeters} m`;

  const hasActivityLayer = activityCells.length > 0;

  return (
    <div className="space-y-3">
      {/* Multi-Layer Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#10131B]">
            <Layers className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>Map Layers:</span>
          </span>
          <button
            type="button"
            onClick={() => setShowPeersLayer((v) => !v)}
            className={`px-2.5 py-1 rounded-[8px] border font-medium transition-colors cursor-pointer ${
              showPeersLayer
                ? 'bg-[#10131B] text-white border-[#10131B]'
                : 'bg-white text-[#727987] border-[#E7E9EE] hover:text-[#10131B]'
            }`}
          >
            1. Online-Listed Peers ({mappableCompetitors.length})
          </button>

          {hasActivityLayer && (
            <button
              type="button"
              onClick={() => setShowActivityLayer((v) => !v)}
              className={`px-2.5 py-1 rounded-[8px] border font-medium transition-colors cursor-pointer ${
                showActivityLayer
                  ? 'bg-[#0F766E] text-white border-[#0F766E]'
                  : 'bg-white text-[#727987] border-[#E7E9EE] hover:text-[#10131B]'
              }`}
            >
              2. Commercial Activity Grid ({activityCells.length} zones)
            </button>
          )}
        </div>

        {surveyedCellIds.length > 0 && (
          <span className="text-[11px] font-medium text-[#0F766E]">
            {surveyedCellIds.length} street-survey validated zone(s) outlined in white
          </span>
        )}
      </div>

      <div className="relative h-[460px] w-full rounded-[16px] overflow-hidden border border-[#18243A] bg-[#10131B] elevation-2">
        {/* Dark Frosted HUD Header Bar */}
        <div className="absolute top-3 left-3 z-10 pointer-events-none flex flex-wrap items-center gap-2 max-w-[calc(100%-24px)]">
          <div className="glass-dark rounded-[10px] px-3 py-1.5 text-xs text-white flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#13B8A6] shrink-0" />
            <span className="font-semibold truncate max-w-[180px] sm:max-w-[260px]">
              {areaLabel || businessName || 'Search Area'}
            </span>
            <span className="text-[#8E96A4] font-mono-num">
              · {radiusLabel} · {mappableCompetitors.length} online peers
            </span>
          </div>

          {pickMode && (
            <div className="glass-dark rounded-[10px] px-3 py-1.5 text-xs font-medium text-[#5EEAD4] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>Click map to move search center</span>
            </div>
          )}
        </div>

        {/* Frosted Legend Card (Bottom Right, Dark Geospatial Frame) */}
        <div className="hidden sm:block absolute bottom-3 right-3 z-10 glass-dark rounded-[12px] px-3.5 py-2.5 text-[11px] text-slate-200 pointer-events-none max-w-[270px]">
          <div className="font-semibold text-white mb-1.5">Multi-Layer Legend</div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#13B8A6] border border-white/60" />
              <span>Area Center</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
              <span>Direct Peer</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8]" />
              <span>Indirect Peer</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#94A3B8]" />
              <span>Alternative</span>
            </span>
          </div>
          {hasActivityLayer && showActivityLayer && (
            <div className="mt-2 pt-2 border-t border-white/15 space-y-1">
              <div className="text-[10px] uppercase tracking-wider text-[#8E96A4]">
                Open-Map Activity Potential
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-[3px] bg-[#10B981]/60 border border-[#34D399]" />
                  <span>High Zone</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-[3px] bg-[#F59E0B]/60 border border-[#FBBF24]" />
                  <span>Medium Zone</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-[3px] bg-[#38BDF8]/50 border border-[#7DD3FC]" />
                  <span>Low Zone</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-[3px] bg-[#64748B]/50 border border-[#94A3B8]" />
                  <span>Limited Data</span>
                </span>
              </div>
            </div>
          )}
        </div>

        <GoogleMap
          mapId="DEMO_MAP_ID"
          colorScheme="DARK"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          defaultCenter={center}
          defaultZoom={14}
          gestureHandling="greedy"
          streetViewControl={false}
          mapTypeControl={false}
          onClick={(ev) => {
            if (ev.detail.latLng && onMapClick) {
              onMapClick({
                lat: ev.detail.latLng.lat,
                lng: ev.detail.latLng.lng,
              });
            }
          }}
        >
          <MapAutoFitter lat={center.lat} lng={center.lng} radiusMeters={radiusMeters} />
          <RadiusCircleOverlay lat={center.lat} lng={center.lng} radiusMeters={radiusMeters} />

          <ActivityGridOverlay
            cells={activityCells}
            surveyedCellIds={surveyedCellIds}
            selectedCellId={effectiveSelectedCellId}
            visible={hasActivityLayer && showActivityLayer}
            onSelectCell={(cid) => {
              onSelectCompetitor(null);
              setShowCenterInfo(false);
              handleSelectCell(cid);
            }}
          />

          {/* Owner Business / Selected Search Center Pin */}
          <AdvancedMarker
            position={center}
            title={businessName || areaLabel || 'Selected Business Center'}
            onClick={() => {
              onSelectCompetitor(null);
              handleSelectCell(null);
              setShowCenterInfo(true);
            }}
          >
            <Pin
              background="#13B8A6"
              borderColor="#FFFFFF"
              glyphColor="#10131B"
              scale={1.25}
            />
          </AdvancedMarker>

          {showCenterInfo && (
            <InfoWindow position={center} onCloseClick={() => setShowCenterInfo(false)}>
              <div className="p-1.5 max-w-[240px] text-xs space-y-1">
                <div className="font-bold text-[#10131B]">
                  {businessName || 'Your Business Area Center'}
                </div>
                <div className="text-[#727987]">{areaLabel}</div>
                <div className="text-[11px] font-semibold font-mono-num text-[#0F766E]">
                  Scan radius: {radiusLabel}
                </div>
              </div>
            </InfoWindow>
          )}

          {/* Selected Commercial Activity Cell InfoWindow */}
          {showActivityLayer && selectedCell && !selectedComp && (
            <InfoWindow
              position={selectedCell.center}
              onCloseClick={() => handleSelectCell(null)}
            >
              <div className="p-1.5 max-w-[260px] space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-[#10131B]">{selectedCell.label}</div>
                  <span className="font-mono-num font-bold text-[#0F766E]">
                    {selectedCell.potentialBand}
                  </span>
                </div>
                <div className="text-[11px] text-[#727987] leading-snug">
                  {selectedCell.evidenceSummary}
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px] font-mono-num border-t border-[#E7E9EE]">
                  <div>
                    OSM Signals: <strong>{selectedCell.totalIndependentSignals}</strong>
                  </div>
                  <div>
                    Online Peers: <strong>{selectedCell.onlineListedPeerCount}</strong>
                  </div>
                </div>
              </div>
            </InfoWindow>
          )}

          {/* Competitor Markers */}
          {showPeersLayer &&
            mappableCompetitors.map((comp) => {
              const colors = getPinColors(comp.competitorType);
              const isSelected = comp.id === selectedCompetitorId;
              return (
                <AdvancedMarker
                  key={comp.id}
                  position={{ lat: comp.lat!, lng: comp.lng! }}
                  title={`${comp.name} (${comp.competitorType})`}
                  onClick={() => {
                    setShowCenterInfo(false);
                    handleSelectCell(null);
                    onSelectCompetitor(comp.id);
                  }}
                >
                  <Pin
                    background={colors.background}
                    borderColor={isSelected ? '#FFFFFF' : colors.borderColor}
                    glyphColor={colors.glyphColor}
                    scale={isSelected ? 1.32 : 1}
                  />
                </AdvancedMarker>
              );
            })}

          {showPeersLayer &&
            selectedComp &&
            typeof selectedComp.lat === 'number' &&
            typeof selectedComp.lng === 'number' && (
              <InfoWindow
                position={{ lat: selectedComp.lat, lng: selectedComp.lng }}
                onCloseClick={() => onSelectCompetitor(null)}
              >
                <div className="p-1.5 max-w-[260px] space-y-1.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-bold text-[#10131B] leading-snug">{selectedComp.name}</div>
                    <span
                      className={`px-1.5 py-0.5 rounded-[6px] text-[10px] font-semibold uppercase shrink-0 ${
                        selectedComp.competitorType === 'direct'
                          ? 'bg-red-50 text-red-700'
                          : selectedComp.competitorType === 'indirect'
                            ? 'bg-sky-50 text-sky-700'
                            : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {selectedComp.competitorType}
                    </span>
                  </div>

                  <div className="text-[11px] text-[#727987]">{selectedComp.location}</div>

                  <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-[#171B24] font-mono-num">
                    {selectedComp.distanceKm !== null && (
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Navigation className="w-3 h-3 text-[#0F766E]" />
                        {selectedComp.distanceKm} km
                      </span>
                    )}
                    {selectedComp.publicRating !== null ? (
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Star className="w-3 h-3 text-[#D97706] fill-[#F59E0B]" />
                        {selectedComp.publicRating} ({selectedComp.reviewCount ?? 0})
                      </span>
                    ) : (
                      <span className="text-[#727987]">No public rating</span>
                    )}
                  </div>

                  <div className="pt-1.5 flex flex-wrap items-center gap-3 border-t border-[#E7E9EE]">
                    {selectedComp.googleMapsUri && (
                      <a
                        href={selectedComp.googleMapsUri}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F766E] hover:underline"
                      >
                        <span>View on Google Maps</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {selectedComp.websiteUrl && (
                      <a
                        href={selectedComp.websiteUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#18243A] hover:underline"
                      >
                        <Globe className="w-3 h-3" />
                        <span>Website</span>
                      </a>
                    )}
                  </div>
                </div>
              </InfoWindow>
            )}
        </GoogleMap>
      </div>

      {/* Responsive Attribution & Mobile Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#727987]">
        <div className="flex sm:hidden flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#13B8A6]" />
            <span>Center</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
            <span>Direct</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8]" />
            <span>Indirect</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#94A3B8]" />
            <span>Alternative</span>
          </span>
        </div>
        <span className="text-[11px] ml-auto">
          Map &amp; Places: Google Maps Platform{hasActivityLayer ? ' · Commercial Activity Layer: OpenStreetMap (ODbL)' : ''}
        </span>
      </div>
    </div>
  );
};

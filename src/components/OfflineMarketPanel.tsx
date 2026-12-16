import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Database,
  Layers,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
  Store,
  Trash2,
} from 'lucide-react';
import {
  FieldSurveyObservation,
  GeographicActivityCell,
  OfflineMarketIntelligenceReport,
} from '../types/business';

interface OfflineMarketPanelProps {
  areaLabel: string;
  radiusMeters: number;
  category: string;
  onlinePeersCount: number;
  report: OfflineMarketIntelligenceReport | null;
  surveys: FieldSurveyObservation[];
  isScanning: boolean;
  scanError: string | null;
  selectedCellId: string | null;
  onSelectCell: (cellId: string | null) => void;
  onRunOfflineScan: () => void;
  onAddSurvey: (survey: Omit<FieldSurveyObservation, 'id' | 'businessId' | 'createdAt'>) => void;
  onDeleteSurvey: (surveyId: string) => void;
}

export const OfflineMarketPanel: React.FC<OfflineMarketPanelProps> = ({
  areaLabel,
  radiusMeters,
  category,
  onlinePeersCount,
  report,
  surveys,
  isScanning,
  scanError,
  selectedCellId,
  onSelectCell,
  onRunOfflineScan,
  onAddSurvey,
  onDeleteSurvey,
}) => {
  const [streetName, setStreetName] = useState('');
  const [cellIdInput, setCellIdInput] = useState('');
  const [observedCount, setObservedCount] = useState('');
  const [listedCount, setListedCount] = useState('');
  const [surveyDate, setSurveyDate] = useState(new Date().toISOString().slice(0, 10));
  const [dominantCategory, setDominantCategory] = useState(category);
  const [surveyNotes, setSurveyNotes] = useState('');
  const [formError, setFormError] = useState('');

  const selectedCell = useMemo<GeographicActivityCell | null>(() => {
    if (!report?.cells.length) return null;
    if (selectedCellId) {
      return report.cells.find((c) => c.cellId === selectedCellId) || report.cells[4] || report.cells[0];
    }
    return report.cells[4] || report.cells[0];
  }, [report, selectedCellId]);

  const gap = report?.offlineGapEstimate ?? null;

  const handleSubmitSurvey = (e: React.FormEvent) => {
    e.preventDefault();
    const total = Number(observedCount);
    const listed = Number(listedCount);

    if (!streetName.trim() || streetName.trim().length < 2) {
      setFormError('Enter the street or corridor name you walked or observed.');
      return;
    }
    if (!Number.isFinite(total) || total < 1) {
      setFormError('Observed physical storefronts must be at least 1.');
      return;
    }
    if (!Number.isFinite(listed) || listed < 0 || listed > total) {
      setFormError('Confirmed online-listed count must be between 0 and total observed storefronts.');
      return;
    }

    setFormError('');
    onAddSurvey({
      streetOrSegmentName: streetName.trim(),
      cellId: cellIdInput || undefined,
      surveyDate: surveyDate || new Date().toISOString().slice(0, 10),
      observedOperatingStorefronts: Math.round(total),
      confirmedOnlineListedCount: Math.round(listed),
      unlistedStorefrontsCount: Math.max(0, Math.round(total) - Math.round(listed)),
      dominantCategoryObserved: dominantCategory.trim() || category,
      notes: surveyNotes.trim(),
    });

    setStreetName('');
    setObservedCount('');
    setListedCount('');
    setSurveyNotes('');
  };

  const radiusLabel =
    radiusMeters >= 1000 ? `${(radiusMeters / 1000).toFixed(1)} km` : `${radiusMeters} m`;

  return (
    <div className="space-y-6">
      {/* Section Header & Scan Action */}
      <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 max-w-3xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
              <Store className="w-3.5 h-3.5" />
              <span>Multi-Layer Offline &amp; Physical Market Engine</span>
            </div>
            <h3 className="font-display font-bold text-xl text-[#10131B]">
              Online Visibility vs. Physical Street Activity in {areaLabel}
            </h3>
            <p className="text-xs text-[#727987] leading-relaxed">
              Online maps do not show every local shop in Indian markets. We combine{' '}
              <strong className="text-[#10131B]">Layer 1 (Google Maps Online Listings)</strong> with{' '}
              <strong className="text-[#10131B]">Layer 2 (OpenStreetMap Commercial Corridors)</strong>{' '}
              and <strong className="text-[#10131B]">Layer 3 (Owner Street Survey Counts)</strong>—never
              fabricating unlisted shop numbers without physical evidence.
            </p>
          </div>

          <button
            type="button"
            onClick={onRunOfflineScan}
            disabled={isScanning}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#10131B] hover:bg-[#18243A] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer shrink-0"
          >
            {isScanning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#13B8A6]" />
                <span>Scanning Open Geographic Data...</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 text-[#13B8A6]" />
                <span>{report ? 'Refresh Commercial Activity Scan' : 'Scan Offline Commercial Activity'}</span>
              </>
            )}
          </button>
        </div>

        {scanError && (
          <div className="rounded-[12px] bg-red-50 border border-red-200 p-3.5 text-xs text-red-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{scanError}</span>
          </div>
        )}

        {/* 4-Card Analytical KPI Strip (Editorial, Zero Pills) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="rounded-[12px] border border-[#E7E9EE] bg-[#F5F6F8] p-4">
            <div className="text-[11px] font-medium text-[#727987]">Layer 1 · Online-Listed Peers</div>
            <div className="mt-1 font-mono-num text-xl font-bold text-[#10131B]">
              {onlinePeersCount}
            </div>
            <div className="mt-1 text-[11px] text-[#727987]">
              Online directory sample within {radiusLabel} — not a full street census
            </div>
          </div>

          <div className="rounded-[12px] border border-[#E7E9EE] bg-[#F5F6F8] p-4">
            <div className="text-[11px] font-medium text-[#727987]">Layer 2 · Commercial Potential</div>
            <div className="mt-1 text-xl font-bold text-[#0F766E]">
              {report ? report.overallCommercialPotential : 'Scan Required'}
            </div>
            <div className="mt-1 text-[11px] text-[#727987]">
              {report
                ? `${report.totalOsmShopsAndAmenities} mapped shops/amenities · ${report.totalOsmRetailPolygons} retail zones`
                : 'Click Scan above to evaluate independent OSM retail signals'}
            </div>
          </div>

          <div className="rounded-[12px] border border-[#E7E9EE] bg-[#F5F6F8] p-4">
            <div className="text-[11px] font-medium text-[#727987]">Data Coverage Status</div>
            <div className="mt-1 text-xl font-bold text-[#10131B]">
              {report ? report.dataCoverageStatus : 'Not Scanned'}
            </div>
            <div className="mt-1 text-[11px] text-[#727987]">
              {report
                ? `${report.totalOsmFeaturesObserved} total OpenStreetMap ODbL signals`
                : 'Independent geographic dataset status'}
            </div>
          </div>

          <div className="rounded-[12px] border border-[#E7E9EE] bg-[#F5F6F8] p-4">
            <div className="text-[11px] font-medium text-[#727987]">Layer 3 · Unlisted Physical Gap</div>
            <div className="mt-1 font-mono-num text-xl font-bold text-[#10131B]">
              {gap?.status === 'validated_estimate'
                ? `~${gap.estimatedUnlistedPct}% Unlisted`
                : 'Insufficient validation'}
            </div>
            <div className="mt-1 text-[11px] text-[#727987]">
              {gap?.status === 'validated_estimate'
                ? `Est. ${gap.estimatedUnlistedMin}–${gap.estimatedUnlistedMax} unlisted peers (${gap.sampleSegmentCount} walks)`
                : `${surveys.length}/2 street segments · ${surveys.reduce((s, x) => s + x.observedOperatingStorefronts, 0)}/5 storefronts logged`}
            </div>
          </div>
        </div>
      </div>

      {/* Layer 2: Geographic Commercial Activity Grid */}
      {report && (
        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-[#0F766E]">
                Layer 2 · Independent OpenStreetMap ODbL Evidence
              </div>
              <h4 className="font-display font-bold text-lg text-[#10131B]">
                Zone-by-Zone Commercial Activity Potential (3×3 Corridors)
              </h4>
            </div>
            <span className="text-[11px] text-[#727987]">
              Click any zone cell to compare retail signals vs. online-listed peers
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 grid grid-cols-3 gap-2.5">
              {report.cells.map((cell) => {
                const isSelected = selectedCell?.cellId === cell.cellId;
                const isSurveyed = surveys.some((s) => s.cellId === cell.cellId);
                const styleClass =
                  cell.potentialBand === 'High'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : cell.potentialBand === 'Medium'
                      ? 'bg-amber-50 border-amber-300 text-amber-950'
                      : cell.potentialBand === 'Low'
                        ? 'bg-sky-50 border-sky-300 text-sky-950'
                        : 'bg-slate-50 border-slate-300 text-slate-700';

                return (
                  <button
                    key={cell.cellId}
                    type="button"
                    onClick={() => onSelectCell(cell.cellId)}
                    className={`rounded-[12px] border p-3 text-left transition-all cursor-pointer ${styleClass} ${
                      isSelected ? 'ring-2 ring-[#10131B]' : 'hover:border-[#10131B]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px] font-semibold">
                      <span className="truncate">{cell.label}</span>
                      {isSurveyed && <ClipboardCheck className="w-3 h-3 shrink-0 text-[#0F766E]" />}
                    </div>
                    <div className="mt-1.5 font-mono-num text-base font-bold">
                      {cell.potentialBand}
                    </div>
                    <div className="mt-0.5 text-[10px] opacity-85 font-mono-num">
                      Score {cell.commercialActivityScore}/100 · {cell.onlineListedPeerCount} online
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-6">
              {selectedCell && (
                <div className="rounded-[14px] border border-[#E7E9EE] bg-[#F5F6F8] p-5 space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-display font-bold text-base text-[#10131B]">
                        {selectedCell.label}
                      </div>
                      <div className="text-[11px] font-mono-num text-[#727987]">
                        Center {selectedCell.center.lat.toFixed(4)}, {selectedCell.center.lng.toFixed(4)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-[#0F766E]">
                        {selectedCell.potentialBand} Potential
                      </div>
                      <div className="font-mono-num text-[11px] text-[#727987]">
                        Activity Score {selectedCell.commercialActivityScore}/100
                      </div>
                    </div>
                  </div>

                  <p className="text-[#171B24] leading-relaxed">{selectedCell.evidenceSummary}</p>

                  <div className="grid grid-cols-3 gap-2 font-mono-num text-[11px]">
                    <div className="bg-white rounded-[8px] border border-[#E7E9EE] p-2.5">
                      <div className="text-[#727987]">OSM Shops</div>
                      <div className="font-bold text-sm text-[#10131B]">
                        {selectedCell.osmShopCount + selectedCell.osmAmenityCount}
                      </div>
                    </div>
                    <div className="bg-white rounded-[8px] border border-[#E7E9EE] p-2.5">
                      <div className="text-[#727987]">Retail Zones</div>
                      <div className="font-bold text-sm text-[#10131B]">
                        {selectedCell.osmRetailLanduseCount + selectedCell.osmCommercialBuildingCount}
                      </div>
                    </div>
                    <div className="bg-white rounded-[8px] border border-[#E7E9EE] p-2.5">
                      <div className="text-[#727987]">Online Category</div>
                      <div className="font-bold text-sm text-[#0F766E]">
                        {selectedCell.onlineListedPeerCount}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="font-semibold text-[#10131B] mb-1">Contributing Evidence</div>
                    <ul className="list-disc pl-4 space-y-0.5 text-[#727987]">
                      {selectedCell.contributingFactors.map((factor, idx) => (
                        <li key={idx}>{factor}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Layer 3: Street Survey Validation & Listing-Gap Estimation */}
      <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#0F766E]">
              Layer 3 · Ground-Truth Street Survey Validation
            </div>
            <h4 className="font-display font-bold text-lg text-[#10131B]">
              Measure Unlisted Offline Competitors Honestly
            </h4>
            <p className="text-xs text-[#727987] mt-0.5">
              Walk any nearby street corridor, count total operating shops in your category, and check
              how many appear on Google Maps. Once at least 2 segments &amp; 5 storefronts are
              logged, LocalBiz AI computes a statistical confidence range.
            </p>
          </div>
        </div>

        {/* Survey Output Box */}
        {gap && gap.status === 'validated_estimate' ? (
          <div className="rounded-[14px] bg-[#0F766E]/8 border border-[#0F766E]/30 p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-[#0F766E] text-sm">
                <CheckCircle2 className="w-4 h-4" />
                <span>Survey-Validated Offline Market Estimate</span>
              </div>
              <span className="font-mono-num text-[11px] font-semibold text-[#10131B]">
                {gap.confidenceLevelLabel}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-num">
              <div className="bg-white rounded-[10px] border border-[#E7E9EE] p-3">
                <div className="text-[11px] text-[#727987]">Online-Listed %</div>
                <div className="font-bold text-lg text-[#10131B]">{gap.estimatedOnlinePct}%</div>
              </div>
              <div className="bg-white rounded-[10px] border border-[#E7E9EE] p-3">
                <div className="text-[11px] text-[#727987]">Unlisted Offline %</div>
                <div className="font-bold text-lg text-amber-700">{gap.estimatedUnlistedPct}%</div>
              </div>
              <div className="bg-white rounded-[10px] border border-[#E7E9EE] p-3">
                <div className="text-[11px] text-[#727987]">Est. Total Physical</div>
                <div className="font-bold text-lg text-[#10131B]">
                  {gap.estimatedTotalPhysicalMin}–{gap.estimatedTotalPhysicalMax}
                </div>
              </div>
              <div className="bg-white rounded-[10px] border border-[#E7E9EE] p-3">
                <div className="text-[11px] text-[#727987]">Est. Unlisted Peers</div>
                <div className="font-bold text-lg text-[#0F766E]">
                  {gap.estimatedUnlistedMin}–{gap.estimatedUnlistedMax}
                </div>
              </div>
            </div>

            <div className="text-[#171B24] space-y-1 leading-relaxed">
              <div>
                <strong>Methodology:</strong> {gap.methodologyNote}
              </div>
              <div className="text-[#727987]">
                <strong>Limitations:</strong> {gap.limitationsNote}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-[14px] bg-amber-50/70 border border-amber-200 p-4 text-xs text-amber-950 space-y-1">
            <div className="font-bold">Insufficient Survey Validation — No Unlisted Counts Fabricated</div>
            <p className="leading-relaxed">
              {gap
                ? gap.limitationsNote
                : 'Log street observations in at least 2 distinct corridors with at least 5 physical storefronts below to unlock statistically bounded offline gap estimates.'}
            </p>
          </div>
        )}

        {/* Log Street Survey Form */}
        <form
          onSubmit={handleSubmitSurvey}
          className="rounded-[14px] bg-[#F5F6F8] border border-[#E7E9EE] p-4 space-y-3 text-xs"
        >
          <div className="font-semibold text-[#10131B] flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>Add Street / Market Corridor Count</span>
          </div>

          {formError && <div className="text-red-700 font-medium">{formError}</div>}

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-medium text-[#727987] mb-1">
                Street or Market Corridor *
              </label>
              <input
                type="text"
                value={streetName}
                onChange={(e) => setStreetName(e.target.value)}
                placeholder="e.g., Sector 17 Main Plaza Lane"
                className="w-full rounded-[8px] border border-[#E7E9EE] bg-white px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#727987] mb-1">
                Grid Corridor (Optional)
              </label>
              <select
                value={cellIdInput}
                onChange={(e) => setCellIdInput(e.target.value)}
                className="w-full rounded-[8px] border border-[#E7E9EE] bg-white px-3 py-2 text-xs"
              >
                <option value="">General Area</option>
                {(report?.cells || []).map((c) => (
                  <option key={c.cellId} value={c.cellId}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#727987] mb-1">
                Survey Date
              </label>
              <input
                type="date"
                value={surveyDate}
                onChange={(e) => setSurveyDate(e.target.value)}
                className="w-full rounded-[8px] border border-[#E7E9EE] bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#727987] mb-1">
                Operating Storefronts Observed *
              </label>
              <input
                type="number"
                min={1}
                max={2000}
                value={observedCount}
                onChange={(e) => setObservedCount(e.target.value)}
                placeholder="e.g., 14"
                className="w-full rounded-[8px] border border-[#E7E9EE] bg-white px-3 py-2 text-xs font-mono-num"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#727987] mb-1">
                Confirmed on Google Maps *
              </label>
              <input
                type="number"
                min={0}
                max={2000}
                value={listedCount}
                onChange={(e) => setListedCount(e.target.value)}
                placeholder="e.g., 8"
                className="w-full rounded-[8px] border border-[#E7E9EE] bg-white px-3 py-2 text-xs font-mono-num"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#727987] mb-1">
                Observed Category Focus
              </label>
              <input
                type="text"
                value={dominantCategory}
                onChange={(e) => setDominantCategory(e.target.value)}
                placeholder={category}
                className="w-full rounded-[8px] border border-[#E7E9EE] bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="flex-1">
              <label className="block text-[11px] font-medium text-[#727987] mb-1">
                Field Notes (Optional)
              </label>
              <input
                type="text"
                value={surveyNotes}
                onChange={(e) => setSurveyNotes(e.target.value)}
                placeholder="e.g., Evening footfall strong; 6 ground-floor shops lack online pin"
                className="w-full rounded-[8px] border border-[#E7E9EE] bg-white px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#0F766E] hover:bg-[#0c5d56] text-white font-semibold cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Save Street Count</span>
            </button>
          </div>
        </form>

        {/* Recorded Surveys List */}
        {surveys.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#10131B]">
              Recorded Street Observations ({surveys.length})
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {surveys.map((s) => (
                <div
                  key={s.id}
                  className="rounded-[12px] border border-[#E7E9EE] p-3.5 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="font-semibold text-[#10131B]">{s.streetOrSegmentName}</div>
                    <div className="font-mono-num text-[11px] text-[#0F766E]">
                      {s.observedOperatingStorefronts} physical · {s.confirmedOnlineListedCount} online ·{' '}
                      {s.unlistedStorefrontsCount} unlisted
                    </div>
                    <div className="text-[11px] text-[#727987]">
                      {s.surveyDate} · {s.dominantCategoryObserved || category}
                      {s.notes ? ` — ${s.notes}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteSurvey(s.id)}
                    className="text-slate-400 hover:text-red-600 cursor-pointer p-1"
                    aria-label="Delete street observation"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 6-Section Summary & Data Provenance Table */}
      {report && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4 text-xs">
            <div className="flex items-center gap-2 font-display font-bold text-base text-[#10131B]">
              <Compass className="w-4 h-4 text-[#0F766E]" />
              <span>6-Part Market Intelligence Brief</span>
            </div>

            <div className="space-y-3 text-[#171B24] leading-relaxed">
              <div>
                <div className="font-bold text-[#10131B]">1. Online Market Visibility</div>
                <p className="text-[#727987]">{report.sixSectionSummary.onlineMarketVisibility}</p>
              </div>
              <div>
                <div className="font-bold text-[#10131B]">2. Commercial Activity</div>
                <p className="text-[#727987]">{report.sixSectionSummary.commercialActivity}</p>
              </div>
              <div>
                <div className="font-bold text-[#10131B]">3. Market Coverage</div>
                <p className="text-[#727987]">{report.sixSectionSummary.marketCoverage}</p>
              </div>
              <div>
                <div className="font-bold text-[#10131B]">4. Offline Opportunity</div>
                <p className="text-[#727987]">{report.sixSectionSummary.offlineOpportunity}</p>
              </div>
              <div>
                <div className="font-bold text-[#10131B]">5. Business Implications</div>
                <ul className="list-disc pl-4 space-y-1 text-[#727987]">
                  {report.sixSectionSummary.businessImplications.map((b, idx) => (
                    <li key={idx}>{b}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="font-bold text-[#10131B]">6. Recommended Next Steps</div>
                <div className="mt-1.5 space-y-2">
                  {report.sixSectionSummary.recommendedNextSteps.map((step, idx) => (
                    <div
                      key={idx}
                      className="rounded-[10px] bg-[#F5F6F8] border border-[#E7E9EE] p-3"
                    >
                      <div className="font-semibold text-[#10131B]">
                        [{step.priority}] {step.title}
                      </div>
                      <div className="text-[#727987] mt-0.5">{step.rationale}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4 text-xs">
            <div className="flex items-center gap-2 font-display font-bold text-base text-[#10131B]">
              <Database className="w-4 h-4 text-[#0F766E]" />
              <span>Data Sources &amp; Provenance</span>
            </div>

            <div className="space-y-3">
              {report.dataSources.map((src, idx) => (
                <div
                  key={idx}
                  className="rounded-[12px] border border-[#E7E9EE] p-3.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#10131B]">{src.sourceName}</span>
                    <span className="text-[11px] font-semibold text-[#0F766E]">
                      {src.coverageQuality}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#727987]">
                    {src.sourceType} · {src.licenceOrTerms} · {src.collectionDate}
                  </div>
                  <p className="text-[#171B24] leading-snug pt-0.5">{src.notes}</p>
                </div>
              ))}
            </div>

            <div className="rounded-[12px] bg-[#F5F6F8] border border-[#E7E9EE] p-3.5 text-[11px] text-[#727987] flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
              <span>
                Online listings never overwrite or extrapolate physical street populations without
                independent field observation logs.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

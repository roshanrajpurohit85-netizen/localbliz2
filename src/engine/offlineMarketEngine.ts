import {
  DataSourceProvenanceRecord,
  DiscoveredCompetitor,
  FieldSurveyObservation,
  GeographicActivityCell,
  OfflineListingGapEstimate,
  OfflineMarketIntelligenceReport,
} from '../types/business';
import { haversineDistanceKm } from './localVisibilityGridEngine';

export interface ServerOsmRawCell {
  cellId: string;
  row: number;
  col: number;
  label: string;
  bounds: { north: number; south: number; east: number; west: number };
  center: { lat: number; lng: number };
  radiusKm: number;
  osmRetailLanduseCount: number;
  osmShopCount: number;
  osmAmenityCount: number;
  osmCommercialBuildingCount: number;
  osmCommercialRoadCount: number;
}

export interface ServerOsmAreaPayload {
  ok: boolean;
  providerStatus: 'live' | 'limited_coverage' | 'unavailable';
  statusNote: string;
  collectedAt: string;
  areaLabel: string;
  center: { lat: number; lng: number };
  radiusMeters: number;
  totalFeaturesObserved: number;
  totalShopsAndAmenities: number;
  totalRetailPolygons: number;
  totalCommercialRoads: number;
  cells: ServerOsmRawCell[];
}

/**
 * Evaluates statistical survey validation strictly.
 * NEVER fabricates unlisted business counts when physical sample size is insufficient.
 */
export function computeStatisticalListingGap(params: {
  surveys: FieldSurveyObservation[];
  onlineListedPeersCount: number;
  totalGridCells: number;
}): OfflineListingGapEstimate {
  const validSurveys = params.surveys.filter(
    (s) => s.observedOperatingStorefronts > 0 && s.confirmedOnlineListedCount >= 0
  );
  const sampleSegmentCount = validSurveys.length;
  const totalObservedStorefronts = validSurveys.reduce(
    (sum, s) => sum + s.observedOperatingStorefronts,
    0
  );
  const confirmedListedInSample = validSurveys.reduce(
    (sum, s) => sum + Math.min(s.confirmedOnlineListedCount, s.observedOperatingStorefronts),
    0
  );
  const unlistedInSample = Math.max(0, totalObservedStorefronts - confirmedListedInSample);

  const sortedDates = validSurveys
    .map((s) => s.surveyDate)
    .filter(Boolean)
    .sort()
    .reverse();
  const latestSurveyDate = sortedDates[0] ?? null;

  // Minimum threshold: >= 2 sampled street segments/zones and >= 5 physically observed storefronts
  if (sampleSegmentCount < 2 || totalObservedStorefronts < 5) {
    return {
      status: 'insufficient_validation',
      sampleSegmentCount,
      totalObservedStorefronts,
      confirmedListedInSample,
      unlistedInSample,
      estimatedOnlinePct: null,
      estimatedUnlistedPct: null,
      estimatedTotalPhysicalMin: null,
      estimatedTotalPhysicalMax: null,
      estimatedTotalPhysicalPoint: null,
      estimatedUnlistedMin: null,
      estimatedUnlistedMax: null,
      confidenceLevelLabel: 'Insufficient validation',
      latestSurveyDate,
      methodologyNote:
        'Statistical extrapolation requires physical storefront counts across at least 2 distinct street segments/zones and at least 5 observed shops.',
      limitationsNote:
        sampleSegmentCount === 0
          ? 'No physical street survey has been logged yet. Online directory results alone cannot measure how many physical businesses remain unlisted.'
          : `Currently logged ${sampleSegmentCount} segment(s) with ${totalObservedStorefronts} observed storefront(s). Add ${Math.max(0, 2 - sampleSegmentCount)} more street segment(s) and reach at least 5 observed storefronts to calculate a statistically bounded range.`,
    };
  }

  // Ratio estimator with conservative cluster-adjusted standard error (Student-t / z = 1.645 for 90% interval)
  const listedRatio = confirmedListedInSample / totalObservedStorefronts;
  const unlistedRatio = 1 - listedRatio;
  const estimatedOnlinePct = Math.round(listedRatio * 100);
  const estimatedUnlistedPct = 100 - estimatedOnlinePct;

  // Cluster-aware variance of the listed proportion across sampled street segments
  const meanClusterSize = totalObservedStorefronts / sampleSegmentCount;
  const clusterVarSum = validSurveys.reduce((acc, s) => {
    const n = s.observedOperatingStorefronts;
    const listed = Math.min(s.confirmedOnlineListedCount, n);
    const residual = listed - listedRatio * n;
    return acc + residual * residual;
  }, 0);

  const rawRatioVariance =
    sampleSegmentCount > 1
      ? clusterVarSum / (sampleSegmentCount * (sampleSegmentCount - 1) * meanClusterSize * meanClusterSize)
      : 0;
  // Blend cluster SE with conservative binomial floor so tight homogeneous small samples never report 0% error
  const binomialFloorVar = (listedRatio * unlistedRatio) / totalObservedStorefronts;
  const seRatio = Math.sqrt(Math.max(rawRatioVariance, binomialFloorVar));

  // Extrapolate carefully if onlineListedPeersCount > 0; otherwise express directly from observed sample density
  const baseOnlineAnchor = Math.max(params.onlineListedPeersCount, confirmedListedInSample);
  const safeListedLow = Math.max(0.12, listedRatio - 1.645 * seRatio);
  const safeListedHigh = Math.min(0.98, listedRatio + 1.645 * seRatio);

  const pointTotal =
    listedRatio > 0.08
      ? Math.max(totalObservedStorefronts, Math.round(baseOnlineAnchor / listedRatio))
      : totalObservedStorefronts;

  const minTotal = Math.max(
    totalObservedStorefronts,
    Math.round(baseOnlineAnchor / safeListedHigh)
  );
  // Cap conservative upper bound at 4x online anchor when sample size is still small (<15 storefronts)
  const rawMaxTotal = Math.round(baseOnlineAnchor / safeListedLow);
  const maxTotal =
    totalObservedStorefronts < 15
      ? Math.min(Math.max(minTotal + 2, rawMaxTotal), Math.max(totalObservedStorefronts * 3, baseOnlineAnchor * 4))
      : Math.max(minTotal + 1, rawMaxTotal);

  const unlistedMin = Math.max(unlistedInSample, minTotal - baseOnlineAnchor);
  const unlistedMax = Math.max(unlistedMin, maxTotal - baseOnlineAnchor);

  const coverageRatio = sampleSegmentCount / Math.max(1, params.totalGridCells);
  const confidenceLevelLabel =
    sampleSegmentCount >= 4 && totalObservedStorefronts >= 25
      ? '90% Survey Confidence (Moderate–High Sample)'
      : '90% Survey Confidence (Directional Small Sample)';

  return {
    status: 'validated_estimate',
    sampleSegmentCount,
    totalObservedStorefronts,
    confirmedListedInSample,
    unlistedInSample,
    estimatedOnlinePct,
    estimatedUnlistedPct,
    estimatedTotalPhysicalMin: minTotal,
    estimatedTotalPhysicalMax: maxTotal,
    estimatedTotalPhysicalPoint: Math.min(maxTotal, Math.max(minTotal, pointTotal)),
    estimatedUnlistedMin: unlistedMin,
    estimatedUnlistedMax: unlistedMax,
    confidenceLevelLabel,
    latestSurveyDate,
    methodologyNote: `Cluster-ratio estimation across ${sampleSegmentCount} physically surveyed street segments (${totalObservedStorefronts} operating storefronts observed; ${confirmedListedInSample} confirmed on online maps, ${unlistedInSample} unlisted). Coverage ~${Math.round(coverageRatio * 100)}% of zone grid.`,
    limitationsNote:
      'Applies only to storefront categories visible from street-level walk/audit in sampled corridors; non-storefront home businesses and un-surveyed side lanes may differ.',
  };
}

function scoreOsmCell(
  cell: ServerOsmRawCell,
  onlinePeers: DiscoveredCompetitor[],
  areaLimitedCoverage: boolean
): GeographicActivityCell {
  const peersInside = onlinePeers.filter((p) => {
    if (typeof p.lat !== 'number' || typeof p.lng !== 'number') return false;
    return (
      p.lat >= cell.bounds.south &&
      p.lat <= cell.bounds.north &&
      p.lng >= cell.bounds.west &&
      p.lng <= cell.bounds.east
    );
  });

  // Fallback distance containment for edge points
  const onlineCount =
    peersInside.length > 0
      ? peersInside.length
      : onlinePeers.filter(
          (p) =>
            typeof p.lat === 'number' &&
            typeof p.lng === 'number' &&
            haversineDistanceKm(cell.center.lat, cell.center.lng, p.lat, p.lng) <= cell.radiusKm
        ).length;

  const totalIndependentSignals =
    cell.osmRetailLanduseCount +
    cell.osmShopCount +
    cell.osmAmenityCount +
    cell.osmCommercialBuildingCount +
    cell.osmCommercialRoadCount;

  // Weighted independent commercial activity potential score (strictly from OSM signals — NOT Google Places)
  const rawScore =
    cell.osmShopCount * 7 +
    cell.osmAmenityCount * 5 +
    cell.osmRetailLanduseCount * 16 +
    cell.osmCommercialBuildingCount * 11 +
    Math.min(18, cell.osmCommercialRoadCount * 3);

  const commercialActivityScore = Math.min(100, Math.round(rawScore));

  let potentialBand: GeographicActivityCell['potentialBand'];
  if (areaLimitedCoverage || (totalIndependentSignals === 0 && onlineCount === 0)) {
    potentialBand = 'Limited Data';
  } else if (commercialActivityScore >= 60) {
    potentialBand = 'High';
  } else if (commercialActivityScore >= 25) {
    potentialBand = 'Medium';
  } else if (totalIndependentSignals > 0) {
    potentialBand = 'Low';
  } else {
    potentialBand = 'Limited Data';
  }

  const contributingFactors: string[] = [];
  if (cell.osmRetailLanduseCount > 0) {
    contributingFactors.push(`${cell.osmRetailLanduseCount} mapped retail/commercial land-use zone(s)`);
  }
  if (cell.osmShopCount > 0) {
    contributingFactors.push(`${cell.osmShopCount} mapped physical shop node(s)/building(s)`);
  }
  if (cell.osmAmenityCount > 0) {
    contributingFactors.push(`${cell.osmAmenityCount} commercial amenity/hospitality hub(s)`);
  }
  if (cell.osmCommercialBuildingCount > 0) {
    contributingFactors.push(`${cell.osmCommercialBuildingCount} tagged commercial/retail building footprint(s)`);
  }
  if (cell.osmCommercialRoadCount > 0) {
    contributingFactors.push(`${cell.osmCommercialRoadCount} high-street/primary corridor road segment(s)`);
  }
  if (contributingFactors.length === 0) {
    contributingFactors.push('Sparse open-map commercial tags in this cell');
  }

  const evidenceSummary =
    potentialBand === 'Limited Data'
      ? `OpenStreetMap records contain sparse commercial tagging in ${cell.label}; physical potential here cannot be confirmed without a street observation.`
      : `${cell.label} shows ${potentialBand} commercial activity potential (score ${commercialActivityScore}/100 from ${totalIndependentSignals} open geographic signals; ${onlineCount} online-listed category peers observed).`;

  return {
    ...cell,
    totalIndependentSignals,
    onlineListedPeerCount: onlineCount,
    commercialActivityScore,
    potentialBand,
    contributingFactors,
    evidenceSummary,
  };
}

export function buildOfflineMarketIntelligenceReport(params: {
  areaLabel: string;
  center: { lat: number; lng: number };
  radiusMeters: number;
  category: string;
  onlinePeers: DiscoveredCompetitor[];
  osmPayload: ServerOsmAreaPayload;
  surveys: FieldSurveyObservation[];
}): OfflineMarketIntelligenceReport {
  const areaLimited =
    params.osmPayload.providerStatus !== 'live' ||
    params.osmPayload.totalFeaturesObserved < 4;

  const cells: GeographicActivityCell[] = params.osmPayload.cells.map((cell) =>
    scoreOsmCell(cell, params.onlinePeers, areaLimited)
  );

  const highCells = cells.filter((c) => c.potentialBand === 'High');
  const mediumCells = cells.filter((c) => c.potentialBand === 'Medium');
  const limitedCells = cells.filter((c) => c.potentialBand === 'Limited Data');

  const overallCommercialPotential: OfflineMarketIntelligenceReport['overallCommercialPotential'] =
    areaLimited
      ? 'Limited Data'
      : highCells.length >= 2
        ? 'High'
        : highCells.length >= 1 || mediumCells.length >= 3
          ? 'Medium'
          : 'Low';

  const dataCoverageStatus: OfflineMarketIntelligenceReport['dataCoverageStatus'] =
    params.osmPayload.providerStatus === 'unavailable' ||
    params.osmPayload.totalFeaturesObserved < 4
      ? 'Limited Data Coverage'
      : params.osmPayload.totalFeaturesObserved >= 25
        ? 'Good'
        : 'Moderate';

  const offlineGapEstimate = computeStatisticalListingGap({
    surveys: params.surveys,
    onlineListedPeersCount: params.onlinePeers.length,
    totalGridCells: Math.max(1, cells.length),
  });

  const dataSources: DataSourceProvenanceRecord[] = [
    {
      sourceName: 'Google Maps Places API (New)',
      sourceType: 'Online Directory',
      licenceOrTerms: 'Google Maps Platform Terms (Session display & non-derived metrics)',
      collectionDate: new Date().toISOString().slice(0, 10),
      coverageQuality: params.onlinePeers.length > 0 ? 'Good' : 'Limited Data Coverage',
      notes: `Discovered ${params.onlinePeers.length} online-listed peers. Reflects online directory visibility only — NOT a full physical street census.`,
    },
    {
      sourceName: 'OpenStreetMap Overpass API',
      sourceType: 'Open Geographic Dataset',
      licenceOrTerms: 'Open Database License (ODbL)',
      collectionDate: params.osmPayload.collectedAt.slice(0, 10),
      coverageQuality: dataCoverageStatus,
      notes: params.osmPayload.statusNote,
    },
    {
      sourceName: 'Owner / Analyst Street Survey Logs',
      sourceType: 'Owner Field Survey',
      licenceOrTerms: 'First-Party Business Workspace Record',
      collectionDate: offlineGapEstimate.latestSurveyDate || 'Pending survey',
      coverageQuality:
        offlineGapEstimate.status === 'validated_estimate' ? 'Moderate' : 'Limited Data Coverage',
      notes:
        offlineGapEstimate.status === 'validated_estimate'
          ? offlineGapEstimate.methodologyNote
          : offlineGapEstimate.limitationsNote,
    },
  ];

  // 6 Structured Plain-English Summary Sections
  const onlineMarketVisibility =
    params.onlinePeers.length > 0
      ? `${params.onlinePeers.length} ${params.category.toLowerCase()} peers appear on Google Maps within ${(params.radiusMeters / 1000).toFixed(1)} km of ${params.areaLabel}. This measures digitally discoverable competitors—not every shop physically operating in local lanes.`
      : `No online-listed ${params.category.toLowerCase()} peers are loaded yet for ${params.areaLabel}. Run Live Discovery to inspect digitally visible competitors alongside physical activity zones.`;

  const commercialActivity =
    overallCommercialPotential === 'Limited Data'
      ? `Open geographic mapping returned limited commercial features (${params.osmPayload.totalFeaturesObserved} signals) for ${params.areaLabel}. Avoid assuming low street activity without checking physical lanes.`
      : `${params.areaLabel} shows ${overallCommercialPotential} independent commercial activity potential based on ${params.osmPayload.totalRetailPolygons} mapped retail/commercial zones, ${params.osmPayload.totalShopsAndAmenities} mapped shops/amenities, and ${params.osmPayload.totalCommercialRoads} commercial road corridors (${highCells.length} high-activity zones, ${mediumCells.length} medium-activity zones).`;

  const marketCoverage =
    dataCoverageStatus === 'Limited Data Coverage'
      ? `Data coverage is currently Limited (${limitedCells.length}/${cells.length} zones have sparse open-map records). Physical validation is essential before drawing conclusions about total store counts.`
      : `Open-map coverage is ${dataCoverageStatus} across ${cells.length - limitedCells.length} of ${cells.length} zones, with independent evidence combining street-corridor density, retail polygons, and tagged shop locations.`;

  const offlineOpportunity =
    offlineGapEstimate.status === 'validated_estimate'
      ? `Based on ${offlineGapEstimate.sampleSegmentCount} street survey segments (${offlineGapEstimate.totalObservedStorefronts} observed storefronts), ~${offlineGapEstimate.estimatedUnlistedPct}% of operating street shops appear unlisted on online maps—translating to an estimated ${offlineGapEstimate.estimatedUnlistedMin}–${offlineGapEstimate.estimatedUnlistedMax} unlisted peers alongside ${params.onlinePeers.length} online-listed competitors (${offlineGapEstimate.confidenceLevelLabel}).`
      : `Offline unlisted shop counts are marked "Insufficient validation" until at least 2 street segments and 5 physical storefronts are logged below. High commercial activity zones with few online category peers (${highCells.filter((c) => c.onlineListedPeerCount <= 1).map((c) => c.label).join(', ') || 'check high-activity cells'}) indicate strong priority corridors to walk and verify.`;

  const potentialWhiteSpaceCells = cells
    .filter(
      (c) =>
        (c.potentialBand === 'High' || c.potentialBand === 'Medium') &&
        c.onlineListedPeerCount <= 1
    )
    .map((c) => c.label);

  const businessImplications: string[] = [
    potentialWhiteSpaceCells.length > 0
      ? `Zones with active retail corridors but low online category listings (${potentialWhiteSpaceCells.slice(0, 3).join(', ')}) suggest either offline-only competitors you cannot see online OR genuine underserved demand.`
      : `Online category listings align closely with mapped retail clusters—meaning digital visibility (reviews, photos, fast WhatsApp response) is the decisive edge.`,
    offlineGapEstimate.status === 'validated_estimate'
      ? `With ~${offlineGapEstimate.estimatedUnlistedPct}% of nearby physical shops missing from online maps, strengthening your Google Business Profile captures high-intent searchers that offline rivals completely miss.`
      : `Do not assume a "0 online peers" zone has zero competition—verify physical storefronts in the top commercial activity cells first.`,
  ];

  const recommendedNextSteps: OfflineMarketIntelligenceReport['sixSectionSummary']['recommendedNextSteps'] = [
    {
      title:
        offlineGapEstimate.status === 'validated_estimate'
          ? 'Capture Search Traffic Missed by Unlisted Shops'
          : 'Log 2 Short Street Walks in Highest-Activity Zones',
      rationale:
        offlineGapEstimate.status === 'validated_estimate'
          ? `Add weekly product photos, starting price bands, and WhatsApp click-to-chat to capture shoppers searching online where ~${offlineGapEstimate.estimatedUnlistedPct}% of physical peers are absent.`
          : `Spend 15 minutes counting open storefronts vs. Google Maps listings in 2 active corridors (${highCells[0]?.label || 'Center'}) to turn activity signals into a validated offline gap estimate.`,
      priority: 'High',
    },
    {
      title:
        potentialWhiteSpaceCells.length > 0
          ? `Run Targeted Local Visibility in ${potentialWhiteSpaceCells[0]}`
          : 'Focus Differentiation on Speed & Repeat Loyalty',
      rationale:
        potentialWhiteSpaceCells.length > 0
          ? `${potentialWhiteSpaceCells[0]} shows open-map commercial footfall with <=1 online category listing—ideal for flyer drops, local WhatsApp broadcasts, or directional signage.`
          : `Both online and street-corridor density are concentrated; avoid price wars and win through faster service, clear bundles, and repeat-buyer WhatsApp follow-ups.`,
      priority: 'Medium',
    },
  ];

  return {
    generatedAt: new Date().toISOString(),
    areaLabel: params.areaLabel,
    center: params.center,
    radiusMeters: params.radiusMeters,
    dataCoverageStatus,
    overallCommercialPotential,
    totalOsmFeaturesObserved: params.osmPayload.totalFeaturesObserved,
    totalOsmShopsAndAmenities: params.osmPayload.totalShopsAndAmenities,
    totalOsmRetailPolygons: params.osmPayload.totalRetailPolygons,
    totalOsmCommercialRoads: params.osmPayload.totalCommercialRoads,
    onlineListedPeersCount: params.onlinePeers.length,
    cells,
    dataSources,
    offlineGapEstimate,
    sixSectionSummary: {
      onlineMarketVisibility,
      commercialActivity,
      marketCoverage,
      offlineOpportunity,
      businessImplications,
      recommendedNextSteps,
    },
  };
}

/**
 * Re-computes Layer 3 statistical gap estimation & summary copy cleanly whenever surveys change.
 */
export function recomputeOfflineReportWithSurveys(
  report: OfflineMarketIntelligenceReport,
  surveys: FieldSurveyObservation[]
): OfflineMarketIntelligenceReport {
  const offlineGapEstimate = computeStatisticalListingGap({
    surveys,
    onlineListedPeersCount: report.onlineListedPeersCount,
    totalGridCells: Math.max(1, report.cells.length),
  });

  const highCells = report.cells.filter((c) => c.potentialBand === 'High');
  const potentialWhiteSpaceCells = report.cells
    .filter(
      (c) =>
        (c.potentialBand === 'High' || c.potentialBand === 'Medium') &&
        c.onlineListedPeerCount <= 1
    )
    .map((c) => c.label);

  const offlineOpportunity =
    offlineGapEstimate.status === 'validated_estimate'
      ? `Based on ${offlineGapEstimate.sampleSegmentCount} street survey segments (${offlineGapEstimate.totalObservedStorefronts} observed storefronts), ~${offlineGapEstimate.estimatedUnlistedPct}% of operating street shops appear unlisted on online maps—translating to an estimated ${offlineGapEstimate.estimatedUnlistedMin}–${offlineGapEstimate.estimatedUnlistedMax} unlisted peers alongside ${report.onlineListedPeersCount} online-listed competitors (${offlineGapEstimate.confidenceLevelLabel}).`
      : `Offline unlisted shop counts are marked "Insufficient validation" until at least 2 street segments and 5 physical storefronts are logged below. High commercial activity zones (${highCells.slice(0, 2).map((c) => c.label).join(', ') || 'center corridors'}) show priority corridors to verify.`;

  const updatedSources = report.dataSources.map((ds) =>
    ds.sourceType === 'Owner Field Survey'
      ? {
          ...ds,
          collectionDate: offlineGapEstimate.latestSurveyDate || 'Pending survey',
          coverageQuality:
            offlineGapEstimate.status === 'validated_estimate'
              ? ('Moderate' as const)
              : ('Limited Data Coverage' as const),
          notes:
            offlineGapEstimate.status === 'validated_estimate'
              ? offlineGapEstimate.methodologyNote
              : offlineGapEstimate.limitationsNote,
        }
      : ds
  );

  return {
    ...report,
    offlineGapEstimate,
    dataSources: updatedSources,
    sixSectionSummary: {
      ...report.sixSectionSummary,
      offlineOpportunity,
      businessImplications: [
        potentialWhiteSpaceCells.length > 0
          ? `Zones with active retail corridors but low online category listings (${potentialWhiteSpaceCells.slice(0, 3).join(', ')}) suggest either offline-only competitors you cannot see online OR genuine underserved demand.`
          : `Online category listings align closely with mapped retail clusters—meaning digital visibility (reviews, photos, fast WhatsApp response) is the decisive edge.`,
        offlineGapEstimate.status === 'validated_estimate'
          ? `With ~${offlineGapEstimate.estimatedUnlistedPct}% of nearby physical shops missing from online maps, strengthening your Google Business Profile captures high-intent searchers that offline rivals completely miss.`
          : `Do not assume a "0 online peers" zone has zero competition—verify physical storefronts in the top commercial activity cells first.`,
      ],
    },
  };
}

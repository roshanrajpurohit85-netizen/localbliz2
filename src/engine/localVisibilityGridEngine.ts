import {
  DiscoveredCompetitor,
  LocalVisibilityGridCell,
  LocalVisibilityGridSnapshot,
} from '../types/business';

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 100) / 100;
}

const DIRECTION_3X3 = [
  ['NW Edge', 'North Zone', 'NE Edge'],
  ['West Zone', 'Business Center', 'East Zone'],
  ['SW Edge', 'South Zone', 'SE Edge'],
];

/**
 * Generates an honest, transparent Geographical Competitor-Density & Proximity Grid
 * around the user's resolved business coordinates. Does NOT claim to measure Google Search rank.
 */
export function buildCompetitorDensityGrid(params: {
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
  areaLabel: string;
  searchKeywords: string;
  gridSize: 3 | 5;
  competitors: DiscoveredCompetitor[];
}): LocalVisibilityGridSnapshot {
  const radiusKm = Math.max(0.5, params.radiusMeters / 1000);
  const stepKm = (radiusKm * 0.8) / Math.floor(params.gridSize / 2);
  const cellRadiusKm = Math.max(0.35, stepKm * 0.72);
  const half = Math.floor(params.gridSize / 2);

  const cosLat = Math.max(0.2, Math.cos((params.centerLat * Math.PI) / 180));
  const degPerKmLat = 1 / 111.32;
  const degPerKmLng = 1 / (111.32 * cosLat);

  const geocodedPeers = params.competitors.filter(
    (c) => typeof c.lat === 'number' && typeof c.lng === 'number'
  );

  const cells: LocalVisibilityGridCell[] = [];

  for (let r = 0; r < params.gridSize; r++) {
    for (let c = 0; c < params.gridSize; c++) {
      // North is row 0 (+lat), South is row max (-lat)
      const northOffsetKm = (half - r) * stepKm;
      const eastOffsetKm = (c - half) * stepKm;

      const cellLat = Number((params.centerLat + northOffsetKm * degPerKmLat).toFixed(6));
      const cellLng = Number((params.centerLng + eastOffsetKm * degPerKmLng).toFixed(6));
      const distanceFromCenterKm = haversineDistanceKm(
        params.centerLat,
        params.centerLng,
        cellLat,
        cellLng
      );

      const nearbyPeers = geocodedPeers.filter((peer) => {
        const d = haversineDistanceKm(cellLat, cellLng, peer.lat!, peer.lng!);
        return d <= cellRadiusKm;
      });

      const directCount = nearbyPeers.filter((p) => p.competitorType === 'direct').length;
      const indirectCount = nearbyPeers.filter((p) => p.competitorType !== 'direct').length;
      const nearbyTotalCount = nearbyPeers.length;

      const rated = nearbyPeers.filter((p) => typeof p.publicRating === 'number');
      const avgPeerRating =
        rated.length > 0
          ? Number(
              (rated.reduce((s, p) => s + (p.publicRating ?? 0), 0) / rated.length).toFixed(1)
            )
          : null;

      let densityLevel: LocalVisibilityGridCell['densityLevel'] = 'Uncontested';
      if (directCount >= 3 || nearbyTotalCount >= 5) densityLevel = 'Dense';
      else if (directCount >= 2 || nearbyTotalCount >= 3) densityLevel = 'Clustered';
      else if (nearbyTotalCount >= 1) densityLevel = 'Moderate';

      const sortedClosest = [...nearbyPeers].sort(
        (a, b) =>
          haversineDistanceKm(cellLat, cellLng, a.lat!, a.lng!) -
          haversineDistanceKm(cellLat, cellLng, b.lat!, b.lng!)
      );

      const label =
        params.gridSize === 3
          ? DIRECTION_3X3[r][c]
          : r === half && c === half
            ? 'Business Center'
            : `R${r + 1}·C${c + 1}`;

      const interpretation =
        densityLevel === 'Uncontested'
          ? `0 discovered peers within ${cellRadiusKm.toFixed(1)} km of this point — potential underserved catchment.`
          : densityLevel === 'Moderate'
            ? `${nearbyTotalCount} nearby peer (${directCount} direct) within ${cellRadiusKm.toFixed(1)} km — balanced local presence.`
            : `${nearbyTotalCount} nearby peers (${directCount} direct) concentrated here — requires clear differentiation.`;

      cells.push({
        row: r,
        col: c,
        label,
        lat: cellLat,
        lng: cellLng,
        distanceFromCenterKm,
        nearbyTotalCount,
        directCount,
        indirectCount,
        avgPeerRating,
        densityLevel,
        topPeerName: sortedClosest[0]?.name ?? null,
        interpretation,
      });
    }
  }

  return {
    id: `grid-${Date.now()}`,
    createdAt: new Date().toISOString(),
    areaLabel: params.areaLabel,
    centerLat: params.centerLat,
    centerLng: params.centerLng,
    radiusMeters: params.radiusMeters,
    gridSize: params.gridSize,
    searchKeywords: params.searchKeywords,
    totalDiscovered: geocodedPeers.length,
    uncontestedZones: cells.filter((x) => x.densityLevel === 'Uncontested').length,
    clusteredZones: cells.filter((x) => x.densityLevel === 'Clustered' || x.densityLevel === 'Dense').length,
    cells,
  };
}

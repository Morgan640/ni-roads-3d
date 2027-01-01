/**
 * Northern Ireland — All 6 Counties geographic definitions & instant county detection.
 * Used for:
 * - Dynamic top-left HUD county name & county-specific road progress counter
 * - Auto-loading roads when travelling across county borders (e.g. Antrim -> Londonderry)
 * - Full-game offline download across all 6 NI counties
 */

export const NI_COUNTIES = [
  {
    id: 'antrim',
    name: 'County Antrim',
    shortName: 'Co. Antrim',
    center: [54.8645, -6.2768],
    bbox: [54.48, -6.58, 55.26, -5.68],
    // Simplified accurate geographic boundary polygon [lat, lng]
    polygon: [
      [55.26, -6.54], [55.26, -6.02], [55.02, -5.78], [54.86, -5.68],
      [54.68, -5.72], [54.59, -5.92], [54.50, -6.06], [54.48, -6.30],
      [54.62, -6.42], [54.78, -6.50], [54.96, -6.55], [55.14, -6.58]
    ]
  },
  {
    id: 'londonderry',
    name: 'County Londonderry',
    shortName: 'Co. Londonderry',
    center: [54.9500, -6.8800],
    bbox: [54.68, -7.42, 55.22, -6.46],
    polygon: [
      [55.22, -7.02], [55.18, -6.56], [54.98, -6.54], [54.76, -6.48],
      [54.68, -6.60], [54.72, -6.96], [54.82, -7.18], [54.96, -7.40],
      [55.08, -7.32]
    ]
  },
  {
    id: 'down',
    name: 'County Down',
    shortName: 'Co. Down',
    center: [54.3800, -5.8500],
    bbox: [54.02, -6.36, 54.69, -5.42],
    polygon: [
      [54.69, -5.92], [54.68, -5.52], [54.45, -5.42], [54.22, -5.55],
      [54.02, -6.02], [54.10, -6.32], [54.32, -6.34], [54.49, -6.28],
      [54.59, -5.94]
    ]
  },
  {
    id: 'armagh',
    name: 'County Armagh',
    shortName: 'Co. Armagh',
    center: [54.3500, -6.6500],
    bbox: [54.06, -6.88, 54.54, -6.28],
    polygon: [
      [54.54, -6.60], [54.51, -6.30], [54.32, -6.32], [54.10, -6.34],
      [54.06, -6.62], [54.18, -6.86], [54.40, -6.84]
    ]
  },
  {
    id: 'tyrone',
    name: 'County Tyrone',
    shortName: 'Co. Tyrone',
    center: [54.6000, -7.2800],
    bbox: [54.34, -7.82, 54.92, -6.54],
    polygon: [
      [54.92, -7.42], [54.82, -7.16], [54.72, -6.94], [54.68, -6.58],
      [54.52, -6.56], [54.40, -6.84], [54.34, -7.14], [54.46, -7.46],
      [54.60, -7.80], [54.80, -7.72]
    ]
  },
  {
    id: 'fermanagh',
    name: 'County Fermanagh',
    shortName: 'Co. Fermanagh',
    center: [54.3500, -7.6400],
    bbox: [54.10, -8.18, 54.58, -7.12],
    polygon: [
      [54.58, -7.82], [54.46, -7.44], [54.34, -7.14], [54.14, -7.20],
      [54.10, -7.64], [54.22, -8.06], [54.48, -8.16]
    ]
  }
];

function pointInPolygon(lat, lng, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = ((yi > lng) !== (yj > lng)) &&
      (lat < ((xj - xi) * (lng - yi)) / ((yj - yi) || 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

export function findCountyById(id) {
  return NI_COUNTIES.find((c) => c.id === id) || NI_COUNTIES[0];
}

export function findCountyByName(name) {
  if (!name) return NI_COUNTIES[0];
  const lower = String(name).toLowerCase();
  return NI_COUNTIES.find((c) => c.name.toLowerCase() === lower || c.shortName.toLowerCase() === lower || c.id === lower) || NI_COUNTIES[0];
}

/**
 * Detect which of the 6 Northern Ireland counties a GPS coordinate is in.
 * Uses polygon containment first, then falls back cleanly to nearest county center.
 */
export function detectNICounty(lat, lng) {
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (!Number.isFinite(nLat) || !Number.isFinite(nLng)) return NI_COUNTIES[0];

  for (const county of NI_COUNTIES) {
    if (pointInPolygon(nLat, nLng, county.polygon)) {
      return county;
    }
  }

  let best = NI_COUNTIES[0];
  let bestDistSq = Infinity;
  for (const county of NI_COUNTIES) {
    const dLat = nLat - county.center[0];
    const dLng = (nLng - county.center[1]) * 0.58;
    const dSq = dLat * dLat + dLng * dLng;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = county;
    }
  }
  return best;
}

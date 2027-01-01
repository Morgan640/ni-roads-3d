/**
 * Overpass API & IndexedDB Road Loader for ALL 6 Counties of Northern Ireland.
 * - Fetches ALL walkable & drivable roads including cul-de-sacs, housing estates,
 *   closes, courts, living streets, lanes, and arterial roads.
 * - Tags every road with its Northern Ireland county (Antrim, Londonderry, Down,
 *   Armagh, Tyrone, Fermanagh) so the top-left HUD updates dynamically as you travel!
 * - Persists downloaded counties in IndexedDB so playing offline uses minimal battery.
 */

import { classifyArea } from './data/ni-roads.js';
import { NI_COUNTIES, findCountyById, detectNICounty } from './data/counties.js';

const ROADS_CACHE_KEY = 'ballymena_osm_roads_v3';
const IDB_NAME = 'ni_roads_offline_db_v1';
const IDB_STORE = 'county_roads';
const CACHE_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 21; // 21 days

const OVERPASS_ENDPOINTS = [
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass-api.de/api/interpreter'
];

// Default starter bbox around Ballymena, Broughshane, Ahoghill, Cullybackey & Kells
const LOCAL_BBOX = [54.7850, -6.4600, 54.9350, -6.1100];

function haversineKm(a, b) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function slugify(str) {
  return String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function pickCategory(tags) {
  const hw = tags.highway || 'residential';
  if (hw === 'motorway' || hw === 'motorway_link') return 'motorway';
  if (hw === 'trunk' || hw === 'trunk_link') return 'trunk';
  if (hw === 'primary' || hw === 'primary_link') return 'primary';
  if (hw === 'secondary' || hw === 'secondary_link') return 'secondary';
  if (hw === 'tertiary' || hw === 'tertiary_link') return 'tertiary';
  if (hw === 'pedestrian' || hw === 'living_street') return 'pedestrian';
  if (hw === 'unclassified') return 'unclassified';
  if (hw === 'service') return 'service';
  return 'residential';
}

function pickCode(tags, category) {
  if (tags.ref) return tags.ref.split(';')[0].trim().slice(0, 6);
  if (category === 'motorway') return 'M';
  if (category === 'primary' || category === 'secondary' || category === 'tertiary') return 'RD';
  if (category === 'pedestrian') return 'WK';
  if (category === 'service') return 'LN';
  return 'ST';
}

// ── IndexedDB Helpers (large offline storage for all 6 NI counties) ──────────
function openRoadsDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'countyId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveCountyRoadsToDb(countyId, roads) {
  try {
    const db = await openRoadsDb();
    if (!db) return;
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put({
        countyId,
        timestamp: Date.now(),
        count: roads.length,
        roads
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (_) {}
}

export async function loadAllCachedCountyRoads() {
  const byId = new Map();
  const cachedCounties = [];
  try {
    const db = await openRoadsDb();
    if (db) {
      const records = await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
      for (const rec of records) {
        if (!rec || !Array.isArray(rec.roads)) continue;
        cachedCounties.push(rec.countyId);
        for (const r of rec.roads) {
          if (r && r.id && !byId.has(r.id)) {
            byId.set(r.id, r);
          }
        }
      }
    }
  } catch (_) {}

  // Also include legacy localStorage cache if present
  const legacy = loadCachedRoads();
  if (legacy && Array.isArray(legacy.roads)) {
    for (const r of legacy.roads) {
      if (r && r.id && !byId.has(r.id)) {
        byId.set(r.id, r);
      }
    }
  }

  return {
    roads: Array.from(byId.values()),
    cachedCounties
  };
}

export async function clearAllCachedCountyRoads() {
  clearCachedRoads();
  try {
    const db = await openRoadsDb();
    if (!db) return;
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (_) {}
}

export function loadCachedRoads() {
  try {
    const raw = localStorage.getItem(ROADS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.roads) || parsed.roads.length < 100) return null;
    return parsed;
  } catch (_) {
    return null;
  }
}

export function isCacheFresh(cached) {
  if (!cached || !cached.timestamp) return false;
  return (Date.now() - cached.timestamp) < CACHE_MAX_AGE_MS;
}

export function clearCachedRoads() {
  try {
    localStorage.removeItem(ROADS_CACHE_KEY);
  } catch (_) {}
}

/** Convert raw Overpass JSON elements into grouped, clean road objects (incl. cul-de-sacs & housing estates!) */
function processOverpassElements(elements, fallbackCountyName = null) {
  const groups = new Map();

  for (const el of elements) {
    if (el.type !== 'way' || !el.geometry || el.geometry.length < 2) continue;
    const tags = el.tags || {};

    // Skip private driveways & car park aisles, keep all estate streets, cul-de-sacs & lanes
    if (tags.service === 'parking_aisle' || tags.service === 'driveway') continue;
    if (tags.access === 'private' && tags.highway === 'service') continue;

    const coords = el.geometry
      .filter((pt) => pt && Number.isFinite(Number(pt.lat)) && Number.isFinite(Number(pt.lon)))
      .map((pt) => [
        Number(Number(pt.lat).toFixed(5)),
        Number(Number(pt.lon).toFixed(5))
      ]);
    if (coords.length < 2) continue;

    const mid = coords[Math.floor(coords.length / 2)];
    const countyObj = detectNICounty(mid[0], mid[1]);
    const county = fallbackCountyName || countyObj.name;
    const localArea = countyObj.id === 'antrim' ? classifyArea(mid[0], mid[1]) : countyObj.shortName;

    let name = String(tags.name || '').trim().slice(0, 120);
    if (!name) {
      // Capture unnamed residential cul-de-sacs & estate spurs so no estate road is missed!
      if (tags.highway === 'residential' || tags.highway === 'living_street') {
        const gridTag = `${Math.round(mid[0] * 400)}-${Math.round(mid[1] * 400)}`;
        name = `${localArea} Close (${gridTag})`;
      } else {
        continue;
      }
    }

    const key = `${countyObj.id}::${localArea}::${name.toLowerCase()}`;

    if (!groups.has(key)) {
      const category = pickCategory(tags);
      groups.set(key, {
        id: `${countyObj.id}-${slugify(localArea)}-${slugify(name)}`,
        code: pickCode(tags, category),
        name,
        area: localArea,
        county,
        category,
        segments: [],
        lengthKm: 0
      });
    }

    const group = groups.get(key);
    group.segments.push(coords);
    for (let i = 0; i < coords.length - 1; i++) {
      group.lengthKm += haversineKm(coords[i], coords[i + 1]);
    }
    if (tags.ref && (group.code === 'ST' || group.code === 'LN')) {
      group.code = pickCode(tags, group.category);
    }
  }

  const roads = [];
  for (const g of groups.values()) {
    if (g.lengthKm < 0.02) continue;
    g.lengthKm = Number(g.lengthKm.toFixed(2));
    g.coords = g.segments.reduce((best, seg) => (seg.length > best.length ? seg : best), g.segments[0]);
    roads.push(g);
  }

  roads.sort((a, b) => a.county.localeCompare(b.county) || a.area.localeCompare(b.area) || a.name.localeCompare(b.name));
  return roads;
}

async function fetchFromEndpoint(endpoint, body, minRoads = 10, fallbackCountyName = null, externalSignal = null) {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), 38000);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body,
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const roads = processOverpassElements(json.elements || [], fallbackCountyName);
    if (roads.length < minRoads) throw new Error('Too few roads returned');
    return roads;
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onAbort);
  }
}

function buildOverpassQueryForBbox(bboxStr) {
  // Captures ALL roads, residential estates, cul-de-sacs, living streets, pedestrian ways & lanes
  return `
[out:json][timeout:35];
(
  way["highway"~"^(motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|unclassified|residential|living_street|pedestrian|service|road)$"]["name"](${bboxStr});
  way["highway"~"^(residential|living_street)$"][!"name"](${bboxStr});
);
out geom;
`.trim();
}

/**
 * Fetch ALL roads (including cul-de-sacs & housing estates) for a specific Northern Ireland county.
 */
export async function fetchRoadsForCounty(countyId, onStatus, signal = null) {
  const county = findCountyById(countyId);
  const [s, w, n, e] = county.bbox;
  const bboxStr = `${s.toFixed(4)},${w.toFixed(4)},${n.toFixed(4)},${e.toFixed(4)}`;
  const body = `data=${encodeURIComponent(buildOverpassQueryForBbox(bboxStr))}`;
  onStatus?.(`Downloading ${county.name} roads & estates…`);

  try {
    const roads = await Promise.any(
      OVERPASS_ENDPOINTS.map((ep) => fetchFromEndpoint(ep, body, 40, county.name, signal))
    );
    await saveCountyRoadsToDb(county.id, roads);
    return roads;
  } catch (err) {
    console.warn(`Overpass fetch failed for ${county.name}:`, err);
    return null;
  }
}

/**
 * Download ALL 6 Northern Ireland counties' roads (including cul-de-sacs & estates) into IndexedDB.
 */
export async function fetchAllNorthernIrelandRoads(onProgress = () => {}, signal = null) {
  const allById = new Map();
  let completedCounties = 0;

  for (const county of NI_COUNTIES) {
    if (signal?.aborted) break;
    onProgress({
      county: county.name,
      doneCounties: completedCounties,
      totalCounties: NI_COUNTIES.length
    });
    const roads = await fetchRoadsForCounty(county.id, null, signal);
    if (roads && roads.length) {
      for (const r of roads) {
        if (!allById.has(r.id)) allById.set(r.id, r);
      }
    }
    completedCounties += 1;
    onProgress({
      county: county.name,
      doneCounties: completedCounties,
      totalCounties: NI_COUNTIES.length,
      totalRoads: allById.size
    });
  }

  return Array.from(allById.values());
}

/**
 * Fetch ALL local roads & housing estate cul-de-sacs around Ballymena / Antrim.
 */
export async function fetchAllLocalRoads(onStatus) {
  const bboxStr = LOCAL_BBOX.map((n) => n.toFixed(4)).join(',');
  const body = `data=${encodeURIComponent(buildOverpassQueryForBbox(bboxStr))}`;
  onStatus?.('Loading all local streets, estates & cul-de-sacs…');

  try {
    const roads = await Promise.any(OVERPASS_ENDPOINTS.map((ep) => fetchFromEndpoint(ep, body, 100, 'County Antrim')));
    await saveCountyRoadsToDb('antrim_local', roads);
    try {
      localStorage.setItem(ROADS_CACHE_KEY, JSON.stringify({
        timestamp: Date.now(),
        count: roads.length,
        roads
      }));
    } catch (_) {}
    return roads;
  } catch (err) {
    console.warn('All Overpass mirrors failed:', err);
    return null;
  }
}

/**
 * Interpolate evenly spaced sample points (~stepMeters apart) along all segments of a road.
 */
export function buildRoadSamples(road, stepMeters = 18) {
  const segments = road.segments && road.segments.length ? road.segments : [road.coords];
  const samples = [];
  const stepKm = stepMeters / 1000;

  for (const seg of segments) {
    if (!seg || seg.length < 2) continue;
    samples.push(seg[0]);
    for (let i = 0; i < seg.length - 1; i++) {
      const a = seg[i];
      const b = seg[i + 1];
      const dist = haversineKm(a, b);
      if (dist <= 0.001) continue;
      const steps = Math.max(1, Math.floor(dist / stepKm));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        samples.push([
          a[0] + (b[0] - a[0]) * t,
          a[1] + (b[1] - a[1]) * t
        ]);
      }
    }
  }
  return samples;
}

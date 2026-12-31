/**
 * Overpass API loader for ALL real roads/streets in Ballymena, Broughshane & Ahoghill.
 * - Fetches live from OpenStreetMap Overpass API (with mirror fallbacks).
 * - Merges split OSM ways sharing the same (name, area) into one clean trackable road.
 * - Caches the full road set in localStorage so future launches are instant & offline-ready.
 */

import { classifyArea } from './data/ni-roads.js';

const ROADS_CACHE_KEY = 'ballymena_osm_roads_v3';
const CACHE_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

const OVERPASS_ENDPOINTS = [
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass-api.de/api/interpreter'
];

// Wide bbox covering ALL Ballymena estates (Ballee, Ballykeel, Dunclug, Harryville, Galgorm),
// Ahoghill & Gracehill, Broughshane & outskirts, Cullybackey, and Kells & Connor
const BBOX = '54.7850,-6.4600,54.9350,-6.1100';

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
  return str.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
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

/** Convert raw Overpass JSON elements into grouped, clean road objects */
function processOverpassElements(elements) {
  const groups = new Map();

  for (const el of elements) {
    if (el.type !== 'way' || !el.geometry || el.geometry.length < 2) continue;
    const tags = el.tags || {};
    const name = String(tags.name || '').trim().slice(0, 120);
    if (!name) continue;

    // Skip private driveways & car park aisles, keep all named estate streets & lanes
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
    const area = classifyArea(mid[0], mid[1]);
    const key = `${area}::${name.toLowerCase()}`;

    if (!groups.has(key)) {
      const category = pickCategory(tags);
      groups.set(key, {
        id: `${slugify(area)}-${slugify(name)}`,
        code: pickCode(tags, category),
        name,
        area,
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

  roads.sort((a, b) => a.area.localeCompare(b.area) || a.name.localeCompare(b.name));
  return roads;
}

async function fetchFromEndpoint(endpoint, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body,
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const roads = processOverpassElements(json.elements || []);
    if (roads.length < 100) throw new Error('Too few roads returned');
    return roads;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetch ALL named roads & housing estate streets in Ballymena, Broughshane & Ahoghill.
 * Races all Overpass mirrors in parallel so the fastest one wins immediately.
 */
export async function fetchAllLocalRoads(onStatus) {
  const query = `
[out:json][timeout:35];
(
  way["highway"~"^(motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|unclassified|residential|living_street|pedestrian|service)$"]["name"](${BBOX});
);
out geom;
`.trim();

  const body = `data=${encodeURIComponent(query)}`;
  onStatus?.('Loading all Ballymena, Broughshane & Ahoghill streets…');

  try {
    const roads = await Promise.any(OVERPASS_ENDPOINTS.map((ep) => fetchFromEndpoint(ep, body)));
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
 * Used for super accurate 90% completion tracking with pavement wiggle room!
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

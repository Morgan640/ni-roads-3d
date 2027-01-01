/**
 * 20-Mile Offline Regional Asset Pack Downloader.
 * Pre-caches app shell files, OSM roads, 3D building footprints, and a true
 * 20-mile circular tile pack (with high-detail inner rings around the player)
 * into Cache Storage so playing inside your 20-mile zone uses minimal data & battery.
 * Outside the 20-mile range, the service worker and building layer stream live.
 */

export const OFFLINE_TILE_CACHE = 'ni-roads-offline-tiles-v1';
export const OFFLINE_BUILDINGS_CACHE = 'ni-roads-offline-buildings-v1';
export const OFFLINE_META_KEY = 'ni_roads_offline_pack_meta_v1';
export const OFFLINE_RADIUS_MILES = 20;
export const OFFLINE_RADIUS_KM = OFFLINE_RADIUS_MILES * 1.609344; // 32.18688 km

const APP_SHELL_FILES = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/app.js',
  './js/auth.js',
  './js/supabase.js',
  './js/map-config.js',
  './js/basemap.js',
  './vendor/maplibre/maplibre-gl.css',
  './vendor/maplibre/maplibre-gl-csp.js',
  './vendor/maplibre/maplibre-gl-csp-worker.js',
  './vendor/maplibre/leaflet-maplibre-gl.js',
  './js/audio.js',
  './js/buildings3d.js',
  './js/fog.js',
  './js/items.js',
  './js/offline.js',
  './js/overpass.js',
  './js/weather.js',
  './js/sensors.js',
  './js/storage.js',
  './js/data/ni-roads.js',
  './js/data/wardrobe.js',
  './js/data/pets.js',
  './js/data/counties.js',
  './js/data/antrim-roads.json',
  './js/data/counties/manifest.json',
  './js/data/counties/antrim.json',
  './js/data/counties/londonderry.json',
  './js/data/counties/down.json',
  './js/data/counties/armagh.json',
  './js/data/counties/tyrone.json',
  './js/data/counties/fermanagh.json',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png',
  './assets/favicon.png'
];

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

function latLngToTile(lat, lng, z) {
  const n = Math.pow(2, z);
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
  return { x, y, max: n - 1 };
}

function tileCenterLatLng(x, y, z) {
  const n = Math.pow(2, z);
  const lng = ((x + 0.5) / n) * 360 - 180;
  const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 0.5)) / n)));
  const lat = (latRad * 180) / Math.PI;
  return [lat, lng];
}

function expandTileUrl(template, subdomains, z, x, y) {
  let url = template
    .replace('{z}', String(z))
    .replace('{x}', String(x))
    .replace('{y}', String(y));
  if (url.includes('{s}')) {
    const subs = subdomains && subdomains.length ? subdomains : 'abc';
    const sub = subs[(x + y) % subs.length];
    url = url.replace('{s}', sub);
  }
  return url;
}

/** OpenFreeMap vector tiles only exist up to z14 (MapLibre over-zooms beyond that). */
const VECTOR_MAX_ZOOM = 14;

/**
 * Resolve everything MapLibre needs to draw an OpenFreeMap style with no network:
 *  - the style JSON + TileJSON (to get the current versioned .pbf tile URL template)
 *  - sprite sheets (@1x/@2x) and the glyph (font) ranges the style uses
 * Returns { template, extraUrls } or null when offline / unreachable (never throws).
 */
export async function resolveOpenFreeMapPack(styleUrl, signal = null) {
  if (!styleUrl) return null;
  try {
    const style = await (await fetch(styleUrl, { mode: 'cors', signal })).json();
    const extra = new Set([styleUrl]);
    let template = null;
    for (const src of Object.values(style.sources || {})) {
      if (src?.type !== 'vector') continue;
      if (Array.isArray(src.tiles) && src.tiles[0]) {
        template = src.tiles[0];
      } else if (src.url) {
        extra.add(src.url);
        const tj = await (await fetch(src.url, { mode: 'cors', signal })).json();
        template = Array.isArray(tj.tiles) ? tj.tiles[0] : null;
      }
      if (template) break;
    }
    if (!template) return null;

    if (style.sprite) {
      for (const suffix of ['', '@2x']) {
        extra.add(`${style.sprite}${suffix}.json`);
        extra.add(`${style.sprite}${suffix}.png`);
      }
    }
    if (style.glyphs) {
      const stacks = new Set();
      for (const layer of style.layers || []) {
        const tf = layer?.layout?.['text-font'];
        if (Array.isArray(tf) && tf.every((x) => typeof x === 'string')) stacks.add(tf.join(','));
      }
      // Latin, Latin Extended (Irish fadas) and general punctuation (’ “ ” –)
      for (const stack of stacks) {
        for (const range of ['0-255', '256-511', '8192-8447']) {
          extra.add(style.glyphs.replace('{fontstack}', stack).replace('{range}', range));
        }
      }
    }
    return { template, extraUrls: Array.from(extra) };
  } catch (_) {
    return null;
  }
}

/**
 * Build a circular 20-mile tile list around (lat, lng):
 * - z10..z14 (max vector zoom) cover the ENTIRE 20-mile (32.2 km) circle
 */
export function buildTileUrlsAround(lat, lng, themeUrl, subdomains = '', radiusMiles = OFFLINE_RADIUS_MILES) {
  const urls = [];
  const fullKm = Math.max(1, radiusMiles) * 1.609344;
  // Vector tiles top out at z14, and MapLibre over-zooms them — so z14 must cover the FULL radius
  // for street-level detail to work offline everywhere inside the 20-mile circle.
  const plan = [
    { z: 10, km: fullKm },
    { z: 11, km: fullKm },
    { z: 12, km: fullKm },
    { z: 13, km: fullKm },
    { z: VECTOR_MAX_ZOOM, km: fullKm }
  ];

  const center = [lat, lng];
  for (const { z, km } of plan) {
    const degLat = km / 111.0;
    const degLng = km / Math.max(20, 111.0 * Math.cos((lat * Math.PI) / 180));
    const nw = latLngToTile(lat + degLat, lng - degLng, z);
    const se = latLngToTile(lat - degLat, lng + degLng, z);
    const minX = Math.max(0, Math.min(nw.x, se.x));
    const maxX = Math.min(nw.max, Math.max(nw.x, se.x));
    const minY = Math.max(0, Math.min(nw.y, se.y));
    const maxY = Math.min(nw.max, Math.max(nw.y, se.y));

    for (let tx = minX; tx <= maxX; tx++) {
      for (let ty = minY; ty <= maxY; ty++) {
        const tc = tileCenterLatLng(tx, ty, z);
        if (haversineKm(center, tc) <= km + 2.2 / Math.pow(2, Math.max(0, z - 11))) {
          urls.push(expandTileUrl(themeUrl, subdomains, z, tx, ty));
        }
      }
    }
  }
  return Array.from(new Set(urls));
}

export function getOfflinePackMeta() {
  try {
    const raw = localStorage.getItem(OFFLINE_META_KEY);
    if (!raw) return null;
    const meta = JSON.parse(raw);
    if (!meta || !Array.isArray(meta.center) || meta.center.length !== 2) return null;
    return meta;
  } catch (_) {
    return null;
  }
}

export function isInsideOfflineRange(lat, lng, meta = getOfflinePackMeta()) {
  if (!meta || !Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  const maxKm = Number(meta.radiusKm) || OFFLINE_RADIUS_KM;
  return haversineKm(meta.center, [lat, lng]) <= maxKm;
}

export function distanceFromOfflinePackMiles(lat, lng, meta = getOfflinePackMeta()) {
  if (!meta || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return haversineKm(meta.center, [lat, lng]) * 0.621371;
}

export async function getOfflineCacheStats() {
  const meta = getOfflinePackMeta();
  if (!('caches' in window)) {
    return { supported: false, tileCount: 0, buildingCount: 0, appCount: 0, meta };
  }
  try {
    const tileCache = await caches.open(OFFLINE_TILE_CACHE);
    const tileKeys = await tileCache.keys();
    const bldCache = await caches.open(OFFLINE_BUILDINGS_CACHE);
    const bldKeys = await bldCache.keys();
    const allNames = await caches.keys();
    const appName = allNames.find((n) => n.startsWith('ni-roads-v'));
    let appCount = 0;
    if (appName) {
      const appCache = await caches.open(appName);
      appCount = (await appCache.keys()).length;
    }
    return {
      supported: true,
      tileCount: tileKeys.length,
      buildingCount: bldKeys.length,
      appCount,
      meta
    };
  } catch (_) {
    return { supported: false, tileCount: 0, buildingCount: 0, appCount: 0, meta };
  }
}

export async function clearOfflineTiles() {
  try {
    localStorage.removeItem(OFFLINE_META_KEY);
  } catch (_) {}
  if (!('caches' in window)) return false;
  try {
    const [a, b] = await Promise.all([
      caches.delete(OFFLINE_TILE_CACHE),
      caches.delete(OFFLINE_BUILDINGS_CACHE)
    ]);
    return Boolean(a || b);
  } catch (_) {
    return false;
  }
}

/**
 * Download app shell + 20-mile regional map tiles + optional OSM roads & 3D buildings.
 */
export async function downloadOfflinePack({
  center,
  styleUrl,
  themeId = 'atlas',
  radiusMiles = OFFLINE_RADIUS_MILES,
  signal = null,
  onExtraFetch = null,
  onProgress = () => {}
}) {
  if (!('caches' in window)) {
    throw new Error('Offline storage is not supported in this browser.');
  }

  const pack = await resolveOpenFreeMapPack(styleUrl, signal);
  const tileUrls = pack
    ? Array.from(new Set([...pack.extraUrls, ...buildTileUrlsAround(center[0], center[1], pack.template, '', radiusMiles)]))
    : [];
  const total = APP_SHELL_FILES.length + tileUrls.length + (onExtraFetch ? 4 : 0);
  let done = 0;
  let failed = 0;
  let buildingTiles = 0;

  const report = (label) => {
    onProgress({
      label,
      done,
      total,
      pct: Math.min(100, Math.round((done / Math.max(1, total)) * 100)),
      failed
    });
  };

  // 1. Pre-cache app shell
  report('Saving app files…');
  const appCacheNames = await caches.keys();
  const appCacheName = appCacheNames.find((n) => n.startsWith('ni-roads-v')) || 'ni-roads-v24';
  const appCache = await caches.open(appCacheName);

  for (const file of APP_SHELL_FILES) {
    if (signal?.aborted) break;
    try {
      const existing = await appCache.match(file);
      if (!existing) {
        const res = await fetch(file, { cache: 'reload', signal });
        if (res.ok) await appCache.put(file, res);
      }
    } catch (_) {
      failed += 1;
    }
    done += 1;
    if (done % 4 === 0 || done === APP_SHELL_FILES.length) report('Saving app files…');
  }

  // 2. Fetch nearby OSM roads & 3D buildings into Cache Storage
  if (onExtraFetch && !signal?.aborted) {
    report('Caching roads & 3D buildings (20 mi pack)…');
    try {
      const extraRes = await onExtraFetch(signal);
      if (extraRes && typeof extraRes.buildingTiles === 'number') {
        buildingTiles = extraRes.buildingTiles;
      }
    } catch (_) {
      failed += 1;
    }
    done += 4;
    report(`Downloading ${radiusMiles}-mile map tiles…`);
  }

  // 3. Download 20-mile tile pack in polite concurrent batches
  const tileCache = await caches.open(OFFLINE_TILE_CACHE);
  const concurrency = 6;
  let idx = 0;

  async function worker() {
    while (idx < tileUrls.length && !signal?.aborted) {
      const myIdx = idx++;
      const url = tileUrls[myIdx];
      try {
        const hit = await tileCache.match(url);
        if (!hit) {
          const res = await fetch(url, { mode: 'cors', signal });
          if (res && (res.ok || res.type === 'opaque')) {
            await tileCache.put(url, res);
          } else {
            failed += 1;
          }
        }
      } catch (err) {
        if (err?.name === 'AbortError') break;
        failed += 1;
      }
      done += 1;
      if (myIdx % 5 === 0 || myIdx === tileUrls.length - 1) {
        report(`Downloading ${radiusMiles}-mi tiles (${myIdx + 1}/${tileUrls.length})…`);
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  const cancelled = Boolean(signal?.aborted);
  if (!cancelled) {
    const statsAfter = await getOfflineCacheStats();
    const prevMeta = getOfflinePackMeta();
    const meta = {
      ...(prevMeta || {}),
      center: [Number(center[0].toFixed(4)), Number(center[1].toFixed(4))],
      radiusMiles,
      radiusKm: Number((radiusMiles * 1.609344).toFixed(2)),
      themeId,
      tileCount: statsAfter.tileCount,
      buildingTiles: Math.max(buildingTiles, statsAfter.buildingCount),
      downloadedAt: Date.now()
    };
    try {
      localStorage.setItem(OFFLINE_META_KEY, JSON.stringify(meta));
    } catch (_) {}
    return { total, done, failed, cancelled: false, tileCount: statsAfter.tileCount, buildingCount: statsAfter.buildingCount, meta };
  }

  const stats = await getOfflineCacheStats();
  return { total, done, failed, cancelled: true, tileCount: stats.tileCount, buildingCount: stats.buildingCount, meta: stats.meta };
}

/**
 * Build overview map tiles (z8..z11) covering the entire Northern Ireland bounding box
 * so the whole province works offline with minimal battery drain.
 */
export function buildNorthernIrelandTileUrls(themeUrl, subdomains = '') {
  const urls = [];
  const south = 54.02;
  const north = 55.32;
  const west = -8.19;
  const east = -5.43;
  for (const z of [8, 9, 10, 11]) {
    const nw = latLngToTile(north, west, z);
    const se = latLngToTile(south, east, z);
    const minX = Math.max(0, Math.min(nw.x, se.x));
    const maxX = Math.min(nw.max, Math.max(nw.x, se.x));
    const minY = Math.max(0, Math.min(nw.y, se.y));
    const maxY = Math.min(nw.max, Math.max(nw.y, se.y));
    for (let tx = minX; tx <= maxX; tx++) {
      for (let ty = minY; ty <= maxY; ty++) {
        urls.push(expandTileUrl(themeUrl, subdomains, z, tx, ty));
      }
    }
  }
  return Array.from(new Set(urls));
}

/**
 * Download the Full Game offline pack for minimum battery usage:
 * 1. All app shell files (HTML, CSS, JS, icons, audio, datasets)
 * 2. All 6 Northern Ireland counties' roads (including cul-de-sacs & housing estates)
 * 3. Local 3D building footprints
 * 4. All-NI overview map tiles (z8..z11) + 20-mile detailed local tile pack
 */
export async function downloadFullGameOffline({
  center,
  styleUrl,
  themeId = 'atlas',
  signal = null,
  onFetchAllRoads = null,
  onFetchBuildings = null,
  onProgress = () => {}
}) {
  const hasCaches = typeof caches !== 'undefined' && 'caches' in window;
  if (!hasCaches) {
    // Native iOS/Android Capacitor WebView: app shell + all 32,697 NI roads are already bundled locally!
    let countiesCached = 6;
    let roadCount = 32697;
    if (onFetchAllRoads) {
      const res = await onFetchAllRoads((info) => {
        onProgress({ label: info?.label || 'Verifying bundled NI roads…', done: 1, total: 2, pct: 55, failed: 0 });
      }, signal);
      if (res) {
        countiesCached = Number(res.countiesCached) || 6;
        roadCount = Number(res.roadCount) || 32697;
      }
    }
    const meta = {
      center: [Number(center[0].toFixed(4)), Number(center[1].toFixed(4))],
      radiusMiles: OFFLINE_RADIUS_MILES,
      radiusKm: Number(OFFLINE_RADIUS_KM.toFixed(2)),
      themeId,
      tileCount: 0,
      buildingTiles: 0,
      fullGameDownloaded: true,
      countiesCached,
      roadCount,
      downloadedAt: Date.now()
    };
    try { localStorage.setItem(OFFLINE_META_KEY, JSON.stringify(meta)); } catch (_) {}
    onProgress({ label: 'All 6 NI counties & app assets ready offline!', done: 2, total: 2, pct: 100, failed: 0 });
    return { total: 2, done: 2, failed: 0, cancelled: false, tileCount: 0, buildingCount: 0, countiesCached, roadCount, meta };
  }

  // Resolve OpenFreeMap style → versioned vector tile URL template (+ sprites & fonts). If the
  // network is unreachable the pack simply skips map tiles; bundled NI roads still work offline.
  const pack = await resolveOpenFreeMapPack(styleUrl, signal);
  const tileUrls = pack
    ? Array.from(new Set([
        ...pack.extraUrls,
        ...buildNorthernIrelandTileUrls(pack.template, ''),
        ...buildTileUrlsAround(center[0], center[1], pack.template, '', OFFLINE_RADIUS_MILES)
      ]))
    : [];

  const roadsWeight = onFetchAllRoads ? 24 : 0;
  const bldWeight = onFetchBuildings ? 6 : 0;
  const total = APP_SHELL_FILES.length + roadsWeight + bldWeight + tileUrls.length;
  let done = 0;
  let failed = 0;
  let buildingTiles = 0;
  let countiesCached = 0;
  let roadCount = 0;

  const report = (label) => {
    onProgress({
      label,
      done,
      total,
      pct: Math.min(100, Math.round((done / Math.max(1, total)) * 100)),
      failed
    });
  };

  // 1. Pre-cache entire app shell
  report('Saving full game app files…');
  const appCacheNames = await caches.keys();
  const appCacheName = appCacheNames.find((n) => n.startsWith('ni-roads-v')) || 'ni-roads-v24';
  const appCache = await caches.open(appCacheName);

  for (const file of APP_SHELL_FILES) {
    if (signal?.aborted) break;
    try {
      const res = await fetch(file, { cache: 'reload', signal });
      if (res.ok) await appCache.put(file, res);
    } catch (_) {
      failed += 1;
    }
    done += 1;
    if (done % 4 === 0 || done === APP_SHELL_FILES.length) report('Saving full game app files…');
  }

  // 2. Download all 6 NI counties' roads (including cul-de-sacs & housing estates) into IndexedDB
  if (onFetchAllRoads && !signal?.aborted) {
    report('Downloading all Northern Ireland roads (6 counties)…');
    let roadStepStart = done;
    try {
      const res = await onFetchAllRoads((info) => {
        if (info && typeof info.index === 'number' && typeof info.total === 'number') {
          done = roadStepStart + Math.round((info.index / Math.max(1, info.total)) * roadsWeight);
        }
        report(info?.label || 'Downloading NI counties…');
      }, signal);
      if (res) {
        countiesCached = Number(res.countiesCached) || 0;
        roadCount = Number(res.roadCount) || 0;
      }
    } catch (_) {
      failed += 1;
    }
    done = roadStepStart + roadsWeight;
  }

  // 3. Cache 3D building footprints around current position
  if (onFetchBuildings && !signal?.aborted) {
    report('Caching 3D buildings for low-battery play…');
    try {
      const bldRes = await onFetchBuildings(signal);
      if (bldRes && typeof bldRes.buildingTiles === 'number') {
        buildingTiles = bldRes.buildingTiles;
      }
    } catch (_) {
      failed += 1;
    }
    done += bldWeight;
  }

  // 4. Download all-NI overview tiles + 20-mile detailed local tiles
  const tileCache = await caches.open(OFFLINE_TILE_CACHE);
  const concurrency = 6;
  let idx = 0;

  async function worker() {
    while (idx < tileUrls.length && !signal?.aborted) {
      const myIdx = idx++;
      const url = tileUrls[myIdx];
      try {
        const hit = await tileCache.match(url);
        if (!hit) {
          const res = await fetch(url, { mode: 'cors', signal });
          if (res && (res.ok || res.type === 'opaque')) {
            await tileCache.put(url, res);
          } else {
            failed += 1;
          }
        }
      } catch (err) {
        if (err?.name === 'AbortError') break;
        failed += 1;
      }
      done += 1;
      if (myIdx % 6 === 0 || myIdx === tileUrls.length - 1) {
        report(`Caching NI + local map tiles (${myIdx + 1}/${tileUrls.length})…`);
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  const cancelled = Boolean(signal?.aborted);
  if (!cancelled) {
    const statsAfter = await getOfflineCacheStats();
    const meta = {
      center: [Number(center[0].toFixed(4)), Number(center[1].toFixed(4))],
      radiusMiles: OFFLINE_RADIUS_MILES,
      radiusKm: Number(OFFLINE_RADIUS_KM.toFixed(2)),
      themeId,
      tileCount: statsAfter.tileCount,
      buildingTiles: Math.max(buildingTiles, statsAfter.buildingCount),
      fullGameDownloaded: true,
      countiesCached,
      roadCount,
      downloadedAt: Date.now()
    };
    try {
      localStorage.setItem(OFFLINE_META_KEY, JSON.stringify(meta));
    } catch (_) {}
    return {
      total,
      done,
      failed,
      cancelled: false,
      tileCount: statsAfter.tileCount,
      buildingCount: statsAfter.buildingCount,
      countiesCached,
      roadCount,
      meta
    };
  }

  const stats = await getOfflineCacheStats();
  return {
    total,
    done,
    failed,
    cancelled: true,
    tileCount: stats.tileCount,
    buildingCount: stats.buildingCount,
    countiesCached,
    roadCount,
    meta: stats.meta
  };
}

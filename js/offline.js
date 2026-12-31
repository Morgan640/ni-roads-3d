/**
 * Offline Asset Pack Downloader.
 * Pre-caches app shell files + surrounding map tiles into Cache Storage so
 * walking outdoors uses far less cellular radio & battery.
 */

export const OFFLINE_TILE_CACHE = 'ni-roads-offline-tiles-v1';

const APP_SHELL_FILES = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/app.js',
  './js/auth.js',
  './js/audio.js',
  './js/buildings3d.js',
  './js/fog.js',
  './js/offline.js',
  './js/overpass.js',
  './js/weather.js',
  './js/sensors.js',
  './js/storage.js',
  './js/data/ni-roads.js',
  './js/data/wardrobe.js',
  './js/data/antrim-roads.json',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png',
  './assets/favicon.png'
];

function latLngToTile(lat, lng, z) {
  const n = Math.pow(2, z);
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
  return { x, y, max: n - 1 };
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

/** Build a compact, battery-friendly list of map tiles around the player. */
export function buildTileUrlsAround(lat, lng, themeUrl, subdomains = '') {
  const urls = [];
  const plan = [
    { z: 13, radius: 1 }, // 3x3 overview
    { z: 14, radius: 1 }, // 3x3 district
    { z: 15, radius: 2 }, // 5x5 neighbourhood
    { z: 16, radius: 2 }  // 5x5 street level
  ];
  for (const { z, radius } of plan) {
    const c = latLngToTile(lat, lng, z);
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        const tx = c.x + dx;
        const ty = c.y + dy;
        if (tx < 0 || ty < 0 || tx > c.max || ty > c.max) continue;
        urls.push(expandTileUrl(themeUrl, subdomains, z, tx, ty));
      }
    }
  }
  return Array.from(new Set(urls));
}

export async function getOfflineCacheStats() {
  if (!('caches' in window)) return { supported: false, tileCount: 0, appCount: 0 };
  try {
    const tileCache = await caches.open(OFFLINE_TILE_CACHE);
    const tileKeys = await tileCache.keys();
    const allNames = await caches.keys();
    const appName = allNames.find((n) => n.startsWith('ni-roads-v'));
    let appCount = 0;
    if (appName) {
      const appCache = await caches.open(appName);
      appCount = (await appCache.keys()).length;
    }
    return { supported: true, tileCount: tileKeys.length, appCount };
  } catch (_) {
    return { supported: false, tileCount: 0, appCount: 0 };
  }
}

export async function clearOfflineTiles() {
  if (!('caches' in window)) return false;
  try {
    return await caches.delete(OFFLINE_TILE_CACHE);
  } catch (_) {
    return false;
  }
}

/**
 * Download app shell + nearby map tiles + optional OSM roads & 3D buildings callback.
 */
export async function downloadOfflinePack({
  center,
  themeUrl,
  themeSubdomains = '',
  onExtraFetch = null,
  onProgress = () => {}
}) {
  if (!('caches' in window)) {
    throw new Error('Offline storage is not supported in this browser.');
  }

  const tileUrls = buildTileUrlsAround(center[0], center[1], themeUrl, themeSubdomains);
  const total = APP_SHELL_FILES.length + tileUrls.length + (onExtraFetch ? 2 : 0);
  let done = 0;
  let failed = 0;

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
  const appCacheName = appCacheNames.find((n) => n.startsWith('ni-roads-v')) || 'ni-roads-v15';
  const appCache = await caches.open(appCacheName);

  for (const file of APP_SHELL_FILES) {
    try {
      const existing = await appCache.match(file);
      if (!existing) {
        const res = await fetch(file, { cache: 'reload' });
        if (res.ok) await appCache.put(file, res);
      }
    } catch (_) {
      failed += 1;
    }
    done += 1;
    if (done % 3 === 0 || done === APP_SHELL_FILES.length) report('Saving app files…');
  }

  // 2. Fetch nearby OSM roads & 3D buildings if requested
  if (onExtraFetch) {
    report('Caching nearby roads & 3D buildings…');
    try {
      await onExtraFetch();
    } catch (_) {
      failed += 1;
    }
    done += 2;
    report('Downloading local map tiles…');
  }

  // 3. Download surrounding map tiles in small concurrent batches
  const tileCache = await caches.open(OFFLINE_TILE_CACHE);
  const concurrency = 6;
  let idx = 0;

  async function worker() {
    while (idx < tileUrls.length) {
      const myIdx = idx++;
      const url = tileUrls[myIdx];
      try {
        const hit = await tileCache.match(url);
        if (!hit) {
          const res = await fetch(url, { mode: 'cors' });
          if (res && (res.ok || res.type === 'opaque')) {
            await tileCache.put(url, res);
          } else {
            failed += 1;
          }
        }
      } catch (_) {
        failed += 1;
      }
      done += 1;
      report(`Downloading map tiles (${myIdx + 1}/${tileUrls.length})…`);
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const stats = await getOfflineCacheStats();
  return { total, done, failed, tileCount: stats.tileCount };
}

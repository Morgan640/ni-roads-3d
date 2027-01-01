const CACHE_NAME = 'ni-roads-v33';
const TILE_CACHE_NAME = 'ni-roads-offline-tiles-v1';
const BUILDINGS_CACHE_NAME = 'ni-roads-offline-buildings-v1';

const STATIC_ASSETS = [
  './',
  './index.html',
  './privacy.html',
  './terms.html',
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
  './js/data/counties/manifest.json',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png',
  './assets/favicon.png'
];

// OpenFreeMap vector tiles, sprites & fonts (free, no API key)
const TILE_HOSTS = ['tiles.openfreemap.org'];

function isTileHost(hostname) {
  return TILE_HOSTS.some((h) => hostname === h || hostname.endsWith(`.${h}`));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== TILE_CACHE_NAME && k !== BUILDINGS_CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never cache Supabase auth/db or Vercel /api/ config calls
  if (url.pathname.startsWith('/api/') || url.hostname.endsWith('.supabase.co')) {
    event.respondWith(fetch(request));
    return;
  }

  // Keep live weather & Overpass API fresh from network (fallback to cache offline)
  if (url.hostname.includes('open-meteo.com') || url.hostname.includes('overpass')) {
    event.respondWith(fetch(request).catch(() => caches.match(request)));
    return;
  }

  // OpenFreeMap style JSON + TileJSON change when new planet builds ship → network-first (cache = offline fallback)
  if (isTileHost(url.hostname) && (url.pathname.startsWith('/styles/') || url.pathname === '/planet')) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(TILE_CACHE_NAME).then((c) => c.put(request, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(request).then((c) => c || Response.error()))
    );
    return;
  }

  // Cache-first for versioned vector tiles, sprites & fonts so downloaded offline packs save battery & data
  if (isTileHost(url.hostname)) {
    event.respondWith(
      caches.open(TILE_CACHE_NAME).then((cache) =>
        cache.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request)
            .then((res) => {
              if (res && (res.ok || res.type === 'opaque')) {
                cache.put(request, res.clone()).catch(() => {});
              }
              return res;
            })
            .catch(() => cached);
        })
      )
    );
    return;
  }

  // Network-first for HTML navigations & core app-shell JS/CSS (fallback to cache offline)
  // so auth flows & new deploys work immediately without stale cached screens
  const isAppShell =
    url.origin === self.location.origin &&
    (request.mode === 'navigate' ||
      url.pathname.endsWith('/') ||
      url.pathname.endsWith('.html') ||
      url.pathname.endsWith('.css') ||
      (url.pathname.endsWith('.js') && !url.pathname.includes('/data/')));

  if (isAppShell) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match('./index.html')))
    );
    return;
  }

  // Cache-first for heavy static data (county road packs, icons, images)
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response && response.status === 200 && url.origin === self.location.origin) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached);
    })
  );
});

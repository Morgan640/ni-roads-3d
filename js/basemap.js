/**
 * OpenFreeMap vector basemap for the Leaflet map (via @maplibre/maplibre-gl-leaflet).
 * Everything here fails soft: no WebGL, blocked script, offline, or tile errors never throw —
 * the Leaflet map, bundled NI roads overlay, fog, player and landmarks keep working on the
 * plain dark stage background.
 */
import { MAPLIBRE_ASSETS, getStyleUrlForTheme } from './map-config.js';

let loadPromise = null;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = false;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
}

function loadCss(href) {
  if (document.querySelector(`link[data-maplibre-css]`)) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = href;
  l.dataset.maplibreCss = '1';
  document.head.appendChild(l);
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch (_) {
    return false;
  }
}

/** Lazily load MapLibre + the Leaflet plugin once. Resolves true when `L.maplibreGL` is usable. */
export function ensureBasemapLibs() {
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    try {
      if (!hasWebGL()) return false;
      loadCss(MAPLIBRE_ASSETS.css);
      if (!window.maplibregl) await loadScript(MAPLIBRE_ASSETS.js);
      try {
        window.maplibregl.setWorkerUrl(new URL(MAPLIBRE_ASSETS.worker, document.baseURI).href);
      } catch (_) {}
      if (!window.L?.maplibreGL) await loadScript(MAPLIBRE_ASSETS.leafletPlugin);
      return Boolean(window.L?.maplibreGL);
    } catch (_) {
      loadPromise = null; // allow retry later
      return false;
    }
  })();
  return loadPromise;
}

/**
 * Add the OpenFreeMap vector layer for a theme. Returns a handle { layer, remove() } or null.
 * `onStatus('ok' | 'error')` is called so the caller can retry when the network returns.
 */
export async function addVectorBasemap(map, themeId, onStatus = () => {}) {
  const ready = await ensureBasemapLibs();
  if (!ready || !map) {
    onStatus('error');
    return null;
  }
  try {
    const layer = window.L.maplibreGL({
      style: getStyleUrlForTheme(themeId),
      attributionControl: false,
      interactive: false,
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      fadeDuration: 120,
      // Keep WebGL context alive for screenshot/tilt compositing without draining battery:
      // MapLibre only re-renders when the camera or tiles change.
      refreshExpiredTiles: false
    });
    layer.addTo(map);
    let settled = false;
    const gl = layer.getMaplibreMap?.();
    if (gl) {
      gl.on('load', () => {
        settled = true;
        onStatus('ok');
      });
      // Tile / style / glyph failures (offline, DNS, 404) are non-fatal: swallow & report once.
      gl.on('error', () => {
        if (!settled) onStatus('error');
      });
    }
    return {
      layer,
      remove() {
        try {
          map.removeLayer(layer);
        } catch (_) {}
      }
    };
  } catch (_) {
    onStatus('error');
    return null;
  }
}

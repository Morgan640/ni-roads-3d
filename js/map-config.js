/**
 * Central basemap configuration for NI Roads 3D.
 *
 * All base map tiles come from OpenFreeMap (https://openfreemap.org) — free, no API key,
 * commercial use allowed. To change the look of the whole app, edit ACTIVE_STYLE_KEY below
 * or remap a theme in THEME_STYLE_KEYS. Nothing else in the app hardcodes a tile URL.
 *
 * Available OpenFreeMap styles: 'liberty' | 'bright' | 'positron' | 'dark' (also 'fiord').
 */

export const OPENFREEMAP_BASE = 'https://tiles.openfreemap.org';

export const OPENFREEMAP_STYLES = {
  liberty: `${OPENFREEMAP_BASE}/styles/liberty`,
  bright: `${OPENFREEMAP_BASE}/styles/bright`,
  positron: `${OPENFREEMAP_BASE}/styles/positron`,
  dark: `${OPENFREEMAP_BASE}/styles/dark`
};

/** Style used when a theme has no specific mapping. */
export const ACTIVE_STYLE_KEY = 'liberty';

/** In-app theme id → OpenFreeMap style key (theme ids are stored in player settings). */
export const THEME_STYLE_KEYS = {
  atlas: 'liberty',
  dark: 'dark',
  trails: 'bright',
  topo: 'positron'
};

export function getStyleKeyForTheme(themeId) {
  const key = THEME_STYLE_KEYS[themeId] || ACTIVE_STYLE_KEY;
  return OPENFREEMAP_STYLES[key] ? key : ACTIVE_STYLE_KEY;
}

export function getStyleUrlForTheme(themeId) {
  return OPENFREEMAP_STYLES[getStyleKeyForTheme(themeId)];
}

/** Required visible attribution: "OpenFreeMap © OpenMapTiles Data from OpenStreetMap" */
export const MAP_ATTRIBUTION_TEXT = 'OpenFreeMap © OpenMapTiles Data from OpenStreetMap';
export const MAP_ATTRIBUTION_HTML =
  '<a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> ' +
  '&copy; <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> ' +
  'Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';

/** Local MapLibre build (vendored from npm — see scripts/vendor-maplibre.mjs). */
export const MAPLIBRE_ASSETS = {
  css: './vendor/maplibre/maplibre-gl.css',
  js: './vendor/maplibre/maplibre-gl-csp.js',
  worker: './vendor/maplibre/maplibre-gl-csp-worker.js',
  leafletPlugin: './vendor/maplibre/leaflet-maplibre-gl.js'
};

/** Vector tiles exist up to z14; MapLibre over-zooms them for closer views. */
export const VECTOR_TILE_MAX_ZOOM = 14;

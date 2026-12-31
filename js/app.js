/**
 * Ballymena Roads — Main Application Controller
 * Covers ALL roads in Ballymena, Broughshane & Ahoghill (loaded from OpenStreetMap Overpass API
 * with instant offline fallback & local caching).
 * - 90% completion threshold with ~18m interpolated sample points
 * - 30m pavement wiggle room (configurable) for walking on pavements / GPS drift
 * - Animated moving explorer character + GPS accuracy circle
 * - Zoom in/out buttons + auto-center on player character while moving
 * - Fog of War canvas, red road highlights, Web Audio chimes, compass, weather & OLED saver
 */

import {
  AREA_CENTER,
  AREA_BOUNDS,
  AREAS,
  FALLBACK_ROADS,
  LOCAL_LANDMARKS,
  ACHIEVEMENTS,
  DEMO_ROUTES,
  ROAD_CATEGORIES,
  RANKS
} from './data/ni-roads.js';
import {
  loadCachedRoads,
  isCacheFresh,
  clearCachedRoads,
  fetchAllLocalRoads,
  buildRoadSamples
} from './overpass.js';
import { soundEngine } from './audio.js';
import { FogOfWar } from './fog.js';
import { WeatherEngine, WEATHER_MODES } from './weather.js';
import { SensorManager, bearingBetween, distanceKm } from './sensors.js';
import {
  createDefaultState,
  loadState,
  saveState as _saveGuestState,
  clearGuestState,
  exportStateJson,
  importStateJson,
  updateStreak,
  ensureDailyChallenge,
  hasProgress,
  sanitizeHexColor,
  sanitizeState
} from './storage.js';
import {
  getActiveSession,
  verifyActiveSession,
  isGuestDismissed,
  dismissAuthAsGuest,
  logoutUser,
  saveAccountState,
  loadAccountState,
  mergeStates,
  signUp,
  login,
  resetPasswordWithRecoveryCode,
  changePassword,
  regenerateRecoveryCode,
  evaluatePasswordStrength,
  escapeHtml
} from './auth.js';

// ── State ────────────────────────────────────────────────────────────────────
let currentSession = getActiveSession();
let state;
if (currentSession) {
  const acctRaw = loadAccountState(currentSession.userId);
  const acctState = acctRaw ? sanitizeState(acctRaw) : null;
  const guestState = loadState();
  if (acctState && hasProgress(guestState)) {
    state = sanitizeState(mergeStates(acctState, guestState));
    saveAccountState(currentSession.userId, state);
    clearGuestState();
  } else if (acctState) {
    state = acctState;
    clearGuestState();
  } else {
    state = sanitizeState(guestState);
    saveAccountState(currentSession.userId, state);
    clearGuestState();
  }
} else {
  state = loadState();
}

function saveState(s) {
  if (currentSession) {
    saveAccountState(currentSession.userId, s);
  } else {
    _saveGuestState(s);
  }
}

function markSettingsModified() {
  state.settingsModifiedAt = Date.now();
}

let ROADS = [...FALLBACK_ROADS];
let roadSamples = new Map(); // roadId -> [[lat, lng], ...]
let roadSourceLabel = 'Starter roads';

ensureDailyChallenge(state, ROADS);
saveState(state);

let map;
let fog;
let weather;
let sensors;
let roadLayers = new Map();
let roadProgressLayers = new Map();
let landmarkMarkers = new Map();
let playerMarker = null;
let accuracyCircle = null;
let currentHeading = 0;
let isPlayerMoving = false;
let movingIdleTimer = null;
let activeDrawerTab = 'stats';
let roadsFilter = 'all';
let roadsAreaFilter = 'all';
let roadsSearch = '';
let hasNewBadge = false;
let batterySaverActive = false;
let saverClockInterval = null;
let followPlayer = state.settings.followPlayer !== false;
let lastDemoCheckPos = null;

// Demo drive state
let simActive = false;
let simRaf = null;
let simQueue = [];
let simRoadIndex = 0;
let simSegIndex = 0;
let simSegT = 0;
let simLastFrame = 0;

// Celebration FX canvas
const fxCanvas = document.getElementById('fx-canvas');
const fxCtx = fxCanvas.getContext('2d');
let fxParticles = [];
let fxRipples = [];
let fxRunning = false;

// ── Helpers ──────────────────────────────────────────────────────────────────
const $ = (id) => document.getElementById(id);

function formatDist(km) {
  if (state.settings.units === 'mi') {
    return `${(km * 0.621371).toFixed(2)} mi`;
  }
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(2)} km`;
}

function vibrate(pattern) {
  if (!state.settings.hapticsEnabled) return;
  try {
    navigator.vibrate?.(pattern);
  } catch (_) {}
}

function getRank(xp) {
  let current = RANKS[0];
  let next = RANKS[1] || null;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      current = RANKS[i];
      next = RANKS[i + 1] || null;
    }
  }
  return { current, next };
}

function getRoadSegments(road) {
  if (road.segments && road.segments.length) return road.segments;
  return [road.coords];
}

function rebuildSampleCache() {
  roadSamples.clear();
  for (const road of ROADS) {
    roadSamples.set(road.id, buildRoadSamples(road, 18));
  }
}

function getCompletionThreshold() {
  return typeof state.settings.completionThreshold === 'number'
    ? state.settings.completionThreshold
    : 0.9;
}

function getGpsToleranceKm() {
  const m = typeof state.settings.gpsToleranceMeters === 'number'
    ? state.settings.gpsToleranceMeters
    : 12;
  return m / 1000;
}

function weatherIconSvg(condition) {
  switch (condition) {
    case 'clear':
      return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`;
    case 'snow':
      return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#e0f2fe" stroke-width="2" stroke-linecap="round"><path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07"/></svg>`;
    case 'thunder':
      return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#93c5fd" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 16.9A5 5 0 0 0 18 7h-1.26a8 8 0 1 0-11.62 9"/><polyline points="13 11 9 17 15 17 11 23"/></svg>`;
    case 'fog':
      return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round"><path d="M4 14h16M4 18h12M6 10h12a4 4 0 0 0-8-1"/></svg>`;
    case 'drizzle':
    case 'rain':
    case 'heavy_rain':
      return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 13v8M8 13v8M12 15v8M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"/></svg>`;
    default:
      return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>`;
  }
}

// ── Auto 3D Perspective (smoothly flattens to 2D when zoomed out) ─────────────
const TILT_START_ZOOM = 13.5; // ≤ 13.5 is completely flat 2D
const TILT_FULL_ZOOM = 17.0;  // ≥ 17.0 reaches full 3D perspective
const TILT_MAX_DEG = 36;
const TILT_MAX_SCALE = 1.24;

function updateMapTilt(instant = false) {
  if (!map) return;
  const enabled = state.settings.map3dEnabled !== false;
  const zoom = map.getZoom();
  const raw = Math.max(0, Math.min(1, (zoom - TILT_START_ZOOM) / (TILT_FULL_ZOOM - TILT_START_ZOOM)));
  const eased = raw * raw * (3 - 2 * raw); // smoothstep
  const factor = enabled ? eased : 0;
  const deg = TILT_MAX_DEG * factor;
  const scale = 1 + (TILT_MAX_SCALE - 1) * factor;

  const stage = $('map-stage');
  if (instant && stage) {
    stage.classList.add('tilt-anim-off');
  }
  const root = document.documentElement.style;
  root.setProperty('--map-tilt', `${deg.toFixed(2)}deg`);
  root.setProperty('--map-scale', `${scale.toFixed(4)}`);
  root.setProperty('--tilt-factor', `${factor.toFixed(3)}`);

  if (instant && stage) {
    // Force reflow before re-enabling transitions
    void stage.offsetWidth;
    stage.classList.remove('tilt-anim-off');
  }

  const btn = $('tilt-toggle-btn');
  const is3d = enabled && factor > 0.05;
  if (btn) {
    btn.textContent = is3d ? '3D' : '2D';
    btn.classList.toggle('active', enabled);
    btn.classList.toggle('is-3d', is3d);
    btn.title = !enabled
      ? 'Auto 3D tilt off — tap to re-enable'
      : is3d
        ? '3D view (zoom out for 2D) — tap to lock 2D'
        : '2D view (zoom in for 3D) — tap to lock 2D';
  }

  if (is3d && !state.used3dMode && typeof checkAchievements === 'function') {
    state.used3dMode = true;
    checkAchievements();
    saveState(state);
  }
}

function getViewportFitPadding() {
  const padX = Math.round(window.innerWidth * 0.21) + 28;
  const padY = Math.round(window.innerHeight * 0.27) + 28;
  return [padY, padX];
}

// ── Init Map ─────────────────────────────────────────────────────────────────
function initMap() {
  map = L.map('map', {
    center: AREA_CENTER,
    zoom: 14,
    minZoom: 9,
    maxZoom: 19,
    zoomControl: false,
    preferCanvas: true
  });

  // Free OpenStreetMap tiles (no API key required) — visible beneath the soft fog
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(map);

  // Custom panes so travelled red roads & moving character sit crisply ABOVE fog
  map.createPane('ni-roads-pane');
  map.createPane('ni-player-pane');
  map.getPane('ni-roads-pane').classList.add('leaflet-ni-roads-pane');
  map.getPane('ni-player-pane').classList.add('leaflet-ni-player-pane');

  fog = new FogOfWar(map, $('fog-canvas'));
  fog.setOpacity(state.settings.fogOpacity);
  fog.setDefaultRadius(state.settings.revealRadiusMeters);

  document.documentElement.style.setProperty('--road-red', state.settings.roadColor);

  // Pause auto-follow if the user manually pans/drags the map to look around
  map.on('dragstart', () => {
    if (followPlayer) {
      followPlayer = false;
      $('recenter-btn').classList.remove('active');
    }
  });

  // Smoothly tilt between 2D (zoomed out) and 3D (zoomed in)
  map.on('zoom zoomend', () => updateMapTilt());

  rebuildSampleCache();
  renderRoads();
  renderLandmarks();
  syncFogData();

  // Start character right in Ballymena town centre if no previous GPS position
  const startPos = state.lastPosition && distanceKm(state.lastPosition, AREA_CENTER) < 15
    ? state.lastPosition
    : [54.8642, -6.2775];
  setPlayerMarker(startPos[0], startPos[1], 0, false);

  // Frame Ballymena, Broughshane & Ahoghill cleanly inside the visible viewport
  map.fitBounds(AREA_BOUNDS, { padding: getViewportFitPadding() });
  updateMapTilt(true);
}

function clearRoadLayers() {
  for (const lyr of roadLayers.values()) map.removeLayer(lyr);
  for (const lyr of roadProgressLayers.values()) map.removeLayer(lyr);
  roadLayers.clear();
  roadProgressLayers.clear();
}

function renderRoads() {
  clearRoadLayers();
  const thresholdPct = Math.round(getCompletionThreshold() * 100);

  for (const road of ROADS) {
    const isDone = state.completedRoads.includes(road.id);
    const meta = ROAD_CATEGORIES[road.category] || ROAD_CATEGORIES.residential;
    const segments = getRoadSegments(road);

    const baseLine = L.polyline(segments, {
      color: isDone ? state.settings.roadColor : 'rgba(220, 228, 238, 0.28)',
      weight: isDone ? meta.weight + 1 : 2.1,
      opacity: isDone ? 0.96 : 0.65,
      dashArray: isDone ? null : '4 6',
      lineCap: 'round',
      lineJoin: 'round',
      pane: isDone ? 'ni-roads-pane' : 'overlayPane'
    }).addTo(map);

    baseLine.bindPopup(() => buildRoadPopup(road, thresholdPct));
    roadLayers.set(road.id, baseLine);

    const partialLine = L.polyline([], {
      color: state.settings.roadColor,
      weight: meta.weight,
      opacity: 0.95,
      lineCap: 'round',
      lineJoin: 'round',
      pane: 'ni-roads-pane'
    }).addTo(map);
    roadProgressLayers.set(road.id, partialLine);
  }
}

function buildRoadPopup(road, thresholdPct = Math.round(getCompletionThreshold() * 100)) {
  const isDone = state.completedRoads.includes(road.id);
  const samples = roadSamples.get(road.id) || road.coords;
  const visited = state.roadProgress[road.id] || [];
  const pct = isDone ? 100 : Math.min(99, Math.round((visited.length / Math.max(1, samples.length)) * 100));
  const safeColor = sanitizeHexColor(state.settings.roadColor);

  const div = document.createElement('div');
  div.style.cssText = 'font-family:Inter,sans-serif;min-width:178px;';
  div.innerHTML = `
    <div style="font-size:10.5px;font-weight:700;color:${isDone ? '#dc2626' : '#64748b'};text-transform:uppercase;letter-spacing:0.05em;">
      ${escapeHtml(road.code)} · ${escapeHtml(road.area)}
    </div>
    <div style="font-size:13.5px;font-weight:700;color:#0f172a;margin:2px 0 4px;">${escapeHtml(road.name)}</div>
    <div style="font-size:11.5px;color:#475569;margin-bottom:8px;">
      ${escapeHtml(formatDist(road.lengthKm))} · ${isDone ? 'Completed ✓' : `${pct}% (completes at ${thresholdPct}%)`}
    </div>
    <button id="popup-drive-btn" style="width:100%;background:${safeColor};color:#fff;border:none;border-radius:8px;padding:7px 10px;font-size:12px;font-weight:600;cursor:pointer;">
      ${isDone ? 'Walk / Drive Again' : 'Simulate Travel'}
    </button>
  `;
  setTimeout(() => {
    const btn = div.querySelector('#popup-drive-btn');
    if (btn) {
      btn.onclick = () => {
        map.closePopup();
        startDemoDrive([road]);
      };
    }
  }, 0);
  return div;
}

function updateRoadStyles() {
  document.documentElement.style.setProperty('--road-red', sanitizeHexColor(state.settings.roadColor));
  renderRoads();
}

function renderLandmarks() {
  for (const m of landmarkMarkers.values()) {
    map.removeLayer(m);
  }
  landmarkMarkers.clear();

  for (const lm of LOCAL_LANDMARKS) {
    const discovered = state.discoveredLandmarks.includes(lm.id);
    const icon = L.divIcon({
      className: '',
      html: `<div class="landmark-dot ${discovered ? 'discovered' : ''}"></div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7]
    });
    const marker = L.marker([lm.lat, lm.lng], {
      icon,
      pane: 'ni-roads-pane'
    }).addTo(map);

    marker.bindPopup(() => {
      const isFound = state.discoveredLandmarks.includes(lm.id);
      return `<div style="font-family:Inter,sans-serif;max-width:210px;">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#d97706;">${isFound ? 'Landmark Discovered' : 'Hidden Landmark'} · ${escapeHtml(lm.area)}</div>
        <div style="font-size:13.5px;font-weight:700;color:#0f172a;margin:2px 0 4px;">${isFound ? escapeHtml(lm.name) : 'Undiscovered Site'}</div>
        <div style="font-size:11.5px;color:#475569;">${isFound ? escapeHtml(lm.fact) : 'Travel closer to lift the fog and reveal this local site.'}</div>
      </div>`;
    });
    landmarkMarkers.set(lm.id, marker);
  }
}

function syncFogData() {
  const completedSegments = [];
  for (const road of ROADS) {
    if (state.completedRoads.includes(road.id)) {
      for (const seg of getRoadSegments(road)) {
        completedSegments.push(seg);
      }
    }
  }
  fog.setData(state.revealedPoints, completedSegments);
}

/**
 * Animated moving explorer character SVG showing exact GPS location & heading.
 */
function buildCharacterIcon(headingDeg, walking) {
  const color = sanitizeHexColor(state.settings.roadColor, '#ef4444');
  const html = `
    <div class="player-marker-wrap">
      <span class="player-pulse"></span>
      <span class="player-cone" style="transform:rotate(${Math.round(headingDeg)}deg)"></span>
      <div class="player-tilt-stand">
        <div class="player-character ${walking ? 'walking' : ''}">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <!-- Ground shadow -->
            <ellipse cx="16" cy="28.5" rx="7" ry="2.6" fill="rgba(0,0,0,0.45)"/>
            <!-- Legs -->
            <line class="char-leg-l" x1="13" y1="21" x2="11.5" y2="27.5" stroke="#1e293b" stroke-width="3.2" stroke-linecap="round"/>
            <line class="char-leg-r" x1="19" y1="21" x2="20.5" y2="27.5" stroke="#1e293b" stroke-width="3.2" stroke-linecap="round"/>
            <!-- Arms -->
            <line class="char-arm-l" x1="10.5" y1="14" x2="7" y2="19.5" stroke="${color}" stroke-width="3" stroke-linecap="round"/>
            <line class="char-arm-r" x1="21.5" y1="14" x2="25" y2="19.5" stroke="${color}" stroke-width="3" stroke-linecap="round"/>
            <!-- Backpack -->
            <rect x="10.5" y="12.5" width="11" height="8" rx="3" fill="#334155" stroke="#fff" stroke-width="1"/>
            <!-- Explorer jacket -->
            <rect x="10.5" y="12" width="11" height="10" rx="4" fill="${color}" stroke="#ffffff" stroke-width="1.6"/>
            <!-- Head -->
            <circle cx="16" cy="7.5" r="4.8" fill="#fde68a" stroke="#ffffff" stroke-width="1.6"/>
            <!-- Cap -->
            <path d="M11.3 6.6C11.6 3.7 13.6 2.4 16 2.4C18.4 2.4 20.4 3.7 20.7 6.6Z" fill="#0f172a"/>
          </svg>
        </div>
      </div>
    </div>`;
  return L.divIcon({
    className: '',
    html,
    iconSize: [48, 48],
    iconAnchor: [24, 24]
  });
}

function setPlayerMarker(lat, lng, headingDeg, walking = false, accuracyMeters = null) {
  const icon = buildCharacterIcon(headingDeg, walking);
  if (!playerMarker) {
    playerMarker = L.marker([lat, lng], { icon, pane: 'ni-player-pane' }).addTo(map);
  } else {
    playerMarker.setLatLng([lat, lng]);
    playerMarker.setIcon(icon);
  }

  // Show exact GPS accuracy ring around the character when live GPS provides it
  if (typeof accuracyMeters === 'number' && accuracyMeters > 0) {
    const clampedAcc = Math.min(accuracyMeters, 150);
    if (!accuracyCircle) {
      accuracyCircle = L.circle([lat, lng], {
        radius: clampedAcc,
        color: '#38bdf8',
        weight: 1.5,
        fillColor: '#38bdf8',
        fillOpacity: 0.14,
        pane: 'ni-roads-pane'
      }).addTo(map);
    } else {
      accuracyCircle.setLatLng([lat, lng]);
      accuracyCircle.setRadius(clampedAcc);
    }
  }
}

function markCharacterMoving() {
  isPlayerMoving = true;
  clearTimeout(movingIdleTimer);
  movingIdleTimer = setTimeout(() => {
    isPlayerMoving = false;
    if (playerMarker) {
      const ll = playerMarker.getLatLng();
      setPlayerMarker(ll.lat, ll.lng, currentHeading, false);
    }
  }, 1600);
}

// ── Hydrate & Load ALL Real County Antrim / Priority Roads ───────────────────
function hydrateRoads(list) {
  return list.map((road) => {
    const segments = road.segments && road.segments.length ? road.segments : [road.coords || []];
    const coords = road.coords && road.coords.length
      ? road.coords
      : segments.reduce((best, seg) => (seg.length > best.length ? seg : best), segments[0]);
    let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
    for (const seg of segments) {
      for (const pt of seg) {
        if (pt[0] < minLat) minLat = pt[0];
        if (pt[0] > maxLat) maxLat = pt[0];
        if (pt[1] < minLng) minLng = pt[1];
        if (pt[1] > maxLng) maxLng = pt[1];
      }
    }
    return {
      ...road,
      segments,
      coords,
      bbox: Number.isFinite(minLat) ? [minLat, maxLat, minLng, maxLng] : null
    };
  });
}

function applyLoadedRoads(rawRoads, label, announce = false) {
  ROADS = hydrateRoads(rawRoads);
  roadSourceLabel = label;
  rebuildSampleCache();
  ensureDailyChallenge(state, ROADS);
  renderRoads();
  syncFogData();
  updateHudStats();
  refreshDrawerIfOpen();
  if (announce) {
    showToast({
      type: 'achievement',
      icon: '🗺',
      kicker: 'Full Map Loaded',
      title: `${ROADS.length} real streets loaded`,
      meta: 'Ballymena · Ahoghill · Broughshane + Antrim'
    });
  }
  if (!simActive) {
    $('active-road-name').textContent = `Ready — ${ROADS.length} streets across Ballymena & Antrim`;
  }
}

async function loadLocalRoadsNetwork(forceRefresh = false) {
  if (!forceRefresh) {
    // 1. Try instant bundled County Antrim OSM dataset (1,369+ real roads, offline-ready!)
    try {
      const res = await fetch('./js/data/antrim-roads.json');
      if (res.ok) {
        const bundled = await res.json();
        if (Array.isArray(bundled) && bundled.length >= 200) {
          applyLoadedRoads(bundled, `Bundled OSM (${bundled.length} roads)`, false);
          return;
        }
      }
    } catch (err) {
      console.warn('Could not load bundled antrim-roads.json:', err);
    }

    // 2. Fallback to localStorage cache if bundled file failed
    const cached = loadCachedRoads();
    if (cached && cached.roads && cached.roads.length >= 40) {
      applyLoadedRoads(cached.roads, `OpenStreetMap (${cached.roads.length} roads)`, false);
      if (isCacheFresh(cached)) return;
    }
  }

  if (!simActive && sensors?.watchId === null) {
    $('active-road-name').textContent = 'Refreshing real streets from OpenStreetMap…';
  }

  const fetched = await fetchAllLocalRoads((msg) => {
    if (!simActive && sensors?.watchId === null) {
      $('active-road-name').textContent = msg;
    }
  });

  if (fetched && fetched.length >= 40) {
    applyLoadedRoads(fetched, `OpenStreetMap (${fetched.length} roads)`, true);
  } else if (ROADS.length <= 40 && !simActive) {
    roadSourceLabel = `Starter pack (${ROADS.length} roads — offline)`;
    $('active-road-name').textContent = 'Tap Demo Drive or enable GPS to start walking';
  }
}

// ── Compass ──────────────────────────────────────────────────────────────────
function updateCompass(headingDeg) {
  currentHeading = ((headingDeg % 360) + 360) % 360;
  const needle = $('compass-needle');
  const degEl = $('compass-deg');
  if (needle) needle.style.transform = `rotate(${-currentHeading}deg)`;
  if (degEl) degEl.textContent = `${String(Math.round(currentHeading)).padStart(3, '0')}°`;
}

// ── Celebration FX ───────────────────────────────────────────────────────────
function resizeFx() {
  const size = map ? map.getSize() : { x: window.innerWidth, y: window.innerHeight };
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  fxCanvas.width = Math.max(1, Math.floor(size.x * dpr));
  fxCanvas.height = Math.max(1, Math.floor(size.y * dpr));
  fxCanvas.style.width = `${size.x}px`;
  fxCanvas.style.height = `${size.y}px`;
  fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function triggerRoadCelebration(lat, lng) {
  const pt = map.latLngToContainerPoint([lat, lng]);
  const color = state.settings.roadColor || '#ef4444';

  fxRipples.push({ x: pt.x, y: pt.y, r: 8, maxR: 135, alpha: 0.95, color });
  fxRipples.push({ x: pt.x, y: pt.y, r: 2, maxR: 85, alpha: 0.8, color: '#ffffff' });

  const colors = [color, '#ffffff', '#fbbf24', '#34d399'];
  for (let i = 0; i < 28; i++) {
    const angle = (Math.PI * 2 * i) / 28 + Math.random() * 0.25;
    const speed = 75 + Math.random() * 145;
    fxParticles.push({
      x: pt.x,
      y: pt.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 2.5 + Math.random() * 3.5,
      color: colors[i % colors.length],
      alpha: 1,
      life: 0.9 + Math.random() * 0.4
    });
  }

  if (!fxRunning) {
    fxRunning = true;
    let prev = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const sz = map ? map.getSize() : { x: window.innerWidth, y: window.innerHeight };
      fxCtx.clearRect(0, 0, sz.x, sz.y);

      fxRipples = fxRipples.filter((rp) => {
        rp.r += 195 * dt;
        rp.alpha -= 1.15 * dt;
        if (rp.alpha <= 0) return false;
        fxCtx.save();
        fxCtx.globalAlpha = Math.max(0, rp.alpha);
        fxCtx.strokeStyle = rp.color;
        fxCtx.lineWidth = 3;
        fxCtx.beginPath();
        fxCtx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        fxCtx.stroke();
        fxCtx.restore();
        return true;
      });

      fxParticles = fxParticles.filter((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        p.vx *= 0.96;
        p.life -= dt;
        p.alpha = Math.max(0, p.life);
        if (p.life <= 0) return false;
        fxCtx.save();
        fxCtx.globalAlpha = p.alpha;
        fxCtx.fillStyle = p.color;
        fxCtx.beginPath();
        fxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.restore();
        return true;
      });

      if (fxRipples.length || fxParticles.length) {
        requestAnimationFrame(step);
      } else {
        fxRunning = false;
      }
    };
    requestAnimationFrame(step);
  }
}

function showToast({ type = 'road', icon = '✓', kicker, title, meta }) {
  const stack = $('toast-stack');
  const el = document.createElement('div');
  const safeType = ['road', 'landmark', 'achievement'].includes(type) ? type : 'road';
  el.className = `toast ${safeType}`;
  el.innerHTML = `
    <div class="toast-icon">${escapeHtml(icon)}</div>
    <div class="toast-body">
      <div class="toast-kicker">${escapeHtml(kicker)}</div>
      <div class="toast-title">${escapeHtml(title)}</div>
      ${meta ? `<div class="toast-meta">${escapeHtml(meta)}</div>` : ''}
    </div>
  `;
  stack.appendChild(el);
  if (stack.children.length > 3) stack.firstChild.remove();
  setTimeout(() => {
    el.classList.add('leaving');
    setTimeout(() => el.remove(), 280);
  }, 4200);
}

// ── Exploration, 90% Completion & Pavement Wiggle Room ───────────────────────
function addRevealPoint(lat, lng, radiusMeters = state.settings.revealRadiusMeters) {
  const pts = state.revealedPoints;
  const last = pts[pts.length - 1];
  if (!last || distanceKm([last[0], last[1]], [lat, lng]) > 0.015) {
    pts.push([Number(lat.toFixed(5)), Number(lng.toFixed(5)), radiusMeters]);
    syncFogData();
  }
}

function checkLandmarks(lat, lng) {
  const radiusKm = Math.max(0.11, state.settings.revealRadiusMeters / 1000);
  for (const lm of LOCAL_LANDMARKS) {
    if (state.discoveredLandmarks.includes(lm.id)) continue;
    const d = distanceKm([lat, lng], [lm.lat, lm.lng]);
    if (d <= radiusKm) {
      state.discoveredLandmarks.push(lm.id);
      state.xp += lm.xp;
      hasNewBadge = true;
      landmarkMarkers.get(lm.id)?.setIcon(L.divIcon({
        className: '',
        html: '<div class="landmark-dot discovered"></div>',
        iconSize: [14, 14],
        iconAnchor: [7, 7]
      }));
      soundEngine.playLandmarkDiscovered();
      vibrate([30, 40, 30]);
      showToast({
        type: 'landmark',
        icon: '★',
        kicker: `Landmark Found · +${lm.xp} XP`,
        title: lm.name,
        meta: lm.area
      });
      checkAchievements();
    }
  }
}

function completeRoad(road, celebrationCoords = null) {
  if (state.completedRoads.includes(road.id)) return;

  state.completedRoads.push(road.id);
  const meta = ROAD_CATEGORIES[road.category] || ROAD_CATEGORIES.residential;
  let bonusXp = meta.xp;

  if (state.dailyChallengeRoadId === road.id && !state.dailyChallengeDone) {
    state.dailyChallengeDone = true;
    state.dailyChallengesCount = (state.dailyChallengesCount || 0) + 1;
    bonusXp += 100;
  }

  state.xp += bonusXp;
  updateStreak(state);

  if (weather.isRaining()) state.rainRoadCompleted = true;
  if (weather.activeCondition === 'heavy_rain' || weather.activeCondition === 'thunder') {
    state.stormRoadCompleted = true;
  }
  const hour = new Date().getHours();
  if (hour >= 20 || hour < 6) state.nightRoadCompleted = true;
  if (hour >= 5 && hour < 9) state.earlyBirdRoadCompleted = true;

  // Reveal all points along the completed road
  const samples = roadSamples.get(road.id) || road.coords;
  for (let i = 0; i < samples.length; i += 2) {
    state.revealedPoints.push([samples[i][0], samples[i][1], state.settings.revealRadiusMeters]);
  }

  const remaining = Math.max(0, ROADS.length - state.completedRoads.length);
  updateRoadStyles();
  syncFogData();
  updateHudStats();

  const target = celebrationCoords || road.coords[road.coords.length - 1];
  triggerRoadCelebration(target[0], target[1]);
  soundEngine.playRoadComplete();
  vibrate([60, 40, 120]);

  showToast({
    type: 'road',
    icon: '🛣',
    kicker: `Road Complete · +${bonusXp} XP`,
    title: road.name,
    meta: `${road.area} · ${remaining} remaining`
  });

  hasNewBadge = true;
  checkAchievements();
  saveState(state);
  refreshDrawerIfOpen();
}

function processPositionMatch(lat, lng, speedKmh = 0, explicitRoadId = null) {
  if (state.lastPosition) {
    const stepKm = distanceKm(state.lastPosition, [lat, lng]);
    if (stepKm > 0.002 && stepKm < 5) {
      state.totalDistanceKm += stepKm;
    }
  }
  state.lastPosition = [lat, lng];

  addRevealPoint(lat, lng);
  checkLandmarks(lat, lng);

  const tolKm = getGpsToleranceKm();
  const threshold = getCompletionThreshold();
  let activeRoad = null;
  let activePct = 0;

  for (const road of ROADS) {
    if (state.completedRoads.includes(road.id)) continue;
    if (explicitRoadId && road.id !== explicitRoadId) continue;

    // Fast bounding-box pre-filter (~150m pad) for instant matching across 1,369+ roads
    if (!explicitRoadId && road.bbox) {
      const [minLat, maxLat, minLng, maxLng] = road.bbox;
      const pad = 0.0018;
      if (lat < minLat - pad || lat > maxLat + pad || lng < minLng - pad || lng > maxLng + pad) {
        continue;
      }
    } else if (!explicitRoadId && road.coords?.[0]) {
      if (distanceKm([lat, lng], road.coords[0]) > Math.max(road.lengthKm + 0.3, 0.5)) {
        continue;
      }
    }

    const samples = roadSamples.get(road.id) || road.coords;
    if (!samples.length) continue;

    let visited = state.roadProgress[road.id] || [];
    let touched = false;

    for (let i = 0; i < samples.length; i++) {
      if (distanceKm([lat, lng], samples[i]) <= tolKm) {
        if (!visited.includes(i)) {
          visited.push(i);
          touched = true;
        }
      }
    }

    if (touched) {
      state.roadProgress[road.id] = visited;
      const ratio = visited.length / samples.length;
      if (ratio >= threshold) {
        completeRoad(road, [lat, lng]);
        continue;
      } else {
        const sorted = [...visited].sort((a, b) => a - b);
        const partial = roadProgressLayers.get(road.id);
        if (partial && sorted.length >= 2) {
          partial.setLatLngs(sorted.map((idx) => samples[idx]));
        }
      }
    }

    if (visited.length > 0) {
      const pct = Math.min(99, Math.round((visited.length / samples.length) * 100));
      if (pct >= activePct) {
        activePct = pct;
        activeRoad = road;
      }
    }
  }

  if (activeRoad && !simActive) {
    $('active-road-name').textContent = `${activeRoad.name} (${activeRoad.area})`;
    $('mini-progress-fill').style.width = `${activePct}%`;
  }

  const speedEl = $('speed-chip');
  if (speedKmh > 0.5) {
    const val = state.settings.units === 'mi'
      ? `${(speedKmh * 0.621371).toFixed(1)} mph`
      : `${Math.round(speedKmh)} km/h`;
    speedEl.textContent = val;
    speedEl.classList.remove('hidden');
  }

  saveState(state);
}

function getCompletedAreasCount() {
  const set = new Set();
  for (const road of ROADS) {
    if (state.completedRoads.includes(road.id)) {
      set.add(road.area);
    }
  }
  return set.size;
}

function getCompletedRoadsList() {
  const doneSet = new Set(state.completedRoads);
  return ROADS.filter((r) => doneSet.has(r.id));
}

function getAchievementProgress(ach) {
  if (ach.metric.startsWith('area:')) {
    const targetArea = ach.metric.slice(5);
    return getCompletedRoadsList().filter((r) => r.area === targetArea).length;
  }
  switch (ach.metric) {
    case 'roads':
      return state.completedRoads.length;
    case 'pct':
      return ROADS.length ? Math.round((state.completedRoads.length / ROADS.length) * 100) : 0;
    case 'areas':
      return getCompletedAreasCount();
    case 'priorityAreas': {
      const doneAreas = new Set(getCompletedRoadsList().map((r) => r.area));
      return ['Ballymena', 'Ahoghill', 'Broughshane'].filter((a) => doneAreas.has(a)).length;
    }
    case 'residential':
      return getCompletedRoadsList().filter((r) => r.category === 'residential').length;
    case 'backroads':
      return getCompletedRoadsList().filter((r) => r.category === 'unclassified' || r.category === 'service').length;
    case 'mainRoads':
      return getCompletedRoadsList().filter((r) => ['motorway', 'trunk', 'primary', 'secondary'].includes(r.category)).length;
    case 'pedestrian':
      return getCompletedRoadsList().filter((r) => r.category === 'pedestrian').length;
    case 'distanceKm':
      return Math.floor(state.totalDistanceKm);
    case 'landmarks':
      return state.discoveredLandmarks.length;
    case 'dailyDone':
      return (state.dailyChallengesCount || 0) + (state.dailyChallengeDone && !(state.dailyChallengesCount) ? 1 : 0);
    case 'streak':
      return state.streakDays || 0;
    case 'rainRoad':
      return state.rainRoadCompleted ? 1 : 0;
    case 'stormRoad':
      return state.stormRoadCompleted ? 1 : 0;
    case 'nightRoad':
      return state.nightRoadCompleted ? 1 : 0;
    case 'earlyRoad':
      return state.earlyBirdRoadCompleted ? 1 : 0;
    case 'used3d':
      return state.used3dMode ? 1 : 0;
    case 'batterySaverUsed':
      return state.batterySaverUsed ? 1 : 0;
    default:
      return 0;
  }
}

function checkAchievements() {
  for (const ach of ACHIEVEMENTS) {
    if (state.unlockedAchievements.includes(ach.id)) continue;
    if (getAchievementProgress(ach) >= ach.target) {
      state.unlockedAchievements.push(ach.id);
      state.xp += ach.xp;
      hasNewBadge = true;
      setTimeout(() => {
        soundEngine.playAchievement();
        showToast({
          type: 'achievement',
          icon: '🏆',
          kicker: `Achievement Unlocked · +${ach.xp} XP`,
          title: ach.title,
          meta: ach.desc
        });
      }, 450);
    }
  }
  updateHudStats();
}

// ── Demo Drive / Walk Simulator ──────────────────────────────────────────────
function startDemoDrive(roads) {
  stopDemoDrive();
  if (!roads || roads.length === 0) return;

  soundEngine.unlock();
  followPlayer = true;
  $('recenter-btn').classList.add('active');

  simQueue = roads;
  simRoadIndex = 0;
  simSegIndex = 0;
  simSegT = 0;
  simLastFrame = performance.now();
  simActive = true;
  lastDemoCheckPos = null;

  const firstRoad = simQueue[0];
  const start = firstRoad.coords[0];
  map.flyTo(start, 16, { duration: 0.75 });

  $('status-dot').className = 'status-dot sim';
  $('status-label').textContent = 'Travelling';
  $('demo-btn').classList.add('hidden');
  $('stop-demo-btn').classList.remove('hidden');
  $('active-road-name').textContent = `${firstRoad.name} (${firstRoad.area})`;
  $('mini-progress-fill').style.width = '0%';

  const tick = (now) => {
    if (!simActive) return;
    const dt = Math.min(0.05, (now - simLastFrame) / 1000);
    simLastFrame = now;

    const road = simQueue[simRoadIndex];
    const coords = road.coords;
    const a = coords[simSegIndex];
    const b = coords[simSegIndex + 1];

    if (!a || !b) {
      completeRoad(road, coords[coords.length - 1]);
      simRoadIndex++;
      if (simRoadIndex >= simQueue.length) {
        stopDemoDrive(true);
        return;
      }
      simSegIndex = 0;
      simSegT = 0;
      const nextRoad = simQueue[simRoadIndex];
      $('active-road-name').textContent = `${nextRoad.name} (${nextRoad.area})`;
      simRaf = requestAnimationFrame(tick);
      return;
    }

    const segDistKm = Math.max(0.02, distanceKm(a, b));
    // Smooth walking/cruising speed along street scale
    const kmPerSec = 0.085 * state.settings.simSpeed;
    simSegT += (kmPerSec * dt) / segDistKm;

    while (simSegT >= 1 && simSegIndex < coords.length - 2) {
      simSegT -= 1;
      simSegIndex++;
    }

    const p1 = coords[simSegIndex];
    const p2 = coords[Math.min(coords.length - 1, simSegIndex + 1)];
    const clampedT = Math.min(1, simSegT);
    const lat = p1[0] + (p2[0] - p1[0]) * clampedT;
    const lng = p1[1] + (p2[1] - p1[1]) * clampedT;

    const heading = bearingBetween(p1, p2);
    if (!sensors.hasDeviceHeading) updateCompass(heading);

    markCharacterMoving();
    setPlayerMarker(lat, lng, heading, true);

    if (followPlayer) {
      map.panTo([lat, lng], { animate: false });
    }

    // Fill red trail behind the moving character
    const partial = roadProgressLayers.get(road.id);
    if (partial && !state.completedRoads.includes(road.id)) {
      const doneSlice = coords.slice(0, simSegIndex + 1);
      doneSlice.push([lat, lng]);
      partial.setLatLngs(doneSlice);
    }

    const pct = Math.min(100, Math.round(((simSegIndex + clampedT) / Math.max(1, coords.length - 1)) * 100));
    $('mini-progress-fill').style.width = `${pct}%`;

    // Match sample points every ~6m so 90% triggers smoothly
    if (!lastDemoCheckPos || distanceKm(lastDemoCheckPos, [lat, lng]) > 0.006) {
      lastDemoCheckPos = [lat, lng];
      processPositionMatch(lat, lng, 6 * state.settings.simSpeed, road.id);
    }

    if (simSegT >= 1 && simSegIndex >= coords.length - 2) {
      completeRoad(road, p2);
      simRoadIndex++;
      if (simRoadIndex >= simQueue.length) {
        stopDemoDrive(true);
        return;
      }
      simSegIndex = 0;
      simSegT = 0;
      const nextRoad = simQueue[simRoadIndex];
      $('active-road-name').textContent = `${nextRoad.name} (${nextRoad.area})`;
    }

    simRaf = requestAnimationFrame(tick);
  };

  simRaf = requestAnimationFrame(tick);
}

function stopDemoDrive(finished = false) {
  simActive = false;
  if (simRaf) {
    cancelAnimationFrame(simRaf);
    simRaf = null;
  }
  if (playerMarker) {
    const ll = playerMarker.getLatLng();
    setPlayerMarker(ll.lat, ll.lng, currentHeading, false);
  }
  $('demo-btn').classList.remove('hidden');
  $('stop-demo-btn').classList.add('hidden');
  $('speed-chip').classList.add('hidden');
  $('status-dot').className = sensors.watchId !== null ? 'status-dot live' : 'status-dot idle';
  $('status-label').textContent = sensors.watchId !== null ? 'Live GPS' : 'Ready to explore';
  if (finished) {
    $('active-road-name').textContent = 'Route complete! Pick another walk or use GPS';
    $('mini-progress-fill').style.width = '100%';
  }
}

// ── Battery Saver (Upside-Down OLED Blackout) ────────────────────────────────
function setBatterySaver(active, fromSensor = false) {
  if (active === batterySaverActive) return;
  batterySaverActive = active;
  const overlay = $('battery-saver');

  if (active) {
    overlay.classList.remove('hidden');
    if (!state.batterySaverUsed) {
      state.batterySaverUsed = true;
      checkAchievements();
      saveState(state);
    }
    soundEngine.playDimToggle(true);
    updateSaverDisplay();
    saverClockInterval = setInterval(updateSaverDisplay, 15000);
  } else {
    overlay.classList.add('hidden');
    clearInterval(saverClockInterval);
    if (!fromSensor) soundEngine.playDimToggle(false);
  }
}

function updateSaverDisplay() {
  const now = new Date();
  $('saver-clock').textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  $('saver-stats').textContent = `${state.completedRoads.length} / ${ROADS.length} roads · ${formatDist(state.totalDistanceKm)}`;
  const x = (Math.random() - 0.5) * 18;
  const y = (Math.random() - 0.5) * 28;
  $('saver-content').style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
}

// ── HUD & Drawer Rendering ───────────────────────────────────────────────────
function updateHudStats() {
  const done = state.completedRoads.length;
  const total = ROADS.length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  $('hud-progress-count').textContent = `${done} / ${total}`;
  $('hud-progress-pct').textContent = `${pct}%`;
  const { current } = getRank(state.xp);
  $('drawer-rank-label').textContent = `${current.name} · ${state.xp} XP`;
  $('menu-badge').classList.toggle('hidden', !hasNewBadge);
}

function openDrawer(tab = activeDrawerTab) {
  activeDrawerTab = tab;
  hasNewBadge = false;
  $('menu-badge').classList.add('hidden');
  $('drawer-backdrop').classList.remove('hidden');
  $('menu-drawer').classList.remove('hidden');
  $('menu-btn').setAttribute('aria-expanded', 'true');
  document.querySelectorAll('.drawer-tab').forEach((btn) => {
    const isActive = btn.dataset.tab === tab;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });
  renderDrawerContent();
}

function closeDrawer() {
  $('drawer-backdrop').classList.add('hidden');
  $('menu-drawer').classList.add('hidden');
  $('menu-btn').setAttribute('aria-expanded', 'false');
}

function refreshDrawerIfOpen() {
  if (!$('menu-drawer').classList.contains('hidden')) {
    renderDrawerContent();
  }
}

function renderDrawerContent() {
  const body = $('drawer-body');
  if (activeDrawerTab === 'stats') renderStatsTab(body);
  else if (activeDrawerTab === 'roads') renderRoadsTab(body);
  else if (activeDrawerTab === 'awards') renderAwardsTab(body);
  else if (activeDrawerTab === 'sites') renderSitesTab(body);
  else if (activeDrawerTab === 'settings') renderSettingsTab(body);
}

function renderStatsTab(body) {
  const done = state.completedRoads.length;
  const total = ROADS.length;
  const remaining = Math.max(0, total - done);
  const pct = total ? Math.round((done / total) * 100) : 0;
  const circ = 2 * Math.PI * 34;
  const dashOffset = circ * (1 - pct / 100);
  const { next } = getRank(state.xp);
  const challengeRoad = ROADS.find((r) => r.id === state.dailyChallengeRoadId);

  const areaRows = AREAS.map((area) => {
    const aRoads = ROADS.filter((r) => r.area === area);
    const aDone = aRoads.filter((r) => state.completedRoads.includes(r.id)).length;
    const aPct = aRoads.length ? Math.round((aDone / aRoads.length) * 100) : 0;
    return `
      <div>
        <div class="county-row-top">
          <span>${escapeHtml(area)}</span>
          <span style="color:var(--text-muted);font-family:var(--font-mono);font-size:11.5px;">${aDone} / ${aRoads.length}</span>
        </div>
        <div class="county-bar"><div class="county-bar-fill" style="width:${aPct}%"></div></div>
      </div>`;
  }).join('');

  body.innerHTML = `
    <div class="hero-progress">
      <div class="progress-ring-wrap">
        <svg viewBox="0 0 80 80">
          <circle class="ring-bg" cx="40" cy="40" r="34"></circle>
          <circle class="ring-fg" cx="40" cy="40" r="34" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}"></circle>
        </svg>
        <div class="ring-center">${pct}%</div>
      </div>
      <div class="hero-stats-text">
        <h3>${done} travelled</h3>
        <p>${remaining} road${remaining === 1 ? '' : 's'} left across Ballymena, Broughshane &amp; Ahoghill.</p>
        <p style="margin-top:5px;color:#fca5a5;font-size:11.5px;font-weight:600;">
          ${next ? `${next.minXp - state.xp} XP to ${escapeHtml(next.name)}` : 'Max Rank Achieved!'}
        </p>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-tile">
        <div class="stat-val">${escapeHtml(formatDist(state.totalDistanceKm))}</div>
        <div class="stat-lbl">Distance Travelled</div>
      </div>
      <div class="stat-tile">
        <div class="stat-val">${Math.round(getCompletionThreshold() * 100)}% / ${state.settings.gpsToleranceMeters || 12}m</div>
        <div class="stat-lbl">Complete / Tolerance</div>
      </div>
      <div class="stat-tile">
        <div class="stat-val">${state.unlockedAchievements.length} / ${ACHIEVEMENTS.length}</div>
        <div class="stat-lbl">Achievements</div>
      </div>
      <div class="stat-tile">
        <div class="stat-val">${state.discoveredLandmarks.length} / ${LOCAL_LANDMARKS.length}</div>
        <div class="stat-lbl">Landmarks Found</div>
      </div>
    </div>

    ${challengeRoad ? `
    <div class="challenge-card">
      <div>
        <div class="challenge-kicker">Daily Street Challenge · +100 Bonus XP</div>
        <div class="challenge-name">${escapeHtml(challengeRoad.name)}</div>
        <div class="challenge-sub">${state.dailyChallengeDone ? 'Completed today ✓' : `${escapeHtml(challengeRoad.area)} · ${escapeHtml(formatDist(challengeRoad.lengthKm))}`}</div>
      </div>
      ${state.dailyChallengeDone ? '' : `<button class="mini-btn accent" id="drive-daily-btn" type="button">Go</button>`}
    </div>` : ''}

    <div class="challenge-card" style="margin-top:8px;">
      <div>
        <div class="challenge-kicker">🎲 Road Roulette · Fun Pick</div>
        <div class="challenge-name">Random Unexplored Street</div>
        <div class="challenge-sub">Spin for a surprise road in Ballymena, Ahoghill or Broughshane</div>
      </div>
      <button class="mini-btn accent" id="roulette-btn" type="button">Spin</button>
    </div>

    <div class="section-heading">Areas Progress · ${escapeHtml(roadSourceLabel)}</div>
    <div class="county-list">${areaRows}</div>
  `;

  const driveDailyBtn = body.querySelector('#drive-daily-btn');
  if (driveDailyBtn && challengeRoad) {
    driveDailyBtn.onclick = () => {
      closeDrawer();
      startDemoDrive([challengeRoad]);
    };
  }

  const rouletteBtn = body.querySelector('#roulette-btn');
  if (rouletteBtn) {
    rouletteBtn.onclick = () => {
      const doneSet = new Set(state.completedRoads);
      const priorityPool = ROADS.filter((r) => !doneSet.has(r.id) && ['Ballymena', 'Ahoghill', 'Broughshane'].includes(r.area));
      const pool = priorityPool.length ? priorityPool : ROADS.filter((r) => !doneSet.has(r.id));
      if (!pool.length) return;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      followPlayer = false;
      $('recenter-btn').classList.remove('active');
      closeDrawer();
      map.fitBounds(L.latLngBounds(pick.coords), { padding: [110, 110], maxZoom: 17 });
      roadLayers.get(pick.id)?.openPopup();
      showToast({
        type: 'landmark',
        icon: '🎲',
        kicker: `Road Roulette · ${pick.area}`,
        title: pick.name,
        meta: `${formatDist(pick.lengthKm)} · Tap Simulate Travel or walk it!`
      });
    };
  }
}

function renderRoadsTab(body) {
  const q = roadsSearch.trim().toLowerCase();
  const filtered = ROADS.filter((r) => {
    const isDone = state.completedRoads.includes(r.id);
    if (roadsFilter === 'done' && !isDone) return false;
    if (roadsFilter === 'todo' && isDone) return false;
    if (roadsAreaFilter !== 'all' && r.area !== roadsAreaFilter) return false;
    if (q && !`${r.code} ${r.name} ${r.area}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const shown = filtered.slice(0, 120);
  const listHtml = shown.map((road) => {
    const isDone = state.completedRoads.includes(road.id);
    return `
      <div class="road-item ${isDone ? 'done' : ''}">
        <div style="min-width:0;">
          <div class="road-title"><span class="road-code">${escapeHtml(road.code)}</span>${escapeHtml(road.name)}</div>
          <div class="road-meta">${escapeHtml(road.area)} · ${escapeHtml(formatDist(road.lengthKm))} · ${isDone ? 'Completed' : 'Unexplored'}</div>
        </div>
        <div class="road-actions">
          <button class="mini-btn" data-pan="${escapeHtml(road.id)}" type="button">View</button>
          <button class="mini-btn accent" data-drive="${escapeHtml(road.id)}" type="button">${isDone ? 'Redo' : 'Walk'}</button>
        </div>
      </div>`;
  }).join('');

  body.innerHTML = `
    <input type="search" id="road-search-input" class="search-input" placeholder="Search streets in Ballymena, Broughshane, Ahoghill…" value="${escapeHtml(roadsSearch)}" />
    <div class="filter-row">
      <button class="chip ${roadsFilter === 'all' ? 'active' : ''}" data-filter="all" type="button">All (${ROADS.length})</button>
      <button class="chip ${roadsFilter === 'todo' ? 'active' : ''}" data-filter="todo" type="button">Left (${ROADS.length - state.completedRoads.length})</button>
      <button class="chip ${roadsFilter === 'done' ? 'active' : ''}" data-filter="done" type="button">Done (${state.completedRoads.length})</button>
    </div>
    <div class="filter-row">
      <button class="chip ${roadsAreaFilter === 'all' ? 'active' : ''}" data-area="all" type="button">All Areas</button>
      ${AREAS.map((a) => `<button class="chip ${roadsAreaFilter === a ? 'active' : ''}" data-area="${escapeHtml(a)}" type="button">${escapeHtml(a)}</button>`).join('')}
    </div>
    <div style="display:flex;flex-direction:column;gap:8px;">
      ${listHtml || '<p style="color:var(--text-muted);font-size:13px;">No roads match your filter.</p>'}
      ${filtered.length > shown.length ? `<p style="color:var(--text-muted);font-size:11.5px;text-align:center;">Showing first ${shown.length} of ${filtered.length} streets — use search to filter.</p>` : ''}
    </div>
  `;

  body.querySelector('#road-search-input').oninput = (e) => {
    roadsSearch = e.target.value;
    renderRoadsTab(body);
    const inp = body.querySelector('#road-search-input');
    inp.focus();
    inp.setSelectionRange(inp.value.length, inp.value.length);
  };
  body.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.onclick = () => {
      roadsFilter = btn.dataset.filter;
      renderRoadsTab(body);
    };
  });
  body.querySelectorAll('[data-area]').forEach((btn) => {
    btn.onclick = () => {
      roadsAreaFilter = btn.dataset.area;
      renderRoadsTab(body);
    };
  });
  body.querySelectorAll('[data-pan]').forEach((btn) => {
    btn.onclick = () => {
      const road = ROADS.find((r) => r.id === btn.dataset.pan);
      if (road) {
        followPlayer = false;
        $('recenter-btn').classList.remove('active');
        closeDrawer();
        map.fitBounds(L.latLngBounds(road.coords), { padding: [70, 70], maxZoom: 17 });
        roadLayers.get(road.id)?.openPopup();
      }
    };
  });
  body.querySelectorAll('[data-drive]').forEach((btn) => {
    btn.onclick = () => {
      const road = ROADS.find((r) => r.id === btn.dataset.drive);
      if (road) {
        closeDrawer();
        startDemoDrive([road]);
      }
    };
  });
}

function renderAwardsTab(body) {
  body.innerHTML = ACHIEVEMENTS.map((ach) => {
    const unlocked = state.unlockedAchievements.includes(ach.id);
    const prog = Math.min(ach.target, getAchievementProgress(ach));
    const pct = Math.round((prog / ach.target) * 100);
    return `
      <div class="award-card ${unlocked ? 'unlocked' : ''}">
        <div class="award-top">
          <div class="award-title">${unlocked ? '✓ ' : ''}${escapeHtml(ach.title)}</div>
          <div class="award-xp">+${ach.xp} XP</div>
        </div>
        <div class="award-desc">${escapeHtml(ach.desc)}</div>
        <div class="county-bar">
          <div class="county-bar-fill" style="width:${pct}%;background:${unlocked ? 'var(--accent-emerald)' : 'var(--road-red)'};"></div>
        </div>
        <div style="font-family:var(--font-mono);font-size:10.5px;color:var(--text-muted);margin-top:4px;">${prog} / ${ach.target}${ach.metric === 'pct' ? '%' : ''}</div>
      </div>`;
  }).join('');
}

function renderSitesTab(body) {
  body.innerHTML = LOCAL_LANDMARKS.map((lm) => {
    const found = state.discoveredLandmarks.includes(lm.id);
    return `
      <div class="site-card ${found ? 'discovered' : ''}">
        <div class="award-top">
          <div class="award-title">${found ? '★ ' : ''}${found ? escapeHtml(lm.name) : 'Undiscovered Landmark'}</div>
          <div class="award-xp">${escapeHtml(lm.area)}</div>
        </div>
        <div class="award-desc">${found ? escapeHtml(lm.fact) : 'Travel closer to reveal this hidden local site through the fog.'}</div>
        <button class="mini-btn" data-lm="${escapeHtml(lm.id)}" type="button">Show on map</button>
      </div>`;
  }).join('');

  body.querySelectorAll('[data-lm]').forEach((btn) => {
    btn.onclick = () => {
      const lm = LOCAL_LANDMARKS.find((x) => x.id === btn.dataset.lm);
      if (lm) {
        followPlayer = false;
        $('recenter-btn').classList.remove('active');
        closeDrawer();
        map.flyTo([lm.lat, lm.lng], 16, { duration: 0.7 });
        setTimeout(() => landmarkMarkers.get(lm.id)?.openPopup(), 750);
      }
    };
  });
}

function renderSettingsTab(body) {
  const s = state.settings;
  const swatches = ['#ef4444', '#f97316', '#f59e0b', '#10b981'];
  const weatherOptions = WEATHER_MODES.map((m) => `<option value="${escapeHtml(m.id)}" ${s.weatherOverride === m.id ? 'selected' : ''}>${escapeHtml(m.label)}</option>`).join('');

  const accountHtml = currentSession
    ? `
      <div class="section-heading">Account &amp; Security</div>
      <div class="setting-group">
        <div class="setting-row">
          <div style="min-width:0;">
            <div class="setting-label">Signed in as ${escapeHtml(currentSession.displayName)}</div>
            <div class="setting-sub" style="overflow:hidden;text-overflow:ellipsis;">${escapeHtml(currentSession.email)} · Stays logged in</div>
          </div>
          <button class="btn-danger" id="account-logout-btn" type="button">Log Out</button>
        </div>

        <div class="setting-row">
          <div>
            <div class="setting-label">Password &amp; Recovery Code</div>
            <div class="setting-sub">Update password or rotate recovery code</div>
          </div>
          <div style="display:flex;gap:6px;flex-shrink:0;">
            <button class="mini-btn" id="toggle-pw-form-btn" type="button">Change PW</button>
            <button class="mini-btn" id="toggle-rec-form-btn" type="button">New Code</button>
          </div>
        </div>

        <form id="acct-change-pw-form" class="acct-security-form hidden" autocomplete="off">
          <div id="acct-pw-msg" class="acct-security-msg hidden" role="alert"></div>
          <input id="acct-curr-pw" type="password" class="search-input" placeholder="Current password" autocomplete="current-password" required />
          <input id="acct-new-pw" type="password" class="search-input" minlength="8" placeholder="New password (min 8 chars)" autocomplete="new-password" required />
          <button class="btn-primary" style="justify-content:center;padding:9px 12px;font-size:12px;" id="acct-pw-submit-btn" type="submit">Update Password</button>
        </form>

        <form id="acct-regen-rec-form" class="acct-security-form hidden" autocomplete="off">
          <div id="acct-rec-msg" class="acct-security-msg hidden" role="alert"></div>
          <input id="acct-rec-curr-pw" type="password" class="search-input" placeholder="Confirm current password" autocomplete="current-password" required />
          <button class="btn-primary" style="justify-content:center;padding:9px 12px;font-size:12px;" id="acct-rec-submit-btn" type="submit">Generate New Recovery Code</button>
        </form>
      </div>`
    : `
      <div class="section-heading">Account</div>
      <div class="setting-group">
        <div class="setting-row">
          <div>
            <div class="setting-label">Playing as Guest</div>
            <div class="setting-sub">Log in or sign up — your progress stays safe</div>
          </div>
          <button class="mini-btn accent" id="account-open-auth-btn" type="button">Log In</button>
        </div>
      </div>`;

  body.innerHTML = `
    ${accountHtml}
    <div class="section-heading">Road Matching (Wiggle Room)</div>
    <div class="setting-group">
      <div class="setting-row">
        <div>
          <div class="setting-label">Completion Target</div>
          <div class="setting-sub">${Math.round((s.completionThreshold || 0.9) * 100)}% of street travelled</div>
        </div>
        <input type="range" id="opt-threshold" min="0.7" max="1" step="0.05" value="${s.completionThreshold || 0.9}" />
      </div>

      <div class="setting-row">
        <div>
          <div class="setting-label">Pavement Tolerance</div>
          <div class="setting-sub">${s.gpsToleranceMeters || 12} m off-road wiggle room</div>
        </div>
        <input type="range" id="opt-tolerance" min="6" max="30" step="2" value="${s.gpsToleranceMeters || 12}" />
      </div>

      <div class="setting-row">
        <div>
          <div class="setting-label">Auto-Center on Character</div>
          <div class="setting-sub">Keep map centered while travelling</div>
        </div>
        <label class="toggle"><input type="checkbox" id="opt-follow" ${followPlayer ? 'checked' : ''}><span class="toggle-track"></span></label>
      </div>
    </div>

    <div class="section-heading">Feedback &amp; Sensors</div>
    <div class="setting-group">
      <div class="setting-row">
        <div>
          <div class="setting-label">Audio Completion Chime</div>
          <div class="setting-sub">Play sound when a road completes</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <button class="mini-btn" id="test-chime-btn" type="button">Test</button>
          <label class="toggle"><input type="checkbox" id="opt-sound" ${s.soundEnabled ? 'checked' : ''}><span class="toggle-track"></span></label>
        </div>
      </div>

      <div class="setting-row">
        <div>
          <div class="setting-label">Haptic Vibration</div>
          <div class="setting-sub">Pulse phone on road completion</div>
        </div>
        <label class="toggle"><input type="checkbox" id="opt-haptics" ${s.hapticsEnabled ? 'checked' : ''}><span class="toggle-track"></span></label>
      </div>

      <div class="setting-row">
        <div>
          <div class="setting-label">Upside-Down Battery Saver</div>
          <div class="setting-sub">OLED blackout when phone is inverted</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <button class="mini-btn" id="test-saver-btn" type="button">Try</button>
          <label class="toggle"><input type="checkbox" id="opt-saver" ${s.batterySaverAuto ? 'checked' : ''}><span class="toggle-track"></span></label>
        </div>
      </div>
    </div>

    <div class="section-heading">Map &amp; Atmosphere</div>
    <div class="setting-group">
      <div class="setting-row">
        <div>
          <div class="setting-label">3D Perspective on Zoom</div>
          <div class="setting-sub">Tilts map when zoomed in, flat 2D zoomed out</div>
        </div>
        <label class="toggle"><input type="checkbox" id="opt-3d" ${s.map3dEnabled !== false ? 'checked' : ''}><span class="toggle-track"></span></label>
      </div>

      <div class="setting-row">
        <div>
          <div class="setting-label">Weather Effects</div>
          <div class="setting-sub">Show rain, snow &amp; mist over map</div>
        </div>
        <label class="toggle"><input type="checkbox" id="opt-weather" ${s.weatherEffects ? 'checked' : ''}><span class="toggle-track"></span></label>
      </div>

      <div class="setting-row">
        <div>
          <div class="setting-label">Weather Source</div>
          <div class="setting-sub">Live GPS or preview any condition</div>
        </div>
        <select id="opt-weather-mode" class="setting-select">${weatherOptions}</select>
      </div>

      <div class="setting-row">
        <div>
          <div class="setting-label">Fog Darkness</div>
          <div class="setting-sub">${Math.round(s.fogOpacity * 100)}% (keep low to see map)</div>
        </div>
        <input type="range" id="opt-fog" min="0.2" max="0.88" step="0.02" value="${s.fogOpacity}" />
      </div>

      <div class="setting-row">
        <div>
          <div class="setting-label">Reveal Radius</div>
          <div class="setting-sub">${s.revealRadiusMeters} m clear halo</div>
        </div>
        <input type="range" id="opt-radius" min="40" max="250" step="10" value="${s.revealRadiusMeters}" />
      </div>

      <div class="setting-row">
        <div class="setting-label">Road Highlight Color</div>
        <div class="color-swatches">
          ${swatches.map((c) => `<button class="swatch ${s.roadColor === c ? 'active' : ''}" data-color="${escapeHtml(c)}" style="background:${escapeHtml(c)}" aria-label="Color ${escapeHtml(c)}" type="button"></button>`).join('')}
        </div>
      </div>

      <div class="setting-row">
        <div class="setting-label">Distance Units</div>
        <select id="opt-units" class="setting-select">
          <option value="km" ${s.units === 'km' ? 'selected' : ''}>Kilometres / m</option>
          <option value="mi" ${s.units === 'mi' ? 'selected' : ''}>Miles</option>
        </select>
      </div>

      <div class="setting-row">
        <div>
          <div class="setting-label">Demo Walk Speed</div>
          <div class="setting-sub">${s.simSpeed.toFixed(1)}× speed</div>
        </div>
        <input type="range" id="opt-simspeed" min="0.5" max="3.0" step="0.1" value="${s.simSpeed}" />
      </div>
    </div>

    <div class="section-heading">Road Data &amp; Backup</div>
    <div class="btn-row">
      <button class="mini-btn accent" id="refresh-osm-btn" type="button">Refresh OSM Roads</button>
      <button class="mini-btn" id="export-btn" type="button">Export JSON</button>
      <button class="mini-btn" id="import-btn" type="button">Import JSON</button>
      <button class="btn-danger" id="reset-btn" type="button">Reset Progress</button>
    </div>
    <input type="file" id="import-file" accept=".json,application/json" class="hidden" />
  `;

  const logoutBtn = body.querySelector('#account-logout-btn');
  if (logoutBtn) {
    logoutBtn.onclick = () => {
      stopDemoDrive();
      if (currentSession) saveAccountState(currentSession.userId, state);
      logoutUser();
      currentSession = null;
      // Isolate account state from future guest/other-account sessions
      clearGuestState();
      state = createDefaultState();
      ensureDailyChallenge(state, ROADS);
      applyStateToUI();
      closeDrawer();
      openAuthGate('login');
      showToast({
        type: 'landmark',
        icon: '👋',
        kicker: 'Logged Out',
        title: 'Your progress is saved to your account'
      });
    };
  }

  const togglePwBtn = body.querySelector('#toggle-pw-form-btn');
  const toggleRecBtn = body.querySelector('#toggle-rec-form-btn');
  const pwForm = body.querySelector('#acct-change-pw-form');
  const recForm = body.querySelector('#acct-regen-rec-form');
  if (togglePwBtn && pwForm) {
    togglePwBtn.onclick = () => {
      pwForm.classList.toggle('hidden');
      recForm?.classList.add('hidden');
    };
  }
  if (toggleRecBtn && recForm) {
    toggleRecBtn.onclick = () => {
      recForm.classList.toggle('hidden');
      pwForm?.classList.add('hidden');
    };
  }
  if (pwForm && currentSession) {
    pwForm.onsubmit = async (e) => {
      e.preventDefault();
      const msg = body.querySelector('#acct-pw-msg');
      const btn = body.querySelector('#acct-pw-submit-btn');
      msg.className = 'acct-security-msg hidden';
      btn.disabled = true;
      btn.textContent = 'Updating…';
      try {
        currentSession = await changePassword({
          userId: currentSession.userId,
          currentPassword: body.querySelector('#acct-curr-pw').value,
          newPassword: body.querySelector('#acct-new-pw').value
        });
        body.querySelector('#acct-curr-pw').value = '';
        body.querySelector('#acct-new-pw').value = '';
        msg.textContent = 'Password updated and session refreshed.';
        msg.className = 'acct-security-msg ok';
      } catch (err) {
        msg.textContent = err.message || 'Could not update password.';
        msg.className = 'acct-security-msg';
      } finally {
        btn.disabled = false;
        btn.textContent = 'Update Password';
      }
    };
  }
  if (recForm && currentSession) {
    recForm.onsubmit = async (e) => {
      e.preventDefault();
      const msg = body.querySelector('#acct-rec-msg');
      const btn = body.querySelector('#acct-rec-submit-btn');
      msg.className = 'acct-security-msg hidden';
      btn.disabled = true;
      btn.textContent = 'Generating…';
      try {
        const newCode = await regenerateRecoveryCode({
          userId: currentSession.userId,
          currentPassword: body.querySelector('#acct-rec-curr-pw').value
        });
        body.querySelector('#acct-rec-curr-pw').value = '';
        recForm.classList.add('hidden');
        closeDrawer();
        $('auth-gate')?.classList.remove('hidden');
        showRecoveryView(newCode);
      } catch (err) {
        msg.textContent = err.message || 'Could not generate new recovery code.';
        msg.className = 'acct-security-msg';
      } finally {
        btn.disabled = false;
        btn.textContent = 'Generate New Recovery Code';
      }
    };
  }

  const openAuthBtn = body.querySelector('#account-open-auth-btn');
  if (openAuthBtn) {
    openAuthBtn.onclick = () => {
      closeDrawer();
      openAuthGate('login');
    };
  }

  body.querySelector('#opt-threshold').oninput = (e) => {
    s.completionThreshold = parseFloat(e.target.value);
    markSettingsModified();
    saveState(state);
    renderSettingsTab(body);
  };
  body.querySelector('#opt-tolerance').oninput = (e) => {
    s.gpsToleranceMeters = parseInt(e.target.value, 10);
    markSettingsModified();
    saveState(state);
    renderSettingsTab(body);
  };
  body.querySelector('#opt-follow').onchange = (e) => {
    followPlayer = e.target.checked;
    s.followPlayer = followPlayer;
    $('recenter-btn').classList.toggle('active', followPlayer);
    markSettingsModified();
    saveState(state);
  };
  body.querySelector('#test-chime-btn').onclick = () => {
    soundEngine.unlock();
    soundEngine.playRoadComplete();
  };
  body.querySelector('#test-saver-btn').onclick = () => {
    closeDrawer();
    setBatterySaver(true);
  };
  body.querySelector('#opt-sound').onchange = (e) => {
    s.soundEnabled = e.target.checked;
    soundEngine.setEnabled(s.soundEnabled);
    markSettingsModified();
    saveState(state);
  };
  body.querySelector('#opt-haptics').onchange = (e) => {
    s.hapticsEnabled = e.target.checked;
    markSettingsModified();
    saveState(state);
  };
  body.querySelector('#opt-saver').onchange = (e) => {
    s.batterySaverAuto = e.target.checked;
    sensors.setBatterySaverAuto(s.batterySaverAuto);
    markSettingsModified();
    saveState(state);
  };
  body.querySelector('#opt-3d').onchange = (e) => {
    s.map3dEnabled = e.target.checked;
    updateMapTilt();
    markSettingsModified();
    saveState(state);
  };
  body.querySelector('#opt-weather').onchange = (e) => {
    s.weatherEffects = e.target.checked;
    weather.setEnabled(s.weatherEffects);
    markSettingsModified();
    saveState(state);
  };
  body.querySelector('#opt-weather-mode').onchange = (e) => {
    s.weatherOverride = e.target.value;
    weather.setOverride(s.weatherOverride);
    markSettingsModified();
    saveState(state);
  };
  body.querySelector('#opt-fog').oninput = (e) => {
    s.fogOpacity = parseFloat(e.target.value);
    fog.setOpacity(s.fogOpacity);
    markSettingsModified();
    saveState(state);
  };
  body.querySelector('#opt-radius').oninput = (e) => {
    s.revealRadiusMeters = parseInt(e.target.value, 10);
    fog.setDefaultRadius(s.revealRadiusMeters);
    markSettingsModified();
    saveState(state);
  };
  body.querySelectorAll('[data-color]').forEach((sw) => {
    sw.onclick = () => {
      s.roadColor = sanitizeHexColor(sw.dataset.color);
      updateRoadStyles();
      if (playerMarker) {
        const ll = playerMarker.getLatLng();
        setPlayerMarker(ll.lat, ll.lng, currentHeading, isPlayerMoving);
      }
      markSettingsModified();
      saveState(state);
      renderSettingsTab(body);
    };
  });
  body.querySelector('#opt-units').onchange = (e) => {
    s.units = e.target.value === 'mi' ? 'mi' : 'km';
    markSettingsModified();
    saveState(state);
  };
  body.querySelector('#opt-simspeed').oninput = (e) => {
    s.simSpeed = parseFloat(e.target.value);
    markSettingsModified();
    saveState(state);
  };
  body.querySelector('#refresh-osm-btn').onclick = () => {
    clearCachedRoads();
    closeDrawer();
    loadLocalRoadsNetwork(true);
  };
  body.querySelector('#export-btn').onclick = () => {
    const blob = new Blob([exportStateJson(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ballymena-roads-backup.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  body.querySelector('#import-btn').onclick = () => body.querySelector('#import-file').click();
  body.querySelector('#import-file').onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast({ type: 'road', icon: '⚠', kicker: 'Import Failed', title: 'File too large (max 5 MB)' });
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        state = importStateJson(reader.result);
        ensureDailyChallenge(state, ROADS);
        markSettingsModified();
        saveState(state);
        applyStateToUI();
        renderSettingsTab(body);
        showToast({ type: 'achievement', icon: '✓', kicker: 'Backup Restored', title: 'Progress imported successfully' });
      } catch (err) {
        showToast({ type: 'road', icon: '⚠', kicker: 'Import Failed', title: err.message || 'Invalid backup file' });
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };
  body.querySelector('#reset-btn').onclick = () => {
    const label = currentSession
      ? `Reset all progress for ${currentSession.displayName}?`
      : 'Reset all Ballymena Roads progress, cleared fog, and achievements?';
    if (!confirm(label)) return;
    stopDemoDrive();
    state = createDefaultState();
    ensureDailyChallenge(state, ROADS);
    saveState(state);
    applyStateToUI();
    renderSettingsTab(body);
  };
}

function applyStateToUI() {
  const s = state.settings;
  soundEngine.setEnabled(s.soundEnabled);
  if (weather) {
    weather.setEnabled(s.weatherEffects);
    weather.setOverride(s.weatherOverride);
  }
  if (sensors) {
    sensors.setBatterySaverAuto(s.batterySaverAuto);
  }
  followPlayer = s.followPlayer !== false;
  $('recenter-btn')?.classList.toggle('active', followPlayer);
  if (fog) {
    fog.setOpacity(s.fogOpacity);
    fog.setDefaultRadius(s.revealRadiusMeters);
  }
  if (map) {
    updateRoadStyles();
    renderLandmarks();
    syncFogData();
    updateMapTilt();
    if (playerMarker) {
      const ll = playerMarker.getLatLng();
      setPlayerMarker(ll.lat, ll.lng, currentHeading, isPlayerMoving);
    }
  }
  updateHudStats();
  refreshDrawerIfOpen();
}

// ── Wire Events ──────────────────────────────────────────────────────────────
function bindEvents() {
  window.addEventListener('resize', resizeFx);
  resizeFx();

  $('brand-pill').onclick = () => openDrawer('stats');
  $('menu-btn').onclick = () => openDrawer();
  $('close-drawer-btn').onclick = closeDrawer;
  $('drawer-backdrop').onclick = closeDrawer;

  document.querySelectorAll('.drawer-tab').forEach((btn) => {
    btn.onclick = () => openDrawer(btn.dataset.tab);
  });

  // Explicit Zoom In / Out controls + Auto 3D/2D toggle
  $('zoom-in-btn').onclick = () => map.zoomIn();
  $('zoom-out-btn').onclick = () => map.zoomOut();
  $('tilt-toggle-btn').onclick = () => {
    const next = state.settings.map3dEnabled === false;
    state.settings.map3dEnabled = next;
    markSettingsModified();
    updateMapTilt();
    saveState(state);
    showToast({
      type: 'landmark',
      icon: next ? '🧊' : '🗺',
      kicker: 'Map View',
      title: next ? 'Auto 3D enabled (zoom out for 2D)' : 'Flat 2D view locked'
    });
  };

  // Weather pill cycles preview modes quickly
  $('weather-pill').onclick = () => {
    const idx = WEATHER_MODES.findIndex((m) => m.id === state.settings.weatherOverride);
    const next = WEATHER_MODES[(idx + 1) % WEATHER_MODES.length];
    state.settings.weatherOverride = next.id;
    markSettingsModified();
    weather.setOverride(next.id);
    saveState(state);
    showToast({ type: 'landmark', icon: '☁', kicker: 'Weather Mode', title: next.label });
  };

  // Compass button requests orientation/compass sensor permission on iOS/Android
  $('compass-btn').onclick = async () => {
    soundEngine.unlock();
    const ok = await sensors.enableOrientation();
    showToast({
      type: 'achievement',
      icon: '🧭',
      kicker: 'Compass & Tilt Sensors',
      title: ok ? 'Live compass & flip-saver enabled' : 'Compass uses GPS / movement heading'
    });
  };

  // GPS button toggle
  $('gps-btn').onclick = () => {
    soundEngine.unlock();
    sensors.enableOrientation();
    if (sensors.watchId !== null) {
      sensors.stopGps();
      $('gps-btn').classList.remove('active');
      if (!simActive) {
        $('status-dot').className = 'status-dot idle';
        $('status-label').textContent = 'Ready to explore';
      }
    } else {
      followPlayer = true;
      $('recenter-btn').classList.add('active');
      sensors.startGps();
      $('gps-btn').classList.add('active');
    }
  };

  // Recenter & lock onto player character (auto-follow toggle)
  $('recenter-btn').onclick = () => {
    followPlayer = true;
    state.settings.followPlayer = true;
    markSettingsModified();
    saveState(state);
    $('recenter-btn').classList.add('active');
    if (playerMarker) {
      map.flyTo(playerMarker.getLatLng(), Math.max(map.getZoom(), 16), { duration: 0.55 });
    } else {
      map.fitBounds(AREA_BOUNDS, { padding: getViewportFitPadding() });
    }
  };

  // Manual OLED Battery Saver button
  $('saver-btn').onclick = () => setBatterySaver(true);
  $('battery-saver').ondblclick = () => setBatterySaver(false);
  let lastTap = 0;
  $('battery-saver').addEventListener('touchend', () => {
    const now = Date.now();
    if (now - lastTap < 360) setBatterySaver(false);
    lastTap = now;
  });

  // Demo Route Picker
  const demoModal = $('demo-modal');
  const demoList = $('demo-routes-list');
  demoList.innerHTML = DEMO_ROUTES.map((route) => `
    <button class="demo-route-item" data-demo="${escapeHtml(route.id)}" type="button">
      <div>
        <div class="demo-route-name">${escapeHtml(route.name)}</div>
        <div class="demo-route-desc">${escapeHtml(route.desc)}</div>
      </div>
      <span class="demo-route-go">Walk →</span>
    </button>
  `).join('');

  demoList.querySelectorAll('[data-demo]').forEach((btn) => {
    btn.onclick = () => {
      const route = DEMO_ROUTES.find((r) => r.id === btn.dataset.demo);
      demoModal.classList.add('hidden');
      if (route) {
        const roads = route.keywords
          .map((kw) => ROADS.find((r) => r.area === route.area && r.name.toLowerCase() === kw.toLowerCase())
            || ROADS.find((r) => r.name.toLowerCase().includes(kw.toLowerCase())))
          .filter(Boolean);
        startDemoDrive(roads);
      }
    };
  });

  $('demo-btn').onclick = () => demoModal.classList.remove('hidden');
  $('close-demo-modal').onclick = () => demoModal.classList.add('hidden');
  demoModal.onclick = (e) => {
    if (e.target === demoModal) demoModal.classList.add('hidden');
  };
  $('stop-demo-btn').onclick = () => stopDemoDrive(false);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeDrawer();
      demoModal.classList.add('hidden');
      if (batterySaverActive) setBatterySaver(false);
      // Allow Escape to skip login as guest, but NOT while showing a new recovery code
      const gate = $('auth-gate');
      const recView = $('auth-recovery-view');
      if (gate && !gate.classList.contains('hidden') && recView?.classList.contains('hidden')) {
        dismissAuthAsGuest();
        closeAuthGate();
      }
    }
  });
}

// ── Home / Welcome Auth Gate Controller ──────────────────────────────────────
function showAuthError(msg) {
  const errEl = $('auth-error');
  if (!errEl) return;
  if (!msg) {
    errEl.textContent = '';
    errEl.classList.add('hidden');
    return;
  }
  errEl.textContent = msg;
  errEl.classList.remove('hidden');
}

function setAuthTab(tab) {
  showAuthError('');
  $('auth-recovery-view')?.classList.add('hidden');
  $('auth-tabs')?.classList.remove('hidden');
  document.querySelectorAll('.auth-tab').forEach((b) => {
    const active = b.dataset.authTab === tab;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
  });
  $('auth-login-form')?.classList.toggle('hidden', tab !== 'login');
  $('auth-signup-form')?.classList.toggle('hidden', tab !== 'signup');
  $('auth-forgot-form')?.classList.toggle('hidden', tab !== 'forgot');
}

function openAuthGate(tab = 'login') {
  setAuthTab(tab);
  $('auth-gate')?.classList.remove('hidden');
}

function closeAuthGate() {
  $('auth-gate')?.classList.add('hidden');
  $('auth-tabs')?.classList.remove('hidden');
  showAuthError('');
}

function showRecoveryView(code) {
  showAuthError('');
  $('auth-tabs')?.classList.add('hidden');
  $('auth-login-form')?.classList.add('hidden');
  $('auth-signup-form')?.classList.add('hidden');
  $('auth-forgot-form')?.classList.add('hidden');
  $('recovery-code-display').textContent = code;
  $('auth-recovery-view')?.classList.remove('hidden');
}

function applyAuthenticatedSession(session, isNewAccount = false) {
  const guestSnapshot = sanitizeState(state);
  currentSession = session;
  const acctRaw = loadAccountState(session.userId);
  const acctState = acctRaw ? sanitizeState(acctRaw) : null;

  // Losslessly merge current guest progress with any saved account progress!
  if (isNewAccount) {
    state = acctState ? sanitizeState(mergeStates(acctState, guestSnapshot)) : guestSnapshot;
  } else if (acctState && hasProgress(guestSnapshot)) {
    state = sanitizeState(mergeStates(acctState, guestSnapshot));
  } else if (acctState) {
    state = acctState;
  } else {
    state = guestSnapshot;
  }

  ensureDailyChallenge(state, ROADS);
  saveAccountState(session.userId, state);
  // Clear guest buffer after migrating so future accounts on this device never inherit this user's progress
  clearGuestState();
  applyStateToUI();

  showToast({
    type: 'achievement',
    icon: '🔒',
    kicker: isNewAccount ? 'Account Created' : 'Welcome Back',
    title: `Signed in as ${session.displayName}`,
    meta: 'All explored progress kept & stays logged in'
  });
}

function updateStrengthUI(inputEl, fillEl, labelEl, emailVal = '') {
  const { score, label, ok } = evaluatePasswordStrength(inputEl.value, emailVal);
  const pct = inputEl.value.length === 0 ? 0 : ok ? Math.min(100, (score + 1) * 25) : 18;
  fillEl.style.width = `${pct}%`;
  fillEl.style.background = score >= 3 ? 'var(--accent-emerald)' : score === 2 ? 'var(--accent-amber)' : 'var(--road-red)';
  labelEl.textContent = label;
}

function bindAuthEvents() {
  const gate = $('auth-gate');
  if (!gate) return;

  // Exit X button — play immediately as Guest (unless already logged in viewing a rotated recovery code)
  $('auth-close-btn').onclick = () => {
    if (!currentSession) dismissAuthAsGuest();
    closeAuthGate();
  };

  // Tab switchers
  document.querySelectorAll('.auth-tab').forEach((btn) => {
    btn.onclick = () => setAuthTab(btn.dataset.authTab);
  });
  $('goto-forgot-btn').onclick = () => setAuthTab('forgot');

  // Show/hide password toggles
  gate.querySelectorAll('[data-toggle-pw]').forEach((eyeBtn) => {
    eyeBtn.onclick = () => {
      const inp = $(eyeBtn.dataset.togglePw);
      if (!inp) return;
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      eyeBtn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    };
  });

  // Live password strength meters
  const refreshSignupStrength = () => updateStrengthUI(
    $('signup-password'),
    $('signup-strength-fill'),
    $('signup-strength-label'),
    $('signup-email').value
  );
  $('signup-password').oninput = refreshSignupStrength;
  $('signup-email').oninput = refreshSignupStrength;

  const refreshForgotStrength = () => updateStrengthUI(
    $('forgot-new-password'),
    $('forgot-strength-fill'),
    $('forgot-strength-label'),
    $('forgot-email').value
  );
  $('forgot-new-password').oninput = refreshForgotStrength;
  $('forgot-email').oninput = refreshForgotStrength;

  // Log In submit
  $('auth-login-form').onsubmit = async (e) => {
    e.preventDefault();
    showAuthError('');
    const btn = $('login-submit-btn');
    btn.disabled = true;
    btn.textContent = 'Signing in…';
    try {
      const session = await login({
        email: $('login-email').value,
        password: $('login-password').value
      });
      $('login-password').value = '';
      applyAuthenticatedSession(session, false);
      closeAuthGate();
    } catch (err) {
      showAuthError(err.message || 'Could not log in.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Log In & Keep Progress';
    }
  };

  // Sign Up submit
  $('auth-signup-form').onsubmit = async (e) => {
    e.preventDefault();
    showAuthError('');
    const btn = $('signup-submit-btn');
    btn.disabled = true;
    btn.textContent = 'Securing account…';
    try {
      const { session, recoveryCode } = await signUp({
        displayName: $('signup-name').value,
        email: $('signup-email').value,
        password: $('signup-password').value
      });
      $('signup-password').value = '';
      applyAuthenticatedSession(session, true);
      showRecoveryView(recoveryCode);
    } catch (err) {
      showAuthError(err.message || 'Could not create account.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Create Account';
    }
  };

  // Forgot Password / Reset submit
  $('auth-forgot-form').onsubmit = async (e) => {
    e.preventDefault();
    showAuthError('');
    const btn = $('forgot-submit-btn');
    btn.disabled = true;
    btn.textContent = 'Resetting password…';
    try {
      const { session, newRecoveryCode } = await resetPasswordWithRecoveryCode({
        email: $('forgot-email').value,
        recoveryCode: $('forgot-code').value,
        newPassword: $('forgot-new-password').value
      });
      $('forgot-code').value = '';
      $('forgot-new-password').value = '';
      applyAuthenticatedSession(session, false);
      showRecoveryView(newRecoveryCode);
    } catch (err) {
      showAuthError(err.message || 'Could not reset password.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Reset Password';
    }
  };

  // Recovery code copy, download & continue
  $('copy-recovery-btn').onclick = async () => {
    const code = $('recovery-code-display').textContent;
    try {
      await navigator.clipboard.writeText(code);
      $('copy-recovery-btn').textContent = 'Copied ✓';
      setTimeout(() => { $('copy-recovery-btn').textContent = 'Copy Code'; }, 2000);
    } catch (_) {
      showAuthError('Select and copy the code above manually.');
    }
  };
  $('download-recovery-btn').onclick = () => {
    const code = $('recovery-code-display').textContent;
    const acctEmail = currentSession?.email || '';
    const txt = [
      'NI Roads 3D — Account Recovery Code',
      '===================================',
      acctEmail ? `Account: ${acctEmail}` : '',
      `Recovery Code: ${code}`,
      `Saved: ${new Date().toISOString().slice(0, 10)}`,
      '',
      'Keep this code private and safe.',
      'You need it to reset your password if you forget it.'
    ].filter(Boolean).join('\n');
    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ni-roads-3d-recovery-code.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  $('recovery-continue-btn').onclick = () => closeAuthGate();
}

// ── Bootstrap ────────────────────────────────────────────────────────────────
function bootstrap() {
  soundEngine.setEnabled(state.settings.soundEnabled);
  initMap();

  weather = new WeatherEngine($('weather-canvas'), (info) => {
    $('weather-icon').innerHTML = weatherIconSvg(info.condition);
    $('weather-temp').textContent = info.temp !== null ? `${info.temp}°` : '--°';
    $('weather-label').textContent = info.isPreview ? `${info.label} (Preview)` : info.label;
  });
  weather.setEnabled(state.settings.weatherEffects);
  weather.setOverride(state.settings.weatherOverride);
  // Fetch live weather for Ballymena, Co. Antrim
  weather.fetchLiveWeather(AREA_CENTER[0], AREA_CENTER[1]);

  sensors = new SensorManager({
    onPosition: (pos) => {
      if (typeof pos.heading === 'number' && !Number.isNaN(pos.heading) && !sensors.hasDeviceHeading) {
        updateCompass(pos.heading);
      } else if (state.lastPosition && distanceKm(state.lastPosition, [pos.lat, pos.lng]) > 0.004) {
        updateCompass(bearingBetween(state.lastPosition, [pos.lat, pos.lng]));
      }
      const moving = pos.speedKmh > 1.2;
      if (moving) markCharacterMoving();
      setPlayerMarker(pos.lat, pos.lng, currentHeading, moving || isPlayerMoving, pos.accuracy);
      if (followPlayer && !simActive) {
        map.panTo([pos.lat, pos.lng], { animate: true, duration: 0.45 });
      }
      if (!simActive) {
        const gpsAccurateEnough = typeof pos.accuracy !== 'number' || pos.accuracy <= 45;
        if (gpsAccurateEnough) {
          processPositionMatch(pos.lat, pos.lng, pos.speedKmh);
        }
      }
    },
    onHeading: (deg) => updateCompass(deg),
    onUpsideDownChange: (isDown) => {
      if (state.settings.batterySaverAuto) setBatterySaver(isDown, true);
    },
    onGpsStatus: (status) => {
      if (simActive) return;
      if (status === 'active') {
        $('status-dot').className = 'status-dot live';
        $('status-label').textContent = 'Live GPS';
      } else if (status === 'searching') {
        $('status-dot').className = 'status-dot live';
        $('status-label').textContent = 'Finding GPS…';
      } else if (status === 'denied') {
        $('status-dot').className = 'status-dot idle';
        $('status-label').textContent = 'GPS permission denied';
        $('gps-btn').classList.remove('active');
      }
    }
  });
  sensors.setBatterySaverAuto(state.settings.batterySaverAuto);

  bindEvents();
  bindAuthEvents();
  updateHudStats();
  loadLocalRoadsNetwork(false);

  // Show Home / Welcome Login Gate if not already logged in (exit X plays as Guest)
  if (!currentSession && !isGuestDismissed()) {
    openAuthGate('login');
  } else if (currentSession) {
    // Cryptographically verify session token hash (upgrades legacy sessions without logging out)
    verifyActiveSession().then((verified) => {
      if (!verified && currentSession) {
        currentSession = null;
        state = createDefaultState();
        ensureDailyChallenge(state, ROADS);
        applyStateToUI();
        openAuthGate('login');
      }
    });
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

bootstrap();

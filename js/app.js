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
  classifyArea,
  FALLBACK_ROADS,
  LOCAL_LANDMARKS,
  ACHIEVEMENTS,
  ROAD_CATEGORIES,
  RANKS,
  MAX_LEVEL,
  getLevelInfo
} from './data/ni-roads.js';
import {
  ITEM_CATALOG,
  LANDMARK_INTERACT_RADIUS_KM,
  DAILY_BONUS_TRACK,
  findItem,
  getRadarMultiplier,
  getXpMultiplier,
  getLandmarkInteractRadiusKm,
  getGpsToleranceMultiplier,
  getLevelUpRewards,
  formatRemainingMs,
  getLandmarkCooldownRemaining,
  rollLandmarkItemDrop
} from './items.js';
import {
  HATS,
  SHIRTS,
  SHOES,
  SKIN_TONES,
  HAIR_COLORS,
  DEFAULT_CHARACTER,
  buildUnlockContext,
  getUnlockedGearIds,
  sanitizeCharacter,
  findGearItem,
  renderExplorerSvg
} from './data/wardrobe.js';
import {
  TRAVEL_PETS,
  findPet,
  buildPetContext,
  getUnlockedPetIds,
  renderPetSvg,
  renderPetFoodBowlSvg
} from './data/pets.js';
import {
  NI_COUNTIES,
  detectNICounty,
  findCountyById
} from './data/counties.js';
import {
  loadCachedRoads,
  isCacheFresh,
  clearCachedRoads,
  fetchAllLocalRoads,
  buildRoadSamples,
  loadAllCachedCountyRoads,
  clearAllCachedCountyRoads,
  fetchRoadsForCounty,
  fetchAllNorthernIrelandRoads
} from './overpass.js';
import { soundEngine } from './audio.js';
import { FogOfWar } from './fog.js';
import { Buildings3DLayer } from './buildings3d.js';
import {
  downloadOfflinePack,
  downloadFullGameOffline,
  getOfflineCacheStats,
  clearOfflineTiles,
  isInsideOfflineRange,
  distanceFromOfflinePackMiles,
  OFFLINE_RADIUS_MILES
} from './offline.js';
import { WeatherEngine } from './weather.js';
import { SensorManager, SpeedSafetyMonitor, bearingBetween, distanceKm, shortestAngleDelta } from './sensors.js';
import {
  createDefaultState,
  loadState,
  saveState as _saveGuestState,
  clearGuestState,
  exportStateJson,
  importStateJson,
  updateStreak,
  ensureDailyChallenge,
  getTodayKey,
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
  deleteAccount,
  saveAccountState,
  loadAccountState,
  getLeaderboardEntries,
  mergeStates,
  signUp,
  login,
  resetPasswordWithRecoveryCode,
  changePassword,
  regenerateRecoveryCode,
  evaluatePasswordStrength,
  escapeHtml
} from './auth.js';
import {
  initSupabase,
  isSupabaseEnabled,
  getPendingRecoveryToken,
  clearPendingRecoveryToken,
  getPendingRecoveryError,
  clearPendingRecoveryError,
  processUrlRecovery,
  sbRestoreSession,
  sbSignUp,
  sbLogin,
  sbSendPasswordResetEmail,
  sbUpdatePassword,
  sbLogout,
  sbSaveProfile,
  sbLoadProfile,
  sbDeleteProfile,
  sbFetchLeaderboard
} from './supabase.js';

// ── Map Themes (Free, no API key, no watermark) ──────────────────────────────
const MAP_THEMES = [
  {
    id: 'atlas',
    label: 'Explorer Day',
    desc: 'Vibrant sunlit parks, teal water & crisp 3D streets',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    subdomains: '',
    attr: 'Tiles &copy; Esri &amp; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'
  },
  {
    id: 'dark',
    label: 'Starlight Night',
    desc: 'Deep indigo streets with glowing highlights',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    subdomains: '',
    attr: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
  },
  {
    id: 'trails',
    label: 'Emerald Trails',
    desc: 'Lush footpaths, greenways & bike lanes (CyclOSM)',
    url: 'https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png',
    subdomains: 'abc',
    attr: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> &amp; <a href="https://www.cyclosm.org" target="_blank" rel="noopener noreferrer">CyclOSM</a>'
  },
  {
    id: 'topo',
    label: 'Highland Topo',
    desc: 'Rich elevation contours for Slemish & Glens',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    subdomains: 'abc',
    attr: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> &amp; <a href="https://opentopomap.org" target="_blank" rel="noopener noreferrer">OpenTopoMap</a>'
  }
];

const DISTANCE_MILESTONES = [
  { km: 1, text: '≈ 1 lap around a local park' },
  { km: 3.2, text: '≈ Derry City Walls & Peace Bridge loop' },
  { km: 6.4, text: '≈ Giant’s Causeway coastal cliff walk' },
  { km: 12, text: '≈ Cuilcagh Stairway to Heaven & back' },
  { km: 21.1, text: '≈ Half marathon — Belfast to Bangor!' },
  { km: 42.2, text: '≈ Full marathon across the Mourne Foothills!' },
  { km: 65, text: '≈ Causeway Coast touring route!' },
  { km: 120, text: '≈ Full Lough Neagh shoreline loop!' },
  { km: 250, text: '≈ Belfast → Derry → Enniskillen tour!' }
];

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

let cloudSyncTimer = null;

function getTermsAcceptedAtIso() {
  try {
    return localStorage.getItem('ni_roads_terms_accepted_at_v1') || null;
  } catch (_) {
    return null;
  }
}

function scheduleCloudProfileSync(immediate = false) {
  if (!currentSession || currentSession.provider !== 'supabase' || !isSupabaseEnabled()) return;
  if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
  if (immediate) {
    cloudSyncTimer = null;
    sbSaveProfile(currentSession, state, getTermsAcceptedAtIso()).catch(() => {});
    return;
  }
  cloudSyncTimer = setTimeout(() => {
    cloudSyncTimer = null;
    if (currentSession?.provider === 'supabase' && isSupabaseEnabled()) {
      sbSaveProfile(currentSession, state, getTermsAcceptedAtIso()).catch(() => {});
    }
  }, 2200);
}

function saveState(s) {
  if (currentSession) {
    saveAccountState(currentSession.userId, s);
    scheduleCloudProfileSync(false);
  } else {
    _saveGuestState(s);
  }
}

function markSettingsModified() {
  state.settingsModifiedAt = Date.now();
}

function ensureTodayCounters() {
  const today = getTodayKey();
  if (state.todayDate !== today) {
    state.todayDate = today;
    state.todayDistanceKm = 0;
    state.todayRoadsCount = 0;
  }
}

let ROADS = [...FALLBACK_ROADS];
let roadSamples = new Map(); // roadId -> [[lat, lng], ...] (lazy-populated on demand)
let roadGrid = new Map();    // "latCell,lngCell" -> Road[] spatial index
let roadById = new Map();    // roadId -> Road O(1) lookup
let countyRoadCounts = new Map(); // countyName -> count
let renderRoadsTimer = null;
const ROAD_GRID_CELL = 0.02; // ~2.2 km lat x ~1.3 km lng
let roadSourceLabel = 'Starter roads';
let currentCounty = detectNICounty(AREA_CENTER[0], AREA_CENTER[1]);
const loadedCountyIds = new Set();
const fetchingCountyIds = new Set();

ensureDailyChallenge(state, ROADS);
ensureTodayCounters();
saveState(state);

let map;
let tileLayer = null;
let fog;
let buildings3d;
let weather;
let sensors;
let roadLayers = new Map();
let roadHaloLayers = new Map();
let roadHighlightLayers = new Map();
let roadProgressLayers = new Map();
let landmarkMarkers = new Map();
let landmarkScreenEls = new Map(); // landmarkId -> { lm, el } upright screen-space pins
let targetRoadId = null;
let targetLineLayer = null;
let targetBeaconMarker = null;
let playerMarker = null;
let explorerRingCircle = null;
let explorerRingRenderer = null;
let accuracyCircle = null;
let lastMarkerSig = '';
let lastScreenAvatarSig = '';
let lastScreenPetSig = '';
let profileModalView = 'overview'; // 'overview' | 'pets'
let cameraYawDeg = 0;
let manualOrbitUntilMs = 0;
let isOrbitDragging = false;
let lastRoadZoomBucket = null;
let currentHeading = 0;
let displayHeadingDeg = 0;
let lastCompassAnchor = null;
let lastWeatherPos = null;
let lastWeatherFetchMs = 0;
let isPlayerMoving = false;
let movingIdleTimer = null;
let activeDrawerTab = 'stats';
let activeShopSection = 'consumables'; // 'consumables' | 'clothing'
let activeStyleSlot = 'hat'; // 'hat' | 'shirt' | 'shoes' | 'look'
let activeAwardsView = 'trophies'; // 'trophies' | 'sites'
let awardsFilter = 'all'; // 'all' | 'unlocked' | 'todo'
let boardSort = 'xp'; // 'distance' | 'roads' | 'xp'
const BOARD_CACHE_KEY = 'ni_roads_global_board_v1';
let cloudBoardRows = null; // [{username, xp, roads_walked}] from Supabase (or cached copy)
let cloudBoardFetchedAt = 0;
let cloudBoardLoading = false;

function loadCachedBoard() {
  try {
    const raw = JSON.parse(localStorage.getItem(BOARD_CACHE_KEY) || 'null');
    if (raw && Array.isArray(raw.rows)) return raw.rows;
  } catch (_) {}
  return null;
}

function refreshGlobalBoard(body) {
  if (!isSupabaseEnabled() || cloudBoardLoading) return;
  if (cloudBoardRows && Date.now() - cloudBoardFetchedAt < 30000) return;
  cloudBoardLoading = true;
  sbFetchLeaderboard(50)
    .then((rows) => {
      if (!rows) return;
      cloudBoardRows = rows;
      cloudBoardFetchedAt = Date.now();
      try {
        localStorage.setItem(BOARD_CACHE_KEY, JSON.stringify({ at: cloudBoardFetchedAt, rows }));
      } catch (_) {}
      if (activeDrawerTab === 'board' && body?.isConnected) renderBoardTab(body);
    })
    .catch(() => {})
    .finally(() => {
      cloudBoardLoading = false;
    });
}
let roadsFilter = 'all';
let roadsAreaFilter = 'all';
let roadsSearch = '';
let hasNewBadge = false;
let batterySaverActive = false;
let saverClockInterval = null;
let buffTimerInterval = null;
let followPlayer = state.settings.followPlayer !== false;
let sessionRoadsCompleted = 0;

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

function getEffectiveRevealRadius() {
  const base = Number(state?.settings?.revealRadiusMeters) || 15;
  return Math.round(base * getRadarMultiplier(state));
}

function getRoadRatio(road) {
  if (!road) return 0;
  if (state.completedRoads.includes(road.id)) return 1;
  const samples = getRoadSamples(road);
  const visited = state.roadProgress[road.id] || [];
  if (!samples.length) return 0;
  return Math.min(0.99, visited.length / samples.length);
}

function openLevelUpModal(levelInfo, rewards = []) {
  const modal = $('levelup-modal');
  const body = $('levelup-modal-body');
  if (!modal || !body) return;
  const rewardHtml = rewards.length
    ? `
      <div class="levelup-rewards-box">
        <div class="levelup-rewards-title">🎁 Level-Up Rewards Added to Bag</div>
        <div class="levelup-rewards-row">
          ${rewards.map((r) => {
            const meta = findItem(r.id);
            if (!meta) return '';
            return `<span class="levelup-reward-chip">${meta.icon} +${r.qty} ${escapeHtml(meta.name)}</span>`;
          }).join('')}
        </div>
      </div>`
    : '';

  body.innerHTML = `
    <div class="levelup-kicker">⭐ LEVEL UP! ⭐</div>
    <div class="levelup-badge-circle">
      <span class="levelup-badge-lv">Level</span>
      <span class="levelup-badge-num">${levelInfo.level}</span>
    </div>
    <div class="levelup-rank-title">${escapeHtml(levelInfo.rank.name)}</div>
    <p class="levelup-sub">${levelInfo.isMax ? 'Max Level 30 Achieved — Legend of Northern Ireland!' : `${levelInfo.xpNeededForNext.toLocaleString()} XP to reach Level ${levelInfo.level + 1}`}</p>
    ${rewardHtml}
    <button id="levelup-continue-btn" class="node-primary-btn" type="button">Awesome! Keep Exploring</button>
  `;
  body.querySelector('#levelup-continue-btn')?.addEventListener('click', closeLevelUpModal);
  modal.classList.remove('hidden');
}

function closeLevelUpModal() {
  $('levelup-modal')?.classList.add('hidden');
}

function getDailyBonusStatus() {
  const today = getTodayKey();
  const claimedToday = state.dailyBonusLastDate === today;
  const nextDay = claimedToday
    ? Math.max(1, Number(state.dailyBonusDay) || 1)
    : ((Number(state.dailyBonusDay) || 0) % 7) + 1;
  const reward = DAILY_BONUS_TRACK[nextDay - 1] || DAILY_BONUS_TRACK[0];
  return { claimedToday, nextDay, reward };
}

function claimDailyBonus() {
  const status = getDailyBonusStatus();
  if (status.claimedToday) return;
  const today = getTodayKey();
  state.dailyBonusLastDate = today;
  state.dailyBonusDay = status.nextDay;
  if (!state.items) state.items = {};
  state.items[status.reward.itemId] = Math.min(999, (Number(state.items[status.reward.itemId]) || 0) + status.reward.qty);
  const gainedXp = awardXp(status.reward.xp, `Day ${status.nextDay} Bonus`);
  saveState(state);
  updateHudStats();
  soundEngine.playAchievement();
  vibrate([35, 30, 70]);
  const meta = findItem(status.reward.itemId);
  showToast({
    type: 'achievement',
    icon: '🎁',
    kicker: `Day ${status.nextDay} Comeback Bonus!`,
    title: `+${gainedXp} XP${meta ? ` & +${status.reward.qty} ${meta.name}` : ''}`,
    meta: 'Come back tomorrow for an even bigger reward!'
  });
}

function ensureDailyQuestsFresh() {
  const today = getTodayKey();
  if (state.dailyQuestsDate !== today) {
    state.dailyQuestsDate = today;
    state.dailyQuestsClaimed = [];
    state.todayLandmarksVisited = 0;
  }
  if (!Array.isArray(state.dailyQuestsClaimed)) state.dailyQuestsClaimed = [];
}

function getDailyQuests() {
  ensureTodayCounters();
  ensureDailyQuestsFresh();
  const claimed = new Set(state.dailyQuestsClaimed || []);
  return [
    {
      id: 'q_walk',
      title: 'Daily Stride',
      desc: 'Walk 0.5 km today',
      current: Number((state.todayDistanceKm || 0).toFixed(2)),
      target: 0.5,
      unit: 'km',
      xp: 120,
      itemId: 'stride_boost',
      qty: 1,
      done: (state.todayDistanceKm || 0) >= 0.5,
      claimed: claimed.has('q_walk')
    },
    {
      id: 'q_road',
      title: 'Street Finisher',
      desc: 'Complete 1 road today',
      current: Number(state.todayRoadsCount || 0),
      target: 1,
      unit: 'road',
      xp: 160,
      itemId: 'road_stamp',
      qty: 1,
      done: (state.todayRoadsCount || 0) >= 1,
      claimed: claimed.has('q_road')
    },
    {
      id: 'q_site',
      title: 'Local Scout',
      desc: 'Collect from 1 landmark or shop',
      current: Number(state.todayLandmarksVisited || 0),
      target: 1,
      unit: 'site',
      xp: 130,
      itemId: 'fog_flare',
      qty: 1,
      done: (state.todayLandmarksVisited || 0) >= 1,
      claimed: claimed.has('q_site')
    }
  ];
}

function claimDailyQuest(questId) {
  const q = getDailyQuests().find((x) => x.id === questId);
  if (!q || !q.done || q.claimed) return;
  if (!Array.isArray(state.dailyQuestsClaimed)) state.dailyQuestsClaimed = [];
  state.dailyQuestsClaimed.push(q.id);
  if (!state.items) state.items = {};
  state.items[q.itemId] = Math.min(999, (Number(state.items[q.itemId]) || 0) + q.qty);
  const gainedXp = awardXp(q.xp, q.title);
  saveState(state);
  updateHudStats();
  soundEngine.playAchievement();
  vibrate([30, 30, 60]);
  const meta = findItem(q.itemId);
  showToast({
    type: 'achievement',
    icon: '✅',
    kicker: `Daily Quest Complete!`,
    title: `${q.title} · +${gainedXp} XP`,
    meta: meta ? `Reward: +${q.qty} ${meta.name}` : ''
  });
}

function awardXp(baseXp, sourceLabel = '') {
  const safeBase = Math.max(0, Math.round(Number(baseXp) || 0));
  if (safeBase <= 0) return 0;
  const mult = getXpMultiplier(state);
  const gained = safeBase * mult;
  const prevLevel = getLevelInfo(state.xp).level;
  state.xp = (Number(state.xp) || 0) + gained;
  const nextInfo = getLevelInfo(state.xp);
  if (nextInfo.level > prevLevel) {
    // Grant real consumable item rewards for every level gained!
    const allRewards = [];
    if (!state.items) state.items = {};
    for (let lv = prevLevel + 1; lv <= nextInfo.level; lv++) {
      for (const r of getLevelUpRewards(lv)) {
        state.items[r.id] = Math.min(999, (Number(state.items[r.id]) || 0) + r.qty);
        const existing = allRewards.find((x) => x.id === r.id);
        if (existing) existing.qty += r.qty;
        else allRewards.push({ ...r });
      }
    }
    setTimeout(() => {
      soundEngine.playAchievement();
      vibrate([55, 40, 100]);
      openLevelUpModal(nextInfo, allRewards);
      updateHudBuffs();
    }, 420);
  }
  return gained;
}

function getTotalBagCount() {
  const items = state.items || {};
  return ITEM_CATALOG.reduce((sum, it) => sum + (Number(items[it.id]) || 0), 0);
}

function updateHudBuffs() {
  const wrap = $('hud-buffs');
  const now = Date.now();
  const radarLeft = Math.max(0, (Number(state.activeBuffs?.radarPulseUntil) || 0) - now);
  const xpLeft = Math.max(0, (Number(state.activeBuffs?.xpFlaskUntil) || 0) - now);
  const magnetLeft = Math.max(0, (Number(state.activeBuffs?.magnetUntil) || 0) - now);
  const strideLeft = Math.max(0, (Number(state.activeBuffs?.strideBoostUntil) || 0) - now);

  if (wrap) {
    const chips = [];
    if (radarLeft > 0) chips.push(`<span class="buff-chip">📡 2.5× · ${formatRemainingMs(radarLeft)}</span>`);
    if (xpLeft > 0) chips.push(`<span class="buff-chip xp">🧪 2× XP · ${formatRemainingMs(xpLeft)}</span>`);
    if (magnetLeft > 0) chips.push(`<span class="buff-chip">🧲 450m · ${formatRemainingMs(magnetLeft)}</span>`);
    if (strideLeft > 0) chips.push(`<span class="buff-chip">⚡ 2× Stride · ${formatRemainingMs(strideLeft)}</span>`);
    wrap.innerHTML = chips.join('');
  }

  const rig = $('player-screen-rig');
  if (rig) {
    const mult = radarLeft > 0 ? 2.5 : 1;
    rig.style.setProperty('--radar-mult', String(mult));
    rig.classList.toggle('radar-boosted', radarLeft > 0);
  }
  if (fog) {
    fog.setDefaultRadius(getEffectiveRevealRadius());
  }
  syncExplorerRing();

  const badge = $('items-fab-badge');
  if (badge) {
    const count = getTotalBagCount();
    badge.textContent = String(count);
    badge.classList.toggle('hidden', count <= 0);
  }

  // Stop the 1-second timer immediately once no buffs remain (zero idle battery drain)
  if (radarLeft <= 0 && xpLeft <= 0 && magnetLeft <= 0 && strideLeft <= 0 && buffTimerInterval) {
    clearInterval(buffTimerInterval);
    buffTimerInterval = null;
    if (fog) fog.setDefaultRadius(state.settings.revealRadiusMeters);
    syncFogData();
    syncExplorerRing();
    syncScreenPlayerRig();
  }
}

function startBuffTimerIfNeeded() {
  const now = Date.now();
  const hasActive =
    (Number(state.activeBuffs?.radarPulseUntil) || 0) > now ||
    (Number(state.activeBuffs?.xpFlaskUntil) || 0) > now ||
    (Number(state.activeBuffs?.magnetUntil) || 0) > now ||
    (Number(state.activeBuffs?.strideBoostUntil) || 0) > now;
  updateHudBuffs();
  if (hasActive && !buffTimerInterval) {
    buffTimerInterval = setInterval(() => {
      updateHudBuffs();
      const modal = $('items-modal');
      if (modal && !modal.classList.contains('hidden')) {
        renderItemsModal();
      }
    }, 1000);
  }
}

function syncFogBeacons() {
  if (!fog) return;
  const me = getPlayerPos();
  const now = Date.now();
  const reachKm = getLandmarkInteractRadiusKm(state, now);
  const list = LOCAL_LANDMARKS.map((lm) => {
    const discovered = state.discoveredLandmarks.includes(lm.id);
    const cd = getLandmarkCooldownRemaining(state, lm.id, now);
    const dist = distanceKm(me, [lm.lat, lm.lng]);
    return {
      lat: lm.lat,
      lng: lm.lng,
      discovered,
      kind: lm.kind || 'landmark',
      ready: cd === 0 && dist <= reachKm
    };
  });
  fog.setBeacons(list);
}

function claimLandmarkDrop(lm) {
  const me = getPlayerPos();
  const distKm = distanceKm(me, [lm.lat, lm.lng]);
  const reachKm = getLandmarkInteractRadiusKm(state);
  if (distKm > reachKm) {
    showToast({
      type: 'landmark',
      icon: '📍',
      kicker: 'Too Far Away',
      title: `Walk within ${Math.round(reachKm * 1000)} m`,
      meta: `${formatDist(distKm)} away from ${lm.name}`
    });
    return;
  }
  const cd = getLandmarkCooldownRemaining(state, lm.id);
  if (cd > 0) {
    showToast({
      type: 'landmark',
      icon: '⏳',
      kicker: 'Supply Drop Recharging',
      title: lm.name,
      meta: `Available again in ${Math.ceil(cd / 3600000)}h`
    });
    return;
  }

  ensureTodayCounters();
  ensureDailyQuestsFresh();
  const firstDiscovery = !state.discoveredLandmarks.includes(lm.id);
  if (firstDiscovery) {
    state.discoveredLandmarks.push(lm.id);
  }
  if (!state.landmarkClaims) state.landmarkClaims = {};
  state.landmarkClaims[lm.id] = Date.now();
  state.todayLandmarksVisited = (Number(state.todayLandmarksVisited) || 0) + 1;

  const xpGained = awardXp(firstDiscovery ? lm.xp : 25, lm.name);
  const droppedId = rollLandmarkItemDrop({ firstDiscovery });
  if (droppedId) {
    if (!state.items) state.items = {};
    state.items[droppedId] = Math.min(999, (Number(state.items[droppedId]) || 0) + 1);
  }
  const droppedMeta = droppedId ? findItem(droppedId) : null;

  soundEngine.playLandmarkDiscovered();
  vibrate([35, 35, 50]);
  hasNewBadge = true;
  if (droppedMeta) {
    showToast({
      type: 'achievement',
      icon: droppedMeta.icon,
      kicker: `Supply Drop · +${xpGained} XP`,
      title: `+1 ${droppedMeta.name}!`,
      meta: `${lm.name} · Come back in 24h`
    });
  } else {
    showToast({
      type: 'landmark',
      icon: lm.kind === 'shop' ? '🛍' : '★',
      kicker: `${firstDiscovery ? 'Discovered!' : 'Visited'} · +${xpGained} XP`,
      title: lm.name,
      meta: 'No item drop this spin — try another shop or beacon!'
    });
  }

  addRevealPoint(lm.lat, lm.lng, Math.max(getEffectiveRevealRadius(), 85));
  renderLandmarks();
  syncFogBeacons();
  checkAchievements();
  checkGearUnlocks();
  updateHudStats();
  saveState(state);
}

function useRoadStampOnRoad(road) {
  if (!road || state.completedRoads.includes(road.id)) return false;
  const stamps = Number(state.items?.road_stamp) || 0;
  if (stamps <= 0) {
    showToast({ type: 'landmark', icon: '💮', kicker: 'No Road Stamps', title: 'Visit local shops & landmarks', meta: 'Drops sparingly from Supply Drops' });
    return false;
  }
  const ratio = getRoadRatio(road);
  if (ratio < 0.75) {
    showToast({
      type: 'landmark',
      icon: '💮',
      kicker: 'Need 75% Walked',
      title: `${road.name} is at ${Math.round(ratio * 100)}%`,
      meta: 'Walk a little more to unlock Gap Closer'
    });
    return false;
  }
  state.items.road_stamp = Math.max(0, stamps - 1);
  completeRoad(road, road.coords[road.coords.length - 1]);
  saveState(state);
  updateHudStats();
  renderItemsModal();
  return true;
}

function rerollDailyChallengeCloser() {
  const tokens = Number(state.items?.compass_token) || 0;
  if (tokens <= 0) {
    showToast({ type: 'landmark', icon: '🧭', kicker: 'Need Compass Token', title: 'No Compass Tokens left', meta: 'Collect sparingly from local shop beacons' });
    return;
  }
  const me = getPlayerPos();
  const candidates = ROADS
    .filter((r) => !state.completedRoads.includes(r.id) && r.id !== state.dailyChallengeRoadId)
    .map((r) => {
      const mid = r.coords[Math.floor(r.coords.length / 2)] || r.coords[0];
      return { road: r, d: distanceKm(me, mid) };
    })
    .sort((a, b) => a.d - b.d)
    .slice(0, 6);
  if (!candidates.length) {
    showToast({ type: 'landmark', icon: '🧭', kicker: 'All Clear', title: 'No other unexplored roads left!' });
    return;
  }
  const pick = candidates[Math.floor(Math.random() * candidates.length)].road;
  state.items.compass_token = Math.max(0, tokens - 1);
  state.dailyChallengeRoadId = pick.id;
  state.dailyChallengeDone = false;
  saveState(state);
  updateHudStats();
  refreshDrawerIfOpen();
  showToast({
    type: 'achievement',
    icon: '🧭',
    kicker: 'Challenge Rerolled!',
    title: pick.name,
    meta: `${pick.area} · +100 Bonus XP waiting`
  });
}

function spinRouletteWithCompass() {
  const tokens = Number(state.items?.compass_token) || 0;
  if (tokens <= 0) {
    showToast({ type: 'landmark', icon: '🧭', kicker: 'Need Compass Token', title: 'No Compass Tokens left' });
    return;
  }
  const doneSet = new Set(state.completedRoads);
  const pool = ROADS.filter((r) => !doneSet.has(r.id));
  if (!pool.length) return;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  state.items.compass_token = Math.max(0, tokens - 1);
  state.rouletteBonusRoadId = pick.id;
  saveState(state);
  updateHudStats();
  closeItemsModal();
  closeDrawer();
  guideToRoad(pick, true);
  showToast({
    type: 'achievement',
    icon: '🧭',
    kicker: 'Bonus Roulette Spin! (+50% XP)',
    title: pick.name,
    meta: `${pick.area} · Complete for bonus XP!`
  });
}

function activateConsumable(itemId) {
  const count = Number(state.items?.[itemId]) || 0;
  if (count <= 0) return;
  if (!state.activeBuffs) state.activeBuffs = { radarPulseUntil: 0, xpFlaskUntil: 0 };
  const now = Date.now();

  if (itemId === 'radar_pulse') {
    const meta = findItem('radar_pulse');
    const baseUntil = Math.max(now, Number(state.activeBuffs.radarPulseUntil) || 0);
    state.activeBuffs.radarPulseUntil = baseUntil + meta.durationMs;
    state.items.radar_pulse = Math.max(0, count - 1);
    const me = getPlayerPos();
    addRevealPoint(me[0], me[1], getEffectiveRevealRadius());
    startBuffTimerIfNeeded();
    soundEngine.playAchievement();
    vibrate([30, 30, 40]);
    showToast({
      type: 'achievement',
      icon: '📡',
      kicker: 'Radar Pulse Active · 20m',
      title: '2.5× White Ring Expanded!',
      meta: 'Great for cul-de-sacs & side alleys'
    });
  } else if (itemId === 'xp_flask') {
    const meta = findItem('xp_flask');
    const baseUntil = Math.max(now, Number(state.activeBuffs.xpFlaskUntil) || 0);
    state.activeBuffs.xpFlaskUntil = baseUntil + meta.durationMs;
    state.items.xp_flask = Math.max(0, count - 1);
    startBuffTimerIfNeeded();
    soundEngine.playAchievement();
    vibrate([30, 40, 60]);
    showToast({
      type: 'achievement',
      icon: '🧪',
      kicker: '2× XP Flask Active · 30m',
      title: 'Double XP Enabled!',
      meta: 'Applies to roads, milestones & trophies'
    });
  } else if (itemId === 'landmark_magnet') {
    const meta = findItem('landmark_magnet');
    const baseUntil = Math.max(now, Number(state.activeBuffs.magnetUntil) || 0);
    state.activeBuffs.magnetUntil = baseUntil + meta.durationMs;
    state.items.landmark_magnet = Math.max(0, count - 1);
    startBuffTimerIfNeeded();
    renderLandmarks();
    soundEngine.playAchievement();
    vibrate([30, 30, 50]);
    showToast({
      type: 'achievement',
      icon: '🧲',
      kicker: 'Landmark Magnet · 20m',
      title: '450 m Supply Drop Reach!',
      meta: 'Tap landmarks & shops from further away'
    });
  } else if (itemId === 'stride_boost') {
    const meta = findItem('stride_boost');
    const baseUntil = Math.max(now, Number(state.activeBuffs.strideBoostUntil) || 0);
    state.activeBuffs.strideBoostUntil = baseUntil + meta.durationMs;
    state.items.stride_boost = Math.max(0, count - 1);
    startBuffTimerIfNeeded();
    soundEngine.playAchievement();
    vibrate([30, 30, 50]);
    showToast({
      type: 'achievement',
      icon: '⚡',
      kicker: 'Turbo Stride Boots · 25m',
      title: '2× Street Capture Width!',
      meta: 'Wide roads & opposite pavements count effortlessly'
    });
  } else if (itemId === 'fog_flare') {
    const meta = findItem('fog_flare');
    state.items.fog_flare = Math.max(0, count - 1);
    const me = getPlayerPos();
    addRevealPoint(me[0], me[1], meta.burstRadiusMeters || 110);
    triggerRoadCelebration(me[0], me[1]);
    soundEngine.playAchievement();
    vibrate([40, 30, 70]);
    // Find nearest undiscovered landmark/shop to hint to the player
    let nearest = null;
    let bestD = Infinity;
    for (const lm of LOCAL_LANDMARKS) {
      if (state.discoveredLandmarks.includes(lm.id)) continue;
      const d = distanceKm(me, [lm.lat, lm.lng]);
      if (d < bestD) { bestD = d; nearest = lm; }
    }
    showToast({
      type: 'achievement',
      icon: '🗺',
      kicker: 'Fog Flare Launched!',
      title: '110 m Permanent Colour Burst!',
      meta: nearest ? `Nearest hidden site: ${formatDist(bestD)} ${bearingToCardinal(bearingBetween(me, [nearest.lat, nearest.lng]))}` : 'Area permanently revealed!'
    });
  } else if (itemId === 'compass_token') {
    spinRouletteWithCompass();
    return;
  } else {
    return;
  }
  saveState(state);
  updateHudStats();
  renderItemsModal();
}

function openItemsModal() {
  const modal = $('items-modal');
  if (!modal) return;
  modal.classList.remove('hidden');
  renderItemsModal();
}

function closeItemsModal() {
  $('items-modal')?.classList.add('hidden');
}

function renderItemsModal() {
  const body = $('items-modal-body');
  if (!body) return;
  const items = state.items || {};
  const now = Date.now();
  const radarLeft = Math.max(0, (Number(state.activeBuffs?.radarPulseUntil) || 0) - now);
  const xpLeft = Math.max(0, (Number(state.activeBuffs?.xpFlaskUntil) || 0) - now);
  const magnetLeft = Math.max(0, (Number(state.activeBuffs?.magnetUntil) || 0) - now);
  const strideLeft = Math.max(0, (Number(state.activeBuffs?.strideBoostUntil) || 0) - now);

  const stampCandidates = ROADS
    .filter((r) => !state.completedRoads.includes(r.id))
    .map((r) => ({ road: r, pct: Math.round(getRoadRatio(r) * 100) }))
    .filter((x) => x.pct >= 75)
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 6);

  const rowsHtml = ITEM_CATALOG.map((it) => {
    const count = Number(items[it.id]) || 0;
    const isBuffActive =
      (it.id === 'radar_pulse' && radarLeft > 0) ||
      (it.id === 'xp_flask' && xpLeft > 0) ||
      (it.id === 'landmark_magnet' && magnetLeft > 0) ||
      (it.id === 'stride_boost' && strideLeft > 0);
    const timerTxt = it.id === 'radar_pulse' && radarLeft > 0
      ? formatRemainingMs(radarLeft)
      : it.id === 'xp_flask' && xpLeft > 0
        ? formatRemainingMs(xpLeft)
        : it.id === 'landmark_magnet' && magnetLeft > 0
          ? formatRemainingMs(magnetLeft)
          : it.id === 'stride_boost' && strideLeft > 0
            ? formatRemainingMs(strideLeft)
            : '';

    let actionHtml = '';
    if (count <= 0 && it.id !== 'streak_freeze') {
      actionHtml = `<button class="item-use-btn" data-open-shop="1" type="button">Shop</button>`;
    } else if (it.id === 'radar_pulse' || it.id === 'xp_flask' || it.id === 'landmark_magnet' || it.id === 'stride_boost') {
      actionHtml = `<button class="item-use-btn" data-use-item="${it.id}" type="button">${isBuffActive ? '+Extend' : 'Activate'}</button>`;
    } else if (it.id === 'fog_flare') {
      actionHtml = `<button class="item-use-btn" data-use-item="fog_flare" type="button">Launch</button>`;
    } else if (it.id === 'streak_freeze') {
      actionHtml = count > 0
        ? `<button class="item-use-btn" disabled type="button">Auto-Armed</button>`
        : `<button class="item-use-btn" data-open-shop="1" type="button">Shop</button>`;
    } else if (it.id === 'road_stamp') {
      actionHtml = `<button class="item-use-btn" disabled type="button">${stampCandidates.length ? 'Pick Below' : 'Walk 75%+'}</button>`;
    } else if (it.id === 'compass_token') {
      actionHtml = `<button class="item-use-btn" data-use-item="compass_token" type="button">Bonus Spin</button>`;
    }

    return `
      <div class="item-row ${isBuffActive ? 'active-buff' : ''}">
        <div class="item-icon-box">
          <span>${it.icon}</span>
          <span class="item-count-pill">${count}</span>
        </div>
        <div class="item-info">
          <div class="item-title">
            <span>${escapeHtml(it.name)}</span>
            ${timerTxt ? `<span class="item-timer-tag">${timerTxt}</span>` : ''}
          </div>
          <div class="item-desc">${escapeHtml(it.shortDesc)}</div>
        </div>
        ${actionHtml}
      </div>`;
  }).join('');

  const stampHtml = stampCandidates.length
    ? `
      <div class="stamp-candidates">
        <div class="stamp-candidates-title">💮 Gap Closer — Roads Ready (75%+)</div>
        ${stampCandidates.map(({ road, pct }) => `
          <div class="stamp-candidate-row">
            <span><strong>${escapeHtml(road.name)}</strong> · ${pct}%</span>
            <button class="road-stamp-btn inline" data-stamp-road="${escapeHtml(road.id)}" ${(Number(items.road_stamp) || 0) <= 0 ? 'disabled' : ''} type="button">Stamp ✓</button>
          </div>`).join('')}
      </div>`
    : '';

  body.innerHTML = `
    ${rowsHtml}
    ${stampHtml}
    <div class="shop-teaser">
      🛍 <strong>Running low?</strong> Collect drops from nearby landmarks &amp; shops, earn items on every Level-Up, or restock anytime in the <strong>Explorer Shop</strong>!
    </div>`;

  body.querySelectorAll('[data-use-item]').forEach((btn) => {
    btn.onclick = () => activateConsumable(btn.dataset.useItem);
  });
  body.querySelectorAll('[data-open-shop]').forEach((btn) => {
    btn.onclick = () => {
      closeItemsModal();
      activeShopSection = 'consumables';
      openDrawer('shop');
    };
  });
  body.querySelectorAll('[data-stamp-road]').forEach((btn) => {
    btn.onclick = () => {
      const road = ROADS.find((r) => r.id === btn.dataset.stampRoad);
      if (road) useRoadStampOnRoad(road);
    };
  });
}

function getRoadSegments(road) {
  if (road.segments && road.segments.length) return road.segments;
  return [road.coords];
}

function getRoadSamples(road) {
  if (!road) return [];
  let samples = roadSamples.get(road.id);
  if (!samples) {
    samples = buildRoadSamples(road, 18);
    roadSamples.set(road.id, samples);
  }
  return samples;
}

function rebuildSampleCache() {
  roadSamples.clear();
  roadGrid.clear();
  roadById.clear();
  countyRoadCounts.clear();

  for (const road of ROADS) {
    roadById.set(road.id, road);
    const cname = road.county || 'County Antrim';
    countyRoadCounts.set(cname, (countyRoadCounts.get(cname) || 0) + 1);

    const bbox = road.bbox;
    if (!bbox) continue;
    const minCy = Math.floor(bbox[0] / ROAD_GRID_CELL);
    const maxCy = Math.floor(bbox[1] / ROAD_GRID_CELL);
    const minCx = Math.floor(bbox[2] / ROAD_GRID_CELL);
    const maxCx = Math.floor(bbox[3] / ROAD_GRID_CELL);
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const key = `${cy},${cx}`;
        let bucket = roadGrid.get(key);
        if (!bucket) {
          bucket = [];
          roadGrid.set(key, bucket);
        }
        bucket.push(road);
      }
    }
  }
}

function queryRoadsInBounds(south, north, west, east) {
  if (!roadGrid.size) return ROADS;
  const minCy = Math.floor(south / ROAD_GRID_CELL);
  const maxCy = Math.floor(north / ROAD_GRID_CELL);
  const minCx = Math.floor(west / ROAD_GRID_CELL);
  const maxCx = Math.floor(east / ROAD_GRID_CELL);
  const seen = new Set();
  const out = [];
  for (let cy = minCy; cy <= maxCy; cy++) {
    for (let cx = minCx; cx <= maxCx; cx++) {
      const bucket = roadGrid.get(`${cy},${cx}`);
      if (!bucket) continue;
      for (let i = 0; i < bucket.length; i++) {
        const road = bucket[i];
        if (seen.has(road.id)) continue;
        const b = road.bbox;
        if (b && (b[1] < south || b[0] > north || b[3] < west || b[2] > east)) continue;
        seen.add(road.id);
        out.push(road);
      }
    }
  }
  return out;
}

function scheduleRenderRoads(delayMs = 80) {
  if (renderRoadsTimer) clearTimeout(renderRoadsTimer);
  renderRoadsTimer = setTimeout(() => {
    renderRoadsTimer = null;
    renderRoads();
    syncFogData();
  }, delayMs);
}

function getCompletionThreshold() {
  return typeof state.settings.completionThreshold === 'number'
    ? state.settings.completionThreshold
    : 0.9;
}

function getGpsToleranceKm() {
  const m = typeof state.settings.gpsToleranceMeters === 'number'
    ? state.settings.gpsToleranceMeters
    : 14;
  return (m * getGpsToleranceMultiplier(state)) / 1000;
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

// ── Auto 3D Perspective (Pokémon GO street angle, flattens to 2D zoomed out) ──
const TILT_START_ZOOM = 13.0; // ≤ 13.0 is completely flat 2D
const TILT_FULL_ZOOM = 17.0;  // ≥ 17.0 reaches full over-the-shoulder street angle
const TILT_MAX_DEG = 52;
const TILT_MAX_SCALE = 1.62;

function isStreetOrbitMode() {
  return Boolean(map && state.settings.map3dEnabled !== false && followPlayer && map.getZoom() >= 14.2);
}

function setCameraYaw(deg, instant = false) {
  if (!Number.isFinite(deg)) return;
  cameraYawDeg = deg;
  if (!instant) {
    const stage = $('map-stage');
    if (stage) stage.classList.remove('yaw-anim-off');
  }
  document.documentElement.style.setProperty('--map-yaw', `${cameraYawDeg.toFixed(2)}deg`);
  if (buildings3d) {
    buildings3d.setAtmosphere({ yawDeg: cameraYawDeg });
  }
  // Keep compass dial reading accurately reflect the camera look heading
  const normalizedHeading = (((-cameraYawDeg) % 360) + 360) % 360;
  const needle = $('compass-needle');
  const degEl = $('compass-deg');
  if (needle) needle.style.transform = `rotate(${cameraYawDeg.toFixed(1)}deg)`;
  if (degEl) degEl.textContent = `${String(Math.round(normalizedHeading) % 360).padStart(3, '0')}°`;
  syncScreenLandmarks();
}

let petBehaviorState = 'idle'; // 'idle' | 'sit' | 'eat' | 'scratch' | 'zoomies' | 'walk'
let petBehaviorTimer = null;

function applyPetBehaviorClasses() {
  const petSlot = $('screen-pet-companion');
  if (!petSlot) return;
  petSlot.classList.remove('pet-state-idle', 'pet-state-sit', 'pet-state-eat', 'pet-state-scratch', 'pet-state-zoomies', 'walking');
  if (petBehaviorState === 'zoomies') {
    petSlot.classList.add('pet-state-zoomies');
  } else if (isPlayerMoving) {
    petSlot.classList.add('walking');
  } else {
    petSlot.classList.add(`pet-state-${petBehaviorState || 'idle'}`);
  }
}

function setPetBehavior(nextState) {
  petBehaviorState = nextState;
  applyPetBehaviorClasses();
}

function scheduleNextPetBehavior() {
  clearTimeout(petBehaviorTimer);
  petBehaviorTimer = null;
  if (!state.equippedPet || document.hidden) return;

  if (isPlayerMoving) {
    // While walking, periodically do a playful zoomies loop around the character every 16–24s!
    const delayMs = 16000 + Math.random() * 8000;
    petBehaviorTimer = setTimeout(() => {
      if (!state.equippedPet || document.hidden) return;
      setPetBehavior('zoomies');
      petBehaviorTimer = setTimeout(() => {
        setPetBehavior(isPlayerMoving ? 'walk' : 'idle');
        scheduleNextPetBehavior();
      }, 3450);
    }, delayMs);
    return;
  }

  // When standing still, randomly cycle between sitting, eating from food bowl, scratching, zoomies, and idle!
  const delayMs = 5200 + Math.random() * 3400;
  petBehaviorTimer = setTimeout(() => {
    if (!state.equippedPet || document.hidden) return;
    if (isPlayerMoving) {
      setPetBehavior('walk');
      scheduleNextPetBehavior();
      return;
    }
    const pool = ['sit', 'eat', 'scratch', 'zoomies', 'idle'].filter((x) => x !== petBehaviorState);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setPetBehavior(pick);
    if (pick === 'zoomies') {
      petBehaviorTimer = setTimeout(() => {
        setPetBehavior(isPlayerMoving ? 'walk' : 'idle');
        scheduleNextPetBehavior();
      }, 3450);
    } else {
      scheduleNextPetBehavior();
    }
  }, delayMs);
}

function syncScreenPlayerRig() {
  const rig = $('player-screen-rig');
  const avatarSlot = $('screen-player-avatar');
  const stage = $('map-stage');
  const active = isStreetOrbitMode();
  const zoom = map ? map.getZoom() : 17.6;

  // Full hero size at max close zoom (17.6+); smoothly shrinks down when zooming out!
  const rigScale = Math.max(0.32, Math.min(1.0, Math.pow(2, (zoom - 17.6) * 0.45)));
  const radarMult = getRadarMultiplier(state);
  const markerScale = Math.max(0.42, Math.min(1.0, Math.pow(2, (zoom - 15.0) * 0.22)));

  if (rig) {
    rig.classList.toggle('is-active', active);
    rig.classList.toggle('radar-boosted', radarMult > 1);
    rig.style.setProperty('--rig-scale', rigScale.toFixed(3));
    rig.style.setProperty('--radar-mult', String(radarMult));
  }
  document.documentElement.style.setProperty('--marker-scale', markerScale.toFixed(3));
  if (stage) stage.classList.toggle('orbit-mode', active);

  // In 3D street mode, horizontal finger drag orbits 360° around the player instead of panning away
  if (map && map.dragging) {
    if (active && map.dragging.enabled()) {
      map.dragging.disable();
    } else if (!active && !map.dragging.enabled()) {
      map.dragging.enable();
    }
  }

  // Hide flat Leaflet playerMarker while crisp screen-space avatar is active so there's no double avatar
  if (playerMarker) {
    playerMarker.setOpacity(active ? 0 : 1);
  }

  if (avatarSlot) {
    const ch = state.character || DEFAULT_CHARACTER;
    const sig = `${ch.hat}|${ch.shirt}|${ch.shoes}|${ch.skin}|${ch.hair}|${ch.gender || 'male'}`;
    if (sig !== lastScreenAvatarSig) {
      lastScreenAvatarSig = sig;
      avatarSlot.innerHTML = renderExplorerSvg(ch, { size: 120, showShadow: false, view: 'back' });
    }
    avatarSlot.classList.toggle('walking', isPlayerMoving);
  }

  const petSlot = $('screen-pet-companion');
  if (petSlot) {
    const pet = state.equippedPet ? findPet(state.equippedPet) : null;
    if (pet) {
      petSlot.classList.remove('hidden');
      if (pet.id !== lastScreenPetSig) {
        lastScreenPetSig = pet.id;
        petSlot.innerHTML = `
          <div class="pet-food-bowl">${renderPetFoodBowlSvg(30)}</div>
          ${renderPetSvg(pet.id, { size: 64, showShadow: true, view: 'back' })}
        `;
      }
      if (isPlayerMoving && petBehaviorState !== 'zoomies' && petBehaviorState !== 'walk') {
        petBehaviorState = 'walk';
        scheduleNextPetBehavior();
      } else if (!isPlayerMoving && petBehaviorState === 'walk') {
        petBehaviorState = 'idle';
        scheduleNextPetBehavior();
      } else if (!petBehaviorTimer) {
        scheduleNextPetBehavior();
      }
      applyPetBehaviorClasses();
    } else {
      petSlot.classList.add('hidden');
      lastScreenPetSig = '';
      clearTimeout(petBehaviorTimer);
      petBehaviorTimer = null;
    }
  }
}

function updateMapTilt(instant = false) {
  if (!map) return;
  const enabled = state.settings.map3dEnabled !== false;
  const zoom = map.getZoom();
  weather?.setZoomLevel(zoom);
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
  if (buildings3d) buildings3d.setAtmosphere({ tiltFactor: factor, yawDeg: cameraYawDeg });

  if (instant && stage) {
    // Force reflow before re-enabling transitions
    void stage.offsetWidth;
    stage.classList.remove('tilt-anim-off');
  }

  // Smoothly reset yaw to North when dropping back to flat 2D
  if (factor < 0.08 && Math.abs(cameraYawDeg) > 0.5) {
    setCameraYaw(0, false);
  }

  syncScreenPlayerRig();
  syncScreenLandmarks();
  if (!instant) setTimeout(syncScreenLandmarks, 260);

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

function getMapThemeMeta(themeId = state.settings.mapTheme) {
  return MAP_THEMES.find((t) => t.id === themeId) || MAP_THEMES[0];
}

function applyMapTheme(themeId) {
  const theme = getMapThemeMeta(themeId);
  if (tileLayer && map) {
    map.removeLayer(tileLayer);
    tileLayer = null;
  }
  if (map) {
    const opts = { maxNativeZoom: 19, maxZoom: 20 };
    if (theme.subdomains) opts.subdomains = theme.subdomains;
    tileLayer = L.tileLayer(theme.url, opts).addTo(map);
  }
  const stage = $('map-stage');
  if (stage) {
    for (const t of MAP_THEMES) stage.classList.remove(`map-theme-${t.id}`);
    stage.classList.add(`map-theme-${theme.id}`);
  }
  const attrEl = $('map-attribution');
  if (attrEl) attrEl.innerHTML = theme.attr;
  if (fog) fog.setTheme(theme.id);
  if (buildings3d) buildings3d.setAtmosphere({ theme: theme.id });
}

function bearingToCardinal(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

function formatDistanceEquivalent(km) {
  if (km < 0.2) return 'Step outside and lift your first bit of fog!';
  let best = DISTANCE_MILESTONES[0];
  for (const m of DISTANCE_MILESTONES) {
    if (km >= m.km) best = m;
  }
  if (km < 1) return `${Math.round(km * 100)}% of a lap around People’s Park`;
  return best.text;
}

function getPlayerPos() {
  if (playerMarker) {
    const ll = playerMarker.getLatLng();
    return [ll.lat, ll.lng];
  }
  if (state.lastPosition) return state.lastPosition;
  return [54.8642, -6.2775];
}

function clearTargetRoad() {
  targetRoadId = null;
  if (targetLineLayer && map) {
    map.removeLayer(targetLineLayer);
    targetLineLayer = null;
  }
  if (targetBeaconMarker && map) {
    map.removeLayer(targetBeaconMarker);
    targetBeaconMarker = null;
  }
}

function guideToRoad(road, announce = true) {
  if (!road || !map) return;
  clearTargetRoad();
  targetRoadId = road.id;
  const segments = getRoadSegments(road);

  targetLineLayer = L.polyline(segments, {
    color: '#f59e0b',
    weight: 6.5,
    opacity: 0.92,
    dashArray: '8 8',
    lineCap: 'round',
    lineJoin: 'round',
    pane: 'ni-roads-pane'
  }).addTo(map);

  const mid = road.coords[Math.floor(road.coords.length / 2)] || road.coords[0];
  targetBeaconMarker = L.marker(mid, {
    icon: L.divIcon({
      className: '',
      html: '<div class="target-road-beacon"></div>',
      iconSize: [18, 18],
      iconAnchor: [9, 9]
    }),
    pane: 'ni-player-pane'
  }).addTo(map);

  followPlayer = false;
  $('recenter-btn')?.classList.remove('active');
  syncScreenPlayerRig();
  map.fitBounds(L.latLngBounds(road.coords), { padding: [96, 96], maxZoom: 17 });

  if (announce) {
    const me = getPlayerPos();
    const dKm = distanceKm(me, mid);
    const dir = bearingToCardinal(bearingBetween(me, mid));
    showToast({
      type: 'landmark',
      icon: '📍',
      kicker: `Target Set · ${formatDist(dKm)} ${dir}`,
      title: road.name,
      meta: `${road.area} · Walk there with GPS on to claim it!`
    });
  }
}

// ── Init Map ─────────────────────────────────────────────────────────────────
function initMap() {
  map = L.map('map', {
    center: AREA_CENTER,
    zoom: 14,
    minZoom: 9,
    maxZoom: 20,
    zoomControl: false,
    doubleClickZoom: false,
    boxZoom: false,
    touchZoom: 'center',
    scrollWheelZoom: 'center',
    preferCanvas: true
  });

  // Custom panes so Leaflet's z-index stack works cleanly:
  // tiles (200) < overlay (400) < roads (430) < buildings (432) < fog (433) < player (455) < beacons (600) < popups (700)
  map.createPane('ni-roads-pane');
  map.createPane('ni-buildings-pane');
  map.createPane('ni-fog-pane');
  map.createPane('ni-player-pane');
  map.getPane('ni-roads-pane').classList.add('leaflet-ni-roads-pane');
  map.getPane('ni-buildings-pane').classList.add('leaflet-ni-buildings-pane');
  map.getPane('ni-fog-pane').classList.add('leaflet-ni-fog-pane');
  map.getPane('ni-player-pane').classList.add('leaflet-ni-player-pane');
  explorerRingRenderer = L.svg({ pane: 'ni-player-pane' });

  const buildingsCanvasEl = $('buildings-canvas');
  const fogCanvasEl = $('fog-canvas');
  map.getPane('ni-buildings-pane').appendChild(buildingsCanvasEl);
  map.getPane('ni-fog-pane').appendChild(fogCanvasEl);

  fog = new FogOfWar(map, fogCanvasEl);
  fog.setOpacity(state.settings.fogOpacity);
  fog.setDefaultRadius(state.settings.revealRadiusMeters);

  buildings3d = new Buildings3DLayer(map, buildingsCanvasEl);

  // Load crisp Explorer Day map theme (or user's saved theme)
  applyMapTheme(state.settings.mapTheme);

  document.documentElement.style.setProperty('--road-red', sanitizeHexColor(state.settings.roadColor));

  // Pause auto-follow if the user manually pans/drags the map to look around (when not in 3D orbit mode)
  map.on('dragstart', () => {
    if (isStreetOrbitMode()) return;
    if (followPlayer) {
      followPlayer = false;
      $('recenter-btn').classList.remove('active');
      syncScreenPlayerRig();
    }
  });

  // Prevent double-tap from ever shifting/teleporting the character off-center
  const stageEl = $('map-stage');
  if (stageEl) {
    let pointerId = null;
    let startX = 0;
    let startYaw = 0;
    let latestYaw = 0;
    let yawRafId = null;
    let moved = false;
    let suppressNextClick = false;
    const isInteractiveTarget = (el) => Boolean(
      el && el.closest && el.closest('.leaflet-popup, .leaflet-popup-pane, .hud-top, .hud-right, .hud-bottom, .menu-drawer, .modal-backdrop, #auth-gate, #speed-warning-modal, button, a, input, select')
    );

    stageEl.addEventListener('dblclick', (e) => {
      if (isInteractiveTarget(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
    }, true);

    stageEl.addEventListener('pointerdown', (e) => {
      if (!isStreetOrbitMode()) return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      if (isInteractiveTarget(e.target)) return;
      pointerId = e.pointerId;
      startX = e.clientX;
      startYaw = cameraYawDeg;
      latestYaw = cameraYawDeg;
      moved = false;
    });

    const flushYaw = () => {
      yawRafId = null;
      if (pointerId === null && !moved) return;
      setCameraYaw(latestYaw, true);
    };

    window.addEventListener('pointermove', (e) => {
      if (pointerId === null || e.pointerId !== pointerId) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) < 5) return;
      if (!moved) {
        moved = true;
        isOrbitDragging = true;
        manualOrbitUntilMs = Date.now() + 9000;
        stageEl.classList.add('yaw-anim-off', 'orbit-dragging');
        buildings3d?.setOrbiting(true);
      }
      latestYaw = startYaw - dx * 0.45;
      if (yawRafId === null) {
        yawRafId = requestAnimationFrame(flushYaw);
      }
    }, { passive: true });

    const endOrbit = (e) => {
      if (pointerId === null || (e && e.pointerId !== pointerId)) return;
      if (yawRafId !== null) {
        cancelAnimationFrame(yawRafId);
        yawRafId = null;
        if (moved) setCameraYaw(latestYaw, true);
      }
      pointerId = null;
      isOrbitDragging = false;
      stageEl.classList.remove('orbit-dragging', 'yaw-anim-off');
      if (moved) {
        manualOrbitUntilMs = Date.now() + 9000;
        buildings3d?.setOrbiting(false);
        suppressNextClick = true;
        setTimeout(() => { suppressNextClick = false; }, 120);
      }
      moved = false;
    };

    window.addEventListener('pointerup', endOrbit);
    window.addEventListener('pointercancel', endOrbit);
    stageEl.addEventListener('click', (e) => {
      if (suppressNextClick) {
        suppressNextClick = false;
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);

    map.on('popupopen', () => stageEl.classList.add('has-open-popup'));
    map.on('popupclose', () => stageEl.classList.remove('has-open-popup'));
  }

  // Smoothly tilt between 2D (zoomed out) and 3D (zoomed in)
  map.on('move', () => syncScreenLandmarks());
  map.on('zoom', () => {
    updateMapTilt();
    syncScreenLandmarks();
  });
  map.on('zoomend', () => {
    updateMapTilt();
    const bucket = Math.round(map.getZoom() * 2);
    if (bucket !== lastRoadZoomBucket) {
      updateRoadStyles();
    } else {
      scheduleRenderRoads(50);
    }
    if (playerMarker) {
      const ll = playerMarker.getLatLng();
      setPlayerMarker(ll.lat, ll.lng, currentHeading, isPlayerMoving);
    }
    syncScreenLandmarks();
  });
  map.on('moveend', () => {
    scheduleRenderRoads(85);
    syncScreenLandmarks();
  });

  rebuildSampleCache();
  renderRoads();
  renderLandmarks();
  syncFogData();

  // Start character right in Ballymena town centre if no previous GPS position
  const startPos = state.lastPosition && distanceKm(state.lastPosition, AREA_CENTER) < 15
    ? state.lastPosition
    : [54.8642, -6.2775];
  setPlayerMarker(startPos[0], startPos[1], 0, false);

  // Immediately paint in the player's current white circle so everything outside stays hidden under fog!
  if (!Array.isArray(state.revealedPoints) || state.revealedPoints.length === 0) {
    state.revealedPoints = [[Number(startPos[0].toFixed(5)), Number(startPos[1].toFixed(5)), getEffectiveRevealRadius()]];
    syncFogData();
  }
  syncFogBeacons();
  startBuffTimerIfNeeded();

  // Open right in close Pokémon GO-style 3rd-person street view around the player
  map.setView(startPos, 17.6, { animate: false });
  updateMapTilt(true);
  syncScreenPlayerRig();
  buildings3d.ensureBuildingsNear(startPos[0], startPos[1]);
}

function clearRoadLayers() {
  for (const lyr of roadLayers.values()) map.removeLayer(lyr);
  for (const lyr of roadHaloLayers.values()) map.removeLayer(lyr);
  for (const lyr of roadHighlightLayers.values()) map.removeLayer(lyr);
  for (const lyr of roadProgressLayers.values()) map.removeLayer(lyr);
  roadLayers.clear();
  roadHaloLayers.clear();
  roadHighlightLayers.clear();
  roadProgressLayers.clear();
}

function getRoadZoomScale() {
  if (!map) return 1;
  const z = map.getZoom();
  if (z <= 13.5) return 0.9;
  if (z <= 14.5) return 1.15;
  if (z <= 15.5) return 1.48;
  if (z <= 16.5) return 1.95;
  if (z <= 17.5) return 2.48;
  return 2.95;
}

const MAJOR_ROAD_CATS = new Set(['motorway', 'trunk', 'primary', 'secondary']);

function renderRoads() {
  if (!map) return;
  clearRoadLayers();
  const thresholdPct = Math.round(getCompletionThreshold() * 100);
  const safeColor = sanitizeHexColor(state.settings.roadColor);
  const tod = $('map-stage')?.dataset?.time || 'day';
  const isTwilight = state.settings.mapTheme === 'dark' || tod === 'dusk' || tod === 'night';
  const scale = getRoadZoomScale();
  const zoom = map.getZoom();
  lastRoadZoomBucket = Math.round(zoom * 2);

  const doneSet = new Set(state.completedRoads);
  const progressKeys = state.roadProgress || {};

  // Viewport-culled query via spatial grid so all 32,697+ NI roads render at 60 FPS!
  const b = map.getBounds().pad(0.35);
  const candidates = queryRoadsInBounds(b.getSouth(), b.getNorth(), b.getWest(), b.getEast());

  const showAllStreets = zoom >= 13.5;
  const maxRender = showAllStreets ? 850 : 500;
  let rendered = 0;

  for (let i = 0; i < candidates.length; i++) {
    const road = candidates[i];
    const isDone = doneSet.has(road.id);
    const hasProg = !isDone && Array.isArray(progressKeys[road.id]) && progressKeys[road.id].length > 0;
    if (!showAllStreets && !isDone && !hasProg && !MAJOR_ROAD_CATS.has(road.category)) {
      continue;
    }
    if (!isDone && !hasProg && rendered >= maxRender) {
      continue;
    }
    rendered++;

    const meta = ROAD_CATEGORIES[road.category] || ROAD_CATEGORIES.residential;
    const segments = getRoadSegments(road);
    const baseW = meta.weight * scale;

    if (isDone) {
      // 3D raised bevel sidewalk/curb wall around completed Pokémon GO-style lane
      const halo = L.polyline(segments, {
        color: isTwilight ? 'rgba(218, 198, 190, 0.76)' : 'rgba(15, 23, 42, 0.78)',
        weight: baseW + 6.4,
        opacity: 0.96,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
        pane: 'ni-roads-pane'
      }).addTo(map);
      roadHaloLayers.set(road.id, halo);

      // Vibrant glossy road surface
      const baseLine = L.polyline(segments, {
        color: safeColor,
        weight: baseW + 2.0,
        opacity: 1,
        lineCap: 'round',
        lineJoin: 'round',
        pane: 'ni-roads-pane'
      }).addTo(map);
      baseLine.on('click', () => openRoadModal(road, thresholdPct));
      roadLayers.set(road.id, baseLine);

      // Crisp specular center lane stripe catching daylight/glow
      const sheen = L.polyline(segments, {
        color: 'rgba(255, 255, 255, 0.58)',
        weight: Math.max(1.3, baseW * 0.24),
        opacity: 0.92,
        dashArray: scale >= 1.8 ? `${Math.round(9 * scale)} ${Math.round(7 * scale)}` : null,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
        pane: 'ni-roads-pane'
      }).addTo(map);
      roadHighlightLayers.set(road.id, sheen);
    } else {
      // Reference-matched Pokémon GO-style warm tan/slate sidewalk curb + deep cobalt paved roadbed
      const curb = L.polyline(segments, {
        color: isTwilight ? 'rgba(176, 152, 148, 0.84)' : 'rgba(22, 102, 128, 0.56)',
        weight: Math.max(4.6, baseW + 3.4),
        opacity: 0.92,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
        pane: 'overlayPane'
      }).addTo(map);
      roadHaloLayers.set(road.id, curb);

      const baseLine = L.polyline(segments, {
        color: isTwilight ? 'rgba(42, 68, 144, 0.94)' : 'rgba(241, 250, 255, 0.86)',
        weight: Math.max(2.6, baseW * 0.80),
        opacity: 0.96,
        lineCap: 'round',
        lineJoin: 'round',
        pane: 'overlayPane'
      }).addTo(map);
      baseLine.on('click', () => openRoadModal(road, thresholdPct));
      roadLayers.set(road.id, baseLine);

      if (hasProg) {
        const samples = getRoadSamples(road);
        const sorted = [...progressKeys[road.id]].sort((a, b2) => a - b2);
        const latLngs = sorted.length >= 2 ? sorted.map((idx) => samples[idx]).filter(Boolean) : [];
        const partialLine = L.polyline(latLngs, {
          color: safeColor,
          weight: baseW + 1.4,
          opacity: 0.98,
          lineCap: 'round',
          lineJoin: 'round',
          pane: 'ni-roads-pane'
        }).addTo(map);
        roadProgressLayers.set(road.id, partialLine);
      }
    }
  }
}

function closeNodeModal() {
  $('node-modal')?.classList.add('hidden');
}

function openRoadModal(road, thresholdPct = Math.round(getCompletionThreshold() * 100)) {
  const modal = $('node-modal');
  const body = $('node-modal-body');
  if (!modal || !body) return;

  const isDone = state.completedRoads.includes(road.id);
  const ratio = getRoadRatio(road);
  const pct = isDone ? 100 : Math.min(99, Math.round(ratio * 100));
  const mid = road.coords[Math.floor(road.coords.length / 2)] || road.coords[0];
  const me = getPlayerPos();
  const distAway = distanceKm(me, mid);
  const dir = bearingToCardinal(bearingBetween(me, mid));
  const stampsOwned = Number(state.items?.road_stamp) || 0;
  const canStamp = !isDone && ratio >= 0.75;
  const safeColor = sanitizeHexColor(state.settings.roadColor);

  body.innerHTML = `
    <div class="node-medallion is-road">${isDone ? '✓' : '🛣'}</div>
    <span class="beacon-kind-tag">${escapeHtml(road.code)} · ${escapeHtml(road.area)}</span>
    <h2 id="node-modal-title" class="node-modal-title">${escapeHtml(road.name)}</h2>
    <p class="node-modal-desc">${isDone ? 'You’ve completed this road and lifted the fog along it!' : `Walk ${thresholdPct}% of this street to mark it complete and reveal the surrounding neighbourhood.`}</p>
    <div class="node-modal-meta">
      <span class="node-stat-chip">📏 ${escapeHtml(formatDist(road.lengthKm))}</span>
      <span class="node-stat-chip">${isDone ? '✓ 100%' : `${pct}% walked`}</span>
      <span class="node-stat-chip">📍 ${escapeHtml(formatDist(distAway))} ${escapeHtml(dir)}</span>
    </div>
    <div class="node-modal-actions">
      <button id="node-guide-btn" class="node-primary-btn" style="background:${isDone ? '#334155' : safeColor};" type="button">
        ${isDone ? 'Highlight Road' : 'Mark as Walk Target'}
      </button>
      ${canStamp ? `<button id="node-stamp-btn" class="road-stamp-btn" type="button" ${stampsOwned <= 0 ? 'disabled' : ''}>💮 ${stampsOwned > 0 ? `Use Road Stamp (${stampsOwned})` : 'Need Road Stamp (75%+)'}</button>` : ''}
    </div>
  `;

  body.querySelector('#node-guide-btn').onclick = () => {
    closeNodeModal();
    guideToRoad(road, true);
  };
  const stampBtn = body.querySelector('#node-stamp-btn');
  if (stampBtn) {
    stampBtn.onclick = () => {
      if (useRoadStampOnRoad(road)) closeNodeModal();
    };
  }
  modal.classList.remove('hidden');
}

function openLandmarkModal(lm) {
  const modal = $('node-modal');
  const body = $('node-modal-body');
  if (!modal || !body) return;

  const isFound = state.discoveredLandmarks.includes(lm.id);
  const isShop = lm.kind === 'shop';
  const curMe = getPlayerPos();
  const dKm = distanceKm(curMe, [lm.lat, lm.lng]);
  const dir = bearingToCardinal(bearingBetween(curMe, [lm.lat, lm.lng]));
  const curCd = getLandmarkCooldownRemaining(state, lm.id);
  const reachKm = getLandmarkInteractRadiusKm(state);
  const reachM = Math.round(reachKm * 1000);
  const inRange = dKm <= reachKm;
  const canClaim = curCd === 0 && inRange;

  const btnText = curCd > 0
    ? `⏳ Visited · Recharges in ${Math.ceil(curCd / 3600000)}h`
    : inRange
      ? '🎁 Claim Supply Drop'
      : `Walk within ${reachM} m (${formatDist(dKm)})`;

  const medallionClass = isFound ? 'is-discovered' : isShop ? 'is-shop' : '';
  const medallionIcon = isShop ? '🛍' : isFound ? '★' : '🏛';
  const tagText = isShop
    ? `🛍 Local Shop · ${escapeHtml(lm.area)}`
    : `${isFound ? '★ Visited Landmark' : 'Hidden Landmark'} · ${escapeHtml(lm.area)}`;
  const titleText = (isFound || isShop) ? lm.name : 'Undiscovered Landmark';
  const descText = (isFound || isShop)
    ? lm.fact
    : 'Walk closer to lift the fog, uncover this local spot, and claim XP plus a sparing Supply Drop.';

  body.innerHTML = `
    <div class="node-medallion ${medallionClass}">${medallionIcon}</div>
    <span class="beacon-kind-tag ${isShop ? 'shop' : ''}">${tagText}</span>
    <h2 id="node-modal-title" class="node-modal-title">${escapeHtml(titleText)}</h2>
    <p class="node-modal-desc">${escapeHtml(descText)}</p>
    <div class="node-modal-meta">
      <span class="node-stat-chip">📍 ${escapeHtml(formatDist(dKm))} ${escapeHtml(dir)}</span>
      <span class="node-stat-chip">✨ +${isFound ? 25 : lm.xp} XP</span>
      <span class="node-stat-chip">${curCd > 0 ? '✓ Visited' : inRange ? '✓ In Range' : 'Walk Closer'}</span>
    </div>
    <div class="node-modal-actions">
      <button id="node-claim-btn" class="landmark-claim-btn" type="button" ${!canClaim ? 'disabled' : ''}>${btnText}</button>
    </div>
    <p class="node-modal-note">Tap when within ${reachM} m for XP &amp; rare power-up drops (24h cooldown per beacon).</p>
  `;

  const claimBtn = body.querySelector('#node-claim-btn');
  if (claimBtn && canClaim) {
    claimBtn.onclick = () => {
      closeNodeModal();
      claimLandmarkDrop(lm);
    };
  }
  modal.classList.remove('hidden');
}

function updateRoadStyles() {
  document.documentElement.style.setProperty('--road-red', sanitizeHexColor(state.settings.roadColor));
  renderRoads();
}

function buildBeaconPinSvg({ isShop, visited }) {
  // Visited / Claimed transforms into warm royal gold/amber; unvisited is vibrant cyan (landmark) or emerald (shop)
  const mainFill = visited ? '#f59e0b' : isShop ? '#10b981' : '#0ea5e9';
  const hiFill = visited ? '#fef08a' : isShop ? '#6ee7b7' : '#7dd3fc';
  const darkStroke = visited ? '#78350f' : isShop ? '#064e3b' : '#0c4a6e';
  const ringGlow = visited ? 'rgba(251, 191, 36, 0.55)' : isShop ? 'rgba(52, 211, 153, 0.65)' : 'rgba(56, 189, 248, 0.68)';

  const emblem = isShop
    ? `
      <!-- Sculpted Storefront Awning & Shopping Bag Emblem -->
      <path d="M16 17 H32 L34 22 H14 Z" fill="#fff" opacity="0.92"/>
      <rect x="17" y="22" width="14" height="10" rx="2" fill="#0f172a" opacity="0.28"/>
      <rect x="19" y="23" width="10" height="8" rx="1.6" fill="#ffffff"/>
      <path d="M21.5 23 C21.5 19.8 26.5 19.8 26.5 23" stroke="${darkStroke}" stroke-width="1.6" fill="none"/>`
    : `
      <!-- Sculpted Heritage Monument Shield & Compass Star -->
      <polygon points="24,13 26.4,19.4 33,21.5 26.4,23.6 24,30 21.6,23.6 15,21.5 21.6,19.4" fill="#ffffff"/>
      <circle cx="24" cy="21.5" r="2.4" fill="${mainFill}"/>`;

  return `
    <svg width="48" height="58" viewBox="0 0 48 58" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="24" cy="52" rx="14" ry="4.5" fill="${ringGlow}"/>
      <ellipse cx="24" cy="52" rx="8.5" ry="2.6" fill="#ffffff" opacity="0.65"/>
      <path d="M24 51 L15.5 34.5 C11.5 29.5 10.5 24 10.5 19.5 C10.5 11.8 16.5 6 24 6 C31.5 6 37.5 11.8 37.5 19.5 C37.5 24 36.5 29.5 32.5 34.5 Z"
            fill="${mainFill}" stroke="${darkStroke}" stroke-width="2"/>
      <path d="M24 8.5 C18 8.5 13 13.3 13 19.5 C13 22.8 13.9 26.6 16.4 30.5 C18 20 24 13 33.5 13.2 C31.4 10.2 27.9 8.5 24 8.5 Z"
            fill="${hiFill}" opacity="0.45"/>
      ${emblem}
    </svg>`;
}

function renderLandmarks() {
  for (const m of landmarkMarkers.values()) {
    map.removeLayer(m);
  }
  landmarkMarkers.clear();
  landmarkScreenEls.clear();

  const screenLayer = $('landmarks-screen-layer');
  if (screenLayer) screenLayer.innerHTML = '';

  const me = getPlayerPos();
  const now = Date.now();
  const reachKm = getLandmarkInteractRadiusKm(state, now);
  const anchorIcon = L.divIcon({
    className: 'landmark-anchor-dot',
    html: '',
    iconSize: [2, 2],
    iconAnchor: [1, 1]
  });

  for (const lm of LOCAL_LANDMARKS) {
    const discovered = state.discoveredLandmarks.includes(lm.id);
    const isShop = lm.kind === 'shop';
    const cd = getLandmarkCooldownRemaining(state, lm.id, now);
    const visited = discovered || cd > 0;
    const dist = distanceKm(me, [lm.lat, lm.lng]);
    const ready = cd === 0 && dist <= reachKm;

    // Invisible 2px geo-anchor inside Leaflet so the browser computes its exact 3D-tilted + yawed screen coords
    const marker = L.marker([lm.lat, lm.lng], {
      icon: anchorIcon,
      interactive: false,
      pane: 'markerPane'
    }).addTo(map);
    landmarkMarkers.set(lm.id, marker);

    // Crisp, truly UPRIGHT 3D pin in screen space (never flattened by Leaflet's overflow:hidden!)
    if (screenLayer) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `screen-landmark-pin ${visited ? 'discovered is-visited' : ''} ${isShop ? 'is-shop' : ''} ${ready ? 'drop-ready is-ready' : ''}`;
      btn.setAttribute('aria-label', lm.name);
      btn.title = lm.name;
      btn.innerHTML = `
        <div class="landmark-beacon landmark-beacon-svg-wrap ${visited ? 'discovered is-visited' : ''} ${isShop ? 'is-shop' : ''} ${ready ? 'drop-ready is-ready' : ''}">
          ${buildBeaconPinSvg({ isShop, visited })}
          ${visited ? '<span class="beacon-visited-tick" title="Visited">✓</span>' : ''}
        </div>`;
      btn.onclick = (e) => {
        e.stopPropagation();
        openLandmarkModal(lm);
      };
      screenLayer.appendChild(btn);
      landmarkScreenEls.set(lm.id, { lm, el: btn });
    }
  }
  syncFogBeacons();
  syncScreenLandmarks();
}

function syncScreenLandmarks() {
  if (!map || !landmarkScreenEls.size) return;
  const stage = $('map-stage');
  if (!stage) return;
  const stageRect = stage.getBoundingClientRect();
  if (stageRect.width <= 0 || stageRect.height <= 0) return;

  const zoom = map.getZoom();
  const is3d = state.settings.map3dEnabled !== false && zoom > TILT_START_ZOOM;
  const bounds = map.getBounds().pad(is3d ? 2.5 : 0.65);
  const topCutoff = is3d ? Math.max(76, stageRect.height * 0.14) : -50;
  const baseScale = zoom <= 11 ? 0.62 : zoom <= 13 ? 0.74 : zoom <= 15 ? 0.88 : 1.0;

  for (const [id, entry] of landmarkScreenEls.entries()) {
    const { lm, el } = entry;
    if (!bounds.contains([lm.lat, lm.lng])) {
      el.style.display = 'none';
      continue;
    }
    const marker = landmarkMarkers.get(id);
    const anchorEl = marker?.getElement?.();
    if (!anchorEl) {
      el.style.display = 'none';
      continue;
    }
    const rect = anchorEl.getBoundingClientRect();
    const sx = rect.left + rect.width * 0.5 - stageRect.left;
    const sy = rect.top + rect.height * 0.5 - stageRect.top;

    if (
      !Number.isFinite(sx) || !Number.isFinite(sy) ||
      sx < -60 || sx > stageRect.width + 60 ||
      sy < topCutoff || sy > stageRect.height + 64
    ) {
      el.style.display = 'none';
      continue;
    }

    // Subtle 3D depth scaling: smaller near distant horizon, larger in foreground!
    const depthFactor = is3d
      ? Math.max(0.72, Math.min(1.16, 0.70 + (sy / stageRect.height) * 0.48))
      : 1.0;
    const finalScale = baseScale * depthFactor;
    el.style.display = 'block';
    el.style.zIndex = String(Math.round(10 + Math.max(0, sy)));
    el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) scale(${finalScale.toFixed(3)})`;
  }
}

function syncFogData() {
  const doneSet = new Set(state.completedRoads);
  const completedGroups = [];
  for (const id of doneSet) {
    const road = roadById.get(id);
    if (!road) continue;
    const segments = getRoadSegments(road);
    if (segments.length) completedGroups.push({ bbox: road.bbox || null, segments });
  }
  const uncompletedGroups = [];
  if (map) {
    const b = map.getBounds().pad(0.45);
    const nearby = queryRoadsInBounds(b.getSouth(), b.getNorth(), b.getWest(), b.getEast());
    for (let i = 0; i < nearby.length && uncompletedGroups.length < 700; i++) {
      const road = nearby[i];
      if (doneSet.has(road.id)) continue;
      const segments = getRoadSegments(road);
      if (segments.length) uncompletedGroups.push({ bbox: road.bbox || null, segments });
    }
  }
  fog.setData(state.revealedPoints, completedGroups, uncompletedGroups);
  syncFogBeacons();
}

function updateMiniAvatar() {
  const slot = $('hud-mini-avatar');
  if (slot) {
    slot.innerHTML = renderExplorerSvg(state.character, { size: 30, showShadow: false });
  }
}

/**
 * Animated customizable 3D-shaded walking trainer showing exact GPS location & heading.
 */
function buildCharacterIcon(headingDeg, walking, view = 'back') {
  const svg = renderExplorerSvg(state.character, { size: 56, showShadow: true, view });
  const pet = state.equippedPet ? findPet(state.equippedPet) : null;
  const petHtml = pet
    ? `<div class="marker-pet-companion ${walking ? 'walking' : ''}">${renderPetSvg(pet.id, { size: 32, showShadow: false, view })}</div>`
    : '';
  const html = `
    <div class="player-marker-wrap">
      <div class="player-marker-scale">
        <span class="player-pulse"></span>
        <span class="player-pulse secondary"></span>
        <span class="player-cast-shadow"></span>
        <span class="player-ground-ring"></span>
        <span class="player-cone" style="transform:rotate(${Math.round(headingDeg)}deg)"></span>
        <div class="player-tilt-stand">
          <span class="player-head-pip"></span>
          <div class="player-character ${walking ? 'walking' : ''}">
            ${svg}
          </div>
          ${petHtml}
        </div>
      </div>
    </div>`;
  return L.divIcon({
    className: '',
    html,
    iconSize: [78, 86],
    iconAnchor: [39, 64]
  });
}

function syncExplorerRing(lat = null, lng = null) {
  if (!map) return;
  let posLat = lat;
  let posLng = lng;
  if (posLat === null || posLng === null) {
    if (playerMarker) {
      const ll = playerMarker.getLatLng();
      posLat = ll.lat;
      posLng = ll.lng;
    } else if (Array.isArray(state?.lastPosition) && state.lastPosition.length === 2) {
      posLat = state.lastPosition[0];
      posLng = state.lastPosition[1];
    } else {
      return;
    }
  }
  const radiusM = getEffectiveRevealRadius();
  const boosted = getRadarMultiplier(state) > 1;
  const styleOpts = {
    color: boosted ? '#38bdf8' : '#ffffff',
    weight: 2.2,
    opacity: 0.92,
    fillColor: boosted ? '#38bdf8' : '#bae6fd',
    fillOpacity: boosted ? 0.14 : 0.08
  };
  if (!explorerRingCircle) {
    explorerRingCircle = L.circle([posLat, posLng], {
      radius: radiusM,
      renderer: explorerRingRenderer || undefined,
      pane: 'ni-player-pane',
      interactive: false,
      className: boosted ? 'explorer-world-ring radar-boosted' : 'explorer-world-ring',
      ...styleOpts
    }).addTo(map);
  } else {
    explorerRingCircle.setLatLng([posLat, posLng]);
    explorerRingCircle.setRadius(radiusM);
    explorerRingCircle.setStyle(styleOpts);
    const el = explorerRingCircle.getElement?.();
    if (el) {
      el.classList.toggle('radar-boosted', boosted);
    }
  }
}

function setPlayerMarker(lat, lng, headingDeg, walking = false, accuracyMeters = null) {
  const view = map && map.getZoom() >= 14.2 ? 'back' : 'front';
  const ch = state.character || DEFAULT_CHARACTER;
  const headingBucket = Math.round(headingDeg / 4) * 4;
  const sig = `${view}|${headingBucket}|${walking ? 1 : 0}|${ch.hat}|${ch.shirt}|${ch.shoes}|${ch.skin}|${ch.hair}|${ch.gender || 'male'}|${state.equippedPet || ''}`;

  if (!playerMarker) {
    lastMarkerSig = sig;
    playerMarker = L.marker([lat, lng], { icon: buildCharacterIcon(headingDeg, walking, view), pane: 'ni-player-pane' }).addTo(map);
  } else {
    playerMarker.setLatLng([lat, lng]);
    // Skip tearing down the SVG DOM when appearance/state hasn't meaningfully changed (saves battery!)
    if (sig !== lastMarkerSig) {
      lastMarkerSig = sig;
      playerMarker.setIcon(buildCharacterIcon(headingDeg, walking, view));
    }
  }
  syncExplorerRing(lat, lng);
  syncScreenPlayerRig();
  syncCurrentCounty(lat, lng);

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
  syncScreenPlayerRig();
  clearTimeout(movingIdleTimer);
  movingIdleTimer = setTimeout(() => {
    isPlayerMoving = false;
    syncScreenPlayerRig();
    if (playerMarker) {
      const ll = playerMarker.getLatLng();
      setPlayerMarker(ll.lat, ll.lng, currentHeading, false);
    }
  }, 1600);
}

// ── Hydrate & Load ALL Real Northern Ireland Roads (All 6 Counties + Cul-de-sacs) ─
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
    const bbox = Number.isFinite(minLat) ? [minLat, maxLat, minLng, maxLng] : null;
    let county = road.county;
    if (!county && bbox) {
      const midLat = (bbox[0] + bbox[1]) / 2;
      const midLng = (bbox[2] + bbox[3]) / 2;
      county = detectNICounty(midLat, midLng).name;
    }
    return {
      ...road,
      county: county || 'County Antrim',
      segments,
      coords,
      bbox
    };
  });
}

function mergeRoadsIntoNetwork(newRawRoads, countyId = null, announceLabel = null) {
  if (!Array.isArray(newRawRoads) || !newRawRoads.length) return 0;
  const existingIds = new Set(ROADS.map((r) => r.id));
  const fresh = [];
  for (const r of newRawRoads) {
    if (r && r.id && !existingIds.has(r.id)) {
      existingIds.add(r.id);
      fresh.push(r);
    }
  }
  if (countyId) loadedCountyIds.add(countyId);
  if (!fresh.length) {
    updateHudStats();
    return 0;
  }
  ROADS = ROADS.concat(hydrateRoads(fresh));
  roadSourceLabel = `Northern Ireland (${ROADS.length.toLocaleString()} roads · ${Math.max(1, loadedCountyIds.size)} ${loadedCountyIds.size === 1 ? 'county' : 'counties'})`;
  rebuildSampleCache();
  renderRoads();
  syncFogData();
  updateHudStats();
  refreshDrawerIfOpen();
  if (announceLabel) {
    showToast({
      type: 'achievement',
      icon: '🗺',
      kicker: announceLabel,
      title: `${fresh.length.toLocaleString()} streets & cul-de-sacs loaded`,
      meta: `${ROADS.length.toLocaleString()} total NI roads cached`
    });
  }
  return fresh.length;
}

function expandCompactCategory(shortCode, roadCode = '') {
  switch (shortCode) {
    case 'm': return 'motorway';
    case 'p': return 'primary';
    case 's': return 'secondary';
    case 't': return (/^[AM]\d/i.test(roadCode) ? 'trunk' : 'tertiary');
    case 'u': return 'unclassified';
    case 'w': return 'pedestrian';
    case 'r':
    default: return 'residential';
  }
}

function unpackCompactCountyRoads(compactList, countyMeta) {
  if (!Array.isArray(compactList)) return [];
  const cname = countyMeta?.name || 'County Antrim';
  const isAntrim = countyMeta?.id === 'antrim';
  const out = new Array(compactList.length);
  for (let i = 0; i < compactList.length; i++) {
    const r = compactList[i];
    if (!r) continue;
    // Already unpacked format
    if (r.segments && r.name) {
      out[i] = { ...r, county: r.county || cname };
      continue;
    }
    const segs = Array.isArray(r.g) && r.g.length ? r.g : [];
    const firstPt = segs[0]?.[0];
    const area = isAntrim && firstPt ? classifyArea(firstPt[0], firstPt[1]) : cname;
    out[i] = {
      id: r.id,
      code: r.c || 'ST',
      name: r.n || 'Unnamed Street',
      area,
      county: cname,
      category: expandCompactCategory(r.t, r.c),
      lengthKm: Number(r.k) || 0.08,
      segments: segs
    };
  }
  return out.filter(Boolean);
}

async function fetchBundledCountyRoads(countyId, signal = null) {
  const county = findCountyById(countyId);
  if (!county) return null;
  try {
    const res = await fetch(`./js/data/counties/${county.id}.json`, signal ? { signal } : undefined);
    if (!res.ok) return null;
    const raw = await res.json();
    if (!Array.isArray(raw) || !raw.length) return null;
    return unpackCompactCountyRoads(raw, county);
  } catch (_) {
    return null;
  }
}

async function ensureCountyRoadsLoaded(countyId, { announce = false } = {}) {
  const county = findCountyById(countyId);
  if (!county || loadedCountyIds.has(county.id) || fetchingCountyIds.has(county.id)) return;
  fetchingCountyIds.add(county.id);
  updateHudStats();
  try {
    let roads = await fetchBundledCountyRoads(county.id);
    if (!roads || !roads.length) {
      roads = await fetchRoadsForCounty(county.id);
    }
    if (roads && roads.length) {
      mergeRoadsIntoNetwork(roads, county.id, announce ? county.name : null);
    }
  } catch (err) {
    console.warn(`Could not fetch roads for ${county.name}:`, err);
  } finally {
    fetchingCountyIds.delete(county.id);
    updateHudStats();
  }
}

function syncCurrentCounty(lat, lng, { silent = false } = {}) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
  const detected = detectNICounty(lat, lng);
  if (!detected) return;
  const changed = !currentCounty || currentCounty.id !== detected.id;
  if (changed) {
    currentCounty = detected;
    updateHudStats();
    if (!silent) {
      showToast({
        type: 'landmark',
        icon: '🧭',
        kicker: 'County Border Crossed',
        title: `Welcome to ${detected.name}`,
        meta: 'Top-left road counter updated for this county'
      });
    }
    if (!loadedCountyIds.has(detected.id) && !fetchingCountyIds.has(detected.id)) {
      ensureCountyRoadsLoaded(detected.id, { announce: !silent });
    }
  }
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
      title: `${ROADS.length.toLocaleString()} real streets loaded`,
      meta: `${currentCounty?.name || 'Northern Ireland'} · includes estates & cul-de-sacs`
    });
  }
  if (sensors?.watchId === null) {
    $('active-road-name').textContent = `Ready — ${ROADS.length.toLocaleString()} NI roads (${currentCounty?.shortName || 'NI'})`;
  }
}

async function loadLocalRoadsNetwork(forceRefresh = false) {
  if (!forceRefresh) {
    // 1. Load current county's complete bundled OSM dataset FIRST for instant startup!
    const primaryCounty = currentCounty || NI_COUNTIES[0];
    const primaryRoads = await fetchBundledCountyRoads(primaryCounty.id);
    if (primaryRoads && primaryRoads.length >= 200) {
      loadedCountyIds.add(primaryCounty.id);
      applyLoadedRoads(primaryRoads, `Northern Ireland (${primaryRoads.length.toLocaleString()} roads · 1 county)`, false);

      // 2. Immediately load the other 5 Northern Ireland counties in parallel so ALL 32,697+ NI roads are live!
      const otherCounties = NI_COUNTIES.filter((c) => c.id !== primaryCounty.id);
      Promise.all(
        otherCounties.map(async (c) => {
          const roads = await fetchBundledCountyRoads(c.id);
          if (roads && roads.length) {
            return { countyId: c.id, roads };
          }
          return null;
        })
      ).then((results) => {
        const extra = [];
        for (const r of results) {
          if (r && r.roads.length) {
            loadedCountyIds.add(r.countyId);
            for (let i = 0; i < r.roads.length; i++) extra.push(r.roads[i]);
          }
        }
        if (extra.length) {
          mergeRoadsIntoNetwork(extra, null, null);
          if (sensors?.watchId === null) {
            $('active-road-name').textContent = `Ready — ${ROADS.length.toLocaleString()} streets across all 6 NI counties`;
          }
        }
      }).catch(() => {});
      return;
    }

    // Fallback: legacy antrim-roads.json + IndexedDB if counties/ unavailable
    let baseLoaded = false;
    try {
      const res = await fetch('./js/data/antrim-roads.json');
      if (res.ok) {
        const bundled = await res.json();
        if (Array.isArray(bundled) && bundled.length >= 200) {
          applyLoadedRoads(bundled, `Bundled OSM (${bundled.length} roads)`, false);
          baseLoaded = true;
        }
      }
    } catch (err) {
      console.warn('Could not load bundled antrim-roads.json:', err);
    }

    try {
      const cachedCounties = await loadAllCachedCountyRoads();
      if (cachedCounties.length) {
        for (const entry of cachedCounties) {
          if (entry?.roads?.length) {
            mergeRoadsIntoNetwork(entry.roads, entry.countyId, null);
            baseLoaded = true;
          }
        }
      }
    } catch (_) {}

    if (baseLoaded) return;

    const cached = loadCachedRoads();
    if (cached && cached.roads && cached.roads.length >= 40) {
      applyLoadedRoads(cached.roads, `OpenStreetMap (${cached.roads.length} roads)`, false);
      if (isCacheFresh(cached)) return;
    }
  }

  if (sensors?.watchId === null) {
    $('active-road-name').textContent = 'Refreshing real streets from OpenStreetMap…';
  }

  const fetched = await fetchAllLocalRoads((msg) => {
    if (sensors?.watchId === null) {
      $('active-road-name').textContent = msg;
    }
  });

  if (fetched && fetched.length >= 40) {
    applyLoadedRoads(fetched, `OpenStreetMap (${fetched.length} roads)`, true);
  } else if (ROADS.length <= 40) {
    roadSourceLabel = `Starter pack (${ROADS.length} roads — offline)`;
    $('active-road-name').textContent = 'Northern Ireland';
  }
}

// ── Compass & Auto-Heading Camera (Continuous shortest-arc smoothing) ────────
function updateCompass(headingDeg, { smooth = false } = {}) {
  if (typeof headingDeg !== 'number' || !Number.isFinite(headingDeg)) return;
  const target = ((headingDeg % 360) + 360) % 360;
  if (smooth) {
    const d = shortestAngleDelta(currentHeading, target);
    if (Math.abs(d) < 2) return;
    currentHeading = ((currentHeading + d * 0.30) % 360 + 360) % 360;
  } else {
    currentHeading = target;
  }

  // In 3D street mode, smoothly turn the camera to face the direction you're walking
  // (e.g. turning from West onto a North road keeps what's ahead in front of you),
  // while yielding immediately whenever the user manually swipes to look around!
  if (isStreetOrbitMode() && !isOrbitDragging && Date.now() > manualOrbitUntilMs) {
    const targetYaw = -currentHeading;
    const dYaw = shortestAngleDelta(cameraYawDeg, targetYaw);
    if (Math.abs(dYaw) >= 1.5) {
      setCameraYaw(cameraYawDeg + dYaw * 0.38, false);
    }
    return;
  }

  // Keep compass dial synced to manual camera orbit while user is looking around
  if (isStreetOrbitMode() && Math.abs(cameraYawDeg) > 1) return;

  // Unwrap display angle so crossing 359° -> 1° rotates +2° instead of -358°!
  const step = shortestAngleDelta(displayHeadingDeg, currentHeading);
  displayHeadingDeg += step;

  const needle = $('compass-needle');
  const degEl = $('compass-deg');
  if (needle) needle.style.transform = `rotate(${(-displayHeadingDeg).toFixed(1)}deg)`;
  if (degEl) degEl.textContent = `${String(Math.round(currentHeading) % 360).padStart(3, '0')}°`;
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
function addRevealPoint(lat, lng, radiusMeters = getEffectiveRevealRadius()) {
  const pts = state.revealedPoints;
  const last = pts[pts.length - 1];
  if (!last || distanceKm([last[0], last[1]], [lat, lng]) > 0.015 || (radiusMeters > (last[2] || 0) + 15)) {
    pts.push([Number(lat.toFixed(5)), Number(lng.toFixed(5)), radiusMeters]);
    syncFogData();
  }
}

function checkLandmarks(lat, lng) {
  const radiusKm = Math.max(0.11, getEffectiveRevealRadius() / 1000);
  for (const lm of LOCAL_LANDMARKS) {
    if (state.discoveredLandmarks.includes(lm.id)) continue;
    const d = distanceKm([lat, lng], [lm.lat, lm.lng]);
    if (d <= radiusKm) {
      state.discoveredLandmarks.push(lm.id);
      const gained = awardXp(lm.xp, lm.name);
      hasNewBadge = true;
      renderLandmarks();
      soundEngine.playLandmarkDiscovered();
      vibrate([30, 40, 30]);
      showToast({
        type: 'landmark',
        icon: lm.kind === 'shop' ? '🛍' : '★',
        kicker: `${lm.kind === 'shop' ? 'Local Shop' : 'Landmark'} Found · +${gained} XP`,
        title: lm.name,
        meta: 'Tap the beacon to roll for a Supply Drop!'
      });
      checkAchievements();
      checkGearUnlocks();
    }
  }
}

function checkGearUnlocks(announce = true) {
  const ctx = buildUnlockContext(state, ROADS);
  const nowUnlocked = getUnlockedGearIds(ctx);
  if (!Array.isArray(state.unlockedGear)) {
    state.unlockedGear = ['hat:cap', 'shirt:trail_red', 'shoes:everyday'];
  }
  const have = new Set(state.unlockedGear);
  const newItems = [];
  for (const key of nowUnlocked) {
    if (!have.has(key)) {
      have.add(key);
      state.unlockedGear.push(key);
      const [slot, id] = key.split(':');
      const catalog = slot === 'hat' ? HATS : slot === 'shirt' ? SHIRTS : SHOES;
      const item = catalog.find((x) => x.id === id);
      if (item) newItems.push({ slot, item });
    }
  }
  if (newItems.length && announce) {
    hasNewBadge = true;
    newItems.slice(0, 2).forEach(({ slot, item }, idx) => {
      const icon = slot === 'hat' ? '🧢' : slot === 'shirt' ? '👕' : '👟';
      setTimeout(() => {
        showToast({
          type: 'achievement',
          icon,
          kicker: 'New Character Gear!',
          title: item.name,
          meta: 'Tap Style in Menu to equip it'
        });
      }, 650 + idx * 900);
    });
  }

  // Also check big-achievement unlocks for Travel Pets
  const petCtx = buildPetContext(state);
  const nowPets = getUnlockedPetIds(petCtx);
  if (!Array.isArray(state.unlockedPets)) state.unlockedPets = [];
  const havePets = new Set(state.unlockedPets);
  const newlyUnlockedPets = [];
  for (const id of nowPets) {
    if (!havePets.has(id)) {
      havePets.add(id);
      state.unlockedPets.push(id);
      const pet = findPet(id);
      if (pet) newlyUnlockedPets.push(pet);
    }
  }
  if (newlyUnlockedPets.length && announce) {
    newlyUnlockedPets.forEach((pet, idx) => {
      setTimeout(() => {
        showToast({
          type: 'achievement',
          icon: '🐾',
          kicker: 'Travel Pet Unlocked!',
          title: `${pet.name} (${pet.species})`,
          meta: 'Tap your XP bar to equip your new companion'
        });
      }, 900 + idx * 950);
    });
  }
}

function completeRoad(road, celebrationCoords = null) {
  if (state.completedRoads.includes(road.id)) return;

  ensureTodayCounters();
  state.completedRoads.push(road.id);
  state.todayRoadsCount = (state.todayRoadsCount || 0) + 1;
  sessionRoadsCompleted += 1;

  if (targetRoadId === road.id) {
    clearTargetRoad();
  }

  const meta = ROAD_CATEGORIES[road.category] || ROAD_CATEGORIES.residential;
  let baseXp = meta.xp;

  if (sessionRoadsCompleted >= 2) {
    baseXp += Math.min(75, (sessionRoadsCompleted - 1) * 15);
  }

  if (state.dailyChallengeRoadId === road.id && !state.dailyChallengeDone) {
    state.dailyChallengeDone = true;
    state.dailyChallengesCount = (state.dailyChallengesCount || 0) + 1;
    baseXp += 100;
  }

  let rouletteNote = '';
  if (state.rouletteBonusRoadId && state.rouletteBonusRoadId === road.id) {
    baseXp = Math.round(baseXp * 1.5);
    state.rouletteBonusRoadId = null;
    rouletteNote = ' · 🧭 +50%';
  }

  const gainedXp = awardXp(baseXp, road.name);
  updateStreak(state);
  state.bestStreakDays = Math.max(state.bestStreakDays || 0, state.streakDays || 0);
  if (state._streakFreezeUsedNow) {
    delete state._streakFreezeUsedNow;
    setTimeout(() => {
      showToast({
        type: 'achievement',
        icon: '❄️',
        kicker: 'Streak Freeze Activated!',
        title: `Day Streak Saved (${state.streakDays}d)!`,
        meta: 'Your Rainy Day Pass kept your streak alive'
      });
    }, 850);
  }

  if (weather.isRaining()) state.rainRoadCompleted = true;
  if (weather.activeCondition === 'heavy_rain' || weather.activeCondition === 'thunder') {
    state.stormRoadCompleted = true;
  }
  const hour = new Date().getHours();
  if (hour >= 20 || hour < 6) state.nightRoadCompleted = true;
  if (hour >= 5 && hour < 9) state.earlyBirdRoadCompleted = true;

  // Keep revealed breadcrumb points road-width (16m); FogOfWar lifts the completed road in full colour,
  // lifts surrounding open fields by 50% (+50% from the next road), and shields nearby unexplored roads!
  const samples = getRoadSamples(road);
  const roadRevealRad = Math.min(18, Math.max(14, getEffectiveRevealRadius()));
  for (let i = 0; i < samples.length; i += 2) {
    state.revealedPoints.push([samples[i][0], samples[i][1], roadRevealRad]);
  }

  const remaining = Math.max(0, ROADS.length - state.completedRoads.length);
  updateRoadStyles();
  syncFogData();
  updateHudStats();

  const target = celebrationCoords || road.coords[road.coords.length - 1];
  triggerRoadCelebration(target[0], target[1]);
  soundEngine.playRoadComplete();
  vibrate([60, 40, 120]);

  const multTag = getXpMultiplier(state) > 1 ? ' (2×)' : '';
  const comboMeta = sessionRoadsCompleted >= 2 ? ` · 🔥 ${sessionRoadsCompleted} streak!` : '';
  showToast({
    type: 'road',
    icon: '🛣',
    kicker: `Road Complete · +${gainedXp} XP${multTag}${rouletteNote}${comboMeta}`,
    title: road.name,
    meta: `${road.area} · ${remaining} remaining`
  });

  hasNewBadge = true;
  checkAchievements();
  checkGearUnlocks();
  saveState(state);
  refreshDrawerIfOpen();
}

function processPositionMatch(lat, lng, speedKmh = null, isStationary = false, accuracyMeters = null) {
  ensureTodayCounters();
  const accurateForDist = typeof accuracyMeters !== 'number' || accuracyMeters <= 28;
  if (state.lastPosition && !isStationary && accurateForDist) {
    const stepKm = distanceKm(state.lastPosition, [lat, lng]);
    if (stepKm >= 0.006 && stepKm <= 0.5) {
      state.totalDistanceKm += stepKm;
      state.todayDistanceKm = (state.todayDistanceKm || 0) + stepKm;
    }
  }
  state.lastPosition = [lat, lng];

  addRevealPoint(lat, lng);
  checkLandmarks(lat, lng);

  const tolKm = getGpsToleranceKm();
  const threshold = getCompletionThreshold();
  let activeRoad = null;
  let activePct = 0;
  const doneSet = new Set(state.completedRoads);
  const nearbyRoads = queryRoadsInBounds(lat - 0.0022, lat + 0.0022, lng - 0.0032, lng + 0.0032);

  for (const road of nearbyRoads) {
    if (doneSet.has(road.id)) continue;

    // Fast bounding-box pre-filter (~150m pad)
    if (road.bbox) {
      const [minLat, maxLat, minLng, maxLng] = road.bbox;
      const pad = 0.0018;
      if (lat < minLat - pad || lat > maxLat + pad || lng < minLng - pad || lng > maxLng + pad) {
        continue;
      }
    } else if (road.coords?.[0]) {
      if (distanceKm([lat, lng], road.coords[0]) > Math.max(road.lengthKm + 0.3, 0.5)) {
        continue;
      }
    }

    const samples = getRoadSamples(road);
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
        let partial = roadProgressLayers.get(road.id);
        if (!partial && sorted.length >= 2 && map) {
          const meta = ROAD_CATEGORIES[road.category] || ROAD_CATEGORIES.residential;
          partial = L.polyline([], {
            color: sanitizeHexColor(state.settings.roadColor),
            weight: meta.weight * getRoadZoomScale() + 1.4,
            opacity: 0.98,
            lineCap: 'round',
            lineJoin: 'round',
            pane: 'ni-roads-pane'
          }).addTo(map);
          roadProgressLayers.set(road.id, partial);
        }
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

  if (activeRoad) {
    $('active-road-name').textContent = `${activeRoad.name} (${activeRoad.area}) · ${activePct}%`;
    $('mini-progress-fill').style.width = `${activePct}%`;
  }

  const speedEl = $('speed-chip');
  if (typeof speedKmh === 'number' && Number.isFinite(speedKmh) && speedKmh > 0.5) {
    const val = state.settings.units === 'mi'
      ? `${(speedKmh * 0.621371).toFixed(1)} mph`
      : `${speedKmh.toFixed(1)} km/h`;
    speedEl.textContent = val;
    speedEl.classList.remove('hidden');
  } else if (speedKmh !== null) {
    speedEl.classList.add('hidden');
  }

  checkGearUnlocks();
  updateHudStats();
  saveState(state);
}

function getCompletedAreasCount() {
  const set = new Set();
  for (const id of state.completedRoads) {
    const road = roadById.get(id);
    if (road) set.add(road.area);
  }
  return set.size;
}

function getCompletedCountiesCount() {
  const set = new Set();
  for (const id of state.completedRoads) {
    const road = roadById.get(id);
    if (road && road.county) set.add(road.county);
  }
  return set.size;
}

function getCompletedRoadsList() {
  const list = [];
  for (const id of state.completedRoads) {
    const r = roadById.get(id);
    if (r) list.push(r);
  }
  return list;
}

function getAchievementProgress(ach) {
  if (ach.metric.startsWith('area:')) {
    const targetArea = ach.metric.slice(5);
    return getCompletedRoadsList().filter((r) => r.area === targetArea).length;
  }
  if (ach.metric.startsWith('county:')) {
    const targetCounty = ach.metric.slice(7);
    return getCompletedRoadsList().filter((r) => r.county === targetCounty).length;
  }
  switch (ach.metric) {
    case 'counties':
      return getCompletedCountiesCount();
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
    case 'gearUnlocked':
      return getUnlockedGearIds(buildUnlockContext(state, ROADS)).size;
    default:
      return 0;
  }
}

function checkAchievements() {
  for (const ach of ACHIEVEMENTS) {
    if (state.unlockedAchievements.includes(ach.id)) continue;
    if (getAchievementProgress(ach) >= ach.target) {
      state.unlockedAchievements.push(ach.id);
      const gained = awardXp(ach.xp, ach.title);
      hasNewBadge = true;
      setTimeout(() => {
        soundEngine.playAchievement();
        showToast({
          type: 'achievement',
          icon: '🏆',
          kicker: `Achievement Unlocked · +${gained} XP`,
          title: ach.title,
          meta: ach.desc
        });
      }, 450);
    }
  }
  updateHudStats();
}

function spinRoadRoulette() {
  const doneSet = new Set(state.completedRoads);
  const countyName = currentCounty?.name || 'County Antrim';
  const priorityPool = ROADS.filter((r) => !doneSet.has(r.id) && r.county === countyName);
  const pool = priorityPool.length ? priorityPool : ROADS.filter((r) => !doneSet.has(r.id));
  if (!pool.length) {
    showToast({ type: 'achievement', icon: '👑', kicker: 'Legend!', title: 'You walked every single road!' });
    return;
  }
  const pick = pool[Math.floor(Math.random() * pool.length)];
  closeDrawer();
  guideToRoad(pick, true);
}

// ── Battery Saver (Upside-Down OLED Blackout) ────────────────────────────────
function setBatterySaver(active, fromSensor = false) {
  if (active === batterySaverActive) return;
  batterySaverActive = active;
  const overlay = $('battery-saver');

  if (active) {
    overlay.classList.remove('hidden');
    weather?.setPaused(true);
    soundEngine.setMusicPaused(true);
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
    if (!document.hidden) {
      weather?.setPaused(false);
      soundEngine.setMusicPaused(false);
    }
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
  ensureTodayCounters();
  const activeCounty = currentCounty || detectNICounty(AREA_CENTER[0], AREA_CENTER[1]);
  const countyTotal = countyRoadCounts.get(activeCounty.name) || 0;
  const hasCountyRoads = countyTotal > 0;
  const isLoadingCounty = fetchingCountyIds.has(activeCounty.id) && !hasCountyRoads;

  let done = 0;
  if (hasCountyRoads) {
    for (const id of state.completedRoads) {
      const r = roadById.get(id);
      if (r && r.county === activeCounty.name) done++;
    }
  } else if (!isLoadingCounty) {
    done = state.completedRoads.length;
  }
  const total = hasCountyRoads ? countyTotal : (isLoadingCounty ? 0 : ROADS.length);
  const pct = total ? Math.round((done / total) * 100) : 0;

  const countyBadge = $('hud-county-badge');
  if (countyBadge) {
    countyBadge.textContent = activeCounty.shortName || activeCounty.name;
    countyBadge.title = isLoadingCounty
      ? `Loading ${activeCounty.name} roads…`
      : `${activeCounty.name} · ${done.toLocaleString()} / ${total.toLocaleString()} roads (${pct}%)`;
  }

  const distText = formatDist(state.totalDistanceKm || 0);
  $('hud-progress-count').textContent = isLoadingCounty
    ? 'Loading…'
    : `${done.toLocaleString()} / ${total.toLocaleString()}`;
  $('hud-progress-pct').textContent = `${pct}%`;
  const distChip = $('hud-distance-chip');
  if (distChip) distChip.textContent = distText;
  const bottomDist = $('bottom-total-dist');
  if (bottomDist) bottomDist.textContent = `${distText} total`;

  const streakChip = $('streak-chip');
  if (streakChip) {
    const sDays = state.streakDays || 0;
    streakChip.textContent = `🔥 ${sDays}d`;
    streakChip.classList.toggle('hidden', sDays <= 0);
  }
  const comboChip = $('combo-chip');
  if (comboChip) {
    comboChip.textContent = `⚡ ${sessionRoadsCompleted} walk`;
    comboChip.classList.toggle('hidden', sessionRoadsCompleted < 2);
  }

  const lvl = getLevelInfo(state.xp);
  const lvlBadge = $('hud-level-badge');
  if (lvlBadge) lvlBadge.textContent = lvl.isMax ? `LV ${MAX_LEVEL}` : `LV ${lvl.level}`;
  const xpFill = $('hud-xp-fill');
  if (xpFill) xpFill.style.width = `${lvl.pct.toFixed(1)}%`;

  $('drawer-rank-label').textContent = `Lv ${lvl.level} / ${MAX_LEVEL} · ${lvl.rank.name} · ${state.xp.toLocaleString()} XP`;
  $('menu-badge').classList.toggle('hidden', !hasNewBadge);
  updateHudBuffs();
  updateMiniAvatar();
}

function openDrawer(tab = activeDrawerTab) {
  activeDrawerTab = tab;
  hasNewBadge = false;
  $('menu-badge').classList.add('hidden');
  $('drawer-backdrop').classList.remove('hidden');
  $('menu-drawer').classList.remove('hidden');
  $('menu-btn').setAttribute('aria-expanded', 'true');
  $('open-settings-btn')?.classList.toggle('active', tab === 'settings');
  document.querySelectorAll('.drawer-tab').forEach((btn) => {
    const isActive = btn.dataset.tab === tab;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });
  renderDrawerContent();
  const body = $('drawer-body');
  if (body) body.scrollTop = 0;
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
  else if (activeDrawerTab === 'shop') renderShopTab(body);
  else if (activeDrawerTab === 'style') renderStyleTab(body);
  else if (activeDrawerTab === 'board') renderBoardTab(body);
  else if (activeDrawerTab === 'roads') renderRoadsTab(body);
  else if (activeDrawerTab === 'awards') renderAwardsTab(body);
  else if (activeDrawerTab === 'settings') renderSettingsTab(body);
}

function getNearbyUnexploredRoads(limit = 3) {
  const me = getPlayerPos();
  const doneSet = new Set(state.completedRoads);
  const candidates = [];
  for (const r of ROADS) {
    if (doneSet.has(r.id) || !r.coords?.length) continue;
    const mid = r.coords[Math.floor(r.coords.length / 2)];
    const dKm = distanceKm(me, mid);
    candidates.push({ road: r, dKm, dir: bearingToCardinal(bearingBetween(me, mid)) });
  }
  candidates.sort((a, b) => a.dKm - b.dKm);
  return candidates.slice(0, limit);
}

function renderStatsTab(body) {
  ensureTodayCounters();
  const done = state.completedRoads.length;
  const total = ROADS.length;
  const remaining = Math.max(0, total - done);
  const pct = total ? Math.round((done / total) * 100) : 0;
  const circ = 2 * Math.PI * 34;
  const dashOffset = circ * (1 - pct / 100);
  const lvl = getLevelInfo(state.xp);
  const freezeCount = Number(state.items?.streak_freeze) || 0;
  const tokenCount = Number(state.items?.compass_token) || 0;
  const challengeRoad = ROADS.find((r) => r.id === state.dailyChallengeRoadId);
  const weeklyGoalKm = state.settings.weeklyGoalKm || 10;
  const goalPct = Math.min(100, Math.round(((state.totalDistanceKm || 0) % weeklyGoalKm || (state.totalDistanceKm >= weeklyGoalKm ? weeklyGoalKm : 0)) / weeklyGoalKm * 100));
  const distTowardGoal = state.totalDistanceKm >= weeklyGoalKm ? weeklyGoalKm : (state.totalDistanceKm || 0);
  const nearby = getNearbyUnexploredRoads(3);
  const unlockCtx = buildUnlockContext(state, ROADS);
  const unlockedGearCount = getUnlockedGearIds(unlockCtx).size;
  const totalGearCount = HATS.length + SHIRTS.length + SHOES.length;

  const countyDoneCounts = new Map();
  for (const id of state.completedRoads) {
    const r = roadById.get(id);
    if (r && r.county) {
      countyDoneCounts.set(r.county, (countyDoneCounts.get(r.county) || 0) + 1);
    }
  }
  const countyRows = NI_COUNTIES.map((c) => {
    const cTotal = countyRoadCounts.get(c.name) || 0;
    const cDone = countyDoneCounts.get(c.name) || 0;
    const cPct = cTotal ? Math.round((cDone / cTotal) * 100) : 0;
    const isHere = currentCounty?.id === c.id;
    return `
      <div>
        <div class="county-row-top">
          <span>${escapeHtml(c.name)}${isHere ? ' <em style="color:var(--accent-blue);font-style:normal;font-size:10.5px;">· Here</em>' : ''}</span>
          <span style="color:var(--text-muted);font-family:var(--font-mono);font-size:11.5px;">${cDone.toLocaleString()} / ${cTotal.toLocaleString()}</span>
        </div>
        <div class="county-bar"><div class="county-bar-fill" style="width:${cPct}%"></div></div>
      </div>`;
  }).join('');

  body.innerHTML = `
    <div class="level-card">
      <div class="level-card-top">
        <div class="level-pill">Level ${lvl.level} <span>/ ${MAX_LEVEL}</span></div>
        <div class="level-rank-tag">${escapeHtml(lvl.rank.name)}</div>
      </div>
      <div class="level-xp-track">
        <div class="level-xp-fill" style="width:${lvl.pct.toFixed(1)}%"></div>
      </div>
      <div class="level-card-meta">
        <span>${state.xp.toLocaleString()} XP total</span>
        <span>${lvl.isMax ? 'Max Level Achieved!' : `${lvl.xpNeededForNext.toLocaleString()} XP to Level ${lvl.level + 1}`}</span>
      </div>
    </div>

    <div class="distance-hero">
      <div class="distance-hero-top">
        <div>
          <div class="distance-kicker">Total Distance Travelled</div>
          <div class="distance-big">${escapeHtml(formatDist(state.totalDistanceKm || 0))}</div>
          <div class="distance-equiv">${escapeHtml(formatDistanceEquivalent(state.totalDistanceKm || 0))}</div>
        </div>
        <div class="streak-badge-box">
          <div class="streak-badge-num">🔥 ${state.streakDays || 0}</div>
          <div class="streak-badge-lbl">Day Streak${freezeCount > 0 ? `<span class="streak-freeze-pill">❄️ ${freezeCount}</span>` : ''}</div>
        </div>
      </div>
      <div class="distance-subgrid">
        <div class="dist-mini-stat">
          <strong>${escapeHtml(formatDist(state.todayDistanceKm || 0))}</strong>
          <span>Walked Today</span>
        </div>
        <div class="dist-mini-stat">
          <strong>${state.todayRoadsCount || 0} road${state.todayRoadsCount === 1 ? '' : 's'} · Best ${state.bestStreakDays || 0}d</strong>
          <span>Today · Record Streak</span>
        </div>
      </div>
      <div class="weekly-goal-wrap">
        <div class="weekly-goal-head">
          <span>Milestone Goal (${escapeHtml(formatDist(weeklyGoalKm))})</span>
          <strong>${escapeHtml(formatDist(distTowardGoal))} / ${escapeHtml(formatDist(weeklyGoalKm))}</strong>
        </div>
        <div class="weekly-bar"><div class="weekly-bar-fill" style="width:${goalPct}%"></div></div>
      </div>
    </div>

    <div class="hero-progress">
      <div class="progress-ring-wrap">
        <svg viewBox="0 0 80 80">
          <circle class="ring-bg" cx="40" cy="40" r="34"></circle>
          <circle class="ring-fg" cx="40" cy="40" r="34" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}"></circle>
        </svg>
        <div class="ring-center">${pct}%</div>
      </div>
      <div class="hero-stats-text">
        <h3>${done.toLocaleString()} roads walked</h3>
        <p>${remaining.toLocaleString()} left across all 6 counties of Northern Ireland.</p>
        <p style="margin-top:5px;color:#fca5a5;font-size:11.5px;font-weight:600;">
          ${lvl.isMax ? `Max Level ${MAX_LEVEL} Achieved!` : `${lvl.xpNeededForNext.toLocaleString()} XP needed for Level ${lvl.level + 1}`}
        </p>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-tile">
        <div class="stat-val">${unlockedGearCount} / ${totalGearCount}</div>
        <div class="stat-lbl">Character Gear</div>
      </div>
      <div class="stat-tile">
        <div class="stat-val">${state.unlockedAchievements.length} / ${ACHIEVEMENTS.length}</div>
        <div class="stat-lbl">Achievements</div>
      </div>
      <div class="stat-tile">
        <div class="stat-val">${state.discoveredLandmarks.length} / ${LOCAL_LANDMARKS.length}</div>
        <div class="stat-lbl">Landmarks &amp; Shops</div>
      </div>
      <div class="stat-tile">
        <div class="stat-val">Lv ${lvl.level}</div>
        <div class="stat-lbl">${state.xp.toLocaleString()} XP</div>
      </div>
    </div>

    ${challengeRoad ? `
    <div class="challenge-card">
      <div>
        <div class="challenge-kicker">Daily Street Challenge · +100 Bonus XP</div>
        <div class="challenge-name">${escapeHtml(challengeRoad.name)}</div>
        <div class="challenge-sub">${state.dailyChallengeDone ? 'Completed today ✓' : `${escapeHtml(challengeRoad.county || challengeRoad.area)} · ${escapeHtml(formatDist(challengeRoad.lengthKm))}`}</div>
      </div>
      ${state.dailyChallengeDone ? '' : `
      <div class="challenge-actions">
        <button class="mini-btn accent" id="guide-daily-btn" type="button">Find</button>
        <button class="mini-btn" id="reroll-daily-btn" type="button" ${tokenCount <= 0 ? 'disabled' : ''} title="Use 1 Compass Token to pick a closer road">🧭 Reroll (${tokenCount})</button>
      </div>`}
    </div>` : ''}

    <div class="challenge-card">
      <div>
        <div class="challenge-kicker">🎲 Road Roulette · Next Adventure</div>
        <div class="challenge-name">Random Unexplored Street</div>
        <div class="challenge-sub">Pin a surprise road to walk next in ${escapeHtml(currentCounty?.name || 'Northern Ireland')}</div>
      </div>
      <button class="mini-btn accent" id="roulette-btn" type="button">Spin</button>
    </div>

    ${nearby.length ? `
    <div class="section-heading">Nearest Unexplored Quests</div>
    <div class="quest-list">
      ${nearby.map(({ road, dKm, dir }) => `
        <div class="quest-row">
          <div style="min-width:0;">
            <div class="quest-name">${escapeHtml(road.name)}</div>
            <div class="quest-meta">${escapeHtml(road.county || road.area)} · ${escapeHtml(formatDist(dKm))} ${escapeHtml(dir)}</div>
          </div>
          <button class="mini-btn accent" data-guide-quest="${escapeHtml(road.id)}" type="button">Target</button>
        </div>`).join('')}
    </div>` : ''}

    <div class="section-heading">Northern Ireland Counties · ${total.toLocaleString()} Roads</div>
    <div class="county-list">${countyRows}</div>
  `;

  const guideDailyBtn = body.querySelector('#guide-daily-btn');
  if (guideDailyBtn && challengeRoad) {
    guideDailyBtn.onclick = () => {
      closeDrawer();
      guideToRoad(challengeRoad, true);
    };
  }
  const rerollDailyBtn = body.querySelector('#reroll-daily-btn');
  if (rerollDailyBtn) rerollDailyBtn.onclick = rerollDailyChallengeCloser;
  const rouletteBtn = body.querySelector('#roulette-btn');
  if (rouletteBtn) rouletteBtn.onclick = spinRoadRoulette;

  body.querySelectorAll('[data-guide-quest]').forEach((btn) => {
    btn.onclick = () => {
      const road = ROADS.find((r) => r.id === btn.dataset.guideQuest);
      if (road) {
        closeDrawer();
        guideToRoad(road, true);
      }
    };
  });
}

function buyShopItem(itemId, qty) {
  const item = findItem(itemId);
  const amount = Math.max(1, Math.min(99, parseInt(qty, 10) || 1));
  if (!item) return;
  if (!state.items) state.items = {};
  const cur = Number(state.items[item.id]) || 0;
  state.items[item.id] = Math.min(999, cur + amount);
  saveState(state);
  updateHudBuffs();
  soundEngine.playLandmarkDiscovered();
  vibrate(30);
  showToast({
    type: 'landmark',
    icon: item.icon,
    title: `Added ${amount}× ${item.name}`,
    meta: `Now ${state.items[item.id]} in your Explorer Bag`
  });
}

function buyShopClothing(slot, gearId) {
  const item = findGearItem(slot, gearId);
  if (!item) return;
  const key = `${slot}:${item.id}`;
  if (!Array.isArray(state.unlockedGear)) {
    state.unlockedGear = ['hat:cap', 'shirt:trail_red', 'shoes:everyday'];
  }
  if (!state.unlockedGear.includes(key)) {
    state.unlockedGear.push(key);
  }
  state.character = sanitizeCharacter({ ...state.character, [slot]: item.id });
  saveState(state);
  refreshPlayerCharacterVisuals();
  soundEngine.playLandmarkDiscovered();
  vibrate(30);
  showToast({
    type: 'landmark',
    icon: '👕',
    title: `Unlocked & Equipped ${item.name}`,
    meta: 'Added to your Wardrobe'
  });
}

function renderShopTab(body) {
  state.character = sanitizeCharacter(state.character);
  const ctx = buildUnlockContext(state, ROADS);
  const unlockedSet = getUnlockedGearIds(ctx);
  const totalBag = getTotalBagCount();

  const consumablesHtml = `
    <div class="shop-list">
      ${ITEM_CATALOG.map((item) => {
        const owned = Number(state.items?.[item.id]) || 0;
        return `
          <div class="shop-item-card">
            <div class="shop-item-top">
              <div class="shop-item-icon">${item.icon}</div>
              <div class="shop-item-info">
                <div class="shop-item-header">
                  <span class="shop-item-name">${escapeHtml(item.name)}</span>
                  <span class="shop-owned-pill">In Bag: ${owned}</span>
                </div>
                <p class="shop-item-desc">${escapeHtml(item.shortDesc)}</p>
              </div>
            </div>
            <div class="shop-pack-row">
              <button class="shop-buy-btn" type="button" data-buy-item="${escapeHtml(item.id)}" data-buy-qty="1">
                <span class="shop-buy-qty">×1</span>
                <span class="shop-buy-cta">Buy</span>
              </button>
              <button class="shop-buy-btn" type="button" data-buy-item="${escapeHtml(item.id)}" data-buy-qty="5">
                <span class="shop-buy-qty">×5</span>
                <span class="shop-buy-cta">Buy</span>
              </button>
              <button class="shop-buy-btn" type="button" data-buy-item="${escapeHtml(item.id)}" data-buy-qty="10">
                <span class="shop-buy-qty">×10</span>
                <span class="shop-buy-cta">Buy</span>
              </button>
            </div>
          </div>`;
      }).join('')}
    </div>`;

  const renderClothingSection = (title, slot, catalog) => {
    // Show shop exclusives first, then other unlockable items (skip free starter gear)
    const items = catalog
      .filter((x) => x.unlockText !== 'Starter gear')
      .sort((a, b) => (b.shopOnly ? 1 : 0) - (a.shopOnly ? 1 : 0));
    return `
      <div class="section-heading">${escapeHtml(title)}</div>
      <div class="shop-clothing-grid">
        ${items.map((item) => {
          const key = `${slot}:${item.id}`;
          const isOwned = unlockedSet.has(key);
          const isEquipped = state.character[slot] === item.id;
          const swatchBg = slot === 'shoes'
            ? `linear-gradient(180deg, ${item.color} 68%, ${item.sole} 68%)`
            : `linear-gradient(135deg, ${item.color} 62%, ${item.accent} 62%)`;
          return `
            <div class="shop-gear-card ${isOwned ? 'owned' : ''}">
              <div class="shop-gear-top">
                <span class="gear-swatch" style="background:${escapeHtml(swatchBg)}"></span>
                <span class="shop-gear-badge ${isOwned ? 'is-owned' : ''}">${isOwned ? 'Owned' : item.shopOnly ? 'Shop' : 'Unlock'}</span>
              </div>
              <div class="shop-gear-name">${escapeHtml(item.name)}</div>
              <div class="shop-gear-sub">${escapeHtml(item.shopOnly ? 'Shop Exclusive' : item.unlockText)}</div>
              ${isEquipped
                ? `<button class="shop-gear-action is-equipped" type="button" disabled>Equipped ✓</button>`
                : isOwned
                  ? `<button class="shop-gear-action is-equip" type="button" data-shop-equip="${escapeHtml(key)}">Equip</button>`
                  : `<button class="shop-gear-action" type="button" data-buy-gear="${escapeHtml(key)}">Buy</button>`}
            </div>`;
        }).join('')}
      </div>`;
  };

  const clothingHtml = `
    ${renderClothingSection('Hats & Caps', 'hat', HATS)}
    ${renderClothingSection('Jackets & Hoodies', 'shirt', SHIRTS)}
    ${renderClothingSection('Trainers & Boots', 'shoes', SHOES)}
  `;

  body.innerHTML = `
    <div class="shop-hero">
      <div>
        <h3>Explorer Shop</h3>
        <p>Stock up on power-ups &amp; fresh outfits — tapping Buy adds straight to your items.</p>
      </div>
      <button class="shop-bag-pill" id="shop-open-bag-btn" type="button">🎒 Bag (${totalBag})</button>
    </div>

    <div class="subtab-bar" role="tablist">
      <button class="subtab-btn ${activeShopSection === 'consumables' ? 'active' : ''}" data-shop-sec="consumables" type="button">Consumables</button>
      <button class="subtab-btn ${activeShopSection === 'clothing' ? 'active' : ''}" data-shop-sec="clothing" type="button">Clothing</button>
    </div>

    ${activeShopSection === 'consumables' ? consumablesHtml : clothingHtml}
  `;

  body.querySelector('#shop-open-bag-btn')?.addEventListener('click', () => {
    closeDrawer();
    openItemsModal();
  });

  body.querySelectorAll('[data-shop-sec]').forEach((btn) => {
    btn.onclick = () => {
      activeShopSection = btn.dataset.shopSec;
      renderShopTab(body);
    };
  });

  body.querySelectorAll('[data-buy-item]').forEach((btn) => {
    btn.onclick = () => {
      buyShopItem(btn.dataset.buyItem, btn.dataset.buyQty);
      renderShopTab(body);
    };
  });

  body.querySelectorAll('[data-buy-gear]').forEach((btn) => {
    btn.onclick = () => {
      const [slot, gearId] = btn.dataset.buyGear.split(':');
      buyShopClothing(slot, gearId);
      renderShopTab(body);
    };
  });

  body.querySelectorAll('[data-shop-equip]').forEach((btn) => {
    btn.onclick = () => {
      const [slot, gearId] = btn.dataset.shopEquip.split(':');
      state.character = sanitizeCharacter({ ...state.character, [slot]: gearId });
      saveState(state);
      refreshPlayerCharacterVisuals();
      soundEngine.playDimToggle(false);
      renderShopTab(body);
    };
  });
}

function renderStyleTab(body) {
  state.character = sanitizeCharacter(state.character);
  const ctx = buildUnlockContext(state, ROADS);
  const unlockedSet = getUnlockedGearIds(ctx);
  const totalGear = HATS.length + SHIRTS.length + SHOES.length;
  const catalog = activeStyleSlot === 'hat' ? HATS : activeStyleSlot === 'shirt' ? SHIRTS : SHOES;

  const slotBody = activeStyleSlot === 'look'
    ? `
      <div class="section-heading">Character Style</div>
      <div class="gender-toggle-row">
        <button class="gender-btn ${state.character.gender !== 'female' ? 'active' : ''}" data-gender="male" type="button">♂ Male</button>
        <button class="gender-btn ${state.character.gender === 'female' ? 'active' : ''}" data-gender="female" type="button">♀ Female</button>
      </div>
      <div class="section-heading">Skin Tone</div>
      <div class="tone-row">
        ${SKIN_TONES.map((t) => `<button class="tone-dot ${state.character.skin === t.id ? 'active' : ''}" data-skin="${escapeHtml(t.id)}" style="background:${escapeHtml(t.hex)}" title="${escapeHtml(t.label)}" aria-label="Skin tone ${escapeHtml(t.label)}" type="button"></button>`).join('')}
      </div>
      <div class="section-heading">Hair Color</div>
      <div class="tone-row">
        ${HAIR_COLORS.map((h) => `<button class="tone-dot ${state.character.hair === h.id ? 'active' : ''}" data-hair="${escapeHtml(h.id)}" style="background:${escapeHtml(h.hex)}" title="${escapeHtml(h.label)}" aria-label="Hair color ${escapeHtml(h.label)}" type="button"></button>`).join('')}
      </div>`
    : `
      <div class="gear-grid">
        ${catalog.map((item) => {
          const isUnlocked = unlockedSet.has(`${activeStyleSlot}:${item.id}`);
          const isEquipped = state.character[activeStyleSlot] === item.id;
          const prog = item.progress(ctx);
          const pct = Math.min(100, Math.round((Math.min(prog.current, prog.target) / Math.max(1, prog.target)) * 100));
          const swatchBg = activeStyleSlot === 'shoes'
            ? `linear-gradient(180deg, ${item.color} 68%, ${item.sole} 68%)`
            : `linear-gradient(135deg, ${item.color} 62%, ${item.accent} 62%)`;
          return `
            <button class="gear-card ${isEquipped ? 'equipped' : ''} ${isUnlocked ? '' : 'locked'}" data-equip-slot="${escapeHtml(activeStyleSlot)}" data-equip-id="${escapeHtml(item.id)}" ${isUnlocked ? '' : 'disabled'} type="button">
              <div class="gear-preview-top">
                <span class="gear-swatch" style="background:${escapeHtml(swatchBg)}"></span>
                <span class="gear-status-tag">${isEquipped ? 'Equipped' : isUnlocked ? 'Tap to wear' : 'Locked'}</span>
              </div>
              <div class="gear-name">${escapeHtml(item.name)}</div>
              <div class="gear-req">${escapeHtml(item.unlockText)}</div>
              ${!isUnlocked && prog.target > 1 ? `
                <div class="county-bar" style="height:4px;margin-top:2px;">
                  <div class="county-bar-fill" style="width:${pct}%;background:var(--accent-amber);"></div>
                </div>
                <div style="font-family:var(--font-mono);font-size:10px;color:var(--text-dim);">${Math.min(prog.current, prog.target)} / ${prog.target} ${escapeHtml(prog.unit)}</div>
              ` : ''}
            </button>`;
        }).join('')}
      </div>`;

  body.innerHTML = `
    <div class="wardrobe-stage">
      <div class="wardrobe-pedestal">
        <div class="player-character walking">
          ${renderExplorerSvg(state.character, { size: 74, showShadow: true })}
        </div>
      </div>
      <div class="wardrobe-summary">
        <h3>Your Explorer</h3>
        <p>Walk more roads, towns &amp; Ulster weather to unlock hats, jackets &amp; shoes.</p>
        <span class="wardrobe-count-pill">${unlockedSet.size} / ${totalGear} Gear Unlocked</span>
      </div>
    </div>

    <div class="subtab-bar" role="tablist">
      <button class="subtab-btn ${activeStyleSlot === 'hat' ? 'active' : ''}" data-slot="hat" type="button">Hats</button>
      <button class="subtab-btn ${activeStyleSlot === 'shirt' ? 'active' : ''}" data-slot="shirt" type="button">Tops</button>
      <button class="subtab-btn ${activeStyleSlot === 'shoes' ? 'active' : ''}" data-slot="shoes" type="button">Shoes</button>
      <button class="subtab-btn ${activeStyleSlot === 'look' ? 'active' : ''}" data-slot="look" type="button">Look</button>
    </div>

    ${slotBody}
  `;

  body.querySelectorAll('[data-slot]').forEach((btn) => {
    btn.onclick = () => {
      activeStyleSlot = btn.dataset.slot;
      renderStyleTab(body);
    };
  });

  body.querySelectorAll('[data-equip-id]').forEach((btn) => {
    btn.onclick = () => {
      const slot = btn.dataset.equipSlot;
      const id = btn.dataset.equipId;
      if (!unlockedSet.has(`${slot}:${id}`)) return;
      state.character[slot] = id;
      markSettingsModified();
      saveState(state);
      refreshPlayerCharacterVisuals();
      soundEngine.unlock();
      soundEngine.playLandmarkDiscovered();
      renderStyleTab(body);
    };
  });

  body.querySelectorAll('[data-gender]').forEach((btn) => {
    btn.onclick = () => {
      state.character.gender = btn.dataset.gender === 'female' ? 'female' : 'male';
      markSettingsModified();
      saveState(state);
      refreshPlayerCharacterVisuals();
      soundEngine.playDimToggle(false);
      renderStyleTab(body);
    };
  });

  body.querySelectorAll('[data-skin]').forEach((btn) => {
    btn.onclick = () => {
      state.character.skin = btn.dataset.skin;
      markSettingsModified();
      saveState(state);
      refreshPlayerCharacterVisuals();
      renderStyleTab(body);
    };
  });

  body.querySelectorAll('[data-hair]').forEach((btn) => {
    btn.onclick = () => {
      state.character.hair = btn.dataset.hair;
      markSettingsModified();
      saveState(state);
      refreshPlayerCharacterVisuals();
      renderStyleTab(body);
    };
  });
}

function refreshPlayerCharacterVisuals() {
  updateMiniAvatar();
  lastScreenAvatarSig = '';
  syncScreenPlayerRig();
  if (playerMarker) {
    const ll = playerMarker.getLatLng();
    setPlayerMarker(ll.lat, ll.lng, currentHeading, isPlayerMoving);
  }
}

function renderBoardTab(body) {
  refreshGlobalBoard(body);
  const cloudRows = cloudBoardRows || (isSupabaseEnabled() ? loadCachedBoard() : null);
  const myName = String(currentSession?.displayName || currentSession?.username || '').trim().toLowerCase();
  let realEntries;
  if (cloudRows) {
    realEntries = cloudRows
      .filter((r) => !(currentSession && myName && String(r.username || '').trim().toLowerCase() === myName))
      .map((r, i) => ({
        id: `cloud-${i}`,
        displayName: String(r.username || 'Explorer').slice(0, 32),
        roadsCount: Math.max(0, Number(r.roads_walked) || 0),
        distanceKm: 0,
        xp: Math.max(0, Number(r.xp) || 0),
        streakDays: 0,
        character: null,
        isYou: false
      }));
    if (currentSession) {
      realEntries.push({
        id: currentSession.userId || 'me',
        displayName: String(currentSession.displayName || 'You').slice(0, 32),
        roadsCount: state.completedRoads.length,
        distanceKm: Number(state.totalDistanceKm) || 0,
        xp: Number(state.xp) || 0,
        streakDays: Number(state.streakDays) || 0,
        character: state.character,
        isYou: true
      });
    }
  } else {
    // Offline / Supabase unreachable: fall back to accounts saved on this device
    realEntries = getLeaderboardEntries(currentSession?.userId || null, state);
  }
  const entries = [...realEntries];

  if (!currentSession) {
    entries.push({
      id: 'guest-you',
      displayName: 'You (Guest)',
      roadsCount: state.completedRoads.length,
      distanceKm: Number(state.totalDistanceKm) || 0,
      xp: Number(state.xp) || 0,
      streakDays: Number(state.streakDays) || 0,
      character: state.character,
      isYou: true
    });
  }

  const metricKey = boardSort === 'roads' ? 'roadsCount' : boardSort === 'xp' ? 'xp' : 'distanceKm';
  entries.sort((a, b) => (b[metricKey] - a[metricKey]) || (b.roadsCount - a.roadsCount));

  const formatMetric = (e) => {
    if (boardSort === 'roads') return `${e.roadsCount} roads`;
    if (boardSort === 'xp') return `${e.xp.toLocaleString()} XP`;
    return formatDist(e.distanceKm);
  };

  const top3 = entries.slice(0, 3);
  const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);

  const podiumHtml = podiumOrder.map((entry) => {
    const rank = entries.indexOf(entry) + 1;
    const medal = rank === 1 ? '🥇 #1' : rank === 2 ? '🥈 #2' : '🥉 #3';
    return `
      <div class="podium-card rank-${rank}">
        <div class="podium-medal">${medal}</div>
        <div class="player-character" style="width:42px;height:42px;">
          ${renderExplorerSvg(entry.character || DEFAULT_CHARACTER, { size: 42, showShadow: false })}
        </div>
        <div class="podium-name">${escapeHtml(entry.displayName)}</div>
        <div class="podium-stat">${escapeHtml(formatMetric(entry))}</div>
      </div>`;
  }).join('');

  const listHtml = entries.map((entry, idx) => `
    <div class="board-row ${entry.isYou ? 'is-you' : ''}">
      <div class="board-rank">${idx + 1}</div>
      <div class="player-character" style="width:32px;height:32px;flex-shrink:0;">
        ${renderExplorerSvg(entry.character || DEFAULT_CHARACTER, { size: 32, showShadow: false })}
      </div>
      <div class="board-info">
        <div class="board-name-row">
          <span class="board-name">${escapeHtml(entry.displayName)}</span>
          ${entry.isYou ? '<span class="board-tag you">You</span>' : ''}
        </div>
        <div class="board-sub">${entry.roadsCount} roads · ${escapeHtml(formatDist(entry.distanceKm))}${entry.streakDays ? ` · 🔥${entry.streakDays}d` : ''}</div>
      </div>
      <div class="board-score">${escapeHtml(formatMetric(entry))}</div>
    </div>`).join('');

  const yourRank = Math.max(1, entries.findIndex((e) => e.isYou) + 1);
  const above = yourRank > 1 ? entries[yourRank - 2] : null;
  const isSolo = entries.length <= 1;
  const gapMsg = isSolo
    ? 'Real players only — you’re the first explorer here!'
    : above
      ? `Walk ${boardSort === 'roads' ? `${Math.max(1, above.roadsCount - entries[yourRank - 1].roadsCount)} more roads` : boardSort === 'xp' ? `${Math.max(1, above.xp - entries[yourRank - 1].xp).toLocaleString()} more XP` : formatDist(Math.max(0.05, above.distanceKm - entries[yourRank - 1].distanceKm))} to pass ${escapeHtml(above.displayName)}!`
      : 'You are #1 on the leaderboard! Keep the crown!';

  const emptyInviteHtml = isSolo
    ? `
      <div class="site-card" style="text-align:center;padding:16px 14px;">
        <div style="font-size:24px;margin-bottom:6px;">👟</div>
        <div class="award-title" style="justify-content:center;">No other players yet</div>
        <div class="award-desc" style="margin-top:4px;">Sign up or create profiles on this device to compare real walks with friends and family.</div>
      </div>`
    : '';

  body.innerHTML = `
    <div class="challenge-card" style="background:rgba(245,158,11,0.09);border-color:rgba(245,158,11,0.35);">
      <div>
        <div class="challenge-kicker">Your Position · #${yourRank} of ${entries.length}</div>
        <div class="challenge-name">${gapMsg}</div>
      </div>
    </div>

    <div class="subtab-bar three" role="tablist">
      <button class="subtab-btn ${boardSort === 'distance' ? 'active' : ''}" data-sort="distance" type="button">Distance</button>
      <button class="subtab-btn ${boardSort === 'roads' ? 'active' : ''}" data-sort="roads" type="button">Roads</button>
      <button class="subtab-btn ${boardSort === 'xp' ? 'active' : ''}" data-sort="xp" type="button">XP</button>
    </div>

    ${top3.length >= 2 ? `<div class="podium-grid">${podiumHtml}</div>` : ''}
    <div class="board-list">${listHtml}</div>
    ${emptyInviteHtml}
    <p class="board-note">${cloudRows ? 'Global leaderboard — top 50 explorers by XP. Log in to sync your own score.' : 'Offline — showing accounts saved on this device. Global rankings return when you are back online.'}</p>
  `;

  body.querySelectorAll('[data-sort]').forEach((btn) => {
    btn.onclick = () => {
      boardSort = btn.dataset.sort;
      renderBoardTab(body);
    };
  });
}

function renderRoadsTab(body) {
  const q = roadsSearch.trim().toLowerCase();
  const doneSet = new Set(state.completedRoads);
  const filtered = ROADS.filter((r) => {
    const isDone = doneSet.has(r.id);
    if (roadsFilter === 'done' && !isDone) return false;
    if (roadsFilter === 'todo' && isDone) return false;
    if (roadsAreaFilter !== 'all' && r.county !== roadsAreaFilter && r.area !== roadsAreaFilter) return false;
    if (q && !`${r.code} ${r.name} ${r.area} ${r.county || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const stampsOwned = Number(state.items?.road_stamp) || 0;
  const shown = filtered.slice(0, 120);
  const listHtml = shown.map((road) => {
    const isDone = doneSet.has(road.id);
    const ratio = getRoadRatio(road);
    const pct = Math.round(ratio * 100);
    const canStamp = !isDone && ratio >= 0.75;
    const statusTxt = isDone ? 'Completed ✓' : pct > 0 ? `${pct}% walked` : 'Unexplored';
    return `
      <div class="road-item ${isDone ? 'done' : ''}">
        <div style="min-width:0;">
          <div class="road-title"><span class="road-code">${escapeHtml(road.code)}</span>${escapeHtml(road.name)}</div>
          <div class="road-meta">${escapeHtml(road.county || road.area)} · ${escapeHtml(formatDist(road.lengthKm))} · ${statusTxt}</div>
        </div>
        <div class="road-actions">
          ${canStamp ? `<button class="road-stamp-btn inline" data-stamp-road="${escapeHtml(road.id)}" ${stampsOwned <= 0 ? 'disabled' : ''} type="button">💮 Stamp</button>` : ''}
          <button class="mini-btn ${isDone ? '' : 'accent'}" data-guide="${escapeHtml(road.id)}" type="button">${isDone ? 'View' : 'Target'}</button>
        </div>
      </div>`;
  }).join('');

  body.innerHTML = `
    <input type="search" id="road-search-input" class="search-input" placeholder="Search ${ROADS.length.toLocaleString()} NI roads, estates &amp; cul-de-sacs…" value="${escapeHtml(roadsSearch)}" />
    <div class="filter-row">
      <button class="chip ${roadsFilter === 'all' ? 'active' : ''}" data-filter="all" type="button">All (${ROADS.length.toLocaleString()})</button>
      <button class="chip ${roadsFilter === 'todo' ? 'active' : ''}" data-filter="todo" type="button">Left (${(ROADS.length - state.completedRoads.length).toLocaleString()})</button>
      <button class="chip ${roadsFilter === 'done' ? 'active' : ''}" data-filter="done" type="button">Done (${state.completedRoads.length.toLocaleString()})</button>
    </div>
    <div class="filter-row">
      <button class="chip ${roadsAreaFilter === 'all' ? 'active' : ''}" data-area="all" type="button">All NI</button>
      ${NI_COUNTIES.map((c) => `<button class="chip ${roadsAreaFilter === c.name ? 'active' : ''}" data-area="${escapeHtml(c.name)}" type="button">${escapeHtml(c.shortName)}</button>`).join('')}
    </div>
    <div style="display:flex;flex-direction:column;gap:8px;">
      ${listHtml || '<p style="color:var(--text-muted);font-size:13px;">No roads match your filter.</p>'}
      ${filtered.length > shown.length ? `<p style="color:var(--text-muted);font-size:11.5px;text-align:center;">Showing first ${shown.length} of ${filtered.length.toLocaleString()} streets — use search to filter.</p>` : ''}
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
  body.querySelectorAll('[data-stamp-road]').forEach((btn) => {
    btn.onclick = () => {
      const road = ROADS.find((r) => r.id === btn.dataset.stampRoad);
      if (road && useRoadStampOnRoad(road)) renderRoadsTab(body);
    };
  });
  body.querySelectorAll('[data-guide]').forEach((btn) => {
    btn.onclick = () => {
      const road = ROADS.find((r) => r.id === btn.dataset.guide);
      if (road) {
        closeDrawer();
        guideToRoad(road, true);
      }
    };
  });
}

function renderAwardsTab(body) {
  const toggleHtml = `
    <div class="subtab-bar two" role="tablist">
      <button class="subtab-btn ${activeAwardsView === 'trophies' ? 'active' : ''}" data-awview="trophies" type="button">Trophies (${state.unlockedAchievements.length}/${ACHIEVEMENTS.length})</button>
      <button class="subtab-btn ${activeAwardsView === 'sites' ? 'active' : ''}" data-awview="sites" type="button">Landmarks (${state.discoveredLandmarks.length}/${LOCAL_LANDMARKS.length})</button>
    </div>`;

  if (activeAwardsView === 'sites') {
    body.innerHTML = toggleHtml + LOCAL_LANDMARKS.map((lm) => {
      const found = state.discoveredLandmarks.includes(lm.id);
      return `
        <div class="site-card ${found ? 'discovered' : ''}">
          <div class="award-top">
            <div class="award-title">${found ? '★ ' : ''}${found ? escapeHtml(lm.name) : 'Undiscovered Landmark'}</div>
            <div class="award-xp">${escapeHtml(lm.area)}</div>
          </div>
          <div class="award-desc">${found ? escapeHtml(lm.fact) : 'Walk closer to reveal this hidden local site through the fog.'}</div>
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
          setTimeout(() => openLandmarkModal(lm), 750);
        }
      };
    });
  } else {
    const unlockedCount = state.unlockedAchievements.length;
    const todoCount = Math.max(0, ACHIEVEMENTS.length - unlockedCount);
    const filterHtml = `
      <div class="subtab-bar three" role="tablist" style="margin-top:-2px;">
        <button class="subtab-btn ${awardsFilter === 'all' ? 'active' : ''}" data-awfilter="all" type="button">All (${ACHIEVEMENTS.length})</button>
        <button class="subtab-btn ${awardsFilter === 'unlocked' ? 'active' : ''}" data-awfilter="unlocked" type="button">Unlocked (${unlockedCount})</button>
        <button class="subtab-btn ${awardsFilter === 'todo' ? 'active' : ''}" data-awfilter="todo" type="button">Next Up (${todoCount})</button>
      </div>`;

    const list = ACHIEVEMENTS
      .map((ach) => {
        const unlocked = state.unlockedAchievements.includes(ach.id);
        const prog = unlocked ? ach.target : Math.min(ach.target, getAchievementProgress(ach));
        const pct = Math.round((prog / ach.target) * 100);
        return { ach, unlocked, prog, pct };
      })
      .filter((item) => {
        if (awardsFilter === 'unlocked') return item.unlocked;
        if (awardsFilter === 'todo') return !item.unlocked;
        return true;
      });

    if (awardsFilter === 'todo') {
      list.sort((a, b) => b.pct - a.pct);
    }

    const cardsHtml = list.length
      ? list.map(({ ach, unlocked, prog, pct }) => `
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
        </div>`).join('')
      : `<div class="site-card" style="text-align:center;padding:18px 14px;"><div class="award-desc">${awardsFilter === 'unlocked' ? 'No trophies unlocked yet — step outside and discover your first road!' : 'Every single trophy unlocked! Legend!'}</div></div>`;

    body.innerHTML = toggleHtml + filterHtml + cardsHtml;

    body.querySelectorAll('[data-awfilter]').forEach((btn) => {
      btn.onclick = () => {
        awardsFilter = btn.dataset.awfilter;
        renderAwardsTab(body);
      };
    });
  }

  body.querySelectorAll('[data-awview]').forEach((btn) => {
    btn.onclick = () => {
      activeAwardsView = btn.dataset.awview;
      renderAwardsTab(body);
    };
  });
}

function renderSettingsTab(body) {
  const s = state.settings;
  const swatches = ['#ef4444', '#f97316', '#f59e0b', '#10b981'];
  const themeCards = MAP_THEMES.map((t) => `
    <button class="theme-card ${s.mapTheme === t.id ? 'active' : ''}" data-map-theme="${escapeHtml(t.id)}" type="button">
      <strong>${escapeHtml(t.label)}</strong>
      <span>${escapeHtml(t.desc)}</span>
    </button>`).join('');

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

        <div class="setting-row" style="border-top:1px solid rgba(255,255,255,0.06);padding-top:10px;margin-top:4px;">
          <div>
            <div class="setting-label" style="color:#fca5a5;">Delete Account</div>
            <div class="setting-sub">Permanently erase your account &amp; saved progress</div>
          </div>
          <button class="btn-danger" id="account-delete-btn" type="button" style="padding:6px 10px;font-size:11.5px;">Delete</button>
        </div>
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

    <div class="section-heading">Map Style</div>
    <div class="theme-grid">${themeCards}</div>

    <div class="section-heading">Walking Goals &amp; Leaderboard</div>
    <div class="setting-group">
      <div class="setting-row">
        <div>
          <div class="setting-label">Distance Milestone Goal</div>
          <div class="setting-sub">${s.weeklyGoalKm || 10} km target bar on Stats</div>
        </div>
        <select id="opt-goal" class="setting-select">
          ${[5, 10, 20, 35, 50, 100].map((v) => `<option value="${v}" ${(s.weeklyGoalKm || 10) === v ? 'selected' : ''}>${v} km</option>`).join('')}
        </select>
      </div>
    </div>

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
          <div class="setting-sub">${s.gpsToleranceMeters || 14} m off-road wiggle room</div>
        </div>
        <input type="range" id="opt-tolerance" min="6" max="30" step="2" value="${s.gpsToleranceMeters || 14}" />
      </div>

      <div class="setting-row">
        <div>
          <div class="setting-label">Auto-Center on Character</div>
          <div class="setting-sub">Keep map centered while walking</div>
        </div>
        <label class="toggle"><input type="checkbox" id="opt-follow" ${followPlayer ? 'checked' : ''}><span class="toggle-track"></span></label>
      </div>
    </div>

    <div class="section-heading">Feedback &amp; Audio</div>
    <div class="setting-group">
      <div class="setting-row">
        <div>
          <div class="setting-label">Background Music</div>
          <div class="setting-sub">Chill copyright-free ambient soundtrack</div>
        </div>
        <label class="toggle"><input type="checkbox" id="opt-music" ${s.musicEnabled !== false ? 'checked' : ''}><span class="toggle-track"></span></label>
      </div>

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
    </div>

    <div class="section-heading">Battery &amp; Offline Assets</div>
    <div class="setting-group">
      <div class="setting-row">
        <div>
          <div class="setting-label">Eco Battery Mode</div>
          <div class="setting-sub">Lower FPS, DPR &amp; shadows for longer walks</div>
        </div>
        <label class="toggle"><input type="checkbox" id="opt-eco" ${s.batteryEcoMode ? 'checked' : ''}><span class="toggle-track"></span></label>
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

    <div class="offline-pack-card">
      <div class="setting-label" style="display:flex;align-items:center;gap:6px;">📥 Download Full Game (Offline &amp; Low Battery)</div>
      <div id="offline-status" class="setting-sub">Checking offline storage…</div>
      <div id="offline-progress-wrap" class="offline-progress-track hidden">
        <div id="offline-progress-fill" class="offline-progress-fill" style="width:0%;"></div>
      </div>
      <div class="btn-row" style="margin-top:4px;flex-wrap:wrap;">
        <button class="mini-btn accent" id="download-full-game-btn" type="button">Download Full Game (All NI)</button>
        <button class="mini-btn" id="download-offline-btn" type="button">20-Mi Local Pack</button>
        <button class="mini-btn hidden" id="cancel-offline-btn" type="button">Cancel</button>
        <button class="mini-btn" id="clear-offline-btn" type="button">Clear</button>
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
          <div class="setting-sub">Live local rain, snow &amp; mist over map</div>
        </div>
        <label class="toggle"><input type="checkbox" id="opt-weather" ${s.weatherEffects ? 'checked' : ''}><span class="toggle-track"></span></label>
      </div>

      <div class="setting-row">
        <div>
          <div class="setting-label">Exploration Fog</div>
          <div class="setting-sub">${Math.round(s.fogOpacity * 100)}% (hides unexplored map until walked)</div>
        </div>
        <input type="range" id="opt-fog" min="0.4" max="0.98" step="0.02" value="${s.fogOpacity}" />
      </div>

      <div class="setting-row">
        <div>
          <div class="setting-label">Reveal Radius</div>
          <div class="setting-sub">${s.revealRadiusMeters} m clear halo</div>
        </div>
        <input type="range" id="opt-radius" min="8" max="60" step="2" value="${s.revealRadiusMeters}" />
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
    </div>

    <div class="section-heading">Road Data &amp; Backup</div>
    <div class="btn-row">
      <button class="mini-btn accent" id="refresh-osm-btn" type="button">Refresh OSM Roads</button>
      <button class="mini-btn" id="export-btn" type="button">Export JSON</button>
      <button class="mini-btn" id="import-btn" type="button">Import JSON</button>
      <button class="btn-danger" id="reset-btn" type="button">Reset Progress</button>
    </div>
    <input type="file" id="import-file" accept=".json,application/json" class="hidden" />

    <div class="section-heading">Legal &amp; About</div>
    <div class="setting-group">
      <div class="setting-row">
        <div>
          <div class="setting-label">NI Roads 3D · v1.0.0</div>
          <div class="setting-sub">All 6 Counties of Northern Ireland · OpenStreetMap Data</div>
        </div>
        <div style="display:flex;gap:8px;">
          <a class="mini-btn" href="./privacy.html" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">Privacy</a>
          <a class="mini-btn" href="./terms.html" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">Terms</a>
        </div>
      </div>
    </div>
  `;

  body.querySelectorAll('[data-map-theme]').forEach((btn) => {
    btn.onclick = () => {
      s.mapTheme = btn.dataset.mapTheme;
      applyMapTheme(s.mapTheme);
      updateRoadStyles();
      markSettingsModified();
      saveState(state);
      renderSettingsTab(body);
    };
  });

  body.querySelector('#opt-goal').onchange = (e) => {
    s.weeklyGoalKm = parseInt(e.target.value, 10) || 10;
    markSettingsModified();
    saveState(state);
    renderSettingsTab(body);
  };

  const logoutBtn = body.querySelector('#account-logout-btn');
  if (logoutBtn) {
    logoutBtn.onclick = async () => {
      clearTargetRoad();
      if (currentSession) {
        saveAccountState(currentSession.userId, state);
        if (currentSession.provider === 'supabase' && isSupabaseEnabled()) {
          await sbSaveProfile(currentSession, state, getTermsAcceptedAtIso()).catch(() => {});
          await sbLogout();
        }
      }
      logoutUser();
      currentSession = null;
      sessionRoadsCompleted = 0;
      clearGuestState();
      state = createDefaultState();
      ensureDailyChallenge(state, ROADS);
      ensureTodayCounters();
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
  if (toggleRecBtn && currentSession?.provider === 'supabase') {
    toggleRecBtn.classList.add('hidden');
  }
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
        const newPw = body.querySelector('#acct-new-pw').value;
        if (currentSession.provider === 'supabase' && isSupabaseEnabled()) {
          currentSession = await sbUpdatePassword(newPw);
        } else {
          currentSession = await changePassword({
            userId: currentSession.userId,
            currentPassword: body.querySelector('#acct-curr-pw').value,
            newPassword: newPw
          });
        }
        body.querySelector('#acct-curr-pw').value = '';
        body.querySelector('#acct-new-pw').value = '';
        msg.textContent = 'Password updated successfully.';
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

  const deleteAcctBtn = body.querySelector('#account-delete-btn');
  if (deleteAcctBtn && currentSession) {
    deleteAcctBtn.onclick = async () => {
      const ok = window.confirm(
        `Permanently delete account "${currentSession.displayName || currentSession.username}" and all saved exploration progress? This cannot be undone.`
      );
      if (!ok) return;
      if (currentSession.provider === 'supabase' && isSupabaseEnabled()) {
        await sbDeleteProfile(currentSession.userId).catch(() => {});
        await sbLogout();
      }
      deleteAccount(currentSession.userId);
      currentSession = null;
      state = createDefaultState();
      ensureDailyChallenge(state, ROADS);
      applyStateToUI();
      closeDrawer();
      openAuthGate('login');
      showToast({
        type: 'landmark',
        icon: '🗑',
        kicker: 'Account Deleted',
        title: 'Your account & saved data were permanently removed.'
      });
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
  const musicToggle = body.querySelector('#opt-music');
  if (musicToggle) {
    musicToggle.onchange = (e) => {
      s.musicEnabled = e.target.checked;
      soundEngine.setMusicEnabled(s.musicEnabled);
      markSettingsModified();
      saveState(state);
    };
  }
  const ecoToggle = body.querySelector('#opt-eco');
  if (ecoToggle) {
    ecoToggle.onchange = (e) => {
      s.batteryEcoMode = e.target.checked;
      applyEcoMode(s.batteryEcoMode);
      markSettingsModified();
      saveState(state);
      showToast({
        type: 'landmark',
        icon: '🔋',
        kicker: 'Battery Optimization',
        title: s.batteryEcoMode ? 'Eco Mode enabled (lower FPS & GPU)' : 'Full 3D graphics enabled'
      });
    };
  }
  const dlFullBtn = body.querySelector('#download-full-game-btn');
  const dlBtn = body.querySelector('#download-offline-btn');
  const dlCancelBtn = body.querySelector('#cancel-offline-btn');
  const dlClearBtn = body.querySelector('#clear-offline-btn');
  const dlStatus = body.querySelector('#offline-status');
  const dlBarWrap = body.querySelector('#offline-progress-wrap');
  const dlBarFill = body.querySelector('#offline-progress-fill');
  let dlController = null;

  const formatOfflineSummary = (st) => {
    if (!st.supported) return 'Offline caching unavailable in this browser.';
    if (st.tileCount <= 0 && st.buildingCount <= 0 && !st.meta?.fullGameDownloaded) {
      return `Download the full game (app shell, all 6 NI counties' roads & cul-de-sacs, 3D buildings & map tiles) for minimum battery usage while playing.`;
    }
    const me = getPlayerPos();
    const inRange = st.meta ? isInsideOfflineRange(me[0], me[1], st.meta) : true;
    const distMi = st.meta ? distanceFromOfflinePackMiles(me[0], me[1], st.meta) : null;
    const fullBadge = st.meta?.fullGameDownloaded
      ? `Full NI game saved (${st.meta.countiesCached || loadedCountyIds.size || 6} counties · ${(st.meta.roadCount || ROADS.length).toLocaleString()} roads) · `
      : '';
    const rangeNote = !st.meta
      ? 'Cached locally.'
      : inRange
        ? `In ${st.meta.radiusMiles || OFFLINE_RADIUS_MILES}-mi offline range${distMi !== null ? ` (${distMi.toFixed(1)} mi from center)` : ''}.`
        : `Outside ${st.meta.radiusMiles || OFFLINE_RADIUS_MILES}-mi local ring (${distMi?.toFixed(1) || '?'} mi away) — streaming live.`;
    return `${fullBadge}${st.tileCount} tiles + ${st.buildingCount} building blocks · ${rangeNote}`;
  };

  if (dlStatus) {
    getOfflineCacheStats().then((st) => {
      if (!st.supported) {
        if (dlBtn) dlBtn.disabled = true;
        if (dlFullBtn) dlFullBtn.disabled = true;
      }
      dlStatus.textContent = formatOfflineSummary(st);
    });
  }
  if (dlCancelBtn) {
    dlCancelBtn.onclick = () => {
      dlController?.abort();
    };
  }
  if (dlFullBtn) {
    dlFullBtn.onclick = async () => {
      dlFullBtn.disabled = true;
      if (dlBtn) dlBtn.disabled = true;
      dlFullBtn.textContent = 'Downloading Full Game…';
      dlCancelBtn?.classList.remove('hidden');
      dlBarWrap?.classList.remove('hidden');
      dlController = new AbortController();
      const theme = getMapThemeMeta(s.mapTheme);
      const center = getPlayerPos();
      try {
        const res = await downloadFullGameOffline({
          center,
          themeUrl: theme.url,
          themeSubdomains: theme.subdomains,
          themeId: theme.id,
          signal: dlController.signal,
          onFetchAllRoads: async (onStep, sig) => {
            let countiesCached = 0;
            for (let i = 0; i < NI_COUNTIES.length; i++) {
              if (sig?.aborted) break;
              const c = NI_COUNTIES[i];
              onStep?.({ index: i, total: NI_COUNTIES.length, label: `Caching ${c.name} roads & cul-de-sacs…` });
              if (!loadedCountyIds.has(c.id)) {
                let roads = await fetchBundledCountyRoads(c.id, sig);
                if (!roads || !roads.length) {
                  roads = await fetchRoadsForCounty(c.id, null, sig);
                }
                if (roads && roads.length) {
                  mergeRoadsIntoNetwork(roads, c.id, null);
                }
              }
              if (loadedCountyIds.has(c.id)) countiesCached++;
            }
            onStep?.({ index: NI_COUNTIES.length, total: NI_COUNTIES.length, label: `All ${countiesCached} NI counties cached!` });
            return {
              countiesCached,
              roadCount: ROADS.length
            };
          },
          onFetchBuildings: async (sig) => {
            const bldCount = buildings3d
              ? await buildings3d.prefetchArea(center[0], center[1], sig).catch(() => 0)
              : 0;
            return { buildingTiles: bldCount || 0 };
          },
          onProgress: ({ label, pct }) => {
            if (dlStatus) dlStatus.textContent = `${label} (${pct}%)`;
            if (dlBarFill) dlBarFill.style.width = `${pct}%`;
          }
        });
        if (res.cancelled) {
          if (dlStatus) dlStatus.textContent = `Full-game download paused (${res.tileCount} tiles & ${ROADS.length.toLocaleString()} roads saved).`;
        } else {
          const st = await getOfflineCacheStats();
          if (dlStatus) dlStatus.textContent = formatOfflineSummary(st);
          showToast({
            type: 'achievement',
            icon: '📥',
            kicker: 'Full Game Downloaded!',
            title: `${ROADS.length.toLocaleString()} NI roads + ${res.tileCount} tiles cached`,
            meta: 'Low-battery offline mode ready across Northern Ireland'
          });
        }
      } catch (err) {
        if (dlStatus) dlStatus.textContent = err?.message || 'Could not finish full-game download.';
      } finally {
        dlController = null;
        dlFullBtn.disabled = false;
        if (dlBtn) dlBtn.disabled = false;
        dlFullBtn.textContent = 'Download Full Game (All NI)';
        dlCancelBtn?.classList.add('hidden');
      }
    };
  }
  if (dlBtn) {
    dlBtn.onclick = async () => {
      dlBtn.disabled = true;
      if (dlFullBtn) dlFullBtn.disabled = true;
      dlBtn.textContent = 'Downloading…';
      dlCancelBtn?.classList.remove('hidden');
      dlBarWrap?.classList.remove('hidden');
      dlController = new AbortController();
      const theme = getMapThemeMeta(s.mapTheme);
      const center = getPlayerPos();
      try {
        const res = await downloadOfflinePack({
          center,
          themeUrl: theme.url,
          themeSubdomains: theme.subdomains,
          themeId: theme.id,
          radiusMiles: OFFLINE_RADIUS_MILES,
          signal: dlController.signal,
          onExtraFetch: async (sig) => {
            const [, bldCount] = await Promise.all([
              loadLocalRoadsNetwork(false).catch(() => {}),
              buildings3d ? buildings3d.prefetchArea(center[0], center[1], sig).catch(() => 0) : Promise.resolve(0)
            ]);
            return { buildingTiles: bldCount || 0 };
          },
          onProgress: ({ label, pct }) => {
            if (dlStatus) dlStatus.textContent = `${label} (${pct}%)`;
            if (dlBarFill) dlBarFill.style.width = `${pct}%`;
          }
        });
        if (res.cancelled) {
          if (dlStatus) dlStatus.textContent = `Download paused (${res.tileCount} tiles saved so far).`;
        } else {
          const st = await getOfflineCacheStats();
          if (dlStatus) dlStatus.textContent = formatOfflineSummary(st);
          showToast({
            type: 'achievement',
            icon: '📥',
            kicker: `${OFFLINE_RADIUS_MILES}-Mile Offline Pack Ready`,
            title: `${res.tileCount} tiles + ${res.buildingCount} building blocks saved`
          });
        }
      } catch (err) {
        if (dlStatus) dlStatus.textContent = err?.message || 'Could not finish offline download.';
      } finally {
        dlController = null;
        dlBtn.disabled = false;
        if (dlFullBtn) dlFullBtn.disabled = false;
        dlBtn.textContent = '20-Mi Local Pack';
        dlCancelBtn?.classList.add('hidden');
      }
    };
  }
  if (dlClearBtn) {
    dlClearBtn.onclick = async () => {
      dlController?.abort();
      await Promise.all([
        clearOfflineTiles(),
        clearAllCachedCountyRoads().catch(() => false)
      ]);
      loadedCountyIds.clear();
      if (dlStatus) dlStatus.textContent = 'Offline game cache cleared. Tiles, roads & buildings load live while playing.';
      if (dlBarFill) dlBarFill.style.width = '0%';
      dlBarWrap?.classList.add('hidden');
    };
  }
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
  body.querySelector('#opt-fog').oninput = (e) => {
    s.fogOpacity = parseFloat(e.target.value);
    fog.setOpacity(s.fogOpacity);
    markSettingsModified();
    saveState(state);
  };
  body.querySelector('#opt-radius').oninput = (e) => {
    s.revealRadiusMeters = parseInt(e.target.value, 10);
    fog.setDefaultRadius(getEffectiveRevealRadius());
    syncExplorerRing();
    markSettingsModified();
    saveState(state);
  };
  body.querySelectorAll('[data-color]').forEach((sw) => {
    sw.onclick = () => {
      s.roadColor = sanitizeHexColor(sw.dataset.color);
      updateRoadStyles();
      refreshPlayerCharacterVisuals();
      markSettingsModified();
      saveState(state);
      renderSettingsTab(body);
    };
  });
  body.querySelector('#opt-units').onchange = (e) => {
    s.units = e.target.value === 'mi' ? 'mi' : 'km';
    markSettingsModified();
    saveState(state);
    updateHudStats();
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
    a.download = 'ni-roads-3d-backup.json';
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
        ensureTodayCounters();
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
      : 'Reset all NI Roads 3D progress, cleared fog, and achievements?';
    if (!confirm(label)) return;
    clearTargetRoad();
    sessionRoadsCompleted = 0;
    state = createDefaultState();
    ensureDailyChallenge(state, ROADS);
    ensureTodayCounters();
    saveState(state);
    applyStateToUI();
    renderSettingsTab(body);
  };
}

function applyStateToUI() {
  const s = state.settings;
  soundEngine.setEnabled(s.soundEnabled);
  soundEngine.setMusicEnabled(s.musicEnabled !== false);
  applyEcoMode(Boolean(s.batteryEcoMode));
  if (weather) {
    weather.setEnabled(s.weatherEffects);
  }
  if (sensors) {
    sensors.setBatterySaverAuto(s.batterySaverAuto);
  }
  followPlayer = s.followPlayer !== false;
  $('recenter-btn')?.classList.toggle('active', followPlayer);
  if (fog) {
    fog.setOpacity(s.fogOpacity);
    fog.setDefaultRadius(getEffectiveRevealRadius());
  }
  if (map) {
    applyMapTheme(s.mapTheme);
    updateRoadStyles();
    renderLandmarks();
    if (!Array.isArray(state.revealedPoints) || state.revealedPoints.length === 0) {
      const p = getPlayerPos();
      state.revealedPoints = [[Number(p[0].toFixed(5)), Number(p[1].toFixed(5)), getEffectiveRevealRadius()]];
    }
    syncFogData();
    syncExplorerRing();
    updateMapTilt();
    refreshPlayerCharacterVisuals();
  }
  startBuffTimerIfNeeded();
  updateHudStats();
  refreshDrawerIfOpen();
}

// ── Explorer Level, XP & Travel Pets Full-Screen Pop-up ──────────────────────
function openProfileModal(view = 'overview') {
  profileModalView = view;
  const overlay = $('profile-modal');
  if (!overlay) return;
  renderProfileModal();
  overlay.classList.remove('hidden');
}

function closeProfileModal() {
  $('profile-modal')?.classList.add('hidden');
}

function equipTravelPet(petId) {
  if (petId === null) {
    state.equippedPet = null;
    saveState(state);
    refreshPlayerCharacterVisuals();
    soundEngine.playDimToggle(false);
    renderProfileModal();
    return;
  }
  const pet = findPet(petId);
  if (!pet) return;
  const unlocked = getUnlockedPetIds(buildPetContext(state));
  if (!unlocked.has(pet.id)) return;
  state.equippedPet = pet.id;
  saveState(state);
  refreshPlayerCharacterVisuals();
  soundEngine.playLandmarkDiscovered();
  vibrate(30);
  showToast({
    type: 'landmark',
    icon: '🐾',
    title: `${pet.name} is walking with you!`,
    meta: `${pet.species} equipped beside your explorer`
  });
  profileModalView = 'overview';
  renderProfileModal();
}

function renderProfileModal() {
  const body = $('profile-modal-body');
  if (!body) return;

  const lvl = getLevelInfo(state.xp);
  const petCtx = buildPetContext(state);
  const unlockedPets = getUnlockedPetIds(petCtx);
  const equippedPet = state.equippedPet && unlockedPets.has(state.equippedPet) ? findPet(state.equippedPet) : null;
  const xpActive = getXpMultiplier(state) > 1;

  if (profileModalView === 'pets') {
    body.innerHTML = `
      <div class="pets-picker-header">
        <button id="pets-back-btn" class="pets-back-btn" type="button">← Back</button>
        <h3 class="pets-picker-title">Travel Pets</h3>
      </div>
      <p class="pets-picker-sub">Complete major exploring achievements to unlock companions that walk beside you on the map (${unlockedPets.size} / ${TRAVEL_PETS.length} unlocked).</p>
      <div class="pets-list">
        ${TRAVEL_PETS.map((pet) => {
          const isUnlocked = unlockedPets.has(pet.id);
          const isEquipped = equippedPet && equippedPet.id === pet.id;
          const prog = pet.progress(petCtx);
          const pct = Math.min(100, Math.round((Math.min(prog.current, prog.target) / Math.max(1, prog.target)) * 100));
          return `
            <div class="pet-card ${isEquipped ? 'equipped' : isUnlocked ? 'unlocked' : 'locked'}">
              <div class="pet-art-wrap">${renderPetSvg(pet.id, { size: 48, showShadow: false })}</div>
              <div class="pet-info">
                <div class="pet-name-row">
                  <span class="pet-name">${escapeHtml(pet.name)}</span>
                  <span class="pet-species-tag">${escapeHtml(pet.species)}</span>
                </div>
                <div class="pet-req">🏆 ${escapeHtml(pet.achievementTitle)} · ${escapeHtml(pet.unlockText)}</div>
                ${!isUnlocked ? `
                  <div class="pet-prog-track"><div class="pet-prog-fill" style="width:${pct}%"></div></div>
                  <div class="pet-prog-text">${Math.min(prog.current, prog.target)} / ${prog.target} ${escapeHtml(prog.unit)}</div>
                ` : ''}
              </div>
              ${isEquipped
                ? `<button class="pet-action-btn is-equipped" type="button" data-pet-unequip="1">Remove</button>`
                : isUnlocked
                  ? `<button class="pet-action-btn" type="button" data-pet-equip="${escapeHtml(pet.id)}">Equip</button>`
                  : `<button class="pet-action-btn" type="button" disabled>Locked</button>`}
            </div>`;
        }).join('')}
      </div>
    `;

    body.querySelector('#pets-back-btn')?.addEventListener('click', () => {
      profileModalView = 'overview';
      renderProfileModal();
    });
    body.querySelectorAll('[data-pet-equip]').forEach((btn) => {
      btn.onclick = () => equipTravelPet(btn.dataset.petEquip);
    });
    body.querySelectorAll('[data-pet-unequip]').forEach((btn) => {
      btn.onclick = () => equipTravelPet(null);
    });
    return;
  }

  // Overview screen: Large Level & XP bar + Center Travel Pet slot + Daily Comeback Bonus & Daily Quests
  const doneRoads = state.completedRoads.length;
  const totalRoads = ROADS.length;
  const roadsPct = totalRoads ? Math.round((doneRoads / totalRoads) * 100) : 0;
  const bonus = getDailyBonusStatus();
  const bonusItem = findItem(bonus.reward.itemId);
  const quests = getDailyQuests();

  const dailyBonusHtml = !bonus.claimedToday
    ? `
      <div class="daily-bonus-card">
        <div>
          <div class="daily-bonus-title">🎁 Day ${bonus.nextDay} Comeback Bonus Ready!</div>
          <div class="daily-bonus-sub">+${bonus.reward.xp} XP${bonusItem ? ` &amp; +${bonus.reward.qty} ${escapeHtml(bonusItem.name)}` : ''}</div>
        </div>
        <button id="claim-daily-bonus-btn" class="daily-claim-btn" type="button">Claim</button>
      </div>`
    : `
      <div class="daily-bonus-card" style="opacity:0.78;">
        <div>
          <div class="daily-bonus-title">✓ Day ${bonus.nextDay} Bonus Claimed</div>
          <div class="daily-bonus-sub">Come back tomorrow for Day ${(bonus.nextDay % 7) + 1} rewards!</div>
        </div>
      </div>`;

  const questsHtml = `
    <div class="daily-quests-box">
      <div class="daily-quests-title">⚡ Today’s Explorer Quests</div>
      ${quests.map((q) => {
        const rewardItem = findItem(q.itemId);
        return `
          <div class="daily-quest-row">
            <div>
              <div class="daily-quest-name">${escapeHtml(q.title)} · ${Math.min(q.current, q.target)}/${q.target} ${escapeHtml(q.unit)}</div>
              <div class="daily-quest-meta">${escapeHtml(q.desc)} · +${q.xp} XP${rewardItem ? ` + ${rewardItem.icon}` : ''}</div>
            </div>
            <button class="daily-quest-btn" type="button" data-claim-quest="${escapeHtml(q.id)}" ${(!q.done || q.claimed) ? 'disabled' : ''}>
              ${q.claimed ? 'Done ✓' : q.done ? 'Claim' : 'In Progress'}
            </button>
          </div>`;
      }).join('')}
    </div>`;

  body.innerHTML = `
    <div class="profile-hero">
      <div class="profile-avatar-ring">
        ${renderExplorerSvg(state.character || DEFAULT_CHARACTER, { size: 54, showShadow: false })}
      </div>
      <div>
        <div class="profile-level-kicker">Explorer Level · Max ${MAX_LEVEL}${xpActive ? ' · 2× XP' : ''}</div>
        <div class="profile-level-big">Level ${lvl.level}</div>
        <div class="profile-rank-name">${escapeHtml(lvl.rank.name)}</div>
      </div>
    </div>

    <div class="profile-xp-box">
      <div class="profile-xp-top">
        <span class="profile-xp-total">✨ ${state.xp.toLocaleString()} XP</span>
        <span class="profile-xp-next">${lvl.isMax ? 'Max Level Achieved!' : `${lvl.xpNeededForNext.toLocaleString()} XP to Lv ${lvl.level + 1}`}</span>
      </div>
      <div class="profile-xp-track">
        <div class="profile-xp-fill" style="width:${lvl.pct}%"></div>
      </div>
    </div>

    <div class="profile-pet-center">
      <button id="open-travel-pets-btn" class="profile-pet-slot-btn ${equippedPet ? 'has-pet' : ''}" type="button" aria-label="Choose Travel Pet">
        ${equippedPet
          ? renderPetSvg(equippedPet.id, { size: 68, showShadow: false })
          : '<span class="profile-pet-plus">+</span>'}
      </button>
      <div class="profile-pet-label">${equippedPet ? escapeHtml(equippedPet.name) : 'Travel Pet'}</div>
      <div class="profile-pet-sub">${equippedPet ? `${escapeHtml(equippedPet.species)} · Tap to change` : `Tap to view unlockable pets (${unlockedPets.size}/${TRAVEL_PETS.length})`}</div>
    </div>

    ${dailyBonusHtml}
    ${questsHtml}

    <div class="profile-mini-grid">
      <div class="profile-mini-stat">
        <div class="profile-mini-val">${doneRoads} (${roadsPct}%)</div>
        <div class="profile-mini-lbl">Roads</div>
      </div>
      <div class="profile-mini-stat">
        <div class="profile-mini-val">${formatDist(state.totalDistanceKm)}</div>
        <div class="profile-mini-lbl">Walked</div>
      </div>
      <div class="profile-mini-stat">
        <div class="profile-mini-val">🔥 ${state.streakDays || 0}d</div>
        <div class="profile-mini-lbl">Streak</div>
      </div>
    </div>

    <button id="profile-open-stats-btn" class="profile-stats-link" type="button">Open Full Stats &amp; Achievements →</button>
  `;

  body.querySelector('#open-travel-pets-btn')?.addEventListener('click', () => {
    profileModalView = 'pets';
    renderProfileModal();
  });
  body.querySelector('#claim-daily-bonus-btn')?.addEventListener('click', () => {
    claimDailyBonus();
    renderProfileModal();
  });
  body.querySelectorAll('[data-claim-quest]').forEach((btn) => {
    btn.onclick = () => {
      claimDailyQuest(btn.dataset.claimQuest);
      renderProfileModal();
    };
  });
  body.querySelector('#profile-open-stats-btn')?.addEventListener('click', () => {
    closeProfileModal();
    openDrawer('stats');
  });
}

// ── Wire Events ──────────────────────────────────────────────────────────────
function bindEvents() {
  window.addEventListener('resize', resizeFx);
  resizeFx();

  $('brand-pill').onclick = () => openProfileModal('overview');
  $('style-shortcut-btn').onclick = () => openDrawer('style');
  $('menu-btn').onclick = () => openDrawer();
  $('open-settings-btn').onclick = () => openDrawer('settings');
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

  // Map style quick-cycle FAB (Voyager / Dark / OSM / Topo)
  $('map-theme-btn').onclick = () => {
    const idx = MAP_THEMES.findIndex((t) => t.id === state.settings.mapTheme);
    const next = MAP_THEMES[(idx + 1) % MAP_THEMES.length];
    state.settings.mapTheme = next.id;
    markSettingsModified();
    applyMapTheme(next.id);
    updateRoadStyles();
    saveState(state);
    showToast({ type: 'landmark', icon: '🗺', kicker: 'Map Style', title: next.label, meta: next.desc });
  };

  // Random Unexplored Street Roulette FAB
  $('roulette-fab-btn').onclick = spinRoadRoulette;

  // Explorer Bag & Power-Ups FAB + Modal
  const itemsBtn = $('items-fab-btn');
  if (itemsBtn) itemsBtn.onclick = openItemsModal;
  const closeItemsBtn = $('close-items-btn');
  if (closeItemsBtn) closeItemsBtn.onclick = closeItemsModal;
  const itemsModal = $('items-modal');
  if (itemsModal) {
    itemsModal.addEventListener('click', (e) => {
      if (e.target === itemsModal) closeItemsModal();
    });
  }

  // Full-screen upright Landmark / Shop / Road Info Modal
  const closeNodeBtn = $('close-node-modal-btn');
  if (closeNodeBtn) closeNodeBtn.onclick = closeNodeModal;
  const nodeModal = $('node-modal');
  if (nodeModal) {
    nodeModal.addEventListener('click', (e) => {
      if (e.target === nodeModal) closeNodeModal();
    });
  }

  // Explorer Level, XP & Travel Pets Full-Screen Pop-up
  const closeProfileBtn = $('close-profile-modal-btn');
  if (closeProfileBtn) closeProfileBtn.onclick = closeProfileModal;
  const profileModal = $('profile-modal');
  if (profileModal) {
    profileModal.addEventListener('click', (e) => {
      if (e.target === profileModal) closeProfileModal();
    });
  }

  // Full-Screen Level-Up Celebration Pop-up
  const closeLevelUpBtn = $('close-levelup-modal-btn');
  if (closeLevelUpBtn) closeLevelUpBtn.onclick = closeLevelUpModal;
  const levelUpModal = $('levelup-modal');
  if (levelUpModal) {
    levelUpModal.addEventListener('click', (e) => {
      if (e.target === levelUpModal) closeLevelUpModal();
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeLevelUpModal();
      closeProfileModal();
      closeNodeModal();
      closeItemsModal();
    }
  });

  // Compass button re-aligns camera smoothly to walking direction (or North) & clears manual orbit lock
  $('compass-btn').onclick = async () => {
    soundEngine.unlock();
    manualOrbitUntilMs = 0;
    if (Math.abs(cameraYawDeg) > 0.5) {
      setCameraYaw(0, false);
    }
    const ok = await sensors.enableOrientation();
    showToast({
      type: 'achievement',
      icon: '🧭',
      kicker: 'Compass & Tilt Sensors',
      title: ok ? 'Camera North · Live compass enabled' : 'Camera reset North'
    });
  };

  // Safety speed-warning "I'm a Passenger" dismissal
  const passengerBtn = $('passenger-dismiss-btn');
  if (passengerBtn) {
    passengerBtn.onclick = () => {
      speedMonitor?.dismissAsPassenger();
      showToast({
        type: 'landmark',
        icon: '🛡️',
        kicker: 'Passenger Mode',
        title: 'Warning dismissed for this session',
        meta: 'Re-arms automatically if you drop below 5 mph'
      });
    };
  }

  // Recenter & lock onto player character (auto-follow toggle)
  $('recenter-btn').onclick = () => {
    soundEngine.unlock();
    if (sensors && sensors.watchId === null) {
      sensors.startGps();
    }
    sensors?.enableOrientation();
    followPlayer = true;
    state.settings.followPlayer = true;
    markSettingsModified();
    saveState(state);
    $('recenter-btn').classList.add('active');
    syncScreenPlayerRig();
    if (playerMarker) {
      map.flyTo(playerMarker.getLatLng(), Math.max(map.getZoom(), 17.6), { duration: 0.55 });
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

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      // Do not allow Escape to bypass the active safety speed-warning modal
      if (speedMonitor?.modalVisible) return;
      closeDrawer();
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

// ── Safety Speed-Warning Modal Controller ────────────────────────────────────
let speedMonitor = null;

function formatSpeedWarningPill(speedMs) {
  if (typeof speedMs !== 'number' || !Number.isFinite(speedMs) || speedMs < 0) return '-- mph';
  const mph = Math.round(speedMs * 2.23694);
  const kmh = Math.round(speedMs * 3.6);
  return `${mph} mph · ${kmh} km/h`;
}

function updateSpeedWarningReadout(speedMs) {
  const pill = $('speed-warning-live');
  if (pill && typeof speedMs === 'number' && Number.isFinite(speedMs) && speedMs >= 0) {
    pill.textContent = formatSpeedWarningPill(speedMs);
  }
}

function setSpeedWarningModal(visible, speedMs = null) {
  const modal = $('speed-warning-modal');
  const shell = $('app-shell');
  if (!modal || !shell) return;

  const lockTargets = [
    $('map-stage'),
    document.querySelector('.hud-top'),
    document.querySelector('.hud-right'),
    document.querySelector('.hud-bottom'),
    $('menu-drawer')
  ];

  if (visible) {
    closeDrawer();
    map?.closePopup?.();
    updateSpeedWarningReadout(speedMs);
    modal.classList.remove('hidden');
    shell.classList.add('speed-locked');
    lockTargets.forEach((el) => {
      if (!el) return;
      el.setAttribute('inert', '');
      el.setAttribute('aria-hidden', 'true');
    });
    $('passenger-dismiss-btn')?.focus();
  } else {
    modal.classList.add('hidden');
    shell.classList.remove('speed-locked');
    lockTargets.forEach((el) => {
      if (!el) return;
      el.removeAttribute('inert');
      el.removeAttribute('aria-hidden');
    });
  }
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
  if ($('auth-title')) $('auth-title').textContent = 'NI Roads 3D';
  $('auth-recovery-view')?.classList.add('hidden');
  $('auth-new-password-form')?.classList.add('hidden');
  $('forgot-sent-msg')?.classList.add('hidden');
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

function openNewPasswordView() {
  showAuthError('');
  if ($('auth-title')) $('auth-title').textContent = 'Set New Password';
  $('auth-tabs')?.classList.add('hidden');
  $('auth-login-form')?.classList.add('hidden');
  $('auth-signup-form')?.classList.add('hidden');
  $('auth-forgot-form')?.classList.add('hidden');
  $('auth-recovery-view')?.classList.add('hidden');
  $('auth-new-password-form')?.classList.remove('hidden');
  $('auth-gate')?.classList.remove('hidden');
  setTimeout(() => $('reset-new-password')?.focus(), 80);
}

function closeAuthGate() {
  $('auth-gate')?.classList.add('hidden');
  $('auth-tabs')?.classList.remove('hidden');
  if ($('auth-title')) $('auth-title').textContent = 'NI Roads 3D';
  showAuthError('');
}

function showEmailNoticeView(title, helperText, code = null) {
  showAuthError('');
  $('auth-tabs')?.classList.add('hidden');
  $('auth-login-form')?.classList.add('hidden');
  $('auth-signup-form')?.classList.add('hidden');
  $('auth-forgot-form')?.classList.add('hidden');
  $('auth-new-password-form')?.classList.add('hidden');
  if ($('recovery-view-title')) $('recovery-view-title').textContent = title;
  if ($('recovery-view-helper')) $('recovery-view-helper').textContent = helperText;
  const codeBox = $('recovery-code-display');
  if (codeBox) {
    if (code) {
      codeBox.textContent = code;
      codeBox.classList.remove('hidden');
    } else {
      codeBox.classList.add('hidden');
    }
  }
  $('auth-recovery-view')?.classList.remove('hidden');
  $('auth-gate')?.classList.remove('hidden');
}

function showRecoveryView(code) {
  showEmailNoticeView(
    'Save Your Recovery Code',
    'Keep this one-time code safe in case you use offline local mode.',
    code
  );
}

async function applyAuthenticatedSession(session, isNewAccount = false) {
  const guestSnapshot = sanitizeState(state);
  currentSession = session;

  // Load local cached account state + Supabase cloud profile (when connected)
  const localAcctRaw = loadAccountState(session.userId);
  let acctState = localAcctRaw ? sanitizeState(localAcctRaw) : null;

  if (session.provider === 'supabase' && isSupabaseEnabled()) {
    const cloudProfile = await sbLoadProfile(session.userId).catch(() => null);
    if (cloudProfile?.state && typeof cloudProfile.state === 'object' && Object.keys(cloudProfile.state).length > 0) {
      const cloudSanitized = sanitizeState(cloudProfile.state);
      acctState = acctState ? sanitizeState(mergeStates(cloudSanitized, acctState)) : cloudSanitized;
    }
    if (cloudProfile?.username && !session.displayName) {
      session.displayName = cloudProfile.username;
      session.username = cloudProfile.username;
    }
  }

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
  scheduleCloudProfileSync(true);
  // Clear guest buffer after migrating so future accounts on this device never inherit this user's progress
  clearGuestState();
  applyStateToUI();

  showToast({
    type: 'achievement',
    icon: session.provider === 'supabase' ? '☁️' : '🔒',
    kicker: isNewAccount ? 'Account Created' : 'Welcome Back',
    title: `Signed in as ${session.displayName}`,
    meta: session.provider === 'supabase' ? 'Profile & progress synced to Supabase cloud' : 'All explored progress kept & stays logged in'
  });
}

function updateStrengthUI(inputEl, fillEl, labelEl, emailVal = '') {
  if (!inputEl || !fillEl || !labelEl) return;
  const { score, label, ok } = evaluatePasswordStrength(inputEl.value, emailVal);
  const pct = inputEl.value.length === 0 ? 0 : ok ? Math.min(100, (score + 1) * 25) : 18;
  fillEl.style.width = `${pct}%`;
  fillEl.style.background = score >= 3 ? 'var(--accent-emerald)' : score === 2 ? 'var(--accent-amber)' : 'var(--road-red)';
  labelEl.textContent = label;
}

function bindAuthEvents() {
  const gate = $('auth-gate');
  if (!gate) return;

  // Exit X button — play immediately as Guest
  $('auth-close-btn').onclick = () => {
    if (!currentSession) dismissAuthAsGuest();
    closeAuthGate();
  };

  // Tab switchers
  document.querySelectorAll('.auth-tab').forEach((btn) => {
    btn.onclick = () => setAuthTab(btn.dataset.authTab);
  });
  $('goto-forgot-btn').onclick = () => setAuthTab('forgot');
  if ($('back-to-login-btn')) {
    $('back-to-login-btn').onclick = () => setAuthTab('login');
  }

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

  if ($('reset-new-password')) {
    $('reset-new-password').oninput = () => updateStrengthUI(
      $('reset-new-password'),
      $('reset-strength-fill'),
      $('reset-strength-label'),
      currentSession?.email || ''
    );
  }

  // Log In submit
  $('auth-login-form').onsubmit = async (e) => {
    e.preventDefault();
    showAuthError('');
    const btn = $('login-submit-btn');
    btn.disabled = true;
    btn.textContent = 'Signing in…';
    try {
      const email = $('login-email').value;
      const password = $('login-password').value;
      let session;
      if (isSupabaseEnabled()) {
        session = await sbLogin({ email, password });
      } else {
        session = await login({ email, password });
      }
      $('login-password').value = '';
      await applyAuthenticatedSession(session, false);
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
    btn.textContent = 'Creating account…';
    try {
      const displayName = $('signup-name').value;
      const email = $('signup-email').value;
      const password = $('signup-password').value;
      if (isSupabaseEnabled()) {
        const res = await sbSignUp({ displayName, email, password });
        $('signup-password').value = '';
        if (res.needsEmailConfirmation) {
          showEmailNoticeView(
            'Check Your Email',
            `We sent a confirmation link to ${res.email}. Click it to verify your account, then log in to sync your progress to Supabase.`
          );
        } else if (res.session) {
          await applyAuthenticatedSession(res.session, true);
          closeAuthGate();
        }
      } else {
        const { session } = await signUp({ displayName, email, password });
        $('signup-password').value = '';
        await applyAuthenticatedSession(session, true);
        closeAuthGate();
      }
    } catch (err) {
      showAuthError(err.message || 'Could not create account.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Create Account';
    }
  };

  // Forgot Password — Send Reset Email via Supabase
  $('auth-forgot-form').onsubmit = async (e) => {
    e.preventDefault();
    showAuthError('');
    const sentBox = $('forgot-sent-msg');
    sentBox?.classList.add('hidden');
    const btn = $('forgot-submit-btn');
    btn.disabled = true;
    btn.textContent = 'Sending reset email…';
    try {
      const email = $('forgot-email').value.trim();
      await sbSendPasswordResetEmail(email);
      if (sentBox) {
        sentBox.textContent = `✓ Password reset email sent to ${email}. Check your inbox and click the link to set a new password.`;
        sentBox.classList.remove('hidden');
      }
    } catch (err) {
      showAuthError(err.message || 'Could not send password reset email.');
    } finally {
      const sentOk = sentBox && !sentBox.classList.contains('hidden');
      if (sentOk) {
        let left = 60;
        btn.disabled = true;
        const timer = setInterval(() => {
          left -= 1;
          if (left <= 0) {
            clearInterval(timer);
            btn.disabled = false;
            btn.textContent = 'Send Reset Email';
          } else {
            btn.textContent = `Resend in ${left}s`;
          }
        }, 1000);
        btn.textContent = `Resend in ${left}s`;
      } else {
        btn.disabled = false;
        btn.textContent = 'Send Reset Email';
      }
    }
  };

  // Set New Password after clicking Supabase password-reset email link
  if ($('auth-new-password-form')) {
    $('auth-new-password-form').onsubmit = async (e) => {
      e.preventDefault();
      showAuthError('');
      const btn = $('reset-new-pw-submit-btn');
      btn.disabled = true;
      btn.textContent = 'Saving password…';
      try {
        const newPw = $('reset-new-password').value;
        const session = await sbUpdatePassword(newPw, getPendingRecoveryToken());
        clearPendingRecoveryToken();
        $('reset-new-password').value = '';
        await applyAuthenticatedSession(session, false);
        closeAuthGate();
        showToast({
          type: 'achievement',
          icon: '🔑',
          kicker: 'Password Updated',
          title: 'Your new password has been saved!'
        });
      } catch (err) {
        showAuthError(err.message || 'Could not save new password.');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Save New Password';
      }
    };
  }

  $('recovery-continue-btn').onclick = () => closeAuthGate();
}

// ── Live Local Weather around Player ─────────────────────────────────────────
function maybeRefreshLiveWeather(lat, lng, force = false) {
  if (!weather) return;
  const now = Date.now();
  const movedKm = lastWeatherPos ? distanceKm(lastWeatherPos, [lat, lng]) : Infinity;
  const elapsedMs = now - lastWeatherFetchMs;
  if (!force && lastWeatherPos && movedKm < 2 && elapsedMs < 10 * 60 * 1000) return;
  lastWeatherPos = [lat, lng];
  lastWeatherFetchMs = now;
  weather.fetchLiveWeather(lat, lng);
}

function syncStageAtmosphere(condition) {
  const stage = $('map-stage');
  if (!stage) return;
  const h = new Date().getHours();
  const tod = h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'dusk' : 'night';
  const prevTod = stage.dataset.time;
  const prevTwilight = prevTod === 'dusk' || prevTod === 'night';
  const nextTwilight = tod === 'dusk' || tod === 'night';
  stage.dataset.time = tod;
  stage.dataset.weather = condition || 'cloudy';
  if (buildings3d) {
    buildings3d.setAtmosphere({ weather: condition || 'cloudy', timeOfDay: tod, yawDeg: cameraYawDeg });
  }
  if (map && (prevTod ? prevTwilight !== nextTwilight : nextTwilight)) {
    updateRoadStyles();
  }
}

function setSplashProgress(pct, label) {
  const fill = $('splash-bar-fill');
  const status = $('splash-status');
  const pctEl = $('splash-pct');
  const safePct = Math.max(0, Math.min(100, Math.round(pct)));
  if (fill) fill.style.width = `${safePct}%`;
  if (status && label) status.textContent = label;
  if (pctEl) pctEl.textContent = `${safePct}%`;
}

function hideSplashScreen() {
  const splash = $('splash-screen');
  if (!splash || splash.classList.contains('hidden-splash')) return;
  setSplashProgress(100, 'Ready to explore!');
  setTimeout(() => {
    splash.classList.add('hidden-splash');
    setTimeout(() => {
      splash.style.display = 'none';
    }, 620);
  }, 180);
}

function applyEcoMode(eco) {
  const enabled = Boolean(eco);
  document.body.classList.toggle('eco-mode', enabled);
  if (weather) weather.setEcoMode(enabled);
  if (fog) fog.setEcoMode(enabled);
  if (buildings3d) buildings3d.setEcoMode(enabled);
  if (sensors) sensors.setEcoMode(enabled);
}

const TERMS_ACCEPTED_KEY = 'ni_roads_terms_accepted_v1';

function hasAcceptedTerms() {
  try {
    return localStorage.getItem(TERMS_ACCEPTED_KEY) === '1';
  } catch (_) {
    return false;
  }
}

function initTermsGate(onAccepted) {
  const gate = $('terms-gate');
  const acceptView = $('terms-accept-view');
  const declinedView = $('terms-declined-view');
  const agreeBtn = $('terms-agree-btn');
  const disagreeBtn = $('terms-disagree-btn');
  const reviewBtn = $('terms-review-btn');
  if (!gate) {
    onAccepted?.();
    return;
  }

  if (hasAcceptedTerms()) {
    document.body.classList.remove('terms-locked');
    gate.classList.add('hidden');
    onAccepted?.();
    return;
  }

  // Lock out the entire app until the user explicitly agrees to Terms & Conditions
  document.body.classList.add('terms-locked');
  gate.classList.remove('hidden');
  acceptView?.classList.remove('hidden');
  declinedView?.classList.add('hidden');

  if (disagreeBtn) {
    disagreeBtn.onclick = () => {
      acceptView?.classList.add('hidden');
      declinedView?.classList.remove('hidden');
      document.body.classList.add('terms-locked');
    };
  }
  if (reviewBtn) {
    reviewBtn.onclick = () => {
      declinedView?.classList.add('hidden');
      acceptView?.classList.remove('hidden');
    };
  }
  if (agreeBtn) {
    agreeBtn.onclick = () => {
      try {
        localStorage.setItem(TERMS_ACCEPTED_KEY, '1');
        localStorage.setItem('ni_roads_terms_accepted_at_v1', new Date().toISOString());
      } catch (_) {}
      document.body.classList.remove('terms-locked');
      gate.classList.add('hidden');
      if (map) {
        setTimeout(() => {
          map.invalidateSize();
          syncScreenLandmarks();
          fog?.scheduleRender();
          buildings3d?.scheduleRender();
        }, 60);
      }
      scheduleCloudProfileSync(true);
      onAccepted?.();
    };
  }
}

// ── Bootstrap ────────────────────────────────────────────────────────────────
function bootstrap() {
  if (!hasAcceptedTerms()) {
    document.body.classList.add('terms-locked');
  }

  // Initialize Supabase auto-discovery (/api/config on Vercel) & detect email reset links
  const supabaseReadyPromise = initSupabase().catch(() => false);

  setSplashProgress(22, 'Initializing 3D map & camera…');
  soundEngine.setEnabled(state.settings.soundEnabled);
  soundEngine.setMusicEnabled(state.settings.musicEnabled !== false);
  initMap();
  syncStageAtmosphere('cloudy');

  setSplashProgress(45, 'Starting live atmosphere…');
  weather = new WeatherEngine($('weather-canvas'), (info) => {
    $('weather-icon').innerHTML = weatherIconSvg(info.condition);
    $('weather-temp').textContent = info.temp !== null ? `${info.temp}°` : '--°';
    $('weather-label').textContent = info.label;
    syncStageAtmosphere(info.condition);
  });
  weather.setEnabled(state.settings.weatherEffects);
  weather.setOverride('live');
  const initialPos = Array.isArray(state.lastPosition) && state.lastPosition.length === 2
    ? state.lastPosition
    : AREA_CENTER;
  maybeRefreshLiveWeather(initialPos[0], initialPos[1], true);

  speedMonitor = new SpeedSafetyMonitor({
    onChange: ({ visible, speedMs }) => setSpeedWarningModal(visible, speedMs)
  });

  sensors = new SensorManager({
    onRawSpeed: (speedMs, timestamp) => {
      // Independent of position drift filter so safety modal always sees >15 mph speeds
      speedMonitor.update(speedMs, timestamp);
      if (speedMonitor.modalVisible && typeof speedMs === 'number') {
        updateSpeedWarningReadout(speedMs);
      }
    },
    onSpoofDetected: ({ reason }) => {
      showToast({
        type: 'landmark',
        icon: '🚫',
        kicker: 'GPS Spoofing Blocked',
        title: 'Real walking GPS required',
        meta: reason || 'Irregular or mocked location was ignored'
      });
    },
    onPosition: (pos) => {
      maybeRefreshLiveWeather(pos.lat, pos.lng, false);
      if (buildings3d && map.getZoom() >= 14.0) {
        buildings3d.ensureBuildingsNear(pos.lat, pos.lng);
      }

      // Steady GPS compass fallback only when device magnetometer isn't active
      if (!sensors.hasDeviceHeading && !pos.isStationary) {
        const goodAcc = typeof pos.accuracy !== 'number' || pos.accuracy <= 25;
        if (typeof pos.speedMs === 'number' && pos.speedMs >= 0.9 && typeof pos.heading === 'number' && Number.isFinite(pos.heading)) {
          updateCompass(pos.heading, { smooth: true });
          lastCompassAnchor = [pos.lat, pos.lng];
        } else if (goodAcc) {
          if (!lastCompassAnchor) {
            lastCompassAnchor = [pos.lat, pos.lng];
          } else if (distanceKm(lastCompassAnchor, [pos.lat, pos.lng]) >= 0.014) {
            updateCompass(bearingBetween(lastCompassAnchor, [pos.lat, pos.lng]), { smooth: true });
            lastCompassAnchor = [pos.lat, pos.lng];
          }
        }
      }

      const moving = !pos.isStationary && typeof pos.speedKmh === 'number' && Number.isFinite(pos.speedKmh) && pos.speedKmh > 1.8;
      if (moving) markCharacterMoving();
      setPlayerMarker(pos.lat, pos.lng, currentHeading, moving || isPlayerMoving, pos.accuracy);
      if (followPlayer && !pos.isStationary) {
        map.panTo([pos.lat, pos.lng], { animate: true, duration: 0.45 });
      }
      const gpsAccurateEnough = typeof pos.accuracy !== 'number' || pos.accuracy <= 30;
      if (gpsAccurateEnough) {
        processPositionMatch(pos.lat, pos.lng, pos.speedKmh, pos.isStationary, pos.accuracy);
      }
    },
    onHeading: (deg) => updateCompass(deg),
    onUpsideDownChange: (isDown) => {
      if (state.settings.batterySaverAuto) setBatterySaver(isDown, true);
    },
    onGpsStatus: () => {
      // Intentionally silent — no walk mode or GPS status indicator shown on screen
    }
  });
  sensors.setBatterySaverAuto(state.settings.batterySaverAuto);
  applyEcoMode(Boolean(state.settings.batteryEcoMode));

  setSplashProgress(72, 'Loading street network & 3D buildings…');
  bindEvents();
  bindAuthEvents();
  updateHudStats();
  const roadsPromise = Promise.resolve(loadLocalRoadsNetwork(false)).catch(() => {});

  const startGameplayAfterTerms = async () => {
    // Automatically start GPS tracking only after user accepts Terms & Conditions
    sensors.startGps();
    const activateSensorsSilently = () => {
      soundEngine.unlock();
      sensors.enableOrientation();
    };
    document.addEventListener('pointerdown', activateSensorsSilently, { once: true, passive: true });
    document.addEventListener('touchstart', activateSensorsSilently, { once: true, passive: true });

    await supabaseReadyPromise;

    // If user arrived by clicking a Supabase password-reset email link, open Set New Password immediately!
    if (getPendingRecoveryToken()) {
      openNewPasswordView();
      return;
    }

    // If the email reset link expired or was pre-opened by an email scanner, show a clear error on Reset tab
    const recErr = getPendingRecoveryError();
    if (recErr) {
      clearPendingRecoveryError();
      openAuthGate('forgot');
      showAuthError(recErr);
      return;
    }

    // Restore Supabase cloud session if connected
    if (isSupabaseEnabled()) {
      const sbSess = await sbRestoreSession().catch(() => null);
      if (sbSess) {
        await applyAuthenticatedSession(sbSess, false);
        return;
      }
    }

    // Show Home / Welcome Login Gate if not already logged in (exit X plays as Guest)
    if (!currentSession && !isGuestDismissed()) {
      openAuthGate('login');
    } else if (currentSession && currentSession.provider !== 'supabase') {
      // Cryptographically verify local session token hash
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
  };

  initTermsGate(startGameplayAfterTerms);

  // Also catch password-reset links if the browser opens the link in an already-open tab/PWA
  window.addEventListener('hashchange', async () => {
    await supabaseReadyPromise;
    const found = await processUrlRecovery().catch(() => false);
    if (found && getPendingRecoveryToken()) {
      openNewPasswordView();
      return;
    }
    const err = getPendingRecoveryError();
    if (err) {
      clearPendingRecoveryError();
      openAuthGate('forgot');
      showAuthError(err);
    }
  });

  // Pause rendering & audio when tab/app is backgrounded to save battery
  document.addEventListener('visibilitychange', () => {
    const hidden = document.hidden;
    if (weather) weather.setPaused(hidden || batterySaverActive);
    soundEngine.setMusicPaused(hidden || batterySaverActive);
    if (!hidden) {
      fog?.scheduleRender();
      buildings3d?.scheduleRender();
    }
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // Smoothly finish splash screen once essentials settle (guaranteed max ~1.4s so offline never stalls)
  setSplashProgress(90, 'Finishing atmosphere…');
  const maxSplashTimer = setTimeout(() => hideSplashScreen(), 1400);
  roadsPromise.finally(() => {
    clearTimeout(maxSplashTimer);
    setTimeout(() => hideSplashScreen(), 380);
  });
}

bootstrap();

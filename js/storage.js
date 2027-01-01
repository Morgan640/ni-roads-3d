/**
 * Persistent storage manager for NI Roads.
 * Saves explored breadcrumbs, completed roads, discovered landmarks,
 * achievements, streaks, XP, and user settings to localStorage.
 */

import { DEFAULT_CHARACTER, sanitizeCharacter } from './data/wardrobe.js';
import { PET_IDS } from './data/pets.js';
import { DEFAULT_ITEMS, DEFAULT_BUFFS, sanitizeItems, sanitizeBuffs } from './items.js';

const STORAGE_KEY = 'ballymena_roads_state_v3';

export const DEFAULT_SETTINGS = {
  soundEnabled: true,
  musicEnabled: true,
  hapticsEnabled: true,
  batterySaverAuto: true,
  batteryEcoMode: false,
  weatherEffects: true,
  mapTheme: 'atlas',        // 'atlas' | 'dark' | 'trails' | 'topo'
  fogOpacity: 0.94,         // Base map hidden under fog until explored!
  revealRadiusMeters: 15,   // Road-width white circle reveal radius around explorer (~30m diameter)
  gpsToleranceMeters: 14,   // Pavement wiggle room (~14m) so walking either side counts
  completionThreshold: 0.9, // 90% travelled completes the road
  roadColor: '#ef4444',
  units: 'km',              // 'km' | 'mi'
  followPlayer: true,
  map3dEnabled: true,
  weeklyGoalKm: 10          // Addictive weekly walking target
};

export function createDefaultState() {
  return {
    version: 4,
    completedRoads: [],      // array of road IDs
    roadProgress: {},        // { [roadId]: number[] (indices of visited waypoints) }
    revealedPoints: [],      // array of [lat, lng, radiusMeters]
    discoveredLandmarks: [], // array of landmark IDs
    landmarkClaims: {},      // { [landmarkId]: lastClaimTimestampMs }
    unlockedAchievements: [],// array of achievement IDs
    unlockedGear: ['hat:cap', 'shirt:trail_red', 'shoes:everyday'],
    unlockedPets: [],        // array of unlocked travel pet IDs
    equippedPet: null,       // null | 'dog' | 'cat' | 'rabbit' | 'chicken' | 'horse'
    character: { ...DEFAULT_CHARACTER },
    items: { ...DEFAULT_ITEMS },
    activeBuffs: { ...DEFAULT_BUFFS },
    rouletteBonusRoadId: null,
    totalDistanceKm: 0,
    todayDate: null,
    todayDistanceKm: 0,
    todayRoadsCount: 0,
    todayLandmarksVisited: 0,
    dailyBonusLastDate: null,
    dailyBonusDay: 0,
    dailyQuestsDate: null,
    dailyQuestsClaimed: [],
    xp: 0,
    streakDays: 0,
    bestStreakDays: 0,
    lastActiveDate: null,
    rainRoadCompleted: false,
    stormRoadCompleted: false,
    nightRoadCompleted: false,
    earlyBirdRoadCompleted: false,
    used3dMode: false,
    dailyChallengesCount: 0,
    batterySaverUsed: false,
    dailyChallengeDate: null,
    dailyChallengeRoadId: null,
    dailyChallengeDone: false,
    lastPosition: null,      // [lat, lng]
    settingsModifiedAt: 0,
    settings: { ...DEFAULT_SETTINGS }
  };
}

const ALLOWED_MAP_THEMES = new Set(['atlas', 'dark', 'trails', 'topo']);

export function sanitizeHexColor(color, fallback = DEFAULT_SETTINGS.roadColor) {
  return typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color) ? color : fallback;
}

function clampNum(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function safeStringList(val, maxLen = 40000) {
  if (!Array.isArray(val)) return [];
  return Array.from(new Set(val.filter((x) => typeof x === 'string' && x.length > 0 && x.length <= 160))).slice(0, maxLen);
}

export function sanitizeSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  return {
    soundEnabled: typeof s.soundEnabled === 'boolean' ? s.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
    musicEnabled: typeof s.musicEnabled === 'boolean' ? s.musicEnabled : DEFAULT_SETTINGS.musicEnabled,
    hapticsEnabled: typeof s.hapticsEnabled === 'boolean' ? s.hapticsEnabled : DEFAULT_SETTINGS.hapticsEnabled,
    batterySaverAuto: typeof s.batterySaverAuto === 'boolean' ? s.batterySaverAuto : DEFAULT_SETTINGS.batterySaverAuto,
    batteryEcoMode: typeof s.batteryEcoMode === 'boolean' ? s.batteryEcoMode : DEFAULT_SETTINGS.batteryEcoMode,
    weatherEffects: typeof s.weatherEffects === 'boolean' ? s.weatherEffects : DEFAULT_SETTINGS.weatherEffects,
    mapTheme: ALLOWED_MAP_THEMES.has(s.mapTheme) ? s.mapTheme : DEFAULT_SETTINGS.mapTheme,
    fogOpacity: clampNum(s.fogOpacity, 0.15, 0.98, DEFAULT_SETTINGS.fogOpacity),
    revealRadiusMeters: Math.round(clampNum(s.revealRadiusMeters, 8, 120, DEFAULT_SETTINGS.revealRadiusMeters)),
    gpsToleranceMeters: Math.round(clampNum(s.gpsToleranceMeters, 6, 40, DEFAULT_SETTINGS.gpsToleranceMeters)),
    completionThreshold: clampNum(s.completionThreshold, 0.5, 1.0, DEFAULT_SETTINGS.completionThreshold),
    roadColor: sanitizeHexColor(s.roadColor),
    units: s.units === 'mi' ? 'mi' : 'km',
    followPlayer: typeof s.followPlayer === 'boolean' ? s.followPlayer : DEFAULT_SETTINGS.followPlayer,
    map3dEnabled: typeof s.map3dEnabled === 'boolean' ? s.map3dEnabled : DEFAULT_SETTINGS.map3dEnabled,
    weeklyGoalKm: Math.round(clampNum(s.weeklyGoalKm, 2, 200, DEFAULT_SETTINGS.weeklyGoalKm))
  };
}

export function sanitizeState(raw) {
  const base = createDefaultState();
  if (!raw || typeof raw !== 'object') return base;

  const roadProgress = {};
  if (raw.roadProgress && typeof raw.roadProgress === 'object' && !Array.isArray(raw.roadProgress)) {
    let keys = 0;
    for (const [k, v] of Object.entries(raw.roadProgress)) {
      if (keys >= 5000) break;
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      if (!Array.isArray(v)) continue;
      roadProgress[k] = Array.from(new Set(v.filter((n) => Number.isInteger(n) && n >= 0 && n < 100000))).slice(0, 5000);
      keys++;
    }
  }

  const landmarkClaims = {};
  if (raw.landmarkClaims && typeof raw.landmarkClaims === 'object' && !Array.isArray(raw.landmarkClaims)) {
    let keys = 0;
    for (const [k, v] of Object.entries(raw.landmarkClaims)) {
      if (keys >= 500) break;
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      const ts = Number(v);
      if (Number.isFinite(ts) && ts > 0) {
        landmarkClaims[k.slice(0, 120)] = Math.round(ts);
        keys++;
      }
    }
  }

  const revealedPoints = [];
  if (Array.isArray(raw.revealedPoints)) {
    for (const pt of raw.revealedPoints.slice(-4500)) {
      if (!Array.isArray(pt) || pt.length < 2) continue;
      const lat = Number(pt[0]);
      const lng = Number(pt[1]);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) continue;
      const rad = Math.round(clampNum(pt[2], 8, 500, DEFAULT_SETTINGS.revealRadiusMeters));
      revealedPoints.push([Number(lat.toFixed(5)), Number(lng.toFixed(5)), rad]);
    }
  }

  const lastPosition =
    Array.isArray(raw.lastPosition) &&
    raw.lastPosition.length >= 2 &&
    Number.isFinite(Number(raw.lastPosition[0])) &&
    Number.isFinite(Number(raw.lastPosition[1])) &&
    Math.abs(Number(raw.lastPosition[0])) <= 90 &&
    Math.abs(Number(raw.lastPosition[1])) <= 180
      ? [Number(raw.lastPosition[0]), Number(raw.lastPosition[1])]
      : null;

  const safeDateStr = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  const streakDays = Math.round(clampNum(raw.streakDays, 0, 100000, 0));
  const bestStreakDays = Math.max(streakDays, Math.round(clampNum(raw.bestStreakDays, 0, 100000, 0)));
  const unlockedGear = Array.from(new Set([
    ...base.unlockedGear,
    ...safeStringList(raw.unlockedGear, 200)
  ]));

  const settings = sanitizeSettings(raw.settings);
  // One-time upgrade for older v2 saves sitting on the old translucent 0.36 default
  if ((Number(raw.version) || 1) < 3 && Math.abs(settings.fogOpacity - 0.36) < 0.01) {
    settings.fogOpacity = DEFAULT_SETTINGS.fogOpacity;
  }
  // One-time upgrade for older v3 saves sitting on the old wide 68m/80m circle default -> road-width 15m
  if ((Number(raw.version) || 1) < 4 && (settings.revealRadiusMeters === 68 || settings.revealRadiusMeters === 80)) {
    settings.revealRadiusMeters = DEFAULT_SETTINGS.revealRadiusMeters;
  }

  return {
    ...base,
    version: 4,
    completedRoads: safeStringList(raw.completedRoads),
    roadProgress,
    revealedPoints,
    discoveredLandmarks: safeStringList(raw.discoveredLandmarks, 500),
    landmarkClaims,
    unlockedAchievements: safeStringList(raw.unlockedAchievements, 500),
    unlockedGear,
    unlockedPets: safeStringList(raw.unlockedPets, 30).filter((id) => PET_IDS.has(id)),
    equippedPet: typeof raw.equippedPet === 'string' && PET_IDS.has(raw.equippedPet) ? raw.equippedPet : null,
    character: sanitizeCharacter(raw.character),
    items: sanitizeItems(raw.items),
    activeBuffs: sanitizeBuffs(raw.activeBuffs),
    rouletteBonusRoadId: typeof raw.rouletteBonusRoadId === 'string' ? raw.rouletteBonusRoadId.slice(0, 160) : null,
    totalDistanceKm: clampNum(raw.totalDistanceKm, 0, 1000000, 0),
    todayDate: safeDateStr(raw.todayDate),
    todayDistanceKm: clampNum(raw.todayDistanceKm, 0, 10000, 0),
    todayRoadsCount: Math.round(clampNum(raw.todayRoadsCount, 0, 10000, 0)),
    todayLandmarksVisited: Math.round(clampNum(raw.todayLandmarksVisited, 0, 1000, 0)),
    dailyBonusLastDate: safeDateStr(raw.dailyBonusLastDate),
    dailyBonusDay: Math.round(clampNum(raw.dailyBonusDay, 0, 7, 0)),
    dailyQuestsDate: safeDateStr(raw.dailyQuestsDate),
    dailyQuestsClaimed: safeStringList(raw.dailyQuestsClaimed, 20),
    xp: Math.round(clampNum(raw.xp, 0, 100000000, 0)),
    streakDays,
    bestStreakDays,
    lastActiveDate: safeDateStr(raw.lastActiveDate),
    rainRoadCompleted: Boolean(raw.rainRoadCompleted),
    stormRoadCompleted: Boolean(raw.stormRoadCompleted),
    nightRoadCompleted: Boolean(raw.nightRoadCompleted),
    earlyBirdRoadCompleted: Boolean(raw.earlyBirdRoadCompleted),
    used3dMode: Boolean(raw.used3dMode),
    dailyChallengesCount: Math.round(clampNum(raw.dailyChallengesCount, 0, 100000, 0)),
    batterySaverUsed: Boolean(raw.batterySaverUsed),
    dailyChallengeDate: safeDateStr(raw.dailyChallengeDate),
    dailyChallengeRoadId: typeof raw.dailyChallengeRoadId === 'string' ? raw.dailyChallengeRoadId.slice(0, 160) : null,
    dailyChallengeDone: Boolean(raw.dailyChallengeDone),
    lastPosition,
    settingsModifiedAt: Math.round(clampNum(raw.settingsModifiedAt, 0, 9999999999999, 0)),
    settings
  };
}

export function hasProgress(state) {
  if (!state || typeof state !== 'object') return false;
  return (
    (Array.isArray(state.completedRoads) && state.completedRoads.length > 0) ||
    (Array.isArray(state.revealedPoints) && state.revealedPoints.length > 0) ||
    (Array.isArray(state.discoveredLandmarks) && state.discoveredLandmarks.length > 0) ||
    (Array.isArray(state.unlockedAchievements) && state.unlockedAchievements.length > 0) ||
    (state.roadProgress && Object.keys(state.roadProgress).length > 0) ||
    (Number(state.xp) || 0) > 0 ||
    (Number(state.totalDistanceKm) || 0) > 0 ||
    (Number(state.settingsModifiedAt) || 0) > 0
  );
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    return sanitizeState(parsed);
  } catch (err) {
    console.warn('Could not load saved state, using defaults:', err);
    return createDefaultState();
  }
}

export function saveState(state) {
  try {
    // Keep revealedPoints bounded for snappy performance on mobile
    if (Array.isArray(state.revealedPoints) && state.revealedPoints.length > 4500) {
      state.revealedPoints = state.revealedPoints.slice(-4500);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Failed to save state:', err);
  }
}

export function clearGuestState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (_) {}
}

export function resetState() {
  clearGuestState();
  return createDefaultState();
}

export function exportStateJson(state) {
  return JSON.stringify(sanitizeState(state), null, 2);
}

export function importStateJson(jsonString) {
  if (typeof jsonString !== 'string' || jsonString.length > 5 * 1024 * 1024) {
    throw new Error('Backup file is invalid or too large (max 5 MB).');
  }
  const parsed = JSON.parse(jsonString);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !Array.isArray(parsed.completedRoads)) {
    throw new Error('Invalid NI Roads backup file.');
  }
  return sanitizeState(parsed);
}

export function getTodayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function updateStreak(state) {
  const today = getTodayKey();
  if (state.lastActiveDate === today) return false;

  const fmtDate = (offsetDays) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const yKey = fmtDate(-1);
  const twoDaysAgoKey = fmtDate(-2);
  let freezeUsed = false;

  if (state.lastActiveDate === yKey) {
    state.streakDays = (state.streakDays || 0) + 1;
  } else if (
    state.lastActiveDate === twoDaysAgoKey &&
    (state.streakDays || 0) > 0 &&
    state.items &&
    (state.items.streak_freeze || 0) > 0
  ) {
    // Rainy Day Pass protects the streak automatically when 1 day is missed!
    state.items.streak_freeze = Math.max(0, state.items.streak_freeze - 1);
    state.streakDays = (state.streakDays || 0) + 1;
    freezeUsed = true;
  } else {
    state.streakDays = 1;
  }
  state.lastActiveDate = today;
  if (freezeUsed) {
    state._streakFreezeUsedNow = true;
  }
  return true;
}

export function ensureDailyChallenge(state, roads) {
  const today = getTodayKey();
  if (state.dailyChallengeDate === today && state.dailyChallengeRoadId) {
    return;
  }
  const uncompleted = roads.filter((r) => !state.completedRoads.includes(r.id));
  const pool = uncompleted.length > 0 ? uncompleted : roads;
  // Deterministic daily pick from date string
  let hash = 0;
  for (let i = 0; i < today.length; i++) {
    hash = ((hash << 5) - hash) + today.charCodeAt(i);
    hash |= 0;
  }
  const pick = pool[Math.abs(hash) % pool.length];
  state.dailyChallengeDate = today;
  state.dailyChallengeRoadId = pick.id;
  state.dailyChallengeDone = false;
}

/**
 * Sync the signed-in player's public leaderboard score (username, xp, roads_walked) to Supabase.
 * Skipped for Guests / offline local accounts; local storage remains the source of truth offline.
 */
export async function syncScoreToSupabase(session, state) {
  if (!session || session.provider !== 'supabase') return false;
  try {
    const { sbSyncScore } = await import('./supabase.js');
    return await sbSyncScore(session, state);
  } catch (_) {
    return false;
  }
}

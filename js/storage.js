/**
 * Persistent storage manager for NI Roads.
 * Saves explored breadcrumbs, completed roads, discovered landmarks,
 * achievements, streaks, XP, and user settings to localStorage.
 */

const STORAGE_KEY = 'ballymena_roads_state_v3';

export const DEFAULT_SETTINGS = {
  soundEnabled: true,
  hapticsEnabled: true,
  batterySaverAuto: true,
  weatherEffects: true,
  weatherOverride: 'live', // 'live' | 'clear' | 'drizzle' | 'rain' | 'heavy_rain' | 'thunder' | 'snow' | 'fog'
  fogOpacity: 0.62,
  revealRadiusMeters: 75,   // Street-level reveal halo around character
  gpsToleranceMeters: 12,   // Tight pavement wiggle room (~12m) so parallel roads don't trigger
  completionThreshold: 0.9, // 90% travelled completes the road
  roadColor: '#ef4444',
  units: 'km',              // 'km' | 'mi'
  simSpeed: 1.2,            // multiplier for Demo Drive
  followPlayer: true,
  map3dEnabled: true
};

export function createDefaultState() {
  return {
    version: 1,
    completedRoads: [],      // array of road IDs
    roadProgress: {},        // { [roadId]: number[] (indices of visited waypoints) }
    revealedPoints: [],      // array of [lat, lng, radiusMeters]
    discoveredLandmarks: [], // array of landmark IDs
    unlockedAchievements: [],// array of achievement IDs
    totalDistanceKm: 0,
    xp: 0,
    streakDays: 0,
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
    settings: { ...DEFAULT_SETTINGS }
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const base = createDefaultState();
    return {
      ...base,
      ...parsed,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {})
      }
    };
  } catch (err) {
    console.warn('Could not load saved state, using defaults:', err);
    return createDefaultState();
  }
}

export function saveState(state) {
  try {
    // Keep revealedPoints bounded for snappy performance on mobile
    if (state.revealedPoints.length > 4500) {
      state.revealedPoints = state.revealedPoints.slice(-4500);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Failed to save state:', err);
  }
}

export function resetState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (_) {}
  return createDefaultState();
}

export function exportStateJson(state) {
  return JSON.stringify(state, null, 2);
}

export function importStateJson(jsonString) {
  const parsed = JSON.parse(jsonString);
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.completedRoads)) {
    throw new Error('Invalid NI Roads backup file.');
  }
  const base = createDefaultState();
  const merged = {
    ...base,
    ...parsed,
    settings: {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings || {})
    }
  };
  saveState(merged);
  return merged;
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

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

  if (state.lastActiveDate === yKey) {
    state.streakDays = (state.streakDays || 0) + 1;
  } else {
    state.streakDays = 1;
  }
  state.lastActiveDate = today;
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

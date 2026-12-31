/**
 * NI Roads 3D — Consumable Power-Ups & Monetization-Ready Item Catalog.
 * Items drop sparingly from tapping nearby landmark & local shop beacons on screen
 * (24h cooldown per beacon), designed cleanly for an upcoming in-game Shop.
 */

export const ITEM_CATALOG = [
  {
    id: 'radar_pulse',
    name: 'Radar Pulse',
    icon: '📡',
    accent: '#38bdf8',
    durationMs: 20 * 60 * 1000,
    radiusMultiplier: 2.5,
    shortDesc: '2.5× white ring & fog reveal for 20 min',
    desc: 'Expands the white circle around your explorer by 2.5× for 20 minutes — great for awkward cul-de-sacs, side alleys, and wide roads.'
  },
  {
    id: 'road_stamp',
    name: 'Road Stamp',
    icon: '💮',
    accent: '#f43f5e',
    minRoadRatio: 0.75,
    shortDesc: 'Auto-completes any road at 75%+ walked',
    desc: 'Gap Closer: instantly stamps and completes a street once you have already walked at least 75% of it (bypasses private or muddy dead ends).'
  },
  {
    id: 'streak_freeze',
    name: 'Streak Freeze',
    icon: '❄️',
    accent: '#60a5fa',
    shortDesc: 'Auto-saves your Day Streak if you miss a day',
    desc: 'Rainy Day Pass: kept safely in your bag and automatically consumed if Northern Ireland weather keeps you inside for a day.'
  },
  {
    id: 'xp_flask',
    name: '2x XP Flask',
    icon: '🧪',
    accent: '#a855f7',
    durationMs: 30 * 60 * 1000,
    xpMultiplier: 2,
    shortDesc: 'Doubles ALL XP earned for 30 min',
    desc: 'Lucky Explorer Flask: doubles all XP gained from roads, milestones, trophies, landmarks, and Daily Challenges for 30 minutes.'
  },
  {
    id: 'compass_token',
    name: 'Compass Token',
    icon: '🧭',
    accent: '#f59e0b',
    shortDesc: 'Reroll Daily Challenge closer or boost Roulette',
    desc: 'Spend to reroll your Daily Street Challenge to a closer road near you, or guarantee a +50% XP bonus on your next Road Roulette spin.'
  }
];

export const ITEM_IDS = new Set(ITEM_CATALOG.map((x) => x.id));

export const LANDMARK_CLAIM_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24h per beacon
export const LANDMARK_INTERACT_RADIUS_KM = 0.20; // 200m to tap & claim drop

// Sparing default starter bag (leaves room for earning from beacons & upcoming Shop)
export const DEFAULT_ITEMS = {
  radar_pulse: 1,
  road_stamp: 0,
  streak_freeze: 0,
  xp_flask: 0,
  compass_token: 1
};

export const DEFAULT_BUFFS = {
  radarPulseUntil: 0,
  xpFlaskUntil: 0
};

export function findItem(id) {
  return ITEM_CATALOG.find((x) => x.id === id) || null;
}

export function sanitizeItems(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  for (const item of ITEM_CATALOG) {
    const n = Number(src[item.id]);
    out[item.id] = Number.isFinite(n) ? Math.max(0, Math.min(999, Math.round(n))) : DEFAULT_ITEMS[item.id];
  }
  return out;
}

export function sanitizeBuffs(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const safeTs = (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
  };
  return {
    radarPulseUntil: safeTs(src.radarPulseUntil),
    xpFlaskUntil: safeTs(src.xpFlaskUntil)
  };
}

export function getRadarMultiplier(state, now = Date.now()) {
  const until = Number(state?.activeBuffs?.radarPulseUntil) || 0;
  return until > now ? 2.5 : 1;
}

export function getXpMultiplier(state, now = Date.now()) {
  const until = Number(state?.activeBuffs?.xpFlaskUntil) || 0;
  return until > now ? 2 : 1;
}

export function formatRemainingMs(ms) {
  if (!ms || ms <= 0) return '0:00';
  const totalSec = Math.ceil(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function getLandmarkCooldownRemaining(state, landmarkId, now = Date.now()) {
  const last = Number(state?.landmarkClaims?.[landmarkId]) || 0;
  if (!last) return 0;
  return Math.max(0, LANDMARK_CLAIM_COOLDOWN_MS - (now - last));
}

/**
 * Sparing weighted drop roll when a player taps & claims a nearby landmark/shop icon.
 * Returns either an item ID string or null (XP-only spin, preserving shop scarcity!).
 */
export function rollLandmarkItemDrop({ firstDiscovery = false, rng = Math.random } = {}) {
  const dropChance = firstDiscovery ? 0.50 : 0.28;
  if (rng() > dropChance) return null;

  const r = rng();
  if (r < 0.44) return 'compass_token';
  if (r < 0.70) return 'radar_pulse';
  if (r < 0.84) return 'xp_flask';
  if (r < 0.94) return 'road_stamp';
  return 'streak_freeze';
}

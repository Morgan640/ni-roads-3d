/**
 * NI Roads 3D — Consumable Power-Ups, Level-Up Rewards & Shop-Driven Item Catalog.
 * Items drop sparingly from beacons or are awarded on level-ups / daily streaks,
 * and can be restocked anytime from the in-game Explorer Shop.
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
  },
  {
    id: 'landmark_magnet',
    name: 'Landmark Magnet',
    icon: '🧲',
    accent: '#14b8a6',
    durationMs: 20 * 60 * 1000,
    rangeKm: 0.45,
    shortDesc: 'Collect landmarks & shops from 450 m away (20 min)',
    desc: 'Expands your landmark & local shop collect reach from 200 m to 450 m for 20 minutes — grab supply drops across parks or dual carriageways.'
  },
  {
    id: 'stride_boost',
    name: 'Turbo Stride Boots',
    icon: '⚡',
    accent: '#eab308',
    durationMs: 25 * 60 * 1000,
    toleranceMultiplier: 2,
    shortDesc: '2× road capture width for 25 min',
    desc: 'Doubles your GPS street-capture tolerance (14 m → 28 m) for 25 minutes so wide avenues, opposite pavements, and tree-lined roads register effortlessly.'
  },
  {
    id: 'fog_flare',
    name: 'Fog Flare',
    icon: '🗺',
    accent: '#fb7185',
    burstRadiusMeters: 110,
    shortDesc: 'Instantly clears a 110 m colour burst around you',
    desc: 'Launches an instant cartographer flare that permanently clears 110 m of fog right where you stand and pings the nearest undiscovered site.'
  }
];

export const ITEM_IDS = new Set(ITEM_CATALOG.map((x) => x.id));

export const LANDMARK_CLAIM_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24h per beacon
export const LANDMARK_INTERACT_RADIUS_KM = 0.20; // 200m base collect range

// Limited starter bag (when players run out, they earn more or restock in the Shop)
export const DEFAULT_ITEMS = {
  radar_pulse: 1,
  road_stamp: 0,
  streak_freeze: 0,
  xp_flask: 0,
  compass_token: 1,
  landmark_magnet: 0,
  stride_boost: 0,
  fog_flare: 0
};

export const DEFAULT_BUFFS = {
  radarPulseUntil: 0,
  xpFlaskUntil: 0,
  magnetUntil: 0,
  strideBoostUntil: 0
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
    xpFlaskUntil: safeTs(src.xpFlaskUntil),
    magnetUntil: safeTs(src.magnetUntil),
    strideBoostUntil: safeTs(src.strideBoostUntil)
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

export function getLandmarkInteractRadiusKm(state, now = Date.now()) {
  const until = Number(state?.activeBuffs?.magnetUntil) || 0;
  return until > now ? 0.45 : LANDMARK_INTERACT_RADIUS_KM;
}

export function getGpsToleranceMultiplier(state, now = Date.now()) {
  const until = Number(state?.activeBuffs?.strideBoostUntil) || 0;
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
 * Rewards granted automatically whenever the player levels up!
 * Milestone levels (5, 10, 15, 20, 25, 30) grant extra rare items.
 */
export function getLevelUpRewards(newLevel) {
  const lv = Math.max(2, Math.floor(Number(newLevel) || 2));
  if (lv % 5 === 0) {
    return [
      { id: 'xp_flask', qty: 1 },
      { id: 'road_stamp', qty: 1 },
      { id: 'streak_freeze', qty: 1 }
    ];
  }
  const cycle = [
    [{ id: 'radar_pulse', qty: 1 }, { id: 'compass_token', qty: 1 }],
    [{ id: 'fog_flare', qty: 1 }, { id: 'stride_boost', qty: 1 }],
    [{ id: 'landmark_magnet', qty: 1 }, { id: 'radar_pulse', qty: 1 }],
    [{ id: 'road_stamp', qty: 1 }, { id: 'compass_token', qty: 1 }]
  ];
  return cycle[(lv - 2) % cycle.length];
}

/**
 * 7-Day Daily Comeback Bonus schedule (escalating rewards to keep players returning!)
 */
export const DAILY_BONUS_TRACK = [
  { day: 1, xp: 80, itemId: 'compass_token', qty: 1 },
  { day: 2, xp: 120, itemId: 'radar_pulse', qty: 1 },
  { day: 3, xp: 160, itemId: 'fog_flare', qty: 1 },
  { day: 4, xp: 200, itemId: 'landmark_magnet', qty: 1 },
  { day: 5, xp: 250, itemId: 'stride_boost', qty: 1 },
  { day: 6, xp: 320, itemId: 'road_stamp', qty: 1 },
  { day: 7, xp: 500, itemId: 'xp_flask', qty: 1 }
];

/**
 * Sparing weighted drop roll when a player taps & claims a nearby landmark/shop icon.
 * Returns either an item ID string or null (XP-only spin, preserving shop scarcity!).
 */
export function rollLandmarkItemDrop({ firstDiscovery = false, rng = Math.random } = {}) {
  const dropChance = firstDiscovery ? 0.50 : 0.28;
  if (rng() > dropChance) return null;

  const r = rng();
  if (r < 0.28) return 'compass_token';
  if (r < 0.48) return 'radar_pulse';
  if (r < 0.62) return 'fog_flare';
  if (r < 0.74) return 'landmark_magnet';
  if (r < 0.84) return 'stride_boost';
  if (r < 0.91) return 'xp_flask';
  if (r < 0.96) return 'road_stamp';
  return 'streak_freeze';
}

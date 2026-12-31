/**
 * NI Roads 3D — Customizable Walking Character Wardrobe & Shared SVG Renderer
 * Every hat, top, and pair of shoes unlocks through real walking milestones,
 * specific towns/road types, weather, or landmarks.
 */

export const SKIN_TONES = [
  { id: 'porcelain', hex: '#fde6d2', label: 'Fair' },
  { id: 'peach', hex: '#f5cfa8', label: 'Warm Fair' },
  { id: 'sand', hex: '#e2b184', label: 'Medium' },
  { id: 'honey', hex: '#c88d5d', label: 'Tan' },
  { id: 'bronze', hex: '#9e663d', label: 'Deep' },
  { id: 'espresso', hex: '#6c4128', label: 'Rich Deep' }
];

export const HAIR_COLORS = [
  { id: 'chestnut', hex: '#4a2e1f', label: 'Brown' },
  { id: 'obsidian', hex: '#1a1f29', label: 'Black' },
  { id: 'blonde', hex: '#d4a656', label: 'Blonde' },
  { id: 'ginger', hex: '#b85328', label: 'Ginger' },
  { id: 'silver', hex: '#94a3b8', label: 'Silver' },
  { id: 'crimson', hex: '#b91c1c', label: 'Crimson' }
];

export const HATS = [
  {
    id: 'cap',
    name: 'Classic Trail Cap',
    unlockText: 'Starter gear',
    color: '#0f172a',
    accent: '#ef4444',
    check: () => true,
    progress: () => ({ current: 1, target: 1, unit: '' })
  },
  {
    id: 'beanie',
    name: 'Ballymena Beanie',
    unlockText: 'Walk 3 roads',
    color: '#e11d48',
    accent: '#fecdd3',
    check: (ctx) => ctx.totalRoads >= 3,
    progress: (ctx) => ({ current: ctx.totalRoads, target: 3, unit: 'roads' })
  },
  {
    id: 'visor',
    name: 'Sun Runner Visor',
    unlockText: 'Walk 10 roads',
    color: '#0284c7',
    accent: '#bae6fd',
    check: (ctx) => ctx.totalRoads >= 10,
    progress: (ctx) => ({ current: ctx.totalRoads, target: 10, unit: 'roads' })
  },
  {
    id: 'bucket',
    name: 'Village Bucket Hat',
    unlockText: 'Walk 5 roads in Ahoghill or Broughshane',
    color: '#059669',
    accent: '#a7f3d0',
    check: (ctx) => (ctx.byArea.Ahoghill || 0) + (ctx.byArea.Broughshane || 0) >= 5,
    progress: (ctx) => ({ current: (ctx.byArea.Ahoghill || 0) + (ctx.byArea.Broughshane || 0), target: 5, unit: 'roads' })
  },
  {
    id: 'storm_hood',
    name: 'Ulster Rain Hood',
    unlockText: 'Complete a road in rain',
    color: '#334155',
    accent: '#38bdf8',
    check: (ctx) => Boolean(ctx.rainRoad),
    progress: (ctx) => ({ current: ctx.rainRoad ? 1 : 0, target: 1, unit: 'rain road' })
  },
  {
    id: 'night_cap',
    name: 'Lantern Night Cap',
    unlockText: 'Complete a road after 8 PM',
    color: '#1e293b',
    accent: '#fbbf24',
    check: (ctx) => Boolean(ctx.nightRoad),
    progress: (ctx) => ({ current: ctx.nightRoad ? 1 : 0, target: 1, unit: 'night road' })
  },
  {
    id: 'fedora',
    name: 'Antrim Explorer Hat',
    unlockText: 'Walk 25 roads',
    color: '#78350f',
    accent: '#f59e0b',
    check: (ctx) => ctx.totalRoads >= 25,
    progress: (ctx) => ({ current: ctx.totalRoads, target: 25, unit: 'roads' })
  },
  {
    id: 'crown',
    name: 'County Crown',
    unlockText: 'Walk 100 roads',
    color: '#f59e0b',
    accent: '#fef08a',
    check: (ctx) => ctx.totalRoads >= 100,
    progress: (ctx) => ({ current: ctx.totalRoads, target: 100, unit: 'roads' })
  }
];

export const SHIRTS = [
  {
    id: 'trail_red',
    name: 'Trail Red Jacket',
    unlockText: 'Starter gear',
    color: '#ef4444',
    accent: '#fee2e2',
    check: () => true,
    progress: () => ({ current: 1, target: 1, unit: '' })
  },
  {
    id: 'braid_sky',
    name: 'Braid River Tee',
    unlockText: 'Walk your first road',
    color: '#0ea5e9',
    accent: '#e0f2fe',
    check: (ctx) => ctx.totalRoads >= 1,
    progress: (ctx) => ({ current: ctx.totalRoads, target: 1, unit: 'road' })
  },
  {
    id: 'slemish_pine',
    name: 'Slemish Pine Hoodie',
    unlockText: 'Walk 5 roads in Broughshane',
    color: '#059669',
    accent: '#d1fae5',
    check: (ctx) => (ctx.byArea.Broughshane || 0) >= 5,
    progress: (ctx) => ({ current: ctx.byArea.Broughshane || 0, target: 5, unit: 'roads' })
  },
  {
    id: 'gracehill_amber',
    name: 'Gracehill Heritage Coat',
    unlockText: 'Discover 3 landmarks',
    color: '#d97706',
    accent: '#fef3c7',
    check: (ctx) => ctx.landmarks >= 3,
    progress: (ctx) => ({ current: ctx.landmarks, target: 3, unit: 'sites' })
  },
  {
    id: 'midnight_runner',
    name: 'Midnight Windbreaker',
    unlockText: 'Walk 15 km total',
    color: '#1e293b',
    accent: '#94a3b8',
    check: (ctx) => ctx.distanceKm >= 15,
    progress: (ctx) => ({ current: Math.floor(ctx.distanceKm), target: 15, unit: 'km' })
  },
  {
    id: 'ulster_storm',
    name: 'Storm Shell Parka',
    unlockText: 'Complete a road in heavy rain',
    color: '#1d4ed8',
    accent: '#93c5fd',
    check: (ctx) => Boolean(ctx.stormRoad),
    progress: (ctx) => ({ current: ctx.stormRoad ? 1 : 0, target: 1, unit: 'storm road' })
  },
  {
    id: 'hivis_captain',
    name: 'Hi-Vis Road Captain',
    unlockText: 'Walk 50 roads',
    color: '#84cc16',
    accent: '#1e293b',
    check: (ctx) => ctx.totalRoads >= 50,
    progress: (ctx) => ({ current: ctx.totalRoads, target: 50, unit: 'roads' })
  },
  {
    id: 'champion_gold',
    name: 'Legend Gold Jacket',
    unlockText: 'Walk 150 roads or 7-day streak',
    color: '#eab308',
    accent: '#fef9c3',
    check: (ctx) => ctx.totalRoads >= 150 || ctx.streakDays >= 7,
    progress: (ctx) => ({ current: ctx.totalRoads, target: 150, unit: 'roads' })
  }
];

export const SHOES = [
  {
    id: 'everyday',
    name: 'Everyday Trainers',
    unlockText: 'Starter gear',
    color: '#1e293b',
    sole: '#e2e8f0',
    check: () => true,
    progress: () => ({ current: 1, target: 1, unit: '' })
  },
  {
    id: 'white_kicks',
    name: 'Fresh White Kicks',
    unlockText: 'Walk 2 roads',
    color: '#f8fafc',
    sole: '#ef4444',
    check: (ctx) => ctx.totalRoads >= 2,
    progress: (ctx) => ({ current: ctx.totalRoads, target: 2, unit: 'roads' })
  },
  {
    id: 'trail_boots',
    name: 'Antrim Trail Boots',
    unlockText: 'Walk 5 lanes or backroads',
    color: '#78350f',
    sole: '#f59e0b',
    check: (ctx) => ctx.backroads >= 5,
    progress: (ctx) => ({ current: ctx.backroads, target: 5, unit: 'lanes' })
  },
  {
    id: 'turbo_coral',
    name: 'Turbo Coral Runners',
    unlockText: 'Walk 10 km total',
    color: '#f97316',
    sole: '#fff7ed',
    check: (ctx) => ctx.distanceKm >= 10,
    progress: (ctx) => ({ current: Math.floor(ctx.distanceKm), target: 10, unit: 'km' })
  },
  {
    id: 'storm_wellies',
    name: 'Puddle-Stomp Wellies',
    unlockText: 'Complete a road in rain',
    color: '#0d9488',
    sole: '#115e59',
    check: (ctx) => Boolean(ctx.rainRoad),
    progress: (ctx) => ({ current: ctx.rainRoad ? 1 : 0, target: 1, unit: 'rain road' })
  },
  {
    id: 'emerald_sprinters',
    name: 'Emerald Sprinters',
    unlockText: 'Walk 20 roads',
    color: '#10b981',
    sole: '#ecfdf5',
    check: (ctx) => ctx.totalRoads >= 20,
    progress: (ctx) => ({ current: ctx.totalRoads, target: 20, unit: 'roads' })
  },
  {
    id: 'golden_wings',
    name: 'Golden Stride Kicks',
    unlockText: 'Walk 50 km total',
    color: '#f59e0b',
    sole: '#fef08a',
    check: (ctx) => ctx.distanceKm >= 50,
    progress: (ctx) => ({ current: Math.floor(ctx.distanceKm), target: 50, unit: 'km' })
  }
];

export const DEFAULT_CHARACTER = {
  hat: 'cap',
  shirt: 'trail_red',
  shoes: 'everyday',
  skin: 'peach',
  hair: 'chestnut'
};

export const HAT_IDS = new Set(HATS.map((x) => x.id));
export const SHIRT_IDS = new Set(SHIRTS.map((x) => x.id));
export const SHOE_IDS = new Set(SHOES.map((x) => x.id));
export const SKIN_IDS = new Set(SKIN_TONES.map((x) => x.id));
export const HAIR_IDS = new Set(HAIR_COLORS.map((x) => x.id));

export function sanitizeCharacter(raw) {
  const c = raw && typeof raw === 'object' ? raw : {};
  return {
    hat: HAT_IDS.has(c.hat) ? c.hat : DEFAULT_CHARACTER.hat,
    shirt: SHIRT_IDS.has(c.shirt) ? c.shirt : DEFAULT_CHARACTER.shirt,
    shoes: SHOE_IDS.has(c.shoes) ? c.shoes : DEFAULT_CHARACTER.shoes,
    skin: SKIN_IDS.has(c.skin) ? c.skin : DEFAULT_CHARACTER.skin,
    hair: HAIR_IDS.has(c.hair) ? c.hair : DEFAULT_CHARACTER.hair
  };
}

export function buildUnlockContext(state, roads) {
  const doneSet = new Set(state.completedRoads || []);
  const byArea = {};
  let backroads = 0;
  for (const r of roads || []) {
    if (!doneSet.has(r.id)) continue;
    byArea[r.area] = (byArea[r.area] || 0) + 1;
    if (r.category === 'unclassified' || r.category === 'service') backroads++;
  }
  return {
    totalRoads: (state.completedRoads || []).length,
    distanceKm: Number(state.totalDistanceKm) || 0,
    landmarks: (state.discoveredLandmarks || []).length,
    streakDays: Number(state.streakDays) || 0,
    byArea,
    backroads,
    rainRoad: Boolean(state.rainRoadCompleted),
    stormRoad: Boolean(state.stormRoadCompleted),
    nightRoad: Boolean(state.nightRoadCompleted)
  };
}

export function getUnlockedGearIds(ctx) {
  const unlocked = new Set();
  for (const h of HATS) if (h.check(ctx)) unlocked.add(`hat:${h.id}`);
  for (const s of SHIRTS) if (s.check(ctx)) unlocked.add(`shirt:${s.id}`);
  for (const sh of SHOES) if (sh.check(ctx)) unlocked.add(`shoes:${sh.id}`);
  return unlocked;
}

export function findGearItem(slot, id) {
  if (slot === 'hat') return HATS.find((x) => x.id === id) || HATS[0];
  if (slot === 'shirt') return SHIRTS.find((x) => x.id === id) || SHIRTS[0];
  if (slot === 'shoes') return SHOES.find((x) => x.id === id) || SHOES[0];
  return null;
}

let _svgUid = 0;

function shiftHex(hex, amount) {
  const clean = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#64748b';
  const num = parseInt(clean, 16);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(((num >> 16) & 255) + amount);
  const g = clamp(((num >> 8) & 255) + amount);
  const b = clamp((num & 255) + amount);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function renderHatSvg(hat, gid) {
  switch (hat.id) {
    case 'beanie':
      return `
        <path d="M9.8 8.0C9.9 2.3 22.1 2.3 22.2 8.0Z" fill="url(#${gid}h)" stroke="#0f172a" stroke-opacity="0.22" stroke-width="0.45"/>
        <ellipse cx="14.2" cy="4.7" rx="2.7" ry="1.2" transform="rotate(-18 14.2 4.7)" fill="#fff" opacity="0.28"/>
        <rect x="9.5" y="6.6" width="13" height="2.7" rx="1.35" fill="${hat.accent}" stroke="#0f172a" stroke-opacity="0.18" stroke-width="0.4"/>
        <path d="M10.8 7.3H21.2" stroke="#fff" stroke-opacity="0.35" stroke-width="0.7" stroke-linecap="round"/>
        <circle cx="16" cy="2.1" r="1.9" fill="${hat.accent}" stroke="#0f172a" stroke-opacity="0.18" stroke-width="0.4"/>
        <circle cx="15.4" cy="1.55" r="0.65" fill="#fff" opacity="0.5"/>`;
    case 'visor':
      return `
        <rect x="9.8" y="5.8" width="12.4" height="2.5" rx="1.2" fill="url(#${gid}h)" stroke="#0f172a" stroke-opacity="0.2" stroke-width="0.4"/>
        <path d="M10.8 7.9L22.5 7.9L24.1 9.8L12.6 9.8Z" fill="${hat.accent}"/>
        <path d="M11.6 8.3L22.1 8.3" stroke="#fff" stroke-opacity="0.4" stroke-width="0.55" stroke-linecap="round"/>`;
    case 'bucket':
      return `
        <path d="M11.1 6.7C11.4 2.8 20.6 2.8 20.9 6.7Z" fill="url(#${gid}h)"/>
        <path d="M8.1 7.9Q16 5.5 23.9 7.9L22.7 9.4Q16 7.4 9.3 9.4Z" fill="url(#${gid}h)" stroke="${hat.accent}" stroke-width="0.85"/>
        <ellipse cx="14.2" cy="4.4" rx="2.2" ry="0.9" transform="rotate(-15 14.2 4.4)" fill="#fff" opacity="0.28"/>`;
    case 'storm_hood':
      return `
        <path d="M9.0 12.2C8.4 2.8 11.8 1.4 16 1.4C20.2 1.4 23.6 2.8 23.0 12.2L21.0 11.1C20.9 4.5 11.1 4.5 11.0 11.1Z" fill="url(#${gid}h)" stroke="${hat.accent}" stroke-width="0.85"/>
        <path d="M11.4 4.2Q16 2.4 20.6 4.2" stroke="#fff" stroke-opacity="0.32" stroke-width="0.9" stroke-linecap="round"/>`;
    case 'night_cap':
      return `
        <path d="M10.2 7.3C10.6 2.8 21.4 2.8 21.8 7.3Z" fill="url(#${gid}h)"/>
        <path d="M11.2 7.2L23.2 7.2L24.2 8.9L12.1 8.9Z" fill="${shiftHex(hat.color, -18)}"/>
        <ellipse cx="14.2" cy="4.7" rx="2.4" ry="1.0" transform="rotate(-16 14.2 4.7)" fill="#fff" opacity="0.26"/>
        <circle cx="16" cy="5.2" r="1.5" fill="${hat.accent}"/>
        <circle cx="15.5" cy="4.8" r="0.45" fill="#fff" opacity="0.7"/>`;
    case 'fedora':
      return `
        <ellipse cx="16" cy="7.3" rx="8.4" ry="2.1" fill="${shiftHex(hat.color, -18)}" stroke="#0f172a" stroke-opacity="0.25" stroke-width="0.4"/>
        <path d="M11.0 6.8L12.2 2.5Q16 3.5 19.8 2.5L21.0 6.8Z" fill="url(#${gid}h)"/>
        <rect x="11.3" y="5.4" width="9.4" height="1.35" rx="0.6" fill="${hat.accent}"/>
        <ellipse cx="14.4" cy="3.8" rx="1.9" ry="0.75" fill="#fff" opacity="0.25"/>`;
    case 'crown':
      return `
        <path d="M10.2 7.6L9.5 2.4L13.1 4.9L16 1.2L18.9 4.9L22.5 2.4L21.8 7.6Z" fill="url(#${gid}h)" stroke="${hat.accent}" stroke-width="0.9" stroke-linejoin="round"/>
        <circle cx="16" cy="5.1" r="1.25" fill="#ef4444" stroke="#fff" stroke-width="0.35"/>
        <circle cx="12.5" cy="5.5" r="0.75" fill="#38bdf8"/>
        <circle cx="19.5" cy="5.5" r="0.75" fill="#10b981"/>
        <circle cx="15.6" cy="4.7" r="0.4" fill="#fff" opacity="0.8"/>`;
    case 'cap':
    default:
      return `
        <path d="M10.1 7.2C10.5 2.9 13.0 1.8 16 1.8C19.0 1.8 21.5 2.9 21.9 7.2Z" fill="url(#${gid}h)"/>
        <ellipse cx="14.1" cy="4.1" rx="2.5" ry="1.05" transform="rotate(-18 14.1 4.1)" fill="#fff" opacity="0.34"/>
        <path d="M10.8 7.0C14.8 6.0 19.6 6.2 23.6 7.5L24.5 9.1C20.0 9.6 15.2 9.4 11.4 8.5Z" fill="url(#${gid}hb)" stroke="#0f172a" stroke-opacity="0.18" stroke-width="0.35"/>
        <path d="M12.2 7.5C15.8 7.0 19.5 7.2 22.8 8.0" stroke="#fff" stroke-opacity="0.4" stroke-width="0.55" stroke-linecap="round"/>
        <circle cx="16" cy="2.1" r="0.75" fill="${hat.accent}"/>`;
  }
}

function renderBackHatSvg(hat, gid) {
  switch (hat.id) {
    case 'beanie':
      return `
        <path d="M13.6 10.6C13.7 4.0 26.3 4.0 26.4 10.6Z" fill="url(#${gid}h)" stroke="#0f172a" stroke-opacity="0.22" stroke-width="0.45"/>
        <ellipse cx="18.2" cy="6.6" rx="3.0" ry="1.3" transform="rotate(-16 18.2 6.6)" fill="#fff" opacity="0.26"/>
        <rect x="13.2" y="9.1" width="13.6" height="3.0" rx="1.5" fill="${hat.accent}" stroke="#0f172a" stroke-opacity="0.18" stroke-width="0.4"/>
        <circle cx="20" cy="3.6" r="2.1" fill="${hat.accent}"/>
        <circle cx="19.3" cy="3.0" r="0.65" fill="#fff" opacity="0.5"/>`;
    case 'bucket':
      return `
        <path d="M14.2 8.8C14.6 4.4 25.4 4.4 25.8 8.8Z" fill="url(#${gid}h)"/>
        <path d="M10.4 10.6Q20 13.4 29.6 10.6L28.2 8.8Q20 10.6 11.8 8.8Z" fill="url(#${gid}h)" stroke="${hat.accent}" stroke-width="0.8"/>`;
    case 'storm_hood':
      return `
        <path d="M12.2 18.2C11.4 5.2 14.8 3.2 20 3.2C25.2 3.2 28.6 5.2 27.8 18.2Z" fill="url(#${gid}h)" stroke="${hat.accent}" stroke-width="0.85"/>
        <path d="M15.4 6.2Q20 4.4 24.6 6.2" stroke="#fff" stroke-opacity="0.28" stroke-width="1.0" stroke-linecap="round"/>`;
    case 'fedora':
      return `
        <ellipse cx="20" cy="9.8" rx="9.2" ry="2.5" fill="${shiftHex(hat.color, -18)}" stroke="#0f172a" stroke-opacity="0.25" stroke-width="0.4"/>
        <path d="M14.4 9.2L15.6 4.2Q20 5.4 24.4 4.2L25.6 9.2Z" fill="url(#${gid}h)"/>
        <rect x="14.6" y="7.5" width="10.8" height="1.6" rx="0.6" fill="${hat.accent}"/>`;
    case 'crown':
      return `
        <path d="M13.8 9.8L13.1 4.2L16.8 6.8L20 2.8L23.2 6.8L26.9 4.2L26.2 9.8Z" fill="url(#${gid}h)" stroke="${hat.accent}" stroke-width="0.9" stroke-linejoin="round"/>
        <circle cx="20" cy="7.2" r="1.2" fill="#38bdf8"/>`;
    case 'visor':
      return `
        <path d="M13.4 8.6Q20 10.2 26.6 8.6" stroke="${hat.color}" stroke-width="2.6" stroke-linecap="round"/>
        <rect x="18.2" y="7.9" width="3.6" height="1.6" rx="0.6" fill="${hat.accent}"/>`;
    case 'night_cap':
      return `
        <path d="M13.6 9.8C14.0 4.2 26.0 4.2 26.4 9.8Z" fill="url(#${gid}h)"/>
        <ellipse cx="18.2" cy="6.6" rx="2.6" ry="1.1" fill="#fff" opacity="0.25"/>
        <path d="M13.4 9.6Q20 11.4 26.6 9.6" stroke="${shiftHex(hat.color, -22)}" stroke-width="1.8" stroke-linecap="round"/>`;
    case 'cap':
    default:
      return `
        <path d="M13.4 10.2C13.8 4.2 16.6 3.0 20 3.0C23.4 3.0 26.2 4.2 26.6 10.2Z" fill="url(#${gid}h)"/>
        <ellipse cx="18.0" cy="5.8" rx="2.8" ry="1.2" transform="rotate(-18 18.0 5.8)" fill="#fff" opacity="0.30"/>
        <!-- Rear cap curve & adjuster strap -->
        <path d="M13.4 9.8Q20 11.4 26.6 9.8" stroke="${shiftHex(hat.color, -28)}" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M17.2 10.0A3.0 2.0 0 0 1 22.8 10.0" fill="rgba(15,23,42,0.22)"/>
        <rect x="18.2" y="9.8" width="3.6" height="1.1" rx="0.4" fill="${hat.accent}"/>
        <circle cx="20" cy="3.2" r="0.85" fill="${hat.accent}"/>`;
  }
}

/**
 * Render the customizable walking explorer character with athletic human-like
 * Pokémon GO avatar proportions. Supports:
 * - view: 'front' (Wardrobe, Leaderboard, Mini Avatar)
 * - view: 'back'  (3rd-person street camera walking forward down the road)
 * Safe: all color/item IDs are resolved exclusively from allowlisted wardrobe catalogs.
 */
export function renderExplorerSvg(character, { size = 48, showShadow = true, view = 'front' } = {}) {
  const ch = sanitizeCharacter(character);
  const hat = findGearItem('hat', ch.hat);
  const shirt = findGearItem('shirt', ch.shirt);
  const shoes = findGearItem('shoes', ch.shoes);
  const skin = (SKIN_TONES.find((x) => x.id === ch.skin) || SKIN_TONES[1]).hex;
  const hair = (HAIR_COLORS.find((x) => x.id === ch.hair) || HAIR_COLORS[0]).hex;

  const gid = `ex${++_svgUid}_`;
  const isHiVis = shirt.id === 'hivis_captain';

  const shirtHi = shiftHex(shirt.color, 44);
  const shirtLo = shiftHex(shirt.color, -46);
  const hatHi = shiftHex(hat.color, 42);
  const hatLo = shiftHex(hat.color, -40);
  const hatAccentLo = shiftHex(hat.accent, -34);
  const skinHi = shiftHex(skin, 28);
  const skinLo = shiftHex(skin, -30);
  const hairHi = shiftHex(hair, 36);
  const hairLo = shiftHex(hair, -32);
  const shoeHi = shiftHex(shoes.color, 34);
  const shoeLo = shiftHex(shoes.color, -38);
  const packHi = '#64748b';
  const packMid = '#334155';
  const packLo = '#0f172a';

  const defs = `
    <defs>
      <radialGradient id="${gid}sk" cx="38%" cy="30%" r="68%">
        <stop offset="0%" stop-color="${skinHi}"/>
        <stop offset="58%" stop-color="${skin}"/>
        <stop offset="100%" stop-color="${skinLo}"/>
      </radialGradient>
      <linearGradient id="${gid}hr" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="${hairHi}"/>
        <stop offset="55%" stop-color="${hair}"/>
        <stop offset="100%" stop-color="${hairLo}"/>
      </linearGradient>
      <linearGradient id="${gid}sh" x1="0.15" y1="0" x2="0.88" y2="1">
        <stop offset="0%" stop-color="${shirtHi}"/>
        <stop offset="52%" stop-color="${shirt.color}"/>
        <stop offset="100%" stop-color="${shirtLo}"/>
      </linearGradient>
      <linearGradient id="${gid}h" x1="0.2" y1="0" x2="0.82" y2="1">
        <stop offset="0%" stop-color="${hatHi}"/>
        <stop offset="55%" stop-color="${hat.color}"/>
        <stop offset="100%" stop-color="${hatLo}"/>
      </linearGradient>
      <linearGradient id="${gid}hb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${hat.accent}"/>
        <stop offset="100%" stop-color="${hatAccentLo}"/>
      </linearGradient>
      <linearGradient id="${gid}sn" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${shoeHi}"/>
        <stop offset="100%" stop-color="${shoeLo}"/>
      </linearGradient>
      <linearGradient id="${gid}pt" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#334155"/>
        <stop offset="48%" stop-color="#1e293b"/>
        <stop offset="100%" stop-color="#0f172a"/>
      </linearGradient>
      <linearGradient id="${gid}bp" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="${packHi}"/>
        <stop offset="55%" stop-color="${packMid}"/>
        <stop offset="100%" stop-color="${packLo}"/>
      </linearGradient>
    </defs>`;

  if (view === 'back') {
    // 3rd-person over-the-shoulder Pokémon GO trainer walking forward down the street
    return `<svg width="${Number(size)}" height="${Number(size) * 1.25}" viewBox="0 0 40 54" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      ${defs}
      ${showShadow ? `
        <ellipse cx="20.4" cy="50.8" rx="10.2" ry="2.8" fill="rgba(2, 6, 23, 0.44)"/>
        <ellipse cx="20.0" cy="50.6" rx="6.0" ry="1.5" fill="rgba(2, 6, 23, 0.34)"/>
      ` : ''}

      <!-- Articulated Athletic Legs & Sneakers (rear stride) -->
      <g class="char-leg-l">
        <path d="M15.4 31.2L14.2 40.2L13.6 46.8" stroke="url(#${gid}pt)" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M14.4 32.5L13.5 39.8" stroke="#94a3b8" stroke-opacity="0.24" stroke-width="1.2" stroke-linecap="round"/>
        <!-- Rear sneaker heel -->
        <rect x="10.4" y="45.8" width="6.4" height="4.0" rx="1.9" fill="url(#${gid}sn)" stroke="#0f172a" stroke-opacity="0.36" stroke-width="0.5"/>
        <rect x="10.2" y="48.5" width="6.8" height="1.55" rx="0.75" fill="${shoes.sole}" stroke="#0f172a" stroke-opacity="0.25" stroke-width="0.35"/>
      </g>
      <g class="char-leg-r">
        <path d="M24.6 31.2L25.8 40.2L26.4 46.8" stroke="url(#${gid}pt)" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M25.6 32.5L26.5 39.8" stroke="#94a3b8" stroke-opacity="0.20" stroke-width="1.2" stroke-linecap="round"/>
        <rect x="23.2" y="45.8" width="6.4" height="4.0" rx="1.9" fill="url(#${gid}sn)" stroke="#0f172a" stroke-opacity="0.36" stroke-width="0.5"/>
        <rect x="23.0" y="48.5" width="6.8" height="1.55" rx="0.75" fill="${shoes.sole}" stroke="#0f172a" stroke-opacity="0.25" stroke-width="0.35"/>
      </g>

      <!-- Athletic Hips / Shorts / Trousers waistband -->
      <path d="M13.0 29.8L27.0 29.8L26.4 33.4Q20 35.0 13.6 33.4Z" fill="#0f172a"/>

      <!-- Swinging Athletic Arms -->
      <g class="char-arm-l">
        <path d="M12.2 19.2L8.9 27.6L8.2 31.4" stroke="url(#${gid}sh)" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="8.0" cy="32.2" r="2.0" fill="url(#${gid}sk)" stroke="#0f172a" stroke-opacity="0.22" stroke-width="0.4"/>
      </g>
      <g class="char-arm-r">
        <path d="M27.8 19.2L31.1 27.6L31.8 31.4" stroke="url(#${gid}sh)" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="32.0" cy="32.2" r="2.0" fill="url(#${gid}sk)" stroke="#0f172a" stroke-opacity="0.22" stroke-width="0.4"/>
      </g>

      <!-- Athletic Tapered Torso / Jacket Back -->
      <path d="M12.2 17.6Q20 15.6 27.8 17.6L26.8 30.8Q20 32.0 13.2 30.8Z" fill="url(#${gid}sh)" stroke="#ffffff" stroke-opacity="0.88" stroke-width="1.2"/>
      ${isHiVis
        ? `<rect x="12.9" y="25.0" width="14.2" height="1.9" rx="0.4" fill="#e2e8f0"/><rect x="13.2" y="28.0" width="13.6" height="1.6" rx="0.4" fill="#e2e8f0"/>`
        : `<path d="M14.2 18.2L25.8 18.2" stroke="#fff" stroke-opacity="0.28" stroke-width="0.9" stroke-linecap="round"/>`
      }

      <!-- Full 3D Adventure Backpack (signature Pokémon GO silhouette!) -->
      <rect x="13.2" y="18.6" width="13.6" height="12.8" rx="4.2" fill="url(#${gid}bp)" stroke="#0f172a" stroke-opacity="0.42" stroke-width="0.6"/>
      <!-- Top flap & glowing rim -->
      <path d="M13.6 21.8Q20 24.4 26.4 21.8L26.4 20.6Q20 18.0 13.6 20.6Z" fill="#475569" stroke="#cbd5e1" stroke-opacity="0.4" stroke-width="0.5"/>
      <!-- Center badge / reflective explorer patch -->
      <rect x="17.8" y="24.2" width="4.4" height="3.2" rx="1.1" fill="${shirt.accent}" stroke="#fff" stroke-opacity="0.72" stroke-width="0.5"/>
      <!-- Side pocket depth -->
      <rect x="11.9" y="23.2" width="2.0" height="5.4" rx="1.0" fill="#1e293b"/>
      <rect x="26.1" y="23.2" width="2.0" height="5.4" rx="1.0" fill="#1e293b"/>
      <!-- Bottom trim & buckle -->
      <line x1="15.2" y1="29.4" x2="24.8" y2="29.4" stroke="#94a3b8" stroke-opacity="0.35" stroke-width="0.9" stroke-linecap="round"/>
      <!-- Shoulder strap peek -->
      <path d="M13.6 17.6L12.6 20.2" stroke="#1e293b" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M26.4 17.6L27.4 20.2" stroke="#1e293b" stroke-width="1.6" stroke-linecap="round"/>

      <!-- Neck & Ears -->
      <rect x="17.8" y="13.8" width="4.4" height="3.6" rx="1.8" fill="url(#${gid}sk)"/>
      <circle cx="13.5" cy="11.0" r="1.5" fill="url(#${gid}sk)"/>
      <circle cx="26.5" cy="11.0" r="1.5" fill="url(#${gid}sk)"/>

      <!-- Full Rear Head & Sculpted Hair -->
      <circle cx="20" cy="10.4" r="6.3" fill="url(#${gid}hr)" stroke="#ffffff" stroke-opacity="0.88" stroke-width="1.1"/>
      <path d="M15.4 13.8Q20 15.8 24.6 13.8" stroke="${hairLo}" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="17.8" cy="7.6" rx="2.6" ry="1.0" transform="rotate(-14 17.8 7.6)" fill="#fff" opacity="0.18"/>

      <!-- Rear Hat -->
      ${renderBackHatSvg(hat, gid)}
    </svg>`;
  }

  // Front view (Wardrobe, Leaderboard, Mini Avatar) — matching sleek human-like proportions!
  return `<svg width="${Number(size)}" height="${Number(size)}" viewBox="0 0 40 54" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    ${defs}
    ${showShadow ? `
      <ellipse cx="20.4" cy="50.8" rx="10.2" ry="2.8" fill="rgba(2, 6, 23, 0.44)"/>
      <ellipse cx="20.0" cy="50.6" rx="6.0" ry="1.5" fill="rgba(2, 6, 23, 0.34)"/>
    ` : ''}

    <!-- Backpack peek behind shoulders -->
    <rect x="11.4" y="17.8" width="17.2" height="12.0" rx="4.4" fill="url(#${gid}bp)" stroke="#0f172a" stroke-opacity="0.32" stroke-width="0.5"/>

    <!-- Articulated Athletic Legs & Sculpted Sneakers -->
    <g class="char-leg-l">
      <path d="M15.4 31.2L14.2 40.2L13.6 46.8" stroke="url(#${gid}pt)" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M14.4 32.5L13.5 39.8" stroke="#94a3b8" stroke-opacity="0.28" stroke-width="1.2" stroke-linecap="round"/>
      <rect x="9.8" y="45.8" width="7.2" height="3.9" rx="1.9" fill="url(#${gid}sn)" stroke="#0f172a" stroke-opacity="0.36" stroke-width="0.5"/>
      <ellipse cx="12.6" cy="46.7" rx="1.8" ry="0.6" fill="#fff" opacity="0.46"/>
      <rect x="9.6" y="48.5" width="7.6" height="1.5" rx="0.75" fill="${shoes.sole}" stroke="#0f172a" stroke-opacity="0.24" stroke-width="0.35"/>
    </g>
    <g class="char-leg-r">
      <path d="M24.6 31.2L25.8 40.2L26.4 46.8" stroke="url(#${gid}pt)" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M25.6 32.5L26.5 39.8" stroke="#94a3b8" stroke-opacity="0.24" stroke-width="1.2" stroke-linecap="round"/>
      <rect x="23.0" y="45.8" width="7.2" height="3.9" rx="1.9" fill="url(#${gid}sn)" stroke="#0f172a" stroke-opacity="0.36" stroke-width="0.5"/>
      <ellipse cx="25.8" cy="46.7" rx="1.8" ry="0.6" fill="#fff" opacity="0.46"/>
      <rect x="22.8" y="48.5" width="7.6" height="1.5" rx="0.75" fill="${shoes.sole}" stroke="#0f172a" stroke-opacity="0.24" stroke-width="0.35"/>
    </g>

    <!-- Trousers waistband -->
    <path d="M13.0 29.8L27.0 29.8L26.4 33.4Q20 35.0 13.6 33.4Z" fill="#0f172a"/>

    <!-- Athletic Swinging Arms -->
    <g class="char-arm-l">
      <path d="M12.2 19.2L8.9 27.6L8.2 31.4" stroke="url(#${gid}sh)" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="8.0" cy="32.2" r="2.0" fill="url(#${gid}sk)" stroke="#0f172a" stroke-opacity="0.2" stroke-width="0.35"/>
    </g>
    <g class="char-arm-r">
      <path d="M27.8 19.2L31.1 27.6L31.8 31.4" stroke="url(#${gid}sh)" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="32.0" cy="32.2" r="2.0" fill="url(#${gid}sk)" stroke="#0f172a" stroke-opacity="0.2" stroke-width="0.35"/>
    </g>

    <!-- Tapered Athletic Jacket / Torso -->
    <path d="M12.2 17.6Q20 15.6 27.8 17.6L26.8 30.8Q20 32.0 13.2 30.8Z" fill="url(#${gid}sh)" stroke="#ffffff" stroke-opacity="0.92" stroke-width="1.25"/>
    <ellipse cx="17.2" cy="19.6" rx="4.0" ry="1.3" fill="#fff" opacity="0.28"/>
    <path d="M15.0 17.6L14.2 25.0" stroke="#334155" stroke-opacity="0.65" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M25.0 17.6L25.8 25.0" stroke="#334155" stroke-opacity="0.65" stroke-width="1.5" stroke-linecap="round"/>
    <rect x="13.8" y="21.6" width="1.5" height="1.1" rx="0.25" fill="#cbd5e1"/>
    <rect x="24.7" y="21.6" width="1.5" height="1.1" rx="0.25" fill="#cbd5e1"/>
    ${isHiVis
      ? `<rect x="12.9" y="24.6" width="14.2" height="1.9" rx="0.4" fill="#e2e8f0"/><rect x="13.2" y="27.8" width="13.6" height="1.6" rx="0.4" fill="#e2e8f0"/>`
      : `<line x1="20" y1="18.2" x2="20" y2="30.6" stroke="${shirt.accent}" stroke-width="1.6" stroke-linecap="round" opacity="0.92"/>`
    }

    <!-- Neck & Ears -->
    <rect x="17.8" y="14.0" width="4.4" height="3.6" rx="1.8" fill="url(#${gid}sk)"/>
    <circle cx="13.6" cy="10.9" r="1.45" fill="url(#${gid}sk)"/>
    <circle cx="26.4" cy="10.9" r="1.45" fill="url(#${gid}sk)"/>

    <!-- Spherical Sculpted Head -->
    <circle cx="20" cy="10.3" r="6.1" fill="url(#${gid}sk)" stroke="#ffffff" stroke-opacity="0.94" stroke-width="1.15"/>
    <path d="M13.9 9.8C13.9 6.0 16.5 4.4 20 4.4C23.5 4.4 26.1 6.0 26.1 9.8L25.2 10.7C24.4 8.2 22.5 7.2 20 7.2C17.5 7.2 15.6 8.2 14.8 10.7Z" fill="url(#${gid}hr)"/>
    <!-- Cheeks, Eyes & Smile -->
    <ellipse cx="16.4" cy="12.1" rx="1.1" ry="0.55" fill="#f43f5e" opacity="0.28"/>
    <ellipse cx="23.6" cy="12.1" rx="1.1" ry="0.55" fill="#f43f5e" opacity="0.28"/>
    <circle cx="17.8" cy="10.8" r="0.92" fill="#0f172a"/>
    <circle cx="17.5" cy="10.5" r="0.32" fill="#ffffff"/>
    <circle cx="22.2" cy="10.8" r="0.92" fill="#0f172a"/>
    <circle cx="21.9" cy="10.5" r="0.32" fill="#ffffff"/>
    <path d="M18.2 13.0Q20 14.3 21.8 13.0" stroke="#7c2d12" stroke-width="0.85" stroke-linecap="round" fill="none"/>

    <!-- Hat (scaled cleanly onto 40x54 human head) -->
    <ellipse cx="20" cy="8.2" rx="5.9" ry="1.1" fill="rgba(15, 23, 42, 0.28)"/>
    <g transform="translate(4, 1.4) scale(1.0)">
      ${renderHatSvg(hat, gid)}
    </g>
  </svg>`;
}

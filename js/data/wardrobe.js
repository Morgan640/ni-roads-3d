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

/**
 * Render the customizable walking explorer character as a volumetric 3D-shaded inline SVG.
 * Safe: all color/item IDs are resolved exclusively from allowlisted wardrobe catalogs.
 */
export function renderExplorerSvg(character, { size = 40, showShadow = true } = {}) {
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

  return `<svg width="${Number(size)}" height="${Number(size)}" viewBox="0 0 32 34" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <radialGradient id="${gid}sk" cx="38%" cy="32%" r="68%">
        <stop offset="0%" stop-color="${skinHi}"/>
        <stop offset="58%" stop-color="${skin}"/>
        <stop offset="100%" stop-color="${skinLo}"/>
      </radialGradient>
      <linearGradient id="${gid}hr" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${hairHi}"/>
        <stop offset="55%" stop-color="${hair}"/>
        <stop offset="100%" stop-color="${hairLo}"/>
      </linearGradient>
      <linearGradient id="${gid}sh" x1="0.2" y1="0" x2="0.85" y2="1">
        <stop offset="0%" stop-color="${shirtHi}"/>
        <stop offset="52%" stop-color="${shirt.color}"/>
        <stop offset="100%" stop-color="${shirtLo}"/>
      </linearGradient>
      <linearGradient id="${gid}h" x1="0.2" y1="0" x2="0.8" y2="1">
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
        <stop offset="50%" stop-color="#1e293b"/>
        <stop offset="100%" stop-color="#0f172a"/>
      </linearGradient>
      <linearGradient id="${gid}bp" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#64748b"/>
        <stop offset="100%" stop-color="#1e293b"/>
      </linearGradient>
    </defs>

    ${showShadow ? `
      <ellipse cx="16.4" cy="31.2" rx="8.6" ry="2.7" fill="rgba(2, 6, 23, 0.44)"/>
      <ellipse cx="16.0" cy="31.0" rx="5.2" ry="1.5" fill="rgba(2, 6, 23, 0.32)"/>
    ` : ''}

    <!-- 3D Backpack body peeking behind shoulders -->
    <rect x="8.8" y="13.2" width="14.4" height="9.4" rx="4.2" fill="url(#${gid}bp)" stroke="#0f172a" stroke-opacity="0.32" stroke-width="0.5"/>
    <path d="M10.4 15.2H21.6" stroke="#94a3b8" stroke-opacity="0.45" stroke-width="0.7" stroke-linecap="round"/>

    <!-- Legs & sculpted 3D sneakers -->
    <g class="char-leg-l">
      <line x1="13.0" y1="21.8" x2="11.6" y2="27.6" stroke="url(#${gid}pt)" stroke-width="4.1" stroke-linecap="round"/>
      <line x1="12.2" y1="22.4" x2="11.0" y2="26.6" stroke="#64748b" stroke-opacity="0.32" stroke-width="1" stroke-linecap="round"/>
      <rect x="8.1" y="26.8" width="6.2" height="3.2" rx="1.6" fill="url(#${gid}sn)" stroke="#0f172a" stroke-opacity="0.35" stroke-width="0.45"/>
      <ellipse cx="10.4" cy="27.5" rx="1.4" ry="0.5" fill="#fff" opacity="0.38"/>
      <rect x="8.0" y="29.0" width="6.4" height="1.35" rx="0.68" fill="${shoes.sole}" stroke="#0f172a" stroke-opacity="0.22" stroke-width="0.35"/>
    </g>
    <g class="char-leg-r">
      <line x1="19.0" y1="21.8" x2="20.4" y2="27.6" stroke="url(#${gid}pt)" stroke-width="4.1" stroke-linecap="round"/>
      <line x1="18.2" y1="22.4" x2="19.4" y2="26.6" stroke="#64748b" stroke-opacity="0.26" stroke-width="1" stroke-linecap="round"/>
      <rect x="17.7" y="26.8" width="6.2" height="3.2" rx="1.6" fill="url(#${gid}sn)" stroke="#0f172a" stroke-opacity="0.35" stroke-width="0.45"/>
      <ellipse cx="20.0" cy="27.5" rx="1.4" ry="0.5" fill="#fff" opacity="0.38"/>
      <rect x="17.6" y="29.0" width="6.4" height="1.35" rx="0.68" fill="${shoes.sole}" stroke="#0f172a" stroke-opacity="0.22" stroke-width="0.35"/>
    </g>

    <!-- 3D Cylindrical Arms -->
    <g class="char-arm-l">
      <line x1="10.0" y1="14.6" x2="6.6" y2="20.8" stroke="url(#${gid}sh)" stroke-width="3.9" stroke-linecap="round"/>
      <circle cx="6.4" cy="21.4" r="1.75" fill="url(#${gid}sk)" stroke="#0f172a" stroke-opacity="0.16" stroke-width="0.35"/>
      <circle cx="5.9" cy="20.9" r="0.55" fill="#fff" opacity="0.38"/>
    </g>
    <g class="char-arm-r">
      <line x1="22.0" y1="14.6" x2="25.4" y2="20.8" stroke="url(#${gid}sh)" stroke-width="3.9" stroke-linecap="round"/>
      <circle cx="25.6" cy="21.4" r="1.75" fill="url(#${gid}sk)" stroke="#0f172a" stroke-opacity="0.16" stroke-width="0.35"/>
      <circle cx="25.1" cy="20.9" r="0.55" fill="#fff" opacity="0.38"/>
    </g>

    <!-- Sculpted 3D Jacket / Torso -->
    <rect x="9.6" y="12.6" width="12.8" height="11.2" rx="4.6" fill="url(#${gid}sh)" stroke="#ffffff" stroke-opacity="0.88" stroke-width="1.25"/>
    <!-- Top shoulder specular sheen -->
    <ellipse cx="14.2" cy="14.3" rx="3.4" ry="1.2" fill="#fff" opacity="0.25"/>
    <!-- Backpack shoulder straps -->
    <path d="M12.2 13.0L11.6 18.6" stroke="#334155" stroke-opacity="0.6" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M19.8 13.0L20.4 18.6" stroke="#334155" stroke-opacity="0.6" stroke-width="1.2" stroke-linecap="round"/>
    <!-- Collar / Neck shadow -->
    <ellipse cx="16" cy="13.2" rx="3.6" ry="1.2" fill="rgba(15, 23, 42, 0.25)"/>
    ${isHiVis
      ? `<rect x="10.2" y="17.0" width="11.6" height="1.7" rx="0.4" fill="#e2e8f0"/><rect x="10.2" y="20.0" width="11.6" height="1.4" rx="0.4" fill="#e2e8f0"/>`
      : `<line x1="16" y1="13.8" x2="16" y2="23.0" stroke="${shirt.accent}" stroke-width="1.4" stroke-linecap="round" opacity="0.9"/>`
    }

    <!-- Ears -->
    <circle cx="10.8" cy="9.2" r="1.3" fill="url(#${gid}sk)"/>
    <circle cx="21.2" cy="9.2" r="1.3" fill="url(#${gid}sk)"/>

    <!-- Spherical 3D Head -->
    <circle cx="16" cy="8.7" r="5.3" fill="url(#${gid}sk)" stroke="#ffffff" stroke-opacity="0.92" stroke-width="1.1"/>
    <!-- Sculpted 3D Hair with sheen -->
    <path d="M10.7 8.4C10.7 5.0 13.0 3.7 16 3.7C19.0 3.7 21.3 5.0 21.3 8.4L20.5 9.2C19.9 7.1 18.2 6.2 16 6.2C13.8 6.2 12.1 7.1 11.5 9.2Z" fill="url(#${gid}hr)"/>
    <!-- Cheeks -->
    <ellipse cx="12.7" cy="10.3" rx="0.95" ry="0.52" fill="#f43f5e" opacity="0.26"/>
    <ellipse cx="19.3" cy="10.3" rx="0.95" ry="0.52" fill="#f43f5e" opacity="0.26"/>
    <!-- Expressive eyes with sparkle glint -->
    <circle cx="14.1" cy="9.1" r="0.82" fill="#0f172a"/>
    <circle cx="13.82" cy="8.82" r="0.28" fill="#ffffff"/>
    <circle cx="17.9" cy="9.1" r="0.82" fill="#0f172a"/>
    <circle cx="17.62" cy="8.82" r="0.28" fill="#ffffff"/>
    <!-- Smile -->
    <path d="M14.5 11.0Q16 12.2 17.5 11.0" stroke="#7c2d12" stroke-width="0.78" stroke-linecap="round" fill="none"/>

    <!-- Hat underside ambient occlusion + 3D Hat -->
    <ellipse cx="16" cy="7.2" rx="5.1" ry="0.9" fill="rgba(15, 23, 42, 0.22)"/>
    ${renderHatSvg(hat, gid)}
  </svg>`;
}

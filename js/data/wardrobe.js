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

function renderHatSvg(hat) {
  switch (hat.id) {
    case 'beanie':
      return `
        <path d="M10.4 7.4C10.5 2.7 21.5 2.7 21.6 7.4Z" fill="${hat.color}" stroke="#fff" stroke-width="0.9"/>
        <rect x="10" y="6.3" width="12" height="2.4" rx="1.2" fill="${hat.accent}"/>
        <circle cx="16" cy="2.1" r="1.7" fill="${hat.accent}" stroke="#fff" stroke-width="0.6"/>`;
    case 'visor':
      return `
        <rect x="10.4" y="5.6" width="11.2" height="2.2" rx="1" fill="${hat.color}" stroke="#fff" stroke-width="0.8"/>
        <path d="M11 7.6L21.8 7.6L23.2 9.1L12.5 9.1Z" fill="${hat.accent}"/>`;
    case 'bucket':
      return `
        <path d="M11.6 6.2C11.9 2.9 20.1 2.9 20.4 6.2Z" fill="${hat.color}" stroke="#fff" stroke-width="0.8"/>
        <path d="M8.8 7.4Q16 5.4 23.2 7.4L22.2 8.7Q16 7.1 9.8 8.7Z" fill="${hat.color}" stroke="${hat.accent}" stroke-width="0.8"/>`;
    case 'storm_hood':
      return `
        <path d="M9.6 11.4C9.2 3.2 12.2 1.8 16 1.8C19.8 1.8 22.8 3.2 22.4 11.4L21 10.6C20.9 4.5 11.1 4.5 11 10.6Z" fill="${hat.color}" stroke="${hat.accent}" stroke-width="0.9"/>`;
    case 'night_cap':
      return `
        <path d="M10.8 6.8C11.2 3.1 20.8 3.1 21.2 6.8Z" fill="${hat.color}" stroke="#fff" stroke-width="0.8"/>
        <path d="M11.5 6.8L22.4 6.8L23.2 8.1L12.2 8.1Z" fill="${hat.color}"/>
        <circle cx="16" cy="5.0" r="1.45" fill="${hat.accent}"/>`;
    case 'fedora':
      return `
        <ellipse cx="16" cy="6.8" rx="7.6" ry="1.8" fill="${hat.color}" stroke="#fff" stroke-width="0.7"/>
        <path d="M11.5 6.4L12.5 2.7Q16 3.5 19.5 2.7L20.5 6.4Z" fill="${hat.color}"/>
        <rect x="11.8" y="5.1" width="8.4" height="1.2" rx="0.5" fill="${hat.accent}"/>`;
    case 'crown':
      return `
        <path d="M10.8 7.0L10.3 2.5L13.4 4.8L16 1.4L18.6 4.8L21.7 2.5L21.2 7.0Z" fill="${hat.color}" stroke="${hat.accent}" stroke-width="0.9" stroke-linejoin="round"/>
        <circle cx="16" cy="4.9" r="1.1" fill="#ef4444"/>`;
    case 'cap':
    default:
      return `
        <path d="M11 6.7C11.3 3.4 13.4 2.2 16 2.2C18.6 2.2 20.7 3.4 21 6.7Z" fill="${hat.color}" stroke="#fff" stroke-width="0.7"/>
        <path d="M11.4 6.5L22.6 6.5L23.4 7.8L12.1 7.8Z" fill="${hat.accent}"/>`;
  }
}

/**
 * Render the customizable walking explorer character as crisp inline SVG.
 * Safe: all color/item IDs are resolved exclusively from allowlisted wardrobe catalogs.
 */
export function renderExplorerSvg(character, { size = 34, showShadow = true } = {}) {
  const ch = sanitizeCharacter(character);
  const hat = findGearItem('hat', ch.hat);
  const shirt = findGearItem('shirt', ch.shirt);
  const shoes = findGearItem('shoes', ch.shoes);
  const skin = (SKIN_TONES.find((x) => x.id === ch.skin) || SKIN_TONES[1]).hex;
  const hair = (HAIR_COLORS.find((x) => x.id === ch.hair) || HAIR_COLORS[0]).hex;

  const isHiVis = shirt.id === 'hivis_captain';
  const pantsColor = '#1e293b';

  return `<svg width="${Number(size)}" height="${Number(size)}" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    ${showShadow ? '<ellipse cx="16" cy="29" rx="7.2" ry="2.4" fill="rgba(0,0,0,0.42)"/>' : ''}
    <!-- Legs -->
    <g class="char-leg-l">
      <line x1="13.2" y1="21" x2="11.8" y2="26.5" stroke="${pantsColor}" stroke-width="3.2" stroke-linecap="round"/>
      <rect x="8.8" y="25.8" width="5.2" height="2.6" rx="1.2" fill="${shoes.color}" stroke="#0f172a" stroke-width="0.5"/>
      <rect x="8.8" y="27.6" width="5.2" height="1.1" rx="0.5" fill="${shoes.sole}"/>
    </g>
    <g class="char-leg-r">
      <line x1="18.8" y1="21" x2="20.2" y2="26.5" stroke="${pantsColor}" stroke-width="3.2" stroke-linecap="round"/>
      <rect x="18" y="25.8" width="5.2" height="2.6" rx="1.2" fill="${shoes.color}" stroke="#0f172a" stroke-width="0.5"/>
      <rect x="18" y="27.6" width="5.2" height="1.1" rx="0.5" fill="${shoes.sole}"/>
    </g>
    <!-- Arms -->
    <g class="char-arm-l">
      <line x1="10.4" y1="14" x2="7.2" y2="19.6" stroke="${shirt.color}" stroke-width="3.1" stroke-linecap="round"/>
      <circle cx="7.0" cy="20.1" r="1.4" fill="${skin}"/>
    </g>
    <g class="char-arm-r">
      <line x1="21.6" y1="14" x2="24.8" y2="19.6" stroke="${shirt.color}" stroke-width="3.1" stroke-linecap="round"/>
      <circle cx="25.0" cy="20.1" r="1.4" fill="${skin}"/>
    </g>
    <!-- Backpack strap peek -->
    <rect x="10.4" y="12.6" width="11.2" height="8.2" rx="3" fill="#334155" stroke="#fff" stroke-width="0.8"/>
    <!-- Shirt / Jacket -->
    <rect x="10.4" y="12.1" width="11.2" height="10.2" rx="3.8" fill="${shirt.color}" stroke="#ffffff" stroke-width="1.4"/>
    ${isHiVis
      ? `<rect x="10.9" y="16.2" width="10.2" height="1.6" fill="#e2e8f0"/><rect x="10.9" y="19.1" width="10.2" height="1.3" fill="#e2e8f0"/>`
      : `<line x1="16" y1="13" x2="16" y2="21.5" stroke="${shirt.accent}" stroke-width="1.2" stroke-linecap="round" opacity="0.85"/>`
    }
    <!-- Head & Hair -->
    <circle cx="16" cy="8.3" r="4.8" fill="${skin}" stroke="#ffffff" stroke-width="1.3"/>
    <path d="M11.3 8.1C11.3 5.2 13.4 4.1 16 4.1C18.6 4.1 20.7 5.2 20.7 8.1L20.1 8.8C19.6 7.0 18.0 6.2 16 6.2C14.0 6.2 12.4 7.0 11.9 8.8Z" fill="${hair}"/>
    <!-- Eyes & tiny smile -->
    <circle cx="14.4" cy="8.7" r="0.65" fill="#0f172a"/>
    <circle cx="17.6" cy="8.7" r="0.65" fill="#0f172a"/>
    <path d="M14.7 10.4Q16 11.4 17.3 10.4" stroke="#7c2d12" stroke-width="0.7" stroke-linecap="round" fill="none"/>
    <!-- Hat -->
    ${renderHatSvg(hat)}
  </svg>`;
}

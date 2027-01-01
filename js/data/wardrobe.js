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
  },
  {
    id: 'neon_cap',
    name: 'Neon Pulse Cap',
    unlockText: 'Available in Explorer Shop',
    shopOnly: true,
    color: '#0ea5e9',
    accent: '#22d3ee',
    check: (ctx) => Boolean(ctx.ownedGear?.has('hat:neon_cap')),
    progress: () => ({ current: 0, target: 1, unit: 'shop' })
  },
  {
    id: 'emerald_beanie',
    name: 'Emerald Knit Beanie',
    unlockText: 'Available in Explorer Shop',
    shopOnly: true,
    color: '#059669',
    accent: '#fde047',
    check: (ctx) => Boolean(ctx.ownedGear?.has('hat:emerald_beanie')),
    progress: () => ({ current: 0, target: 1, unit: 'shop' })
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
  },
  {
    id: 'causeway_hoodie',
    name: 'Causeway Street Hoodie',
    unlockText: 'Available in Explorer Shop',
    shopOnly: true,
    color: '#6366f1',
    accent: '#38bdf8',
    check: (ctx) => Boolean(ctx.ownedGear?.has('shirt:causeway_hoodie')),
    progress: () => ({ current: 0, target: 1, unit: 'shop' })
  },
  {
    id: 'belfast_gold',
    name: 'Belfast Gold Windbreaker',
    unlockText: 'Available in Explorer Shop',
    shopOnly: true,
    color: '#d97706',
    accent: '#fef08a',
    check: (ctx) => Boolean(ctx.ownedGear?.has('shirt:belfast_gold')),
    progress: () => ({ current: 0, target: 1, unit: 'shop' })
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
  },
  {
    id: 'nitro_runners',
    name: 'Nitro Neon Runners',
    unlockText: 'Available in Explorer Shop',
    shopOnly: true,
    color: '#06b6d4',
    sole: '#f43f5e',
    check: (ctx) => Boolean(ctx.ownedGear?.has('shoes:nitro_runners')),
    progress: () => ({ current: 0, target: 1, unit: 'shop' })
  },
  {
    id: 'titanium_boots',
    name: 'Titanium Trail Boots',
    unlockText: 'Available in Explorer Shop',
    shopOnly: true,
    color: '#475569',
    sole: '#f59e0b',
    check: (ctx) => Boolean(ctx.ownedGear?.has('shoes:titanium_boots')),
    progress: () => ({ current: 0, target: 1, unit: 'shop' })
  }
];

export const DEFAULT_CHARACTER = {
  hat: 'cap',
  shirt: 'trail_red',
  shoes: 'everyday',
  skin: 'peach',
  hair: 'chestnut',
  gender: 'male'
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
    hair: HAIR_IDS.has(c.hair) ? c.hair : DEFAULT_CHARACTER.hair,
    gender: c.gender === 'female' ? 'female' : 'male'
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
    nightRoad: Boolean(state.nightRoadCompleted),
    ownedGear: new Set(Array.isArray(state.unlockedGear) ? state.unlockedGear : []),
    testerMode: Boolean(state?.settings?.testerMode)
  };
}

export function getUnlockedGearIds(ctx) {
  const unlocked = new Set(ctx?.ownedGear ? Array.from(ctx.ownedGear) : []);
  if (ctx?.testerMode) {
    for (const h of HATS) unlocked.add(`hat:${h.id}`);
    for (const s of SHIRTS) unlocked.add(`shirt:${s.id}`);
    for (const sh of SHOES) unlocked.add(`shoes:${sh.id}`);
    return unlocked;
  }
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
        <path d="M27.4 24.4C27.8 9.2 52.2 9.2 52.6 24.4Z" fill="url(#${gid}h)" stroke="#0f172a" stroke-opacity="0.22" stroke-width="0.7"/>
        <ellipse cx="36.2" cy="14.4" rx="6.2" ry="2.6" transform="rotate(-16 36.2 14.4)" fill="#fff" opacity="0.26"/>
        <path d="M26.6 21.8Q40 24.2 53.4 21.8L53.0 26.2Q40 28.6 27.0 26.2Z" fill="${hat.accent}" stroke="#0f172a" stroke-opacity="0.18" stroke-width="0.6"/>
        <line x1="31" y1="22.8" x2="31" y2="26.4" stroke="#0f172a" stroke-opacity="0.14" stroke-width="0.7"/>
        <line x1="40" y1="23.4" x2="40" y2="27.2" stroke="#0f172a" stroke-opacity="0.14" stroke-width="0.7"/>
        <line x1="49" y1="22.8" x2="49" y2="26.4" stroke="#0f172a" stroke-opacity="0.14" stroke-width="0.7"/>
        <circle cx="40" cy="7.8" r="4.2" fill="${hat.accent}" stroke="#0f172a" stroke-opacity="0.18" stroke-width="0.5"/>
        <circle cx="38.6" cy="6.6" r="1.3" fill="#fff" opacity="0.5"/>`;
    case 'bucket':
      return `
        <path d="M26.4 20.6C27.0 9.6 53.0 9.6 53.6 20.6Z" fill="url(#${gid}h)" stroke="#0f172a" stroke-opacity="0.2" stroke-width="0.6"/>
        <ellipse cx="36.0" cy="13.5" rx="6.0" ry="2.4" transform="rotate(-14 36.0 13.5)" fill="#fff" opacity="0.24"/>
        <path d="M26.2 19.6Q40 23.0 53.8 19.6L53.6 22.0Q40 25.4 26.4 22.0Z" fill="${hat.accent}" opacity="0.92"/>
        <path d="M18.2 24.4Q40 31.8 61.8 24.4L53.8 20.6Q40 24.8 26.2 20.6Z" fill="url(#${gid}h)" stroke="#0f172a" stroke-opacity="0.22" stroke-width="0.7"/>
        <path d="M21.0 24.8Q40 30.8 59.0 24.8" stroke="#0f172a" stroke-opacity="0.16" stroke-width="0.6" stroke-dasharray="2 2"/>`;
    case 'storm_hood':
      return `
        <path d="M24.2 38.0C22.8 12.2 29.8 7.8 40 7.8C50.2 7.8 57.2 12.2 55.8 38.0Q40 42.2 24.2 38.0Z" fill="url(#${gid}h)" stroke="${hat.accent}" stroke-width="1.3"/>
        <path d="M30.5 14.2Q40 10.2 49.5 14.2" stroke="#fff" stroke-opacity="0.26" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M40 11.2V36.4" stroke="#0f172a" stroke-opacity="0.22" stroke-width="1.0"/>`;
    case 'fedora':
      return `
        <!-- Wide woven sun/explorer brim (reference silhouette) -->
        <ellipse cx="40" cy="23.2" rx="22.8" ry="8.0" fill="url(#${gid}h)" stroke="#0f172a" stroke-opacity="0.26" stroke-width="0.75"/>
        <ellipse cx="40" cy="22.8" rx="18.6" ry="6.2" fill="none" stroke="#0f172a" stroke-opacity="0.14" stroke-width="0.6"/>
        <path d="M26.6 20.6C27.2 8.8 52.8 8.8 53.4 20.6Q40 24.2 26.6 20.6Z" fill="url(#${gid}h)" stroke="#0f172a" stroke-opacity="0.22" stroke-width="0.6"/>
        <ellipse cx="36.0" cy="12.6" rx="5.6" ry="2.2" transform="rotate(-14 36.0 12.6)" fill="#fff" opacity="0.28"/>
        <path d="M26.5 19.6Q40 24.0 53.5 19.6L53.2 22.8Q40 27.2 26.8 22.8Z" fill="${hat.accent}" stroke="#0f172a" stroke-opacity="0.18" stroke-width="0.5"/>`;
    case 'crown':
      return `
        <path d="M27.4 22.6L25.6 10.6L33.4 16.0L40 7.4L46.6 16.0L54.4 10.6L52.6 22.6Q40 25.0 27.4 22.6Z" fill="url(#${gid}h)" stroke="${hat.accent}" stroke-width="1.3" stroke-linejoin="round"/>
        <circle cx="40" cy="17.2" r="2.2" fill="#38bdf8" stroke="#fff" stroke-width="0.6"/>
        <circle cx="31.5" cy="18.2" r="1.4" fill="#ef4444"/>
        <circle cx="48.5" cy="18.2" r="1.4" fill="#10b981"/>`;
    case 'visor':
      return `
        <path d="M26.6 19.8Q40 23.2 53.4 19.8" stroke="${hat.color}" stroke-width="5.2" stroke-linecap="round"/>
        <rect x="36.2" y="18.6" width="7.6" height="3.2" rx="1.2" fill="${hat.accent}"/>`;
    case 'night_cap':
      return `
        <path d="M27.0 22.2C27.6 9.8 52.4 9.8 53.0 22.2Z" fill="url(#${gid}h)" stroke="#0f172a" stroke-opacity="0.22" stroke-width="0.6"/>
        <ellipse cx="36.2" cy="14.2" rx="5.8" ry="2.2" transform="rotate(-14 36.2 14.2)" fill="#fff" opacity="0.24"/>
        <path d="M26.6 21.6Q40 25.4 53.4 21.6" stroke="${shiftHex(hat.color, -22)}" stroke-width="3.6" stroke-linecap="round"/>
        <circle cx="40" cy="15.0" r="2.4" fill="${hat.accent}"/>`;
    case 'cap':
    default:
      return `
        <path d="M27.0 24.0C27.2 9.2 52.8 9.2 53.0 24.0Q40 27.6 27.0 24.0Z" fill="url(#${gid}h)" stroke="#0f172a" stroke-opacity="0.22" stroke-width="0.7"/>
        <ellipse cx="35.6" cy="14.2" rx="6.8" ry="2.8" transform="rotate(-16 35.6 14.2)" fill="#fff" opacity="0.28"/>
        <!-- Subtle stitched rear panels -->
        <path d="M40 10.6Q36.2 17.6 35.2 24.4" stroke="#0f172a" stroke-opacity="0.14" stroke-width="0.75" fill="none"/>
        <path d="M40 10.6Q43.8 17.6 44.8 24.4" stroke="#0f172a" stroke-opacity="0.14" stroke-width="0.75" fill="none"/>
        <!-- Smooth low-profile rear brim band & adjuster strap -->
        <path d="M27.2 23.2Q40 26.8 52.8 23.2" stroke="${shiftHex(hat.color, -24)}" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M35.0 24.8A5.2 3.2 0 0 1 45.0 24.8" fill="rgba(15,23,42,0.22)"/>
        <rect x="36.2" y="24.0" width="7.6" height="2.2" rx="1.0" fill="${hat.accent}"/>
        <circle cx="40" cy="10.8" r="1.2" fill="${hat.accent}" opacity="0.9"/>`;
  }
}

/**
 * Render the customizable walking explorer character with tall, slender,
 * athletic young-adult Pokémon GO avatar proportions (~1:5.5 head-to-body).
 * Supports:
 * - view: 'front' (Wardrobe, Leaderboard, Mini Avatar)
 * - view: 'back'  (3rd-person street camera walking forward down the road)
 * Safe: all color/item IDs are resolved exclusively from allowlisted wardrobe catalogs.
 */
export function renderExplorerSvg(character, { size = 48, showShadow = true, view = 'front' } = {}) {
  const ch = sanitizeCharacter(character);
  const isFemale = ch.gender === 'female';
  const hat = findGearItem('hat', ch.hat);
  const shirt = findGearItem('shirt', ch.shirt);
  const shoes = findGearItem('shoes', ch.shoes);
  const skin = (SKIN_TONES.find((x) => x.id === ch.skin) || SKIN_TONES[1]).hex;
  const hair = (HAIR_COLORS.find((x) => x.id === ch.hair) || HAIR_COLORS[0]).hex;

  const gid = `ex${++_svgUid}_`;
  const isHiVis = shirt.id === 'hivis_captain';

  const shirtHi = shiftHex(shirt.color, 42);
  const shirtLo = shiftHex(shirt.color, -42);
  const hatHi = shiftHex(hat.color, 42);
  const hatLo = shiftHex(hat.color, -38);
  const hatAccentLo = shiftHex(hat.accent, -34);
  const skinHi = shiftHex(skin, 26);
  const skinLo = shiftHex(skin, -30);
  const hairHi = shiftHex(hair, 38);
  const hairLo = shiftHex(hair, -34);
  const shoeHi = shiftHex(shoes.color, 36);
  const shoeLo = shiftHex(shoes.color, -40);

  const defs = `
    <defs>
      <radialGradient id="${gid}sk" cx="35%" cy="28%" r="70%">
        <stop offset="0%" stop-color="${skinHi}"/>
        <stop offset="56%" stop-color="${skin}"/>
        <stop offset="100%" stop-color="${skinLo}"/>
      </radialGradient>
      <linearGradient id="${gid}skl" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${skinLo}"/>
        <stop offset="38%" stop-color="${skinHi}"/>
        <stop offset="68%" stop-color="${skin}"/>
        <stop offset="100%" stop-color="${skinLo}"/>
      </linearGradient>
      <linearGradient id="${gid}hr" x1="0.18" y1="0" x2="0.82" y2="1">
        <stop offset="0%" stop-color="${hairHi}"/>
        <stop offset="48%" stop-color="${hair}"/>
        <stop offset="100%" stop-color="${hairLo}"/>
      </linearGradient>
      <linearGradient id="${gid}sh" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="${shirtHi}"/>
        <stop offset="48%" stop-color="${shirt.color}"/>
        <stop offset="100%" stop-color="${shirtLo}"/>
      </linearGradient>
      <linearGradient id="${gid}h" x1="0.18" y1="0" x2="0.82" y2="1">
        <stop offset="0%" stop-color="${hatHi}"/>
        <stop offset="52%" stop-color="${hat.color}"/>
        <stop offset="100%" stop-color="${hatLo}"/>
      </linearGradient>
      <linearGradient id="${gid}hb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${hat.accent}"/>
        <stop offset="100%" stop-color="${hatAccentLo}"/>
      </linearGradient>
      <linearGradient id="${gid}sn" x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0%" stop-color="${shoeHi}"/>
        <stop offset="55%" stop-color="${shoes.color}"/>
        <stop offset="100%" stop-color="${shoeLo}"/>
      </linearGradient>
      <linearGradient id="${gid}pt" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#273449"/>
        <stop offset="35%" stop-color="#1e293b"/>
        <stop offset="72%" stop-color="#111827"/>
        <stop offset="100%" stop-color="#090d16"/>
      </linearGradient>
      <linearGradient id="${gid}bp" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="#475569"/>
        <stop offset="42%" stop-color="#1f2937"/>
        <stop offset="100%" stop-color="#090f1d"/>
      </linearGradient>
    </defs>`;

  if (view === 'back') {
    const hPx = Math.round(Number(size) * (156 / 80));
    const torsoPath = isFemale
      ? 'M26.6 42.6Q40 38.4 53.4 42.6L50.4 69.5L52.0 82.0Q40 84.8 28.0 82.0L29.6 69.5Z'
      : 'M24.2 42.2Q40 37.6 55.8 42.2L52.8 82.4Q40 85.4 27.2 82.4Z';
    const pantsHtml = isFemale
      ? `
        <!-- Sleek Athletic Leggings with Side Stripe -->
        <path d="M28.2 80.8L51.8 80.8C53.6 88.2 53.6 105.0 52.6 131.5L46.8 131.5C45.8 114.5 45.2 103.0 43.2 95.6L40.0 93.2L36.8 95.6C34.8 103.0 34.2 114.5 33.2 131.5L27.4 131.5C26.4 105.0 26.4 88.2 28.2 80.8Z" fill="url(#${gid}pt)" stroke="#0f172a" stroke-opacity="0.52" stroke-width="0.85"/>
        <path d="M28.5 85.0L28.0 129.0" stroke="${shirt.accent}" stroke-opacity="0.72" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M51.5 85.0L52.0 129.0" stroke="${shirt.accent}" stroke-opacity="0.72" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M28.4 83.0Q40 85.2 51.6 83.0" stroke="#000" stroke-opacity="0.38" stroke-width="1.5"/>`
      : `
        <!-- Tailored Dark 3/4 Athletic Joggers -->
        <path d="M27.2 81.0L52.8 81.0C54.8 88.2 54.6 98.4 53.8 113.8Q49.4 115.6 45.6 113.6L43.0 95.8L40.0 93.4L37.0 95.8L34.6 113.6Q30.6 115.6 26.4 113.8C25.6 98.4 25.2 88.2 27.2 81.0Z" fill="url(#${gid}pt)" stroke="#0f172a" stroke-opacity="0.52" stroke-width="0.85"/>
        <path d="M30.2 84.0L29.6 111.4" stroke="#94a3b8" stroke-opacity="0.22" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M49.8 84.0L50.4 111.4" stroke="#94a3b8" stroke-opacity="0.18" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M28.2 83.2Q40 85.4 51.8 83.2" stroke="#000" stroke-opacity="0.38" stroke-width="1.6"/>
        <path d="M30.4 87.4H36.6" stroke="#64748b" stroke-opacity="0.42" stroke-width="1.0" stroke-linecap="round"/>
        <path d="M43.4 87.4H49.6" stroke="#64748b" stroke-opacity="0.42" stroke-width="1.0" stroke-linecap="round"/>`;

    const backHairExtra = isFemale
      ? `
        <!-- Flowing High Ponytail & Layered Hair Waves -->
        <path d="M34.2 29.0 C31.0 36.0 31.8 45.0 35.6 51.4 C38.4 49.0 41.6 49.0 44.4 51.4 C48.2 45.0 49.0 36.0 45.8 29.0 Z" fill="url(#${gid}hr)" stroke="#0f172a" stroke-opacity="0.28" stroke-width="0.7"/>
        <path d="M37.4 31.5 C36.2 38.0 36.8 44.2 38.6 48.6" stroke="${hairHi}" stroke-opacity="0.45" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M42.8 31.5 C43.8 38.0 43.2 44.2 41.4 48.6" stroke="${hairLo}" stroke-opacity="0.5" stroke-width="1.2" stroke-linecap="round"/>
        <ellipse cx="40" cy="30.2" rx="4.4" ry="1.8" fill="${hat.accent}" stroke="#0f172a" stroke-opacity="0.3" stroke-width="0.6"/>`
      : `
        <path d="M32.2 31.6Q40 35.8 47.8 31.6" stroke="${hairLo}" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M33.2 29.8L35.0 34.0" stroke="${hairLo}" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M46.8 29.8L45.0 34.0" stroke="${hairLo}" stroke-width="1.6" stroke-linecap="round"/>`;

    return `<svg width="${Number(size)}" height="${hPx}" viewBox="0 0 80 156" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      ${defs}
      ${showShadow ? `
        <ellipse cx="40.5" cy="148.5" rx="20" ry="5.5" fill="rgba(2, 6, 23, 0.42)"/>
        <ellipse cx="40.0" cy="148.2" rx="12" ry="3.0" fill="rgba(2, 6, 23, 0.30)"/>
      ` : ''}

      <!-- Sculpted Lower Legs & 3D Sneakers -->
      <g class="char-leg-l">
        ${isFemale ? '' : `<path d="M27.6 112.0C26.4 120.5 27.2 128.0 29.0 135.2L34.0 135.2C34.2 127.6 34.4 120.2 33.8 112.0Z" fill="url(#${gid}skl)"/>`}
        <path d="M28.6 130.6H34.2V135.4H28.6Z" fill="#f1f5f9"/>
        <path d="M25.6 135.6C25.2 132.4 27.6 131.0 31.2 131.6L34.8 133.2C35.8 135.2 35.6 138.8 34.4 142.2C33.0 145.6 29.0 146.4 26.8 144.4C25.2 142.8 25.0 139.2 25.6 135.6Z" fill="url(#${gid}sn)" stroke="#0f172a" stroke-opacity="0.48" stroke-width="0.9"/>
        <path d="M25.2 141.6C25.6 144.8 29.0 146.8 32.8 145.4C34.4 144.8 35.0 143.4 35.2 141.8L34.0 141.2C33.6 142.8 32.2 144.0 30.0 144.2C27.6 144.4 26.0 143.0 25.6 141.2Z" fill="${shoes.sole}"/>
        <path d="M28.2 137.4L33.2 136.6" stroke="#ffffff" stroke-opacity="0.7" stroke-width="1.3" stroke-linecap="round"/>
      </g>

      <g class="char-leg-r">
        ${isFemale ? '' : `<path d="M46.2 112.0C45.6 120.2 46.2 127.8 47.6 136.4L52.6 136.4C54.0 128.6 54.4 120.6 52.8 112.0Z" fill="url(#${gid}skl)"/>`}
        <path d="M45.8 130.6H51.4V135.4H45.8Z" fill="#f1f5f9"/>
        <path d="M45.8 134.8C46.0 132.4 49.0 131.6 52.6 132.6L55.2 136.0C56.2 139.6 55.6 144.2 53.6 146.4C51.2 148.6 47.4 148.2 45.8 145.6C44.8 143.6 45.0 138.6 45.8 134.8Z" fill="url(#${gid}sn)" stroke="#0f172a" stroke-opacity="0.48" stroke-width="0.9"/>
        <path d="M45.2 144.0C46.4 147.8 50.6 149.4 53.8 147.2C55.2 146.2 55.8 144.6 55.6 143.0L54.2 142.8C54.2 144.6 52.8 146.2 50.4 146.4C47.8 146.6 46.2 145.4 45.8 143.4Z" fill="${shoes.sole}"/>
        <path d="M47.6 139.0L52.6 138.2" stroke="#ffffff" stroke-opacity="0.7" stroke-width="1.3" stroke-linecap="round"/>
      </g>

      <g class="char-pants">${pantsHtml}</g>

      <!-- Athletic Arms & Gloves -->
      <g class="char-arm-l">
        <path d="M25.6 42.4C21.6 44.2 20.0 49.4 19.0 55.6L26.0 57.4L27.6 47.0Z" fill="url(#${gid}sh)" stroke="#0f172a" stroke-opacity="0.18" stroke-width="0.6"/>
        <path d="M20.2 55.8C19.0 61.6 18.0 67.2 18.2 72.4L22.8 72.8C23.8 67.6 24.6 62.0 25.2 56.8Z" fill="url(#${gid}skl)"/>
        <path d="M17.8 72.2C16.6 75.4 16.8 79.4 18.6 81.2C20.4 82.6 23.0 81.4 23.8 78.6L23.2 72.4Z" fill="#1e293b"/>
        <path d="M18.8 73.0L22.6 73.2" stroke="#38bdf8" stroke-width="1.4" stroke-linecap="round" opacity="0.88"/>
        <circle cx="18.6" cy="80.6" r="1.4" fill="url(#${gid}sk)"/>
        <circle cx="20.8" cy="81.6" r="1.3" fill="url(#${gid}sk)"/>
      </g>

      <g class="char-arm-r">
        <path d="M54.4 42.4C58.4 44.2 60.0 49.4 61.0 55.6L54.0 57.4L52.4 47.0Z" fill="url(#${gid}sh)" stroke="#0f172a" stroke-opacity="0.18" stroke-width="0.6"/>
        <path d="M59.8 55.8C61.0 61.6 62.0 67.2 61.8 72.4L57.2 72.8C56.2 67.6 55.4 62.0 54.8 56.8Z" fill="url(#${gid}skl)"/>
        <path d="M62.2 72.2C63.4 75.4 63.2 79.4 61.4 81.2C59.6 82.6 57.0 81.4 56.2 78.6L56.8 72.4Z" fill="#1e293b"/>
        <path d="M57.4 73.2L61.2 73.0" stroke="#38bdf8" stroke-width="1.4" stroke-linecap="round" opacity="0.88"/>
        <circle cx="61.4" cy="80.6" r="1.4" fill="url(#${gid}sk)"/>
        <circle cx="59.2" cy="81.6" r="1.3" fill="url(#${gid}sk)"/>
      </g>

      <!-- Sculpted 3D Jacket / Tee Torso with Rim Lighting -->
      <path d="${torsoPath}" fill="url(#${gid}sh)" stroke="#0f172a" stroke-opacity="0.24" stroke-width="0.85"/>
      <path d="M28.6 44.4Q27.6 64 29.0 80.2" stroke="#fff" stroke-opacity="0.28" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M51.4 44.4Q52.4 64 51.0 80.2" stroke="#0f172a" stroke-opacity="0.20" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M28.4 79.2Q40 81.8 51.6 79.2" stroke="#0f172a" stroke-opacity="0.22" stroke-width="1.1"/>
      ${isHiVis
        ? `<rect x="26.4" y="66.0" width="27.2" height="3.2" rx="0.6" fill="#e2e8f0"/><rect x="26.8" y="72.4" width="26.4" height="2.8" rx="0.6" fill="#e2e8f0"/>`
        : ''
      }

      <!-- Sleek 3D Sculpted Explorer Backpack -->
      <path d="M31.6 39.2C29.4 42.8 29.2 49.0 31.2 54.0L34.4 53.0C33.0 48.2 33.4 43.2 34.8 39.6Z" fill="#0f172a"/>
      <path d="M48.4 39.2C50.6 42.8 50.8 49.0 48.8 54.0L45.6 53.0C47.0 48.2 46.6 43.2 45.2 39.6Z" fill="#0f172a"/>
      <path d="M30.8 40.6C29.2 44.4 29.2 48.8 30.8 52.8" stroke="${shirt.accent}" stroke-width="1.2" stroke-linecap="round" opacity="0.92"/>
      <path d="M49.2 40.6C50.8 44.4 50.8 48.8 49.2 52.8" stroke="${shirt.accent}" stroke-width="1.2" stroke-linecap="round" opacity="0.92"/>
      <path d="M40 43.6C45.8 43.6 51.0 49.4 51.8 58.6C52.4 66.2 49.2 72.8 40 73.6C30.8 72.8 27.6 66.2 28.2 58.6C29.0 49.4 34.2 43.6 40 43.6Z" fill="url(#${gid}bp)" stroke="#0f172a" stroke-opacity="0.62" stroke-width="1.05"/>
      <path d="M33.2 48.4Q40 44.2 46.8 48.4" stroke="#cbd5e1" stroke-opacity="0.42" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M31.6 64.4Q35.2 59.0 34.8 51.0" stroke="#000" stroke-opacity="0.45" stroke-width="1.0" stroke-linecap="round"/>
      <path d="M48.4 64.4Q44.8 59.0 45.2 51.0" stroke="#000" stroke-opacity="0.45" stroke-width="1.0" stroke-linecap="round"/>
      <path d="M38.0 57.6L40 61.6L42.0 57.6" stroke="${shirt.accent === '#fee2e2' ? '#ef4444' : shirt.accent}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M37.4 43.8C37.6 40.6 42.4 40.6 42.6 43.8" stroke="#111827" stroke-width="2.1" stroke-linecap="round" fill="none"/>

      <!-- Neck & Ears -->
      <path d="M35.6 34.2L44.4 34.2L45.2 40.4Q40 42.4 34.8 40.4Z" fill="url(#${gid}sk)"/>
      <circle cx="29.4" cy="25.6" r="2.5" fill="url(#${gid}sk)"/>
      <circle cx="50.6" cy="25.6" r="2.5" fill="url(#${gid}sk)"/>

      <!-- Head & Sculpted Rear Hair -->
      <ellipse cx="40" cy="24.2" rx="11.2" ry="12.2" fill="url(#${gid}hr)" stroke="#0f172a" stroke-opacity="0.24" stroke-width="0.75"/>
      <ellipse cx="36.0" cy="18.4" rx="4.6" ry="1.8" transform="rotate(-14 36.0 18.4)" fill="#fff" opacity="0.22"/>
      ${backHairExtra}

      <!-- Rear Hat -->
      ${renderBackHatSvg(hat, gid)}
    </svg>`;
  }

  // Front view (Wardrobe, Profile, Leaderboard, Mini Avatar) — higher-res 3D shading + Male/Female styling
  const frontHairBack = isFemale
    ? `<path d="M12.8 10.6 C11.6 15.8 12.2 21.4 14.4 24.4 L25.6 24.4 C27.8 21.4 28.4 15.8 27.2 10.6 Z" fill="url(#${gid}hr)" stroke="#0f172a" stroke-opacity="0.22" stroke-width="0.5"/>`
    : '';
  const frontTorso = isFemale
    ? 'M13.8 17.8Q20 16.0 26.2 17.8L25.0 25.0L25.8 30.6Q20 31.8 14.2 30.6L15.0 25.0Z'
    : 'M13.0 17.6Q20 15.8 27.0 17.6L25.8 30.6Q20 31.8 14.2 30.6Z';

  return `<svg width="${Number(size)}" height="${Number(size)}" viewBox="0 0 40 54" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    ${defs}
    ${showShadow ? `
      <ellipse cx="20.4" cy="51.2" rx="9.4" ry="2.4" fill="rgba(2, 6, 23, 0.42)"/>
      <ellipse cx="20.0" cy="51.0" rx="5.5" ry="1.3" fill="rgba(2, 6, 23, 0.30)"/>
    ` : ''}

    <!-- Backpack peek behind shoulders -->
    <rect x="12.2" y="18.2" width="15.6" height="11.4" rx="4.8" fill="url(#${gid}bp)" stroke="#0f172a" stroke-opacity="0.32" stroke-width="0.5"/>
    ${frontHairBack}

    <!-- Athletic Legs & Sneakers -->
    <g class="char-leg-l">
      ${isFemale
        ? `<path d="M14.4 30.8L13.8 46.6L17.0 46.6L18.4 30.8Z" fill="url(#${gid}pt)"/>`
        : `<path d="M14.2 38.6L14.0 46.8L16.6 46.8L16.8 38.6Z" fill="url(#${gid}skl)"/><path d="M14.2 30.8L13.6 40.4L17.6 40.4L18.4 30.8Z" fill="url(#${gid}pt)"/>`}
      <rect x="11.8" y="46.2" width="5.8" height="3.6" rx="1.7" fill="url(#${gid}sn)" stroke="#0f172a" stroke-opacity="0.4" stroke-width="0.45"/>
      <rect x="11.6" y="48.8" width="6.2" height="1.35" rx="0.65" fill="${shoes.sole}"/>
    </g>
    <g class="char-leg-r">
      ${isFemale
        ? `<path d="M21.6 30.8L23.0 46.6L26.2 46.6L25.6 30.8Z" fill="url(#${gid}pt)"/>`
        : `<path d="M23.2 38.6L23.4 46.8L26.0 46.8L25.8 38.6Z" fill="url(#${gid}skl)"/><path d="M21.6 30.8L22.4 40.4L26.4 40.4L25.8 30.8Z" fill="url(#${gid}pt)"/>`}
      <rect x="22.4" y="46.2" width="5.8" height="3.6" rx="1.7" fill="url(#${gid}sn)" stroke="#0f172a" stroke-opacity="0.4" stroke-width="0.45"/>
      <rect x="22.2" y="48.8" width="6.2" height="1.35" rx="0.65" fill="${shoes.sole}"/>
    </g>

    <path d="M14.0 29.8L26.0 29.8L25.8 33.4Q20 34.8 14.2 33.4Z" fill="#111827"/>

    <!-- Arms -->
    <g class="char-arm-l">
      <path d="M13.4 18.2L10.6 23.8L13.0 24.8L14.2 20.0Z" fill="url(#${gid}sh)"/>
      <path d="M11.0 24.2L9.6 30.6L11.5 31.0L12.6 24.8Z" fill="url(#${gid}skl)"/>
      <circle cx="10.4" cy="31.8" r="1.65" fill="#1e293b"/>
    </g>
    <g class="char-arm-r">
      <path d="M26.6 18.2L29.4 23.8L27.0 24.8L25.8 20.0Z" fill="url(#${gid}sh)"/>
      <path d="M29.0 24.2L30.4 30.6L28.5 31.0L27.4 24.8Z" fill="url(#${gid}skl)"/>
      <circle cx="29.6" cy="31.8" r="1.65" fill="#1e293b"/>
    </g>

    <!-- Torso -->
    <path d="${frontTorso}" fill="url(#${gid}sh)" stroke="#0f172a" stroke-opacity="0.24" stroke-width="0.6"/>
    <path d="M15.4 17.8L14.8 25.0" stroke="#0f172a" stroke-opacity="0.55" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M24.6 17.8L25.2 25.0" stroke="#0f172a" stroke-opacity="0.55" stroke-width="1.4" stroke-linecap="round"/>
    ${isHiVis
      ? `<rect x="13.8" y="24.6" width="12.4" height="1.7" rx="0.4" fill="#e2e8f0"/><rect x="14.0" y="27.6" width="12.0" height="1.5" rx="0.4" fill="#e2e8f0"/>`
      : `<line x1="20" y1="18.2" x2="20" y2="30.2" stroke="${shirt.accent}" stroke-width="1.3" stroke-linecap="round" opacity="0.9"/>`
    }

    <!-- Neck & Ears -->
    <rect x="18.1" y="13.8" width="3.8" height="3.6" rx="1.6" fill="url(#${gid}sk)"/>
    <circle cx="14.3" cy="10.9" r="1.3" fill="url(#${gid}sk)"/>
    <circle cx="25.7" cy="10.9" r="1.3" fill="url(#${gid}sk)"/>

    <!-- Head & Expressive Face -->
    <ellipse cx="20" cy="10.2" rx="5.5" ry="6.0" fill="url(#${gid}sk)" stroke="#0f172a" stroke-opacity="0.20" stroke-width="0.6"/>
    <path d="M14.4 9.6C14.4 6.0 16.8 4.4 20 4.4C23.2 4.4 25.6 6.0 25.6 9.6L24.8 10.6C24.0 8.2 22.2 7.2 20 7.2C17.8 7.2 16.0 8.2 15.2 10.6Z" fill="url(#${gid}hr)"/>
    ${isFemale ? `
      <ellipse cx="16.4" cy="12.1" rx="1.15" ry="0.6" fill="#fb7185" opacity="0.35"/>
      <ellipse cx="23.6" cy="12.1" rx="1.15" ry="0.6" fill="#fb7185" opacity="0.35"/>
      <path d="M16.9 10.0L17.6 10.3M23.1 10.0L22.4 10.3" stroke="#0f172a" stroke-width="0.55" stroke-linecap="round"/>
    ` : ''}
    <circle cx="17.9" cy="10.6" r="0.9" fill="#0f172a"/>
    <circle cx="17.6" cy="10.3" r="0.32" fill="#ffffff"/>
    <circle cx="22.1" cy="10.6" r="0.9" fill="#0f172a"/>
    <circle cx="21.8" cy="10.3" r="0.32" fill="#ffffff"/>
    <path d="M18.4 12.8Q20 14.1 21.6 12.8" stroke="#7c2d12" stroke-width="0.85" stroke-linecap="round" fill="none"/>

    <!-- Hat -->
    <g transform="translate(4, 1.4) scale(1.0)">
      ${renderHatSvg(hat, gid)}
    </g>
  </svg>`;
}

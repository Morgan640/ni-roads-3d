/**
 * NI Roads 3D — Unlockable Travel Pets & Shaded SVG Artwork
 * Each companion unlocks through a major walking achievement and walks
 * right beside your explorer on the map (in both 2D and 3D views!).
 */

export const TRAVEL_PETS = [
  {
    id: 'dog',
    species: 'Small Dog',
    name: 'Trail Pup',
    accent: '#f59e0b',
    achievementTitle: 'Street Veteran',
    unlockText: 'Complete 25 roads',
    check: (ctx) => ctx.totalRoads >= 25,
    progress: (ctx) => ({ current: ctx.totalRoads, target: 25, unit: 'roads' })
  },
  {
    id: 'cat',
    species: 'Cat',
    name: 'Cobble Cat',
    accent: '#a855f7',
    achievementTitle: 'Long Stride',
    unlockText: 'Walk 30 km total',
    check: (ctx) => ctx.distanceKm >= 30,
    progress: (ctx) => ({ current: Number(ctx.distanceKm.toFixed(1)), target: 30, unit: 'km' })
  },
  {
    id: 'rabbit',
    species: 'Rabbit',
    name: 'Meadow Rabbit',
    accent: '#ec4899',
    achievementTitle: 'Local Sightseer',
    unlockText: 'Discover 10 landmarks & shops',
    check: (ctx) => ctx.landmarks >= 10,
    progress: (ctx) => ({ current: ctx.landmarks, target: 10, unit: 'sites' })
  },
  {
    id: 'chicken',
    species: 'Chicken',
    name: 'Braid Hen',
    accent: '#ef4444',
    achievementTitle: 'All-Weather Streaker',
    unlockText: 'Reach a 7-day walking streak',
    check: (ctx) => Math.max(ctx.streakDays || 0, ctx.bestStreakDays || 0) >= 7,
    progress: (ctx) => ({
      current: Math.max(ctx.streakDays || 0, ctx.bestStreakDays || 0),
      target: 7,
      unit: 'days'
    })
  },
  {
    id: 'horse',
    species: 'Horse',
    name: 'Antrim Pony',
    accent: '#0ea5e9',
    achievementTitle: 'County Legend',
    unlockText: 'Complete 100 roads',
    check: (ctx) => ctx.totalRoads >= 100,
    progress: (ctx) => ({ current: ctx.totalRoads, target: 100, unit: 'roads' })
  }
];

export const PET_IDS = new Set(TRAVEL_PETS.map((p) => p.id));

export function findPet(id) {
  return TRAVEL_PETS.find((p) => p.id === id) || null;
}

export function buildPetContext(state) {
  return {
    totalRoads: (state?.completedRoads || []).length,
    distanceKm: Number(state?.totalDistanceKm) || 0,
    landmarks: (state?.discoveredLandmarks || []).length,
    streakDays: Number(state?.streakDays) || 0,
    bestStreakDays: Number(state?.bestStreakDays) || 0,
    ownedPets: new Set(Array.isArray(state?.unlockedPets) ? state.unlockedPets : []),
    testerMode: Boolean(state?.settings?.testerMode)
  };
}

export function getUnlockedPetIds(ctx) {
  const unlocked = new Set(ctx?.ownedPets ? Array.from(ctx.ownedPets) : []);
  if (ctx?.testerMode) {
    for (const pet of TRAVEL_PETS) unlocked.add(pet.id);
    return unlocked;
  }
  for (const pet of TRAVEL_PETS) {
    if (pet.check(ctx)) unlocked.add(pet.id);
  }
  return unlocked;
}

/**
 * Crisp, shaded SVG artwork for each Travel Pet.
 * Supports modal display and map-side companion rendering.
 */
export function renderPetSvg(petId, { size = 54, showShadow = true } = {}) {
  const shadow = showShadow
    ? '<ellipse cx="32" cy="56" rx="18" ry="4.5" fill="rgba(6, 12, 34, 0.38)"/>'
    : '';

  let body = '';
  switch (petId) {
    case 'dog':
      // Cute golden-tan small trail dog with floppy ears & red bandana
      body = `
        <path d="M46 39 C54 35 56 26 51 23" stroke="#d97706" stroke-width="4.5" stroke-linecap="round" fill="none"/>
        <rect x="20" y="42" width="5.5" height="12" rx="2.7" fill="#b45309"/>
        <rect x="38" y="42" width="5.5" height="12" rx="2.7" fill="#b45309"/>
        <ellipse cx="32" cy="39" rx="15" ry="10.5" fill="#f59e0b" stroke="#92400e" stroke-width="1.2"/>
        <ellipse cx="32" cy="41.5" rx="9" ry="5.5" fill="#fef3c7" opacity="0.85"/>
        <rect x="24" y="43" width="5.5" height="12" rx="2.7" fill="#f59e0b" stroke="#92400e" stroke-width="0.9"/>
        <rect x="34" y="43" width="5.5" height="12" rx="2.7" fill="#f59e0b" stroke="#92400e" stroke-width="0.9"/>
        <path d="M23 31 L32 37 L41 31" fill="#ef4444" stroke="#991b1b" stroke-width="0.8"/>
        <circle cx="32" cy="23" r="11.5" fill="#fbbf24" stroke="#92400e" stroke-width="1.2"/>
        <ellipse cx="20.5" cy="23" rx="4.2" ry="8" transform="rotate(14 20.5 23)" fill="#b45309"/>
        <ellipse cx="43.5" cy="23" rx="4.2" ry="8" transform="rotate(-14 43.5 23)" fill="#b45309"/>
        <ellipse cx="32" cy="26.5" rx="5.5" ry="4" fill="#fef3c7"/>
        <circle cx="27.8" cy="21.5" r="2" fill="#0f172a"/>
        <circle cx="36.2" cy="21.5" r="2" fill="#0f172a"/>
        <circle cx="28.4" cy="20.9" r="0.7" fill="#fff"/>
        <circle cx="36.8" cy="20.9" r="0.7" fill="#fff"/>
        <ellipse cx="32" cy="25" rx="2.3" ry="1.6" fill="#0f172a"/>
        <path d="M30 28 Q32 30 34 28" stroke="#78350f" stroke-width="1.2" stroke-linecap="round" fill="none"/>`;
      break;

    case 'cat':
      // Sleek lavender-slate tabby cat with pointy ears & curled tail
      body = `
        <path d="M45 43 C55 41 56 26 48 22" stroke="#64748b" stroke-width="4" stroke-linecap="round" fill="none"/>
        <ellipse cx="32" cy="41" rx="13" ry="11.5" fill="#94a3b8" stroke="#334155" stroke-width="1.2"/>
        <ellipse cx="32" cy="43" rx="7.5" ry="7" fill="#f1f5f9"/>
        <rect x="24" y="45" width="5" height="10" rx="2.5" fill="#cbd5e1" stroke="#334155" stroke-width="0.9"/>
        <rect x="35" y="45" width="5" height="10" rx="2.5" fill="#cbd5e1" stroke="#334155" stroke-width="0.9"/>
        <polygon points="21,21 23,10 30,17" fill="#64748b" stroke="#334155" stroke-width="1"/>
        <polygon points="43,21 41,10 34,17" fill="#64748b" stroke="#334155" stroke-width="1"/>
        <polygon points="22.8,19.5 24,13 28.2,17.5" fill="#f9a8d4"/>
        <polygon points="41.2,19.5 40,13 35.8,17.5" fill="#f9a8d4"/>
        <circle cx="32" cy="24" r="11" fill="#94a3b8" stroke="#334155" stroke-width="1.2"/>
        <path d="M29 14 L32 18 L35 14" stroke="#475569" stroke-width="1.6" stroke-linecap="round" fill="none"/>
        <circle cx="27.8" cy="23.5" r="2.2" fill="#10b981"/>
        <circle cx="36.2" cy="23.5" r="2.2" fill="#10b981"/>
        <circle cx="27.8" cy="23.5" r="1.1" fill="#0f172a"/>
        <circle cx="36.2" cy="23.5" r="1.1" fill="#0f172a"/>
        <polygon points="30.5,26.2 33.5,26.2 32,28" fill="#f472b6"/>
        <path d="M18 25.5 L24 26 M18 28 L24 27.5 M46 25.5 L40 26 M46 28 L40 27.5" stroke="#475569" stroke-width="1" stroke-linecap="round"/>`;
      break;

    case 'rabbit':
      // Fluffy cream-white meadow rabbit with tall pink-lined ears & cotton tail
      body = `
        <circle cx="45" cy="43" r="5" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
        <ellipse cx="32" cy="41" rx="13.5" ry="11.5" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2"/>
        <ellipse cx="26" cy="51.5" rx="5.5" ry="3.2" fill="#e2e8f0" stroke="#94a3b8" stroke-width="0.9"/>
        <ellipse cx="38" cy="51.5" rx="5.5" ry="3.2" fill="#e2e8f0" stroke="#94a3b8" stroke-width="0.9"/>
        <ellipse cx="26.5" cy="12" rx="3.8" ry="10.5" transform="rotate(-10 26.5 12)" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.1"/>
        <ellipse cx="37.5" cy="12" rx="3.8" ry="10.5" transform="rotate(10 37.5 12)" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.1"/>
        <ellipse cx="26.5" cy="12.5" rx="1.9" ry="7.2" transform="rotate(-10 26.5 12.5)" fill="#fbcfe8"/>
        <ellipse cx="37.5" cy="12.5" rx="1.9" ry="7.2" transform="rotate(10 37.5 12.5)" fill="#fbcfe8"/>
        <circle cx="32" cy="26.5" r="10.5" fill="#ffffff" stroke="#94a3b8" stroke-width="1.2"/>
        <circle cx="28" cy="25.5" r="1.9" fill="#0f172a"/>
        <circle cx="36" cy="25.5" r="1.9" fill="#0f172a"/>
        <circle cx="28.6" cy="24.9" r="0.65" fill="#fff"/>
        <circle cx="36.6" cy="24.9" r="0.65" fill="#fff"/>
        <ellipse cx="24.5" cy="28.5" rx="2.2" ry="1.3" fill="#fbcfe8"/>
        <ellipse cx="39.5" cy="28.5" rx="2.2" ry="1.3" fill="#fbcfe8"/>
        <ellipse cx="32" cy="28.2" rx="1.8" ry="1.3" fill="#f472b6"/>`;
      break;

    case 'chicken':
      // Plump golden-white farm hen with bright red comb, wing & orange beak
      body = `
        <path d="M27 47 L25 54 M25 54 L22 54.5 M25 54 L28 55" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/>
        <path d="M37 47 L39 54 M39 54 L36 55 M39 54 L42 54.5" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/>
        <path d="M44 35 C52 29 53 38 45 42 Z" fill="#fef3c7" stroke="#d97706" stroke-width="1"/>
        <ellipse cx="32" cy="39" rx="14.5" ry="12" fill="#fffbeb" stroke="#d97706" stroke-width="1.2"/>
        <ellipse cx="36" cy="40" rx="7.5" ry="5.5" transform="rotate(-12 36 40)" fill="#fde68a" stroke="#d97706" stroke-width="0.9"/>
        <path d="M26 15 C26 10 31 10 31 14 C32 9 37 10 36 15 C39 12 41 16 37 19 L27 19 Z" fill="#ef4444" stroke="#991b1b" stroke-width="0.8"/>
        <circle cx="31" cy="24.5" r="9.5" fill="#fffbeb" stroke="#d97706" stroke-width="1.2"/>
        <circle cx="27.5" cy="23.5" r="1.8" fill="#0f172a"/>
        <circle cx="34.5" cy="23.5" r="1.8" fill="#0f172a"/>
        <circle cx="28" cy="23" r="0.6" fill="#fff"/>
        <circle cx="35" cy="23" r="0.6" fill="#fff"/>
        <polygon points="28.5,26.5 33.5,26.5 31,30.5" fill="#f59e0b" stroke="#b45309" stroke-width="0.8"/>
        <ellipse cx="31" cy="32" rx="2.3" ry="2.6" fill="#ef4444"/>`;
      break;

    case 'horse':
      // Proud chestnut Antrim pony with dark mane, white blaze & sky-blue saddle blanket
      body = `
        <path d="M47 35 C55 37 56 48 51 51" stroke="#451a03" stroke-width="4.5" stroke-linecap="round" fill="none"/>
        <rect x="20" y="42" width="4.8" height="13" rx="2.2" fill="#78350f"/>
        <rect x="40" y="42" width="4.8" height="13" rx="2.2" fill="#78350f"/>
        <ellipse cx="33" cy="38" rx="16" ry="9.5" fill="#92400e" stroke="#451a03" stroke-width="1.2"/>
        <rect x="27" y="29" width="12" height="10" rx="3" fill="#0ea5e9" stroke="#0369a1" stroke-width="0.9"/>
        <rect x="24" y="43" width="4.8" height="12.5" rx="2.2" fill="#92400e" stroke="#451a03" stroke-width="0.8"/>
        <rect x="36" y="43" width="4.8" height="12.5" rx="2.2" fill="#92400e" stroke="#451a03" stroke-width="0.8"/>
        <rect x="24" y="53" width="4.8" height="2.6" rx="1" fill="#1e293b"/>
        <rect x="36" y="53" width="4.8" height="2.6" rx="1" fill="#1e293b"/>
        <path d="M23 34 L25 18 L34 20 L31 35 Z" fill="#92400e" stroke="#451a03" stroke-width="1"/>
        <path d="M31 18 C36 20 37 28 34 33" stroke="#451a03" stroke-width="4.2" stroke-linecap="round" fill="none"/>
        <polygon points="24,18 22,10 28,15" fill="#78350f" stroke="#451a03" stroke-width="0.9"/>
        <polygon points="31,18 33,10 27,15" fill="#78350f" stroke="#451a03" stroke-width="0.9"/>
        <ellipse cx="26" cy="21" rx="8.5" ry="6.5" transform="rotate(-14 26 21)" fill="#b45309" stroke="#451a03" stroke-width="1.1"/>
        <path d="M24 16 L21 24" stroke="#fef3c7" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="24" cy="19.5" r="1.6" fill="#0f172a"/>
        <circle cx="24.5" cy="19" r="0.55" fill="#fff"/>
        <circle cx="19.2" cy="23.5" r="1" fill="#451a03"/>`;
      break;

    default:
      return '';
  }

  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">${shadow}${body}</svg>`;
}

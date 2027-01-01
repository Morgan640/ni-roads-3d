/**
 * NI Roads 3D — Unlockable 3D-Shaded Travel Pets & Articulated SVG Artwork
 * Supports:
 * - view: 'back'  (Rear 3/4 view facing forward down the road alongside your explorer!)
 * - view: 'front' (Front showcase view for the Travel Pets picker & Profile card)
 * Includes articulated legs, wagging tail, head, and 3D food bowl for walking,
 * sitting, eating, scratching, and playful zoomies around the character.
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

let _petUid = 0;

/**
 * 3D-shaded pet food bowl SVG shown right in front of the pet during its 'eat' idle animation.
 */
export function renderPetFoodBowlSvg(size = 30) {
  const gid = `fb${++_petUid}_`;
  return `
    <svg width="${size}" height="${Math.round(size * 0.72)}" viewBox="0 0 44 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="${gid}b" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#38bdf8"/>
          <stop offset="55%" stop-color="#0284c7"/>
          <stop offset="100%" stop-color="#0c4a6e"/>
        </linearGradient>
      </defs>
      <ellipse cx="22" cy="27" rx="17" ry="4" fill="rgba(2, 6, 23, 0.42)"/>
      <path d="M6 14 L9 25 C11 28 33 28 35 25 L38 14 Z" fill="url(#${gid}b)" stroke="#082f49" stroke-width="1.3"/>
      <ellipse cx="22" cy="14" rx="16" ry="5.5" fill="#0369a1" stroke="#7dd3fc" stroke-width="1.2"/>
      <ellipse cx="22" cy="14" rx="12.5" ry="3.8" fill="#78350f"/>
      <!-- 3D Kibble pellets -->
      <circle cx="16" cy="13.5" r="2.3" fill="#b45309"/>
      <circle cx="21" cy="12.5" r="2.5" fill="#d97706"/>
      <circle cx="26.5" cy="13.6" r="2.2" fill="#92400e"/>
      <circle cx="19" cy="14.8" r="2.1" fill="#f59e0b"/>
      <circle cx="24" cy="15.0" r="2.1" fill="#b45309"/>
      <path d="M10 19 Q22 22 34 19" stroke="#bae6fd" stroke-opacity="0.45" stroke-width="1.3" stroke-linecap="round"/>
    </svg>`;
}

/**
 * 3D-shaded Travel Pet renderer.
 * - view: 'back' faces forward away from the camera (matching the 3D explorer!)
 * - view: 'front' faces the user (used in the Travel Pets picker & Profile card)
 */
export function renderPetSvg(petId, { size = 58, showShadow = true, view = 'front' } = {}) {
  const gid = `pt${++_petUid}_`;
  const shadow = showShadow
    ? `<ellipse cx="32" cy="57.5" rx="18" ry="4.8" fill="rgba(2, 8, 26, 0.44)"/>
       <ellipse cx="32" cy="57.2" rx="11" ry="2.6" fill="rgba(2, 8, 26, 0.30)"/>`
    : '';

  if (view === 'back') {
    let defs = '';
    let inner = '';

    switch (petId) {
      case 'dog':
        defs = `
          <defs>
            <radialGradient id="${gid}fur" cx="38%" cy="28%" r="72%">
              <stop offset="0%" stop-color="#fde68a"/>
              <stop offset="50%" stop-color="#f59e0b"/>
              <stop offset="100%" stop-color="#b45309"/>
            </radialGradient>
            <linearGradient id="${gid}ear" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#d97706"/>
              <stop offset="100%" stop-color="#78350f"/>
            </linearGradient>
          </defs>`;
        inner = `
          <!-- Articulated Back-Facing 3D Small Dog -->
          <g class="pet-body-wrap">
            <!-- Front legs (peeking slightly ahead) -->
            <g class="pet-leg-fl"><rect x="21" y="38" width="5.5" height="15" rx="2.7" fill="#b45309"/></g>
            <g class="pet-leg-fr"><rect x="37.5" y="38" width="5.5" height="15" rx="2.7" fill="#b45309"/></g>
            <!-- Head (facing forward away from user, floppy ears & collar visible from behind!) -->
            <g class="pet-head">
              <ellipse cx="32" cy="21" rx="11.5" ry="10.5" fill="url(#${gid}fur)" stroke="#78350f" stroke-width="1.1"/>
              <ellipse cx="28.5" cy="16" rx="4.2" ry="1.8" transform="rotate(-14 28.5 16)" fill="#fff" opacity="0.3"/>
              <!-- Floppy ears framing the back of head -->
              <ellipse cx="20.2" cy="23.5" rx="4.2" ry="8.5" transform="rotate(14 20.2 23.5)" fill="url(#${gid}ear)" stroke="#78350f" stroke-width="0.9"/>
              <ellipse cx="43.8" cy="23.5" rx="4.2" ry="8.5" transform="rotate(-14 43.8 23.5)" fill="url(#${gid}ear)" stroke="#78350f" stroke-width="0.9"/>
              <!-- Red bandana collar around back of neck -->
              <path d="M22.5 29.5 Q32 34.5 41.5 29.5 L39.5 34.5 Q32 38.5 24.5 34.5 Z" fill="#ef4444" stroke="#991b1b" stroke-width="0.9"/>
              <circle cx="32" cy="34.2" r="2.1" fill="#fde047" stroke="#92400e" stroke-width="0.7"/>
            </g>
            <!-- Sculpted 3D torso / hindquarters -->
            <ellipse cx="32" cy="40" rx="14" ry="11.5" fill="url(#${gid}fur)" stroke="#78350f" stroke-width="1.2"/>
            <ellipse cx="28" cy="34" rx="5.5" ry="2.4" transform="rotate(-10 28 34)" fill="#fef3c7" opacity="0.38"/>
            <!-- Hind legs -->
            <g class="pet-leg-bl"><rect x="22.5" y="44" width="6.2" height="12.5" rx="3.1" fill="url(#${gid}fur)" stroke="#78350f" stroke-width="0.9"/></g>
            <g class="pet-leg-br pet-scratch-leg"><rect x="35.3" y="44" width="6.2" height="12.5" rx="3.1" fill="url(#${gid}fur)" stroke="#78350f" stroke-width="0.9"/></g>
            <!-- Wagging 3D Tail -->
            <g class="pet-tail">
              <path d="M32 42 C33 33 41 28 45 31 C47 33 44 39 36 44 Z" fill="url(#${gid}ear)" stroke="#78350f" stroke-width="0.9"/>
            </g>
          </g>`;
        break;

      case 'cat':
        defs = `
          <defs>
            <radialGradient id="${gid}fur" cx="36%" cy="28%" r="72%">
              <stop offset="0%" stop-color="#e2e8f0"/>
              <stop offset="50%" stop-color="#94a3b8"/>
              <stop offset="100%" stop-color="#475569"/>
            </radialGradient>
          </defs>`;
        inner = `
          <g class="pet-body-wrap">
            <g class="pet-leg-fl"><rect x="22" y="40" width="4.8" height="13" rx="2.4" fill="#64748b"/></g>
            <g class="pet-leg-fr"><rect x="37.2" y="40" width="4.8" height="13" rx="2.4" fill="#64748b"/></g>
            <g class="pet-head">
              <polygon points="21,21 22.5,9.5 30,16.5" fill="#64748b" stroke="#334155" stroke-width="1"/>
              <polygon points="43,21 41.5,9.5 34,16.5" fill="#64748b" stroke="#334155" stroke-width="1"/>
              <circle cx="32" cy="22.5" r="10.8" fill="url(#${gid}fur)" stroke="#334155" stroke-width="1.1"/>
              <path d="M27 17 L32 20 L37 17" stroke="#475569" stroke-width="1.8" stroke-linecap="round" fill="none"/>
              <path d="M24 31 Q32 34.5 40 31" stroke="#a855f7" stroke-width="2.6" stroke-linecap="round"/>
            </g>
            <ellipse cx="32" cy="40.5" rx="12.8" ry="12" fill="url(#${gid}fur)" stroke="#334155" stroke-width="1.2"/>
            <path d="M24 38 Q32 41 40 38 M25 43 Q32 46 39 43" stroke="#475569" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/>
            <g class="pet-leg-bl"><rect x="23" y="45" width="5.4" height="11.5" rx="2.7" fill="#cbd5e1" stroke="#334155" stroke-width="0.9"/></g>
            <g class="pet-leg-br pet-scratch-leg"><rect x="35.6" y="45" width="5.4" height="11.5" rx="2.7" fill="#cbd5e1" stroke="#334155" stroke-width="0.9"/></g>
            <g class="pet-tail">
              <path d="M32 44 C36 35 47 30 47 21 C47 17 42 17 42 20" stroke="#64748b" stroke-width="4.4" stroke-linecap="round" fill="none"/>
              <path d="M32 44 C36 35 47 30 47 21" stroke="#cbd5e1" stroke-opacity="0.45" stroke-width="1.4" stroke-linecap="round" fill="none"/>
            </g>
          </g>`;
        break;

      case 'rabbit':
        defs = `
          <defs>
            <radialGradient id="${gid}fur" cx="35%" cy="26%" r="74%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="55%" stop-color="#f1f5f9"/>
              <stop offset="100%" stop-color="#cbd5e1"/>
            </radialGradient>
          </defs>`;
        inner = `
          <g class="pet-body-wrap">
            <g class="pet-head">
              <ellipse cx="26" cy="11.5" rx="3.9" ry="11" transform="rotate(-10 26 11.5)" fill="url(#${gid}fur)" stroke="#94a3b8" stroke-width="1.1"/>
              <ellipse cx="38" cy="11.5" rx="3.9" ry="11" transform="rotate(10 38 11.5)" fill="url(#${gid}fur)" stroke="#94a3b8" stroke-width="1.1"/>
              <circle cx="32" cy="24.5" r="10.2" fill="url(#${gid}fur)" stroke="#94a3b8" stroke-width="1.1"/>
            </g>
            <ellipse cx="32" cy="40.5" rx="13.8" ry="12" fill="url(#${gid}fur)" stroke="#94a3b8" stroke-width="1.2"/>
            <g class="pet-leg-bl"><ellipse cx="25" cy="52" rx="5.5" ry="3.4" fill="#e2e8f0" stroke="#94a3b8" stroke-width="0.9"/></g>
            <g class="pet-leg-br pet-scratch-leg"><ellipse cx="39" cy="52" rx="5.5" ry="3.4" fill="#e2e8f0" stroke="#94a3b8" stroke-width="0.9"/></g>
            <!-- Fluffy 3D Cotton Tail -->
            <g class="pet-tail">
              <circle cx="32" cy="45.5" r="6.2" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.1"/>
              <circle cx="30.5" cy="43.8" r="2.2" fill="#ffffff"/>
            </g>
          </g>`;
        break;

      case 'chicken':
        defs = `
          <defs>
            <radialGradient id="${gid}fur" cx="35%" cy="28%" r="72%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="52%" stop-color="#fef3c7"/>
              <stop offset="100%" stop-color="#f59e0b"/>
            </radialGradient>
          </defs>`;
        inner = `
          <g class="pet-body-wrap">
            <g class="pet-leg-bl"><path d="M27 46 L25.5 55 M25.5 55 L22.5 55.5 M25.5 55 L28.5 55.8" stroke="#f59e0b" stroke-width="2.4" stroke-linecap="round"/></g>
            <g class="pet-leg-br pet-scratch-leg"><path d="M37 46 L38.5 55 M38.5 55 L35.5 55.8 M38.5 55 L41.5 55.5" stroke="#f59e0b" stroke-width="2.4" stroke-linecap="round"/></g>
            <g class="pet-head">
              <path d="M27 14 C27 9 32 9 32 13 C33 8 38 9 37 14 L27 17 Z" fill="#ef4444" stroke="#991b1b" stroke-width="0.9"/>
              <circle cx="32" cy="22.5" r="9.2" fill="url(#${gid}fur)" stroke="#d97706" stroke-width="1.1"/>
            </g>
            <ellipse cx="32" cy="38.5" rx="14.5" ry="12" fill="url(#${gid}fur)" stroke="#d97706" stroke-width="1.2"/>
            <!-- Sculpted side wings -->
            <ellipse cx="20.5" cy="38" rx="4.5" ry="8" transform="rotate(14 20.5 38)" fill="#fde68a" stroke="#d97706" stroke-width="0.9"/>
            <ellipse cx="43.5" cy="38" rx="4.5" ry="8" transform="rotate(-14 43.5 38)" fill="#fde68a" stroke="#d97706" stroke-width="0.9"/>
            <!-- Tail feathers -->
            <g class="pet-tail">
              <path d="M26 39 L32 29 L38 39 Q32 43 26 39 Z" fill="#fef3c7" stroke="#d97706" stroke-width="1"/>
            </g>
          </g>`;
        break;

      case 'horse':
        defs = `
          <defs>
            <radialGradient id="${gid}fur" cx="36%" cy="26%" r="74%">
              <stop offset="0%" stop-color="#d97706"/>
              <stop offset="50%" stop-color="#92400e"/>
              <stop offset="100%" stop-color="#451a03"/>
            </radialGradient>
            <linearGradient id="${gid}sad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#38bdf8"/>
              <stop offset="100%" stop-color="#0369a1"/>
            </linearGradient>
          </defs>`;
        inner = `
          <g class="pet-body-wrap">
            <g class="pet-leg-fl"><rect x="21" y="40" width="4.8" height="14" rx="2.2" fill="#78350f"/></g>
            <g class="pet-leg-fr"><rect x="38.2" y="40" width="4.8" height="14" rx="2.2" fill="#78350f"/></g>
            <g class="pet-head">
              <polygon points="24,15 22,7 28,12" fill="#78350f" stroke="#451a03" stroke-width="0.9"/>
              <polygon points="40,15 42,7 36,12" fill="#78350f" stroke="#451a03" stroke-width="0.9"/>
              <ellipse cx="32" cy="18.5" rx="9" ry="7.8" fill="url(#${gid}fur)" stroke="#451a03" stroke-width="1.1"/>
              <!-- Dark mane running down back of neck -->
              <path d="M32 13 L32 31" stroke="#291202" stroke-width="5.2" stroke-linecap="round"/>
            </g>
            <ellipse cx="32" cy="37.5" rx="15.2" ry="11.5" fill="url(#${gid}fur)" stroke="#451a03" stroke-width="1.2"/>
            <!-- Sky-blue saddle blanket -->
            <path d="M21 31 Q32 27 43 31 L42 40 Q32 43 22 40 Z" fill="url(#${gid}sad)" stroke="#0c4a6e" stroke-width="0.9"/>
            <g class="pet-leg-bl">
              <rect x="23" y="43" width="5.2" height="13.5" rx="2.4" fill="url(#${gid}fur)" stroke="#451a03" stroke-width="0.8"/>
              <rect x="23" y="54" width="5.2" height="2.8" rx="1" fill="#1e293b"/>
            </g>
            <g class="pet-leg-br pet-scratch-leg">
              <rect x="35.8" y="43" width="5.2" height="13.5" rx="2.4" fill="url(#${gid}fur)" stroke="#451a03" stroke-width="0.8"/>
              <rect x="35.8" y="54" width="5.2" height="2.8" rx="1" fill="#1e293b"/>
            </g>
            <!-- Flowing horse tail -->
            <g class="pet-tail">
              <path d="M32 37 C36 42 36 51 32 54 C28 51 28 42 32 37 Z" fill="#291202" stroke="#451a03" stroke-width="0.8"/>
            </g>
          </g>`;
        break;

      default:
        return '';
    }

    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${defs}${shadow}${inner}</svg>`;
  }

  // Front showcase view (Travel Pets picker & Profile card) — upgraded with 3D radial gradients!
  let body = '';
  switch (petId) {
    case 'dog':
      body = `
        <defs>
          <radialGradient id="${gid}f" cx="35%" cy="28%" r="72%">
            <stop offset="0%" stop-color="#fde68a"/><stop offset="52%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/>
          </radialGradient>
        </defs>
        <path d="M46 39 C54 35 56 26 51 23" stroke="#d97706" stroke-width="4.5" stroke-linecap="round" fill="none"/>
        <rect x="20" y="42" width="5.5" height="12" rx="2.7" fill="#b45309"/>
        <rect x="38" y="42" width="5.5" height="12" rx="2.7" fill="#b45309"/>
        <ellipse cx="32" cy="39" rx="15" ry="10.5" fill="url(#${gid}f)" stroke="#92400e" stroke-width="1.2"/>
        <ellipse cx="32" cy="41.5" rx="9" ry="5.5" fill="#fef3c7" opacity="0.88"/>
        <rect x="24" y="43" width="5.5" height="12" rx="2.7" fill="url(#${gid}f)" stroke="#92400e" stroke-width="0.9"/>
        <rect x="34" y="43" width="5.5" height="12" rx="2.7" fill="url(#${gid}f)" stroke="#92400e" stroke-width="0.9"/>
        <path d="M23 31 L32 37 L41 31" fill="#ef4444" stroke="#991b1b" stroke-width="0.8"/>
        <circle cx="32" cy="23" r="11.5" fill="url(#${gid}f)" stroke="#92400e" stroke-width="1.2"/>
        <ellipse cx="20.5" cy="23" rx="4.2" ry="8" transform="rotate(14 20.5 23)" fill="#b45309"/>
        <ellipse cx="43.5" cy="23" rx="4.2" ry="8" transform="rotate(-14 43.5 23)" fill="#b45309"/>
        <ellipse cx="32" cy="26.5" rx="5.5" ry="4" fill="#fef3c7"/>
        <circle cx="27.8" cy="21.5" r="2" fill="#0f172a"/><circle cx="36.2" cy="21.5" r="2" fill="#0f172a"/>
        <circle cx="28.4" cy="20.9" r="0.7" fill="#fff"/><circle cx="36.8" cy="20.9" r="0.7" fill="#fff"/>
        <ellipse cx="32" cy="25" rx="2.3" ry="1.6" fill="#0f172a"/>
        <path d="M30 28 Q32 30 34 28" stroke="#78350f" stroke-width="1.2" stroke-linecap="round" fill="none"/>`;
      break;

    case 'cat':
      body = `
        <defs>
          <radialGradient id="${gid}f" cx="35%" cy="28%" r="72%">
            <stop offset="0%" stop-color="#e2e8f0"/><stop offset="52%" stop-color="#94a3b8"/><stop offset="100%" stop-color="#475569"/>
          </radialGradient>
        </defs>
        <path d="M45 43 C55 41 56 26 48 22" stroke="#64748b" stroke-width="4" stroke-linecap="round" fill="none"/>
        <ellipse cx="32" cy="41" rx="13" ry="11.5" fill="url(#${gid}f)" stroke="#334155" stroke-width="1.2"/>
        <ellipse cx="32" cy="43" rx="7.5" ry="7" fill="#f1f5f9"/>
        <rect x="24" y="45" width="5" height="10" rx="2.5" fill="#cbd5e1" stroke="#334155" stroke-width="0.9"/>
        <rect x="35" y="45" width="5" height="10" rx="2.5" fill="#cbd5e1" stroke="#334155" stroke-width="0.9"/>
        <polygon points="21,21 23,10 30,17" fill="#64748b" stroke="#334155" stroke-width="1"/>
        <polygon points="43,21 41,10 34,17" fill="#64748b" stroke="#334155" stroke-width="1"/>
        <polygon points="22.8,19.5 24,13 28.2,17.5" fill="#f9a8d4"/>
        <polygon points="41.2,19.5 40,13 35.8,17.5" fill="#f9a8d4"/>
        <circle cx="32" cy="24" r="11" fill="url(#${gid}f)" stroke="#334155" stroke-width="1.2"/>
        <path d="M29 14 L32 18 L35 14" stroke="#475569" stroke-width="1.6" stroke-linecap="round" fill="none"/>
        <circle cx="27.8" cy="23.5" r="2.2" fill="#10b981"/><circle cx="36.2" cy="23.5" r="2.2" fill="#10b981"/>
        <circle cx="27.8" cy="23.5" r="1.1" fill="#0f172a"/><circle cx="36.2" cy="23.5" r="1.1" fill="#0f172a"/>
        <polygon points="30.5,26.2 33.5,26.2 32,28" fill="#f472b6"/>
        <path d="M18 25.5 L24 26 M18 28 L24 27.5 M46 25.5 L40 26 M46 28 L40 27.5" stroke="#475569" stroke-width="1" stroke-linecap="round"/>`;
      break;

    case 'rabbit':
      body = `
        <defs>
          <radialGradient id="${gid}f" cx="35%" cy="28%" r="72%">
            <stop offset="0%" stop-color="#ffffff"/><stop offset="56%" stop-color="#f1f5f9"/><stop offset="100%" stop-color="#cbd5e1"/>
          </radialGradient>
        </defs>
        <circle cx="45" cy="43" r="5" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
        <ellipse cx="32" cy="41" rx="13.5" ry="11.5" fill="url(#${gid}f)" stroke="#94a3b8" stroke-width="1.2"/>
        <ellipse cx="26" cy="51.5" rx="5.5" ry="3.2" fill="#e2e8f0" stroke="#94a3b8" stroke-width="0.9"/>
        <ellipse cx="38" cy="51.5" rx="5.5" ry="3.2" fill="#e2e8f0" stroke="#94a3b8" stroke-width="0.9"/>
        <ellipse cx="26.5" cy="12" rx="3.8" ry="10.5" transform="rotate(-10 26.5 12)" fill="url(#${gid}f)" stroke="#94a3b8" stroke-width="1.1"/>
        <ellipse cx="37.5" cy="12" rx="3.8" ry="10.5" transform="rotate(10 37.5 12)" fill="url(#${gid}f)" stroke="#94a3b8" stroke-width="1.1"/>
        <ellipse cx="26.5" cy="12.5" rx="1.9" ry="7.2" transform="rotate(-10 26.5 12.5)" fill="#fbcfe8"/>
        <ellipse cx="37.5" cy="12.5" rx="1.9" ry="7.2" transform="rotate(10 37.5 12.5)" fill="#fbcfe8"/>
        <circle cx="32" cy="26.5" r="10.5" fill="url(#${gid}f)" stroke="#94a3b8" stroke-width="1.2"/>
        <circle cx="28" cy="25.5" r="1.9" fill="#0f172a"/><circle cx="36" cy="25.5" r="1.9" fill="#0f172a"/>
        <circle cx="28.6" cy="24.9" r="0.65" fill="#fff"/><circle cx="36.6" cy="24.9" r="0.65" fill="#fff"/>
        <ellipse cx="24.5" cy="28.5" rx="2.2" ry="1.3" fill="#fbcfe8"/><ellipse cx="39.5" cy="28.5" rx="2.2" ry="1.3" fill="#fbcfe8"/>
        <ellipse cx="32" cy="28.2" rx="1.8" ry="1.3" fill="#f472b6"/>`;
      break;

    case 'chicken':
      body = `
        <defs>
          <radialGradient id="${gid}f" cx="35%" cy="28%" r="72%">
            <stop offset="0%" stop-color="#ffffff"/><stop offset="56%" stop-color="#fef3c7"/><stop offset="100%" stop-color="#f59e0b"/>
          </radialGradient>
        </defs>
        <path d="M27 47 L25 54 M25 54 L22 54.5 M25 54 L28 55" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/>
        <path d="M37 47 L39 54 M39 54 L36 55 M39 54 L42 54.5" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/>
        <path d="M44 35 C52 29 53 38 45 42 Z" fill="#fef3c7" stroke="#d97706" stroke-width="1"/>
        <ellipse cx="32" cy="39" rx="14.5" ry="12" fill="url(#${gid}f)" stroke="#d97706" stroke-width="1.2"/>
        <ellipse cx="36" cy="40" rx="7.5" ry="5.5" transform="rotate(-12 36 40)" fill="#fde68a" stroke="#d97706" stroke-width="0.9"/>
        <path d="M26 15 C26 10 31 10 31 14 C32 9 37 10 36 15 C39 12 41 16 37 19 L27 19 Z" fill="#ef4444" stroke="#991b1b" stroke-width="0.8"/>
        <circle cx="31" cy="24.5" r="9.5" fill="url(#${gid}f)" stroke="#d97706" stroke-width="1.2"/>
        <circle cx="27.5" cy="23.5" r="1.8" fill="#0f172a"/><circle cx="34.5" cy="23.5" r="1.8" fill="#0f172a"/>
        <circle cx="28" cy="23" r="0.6" fill="#fff"/><circle cx="35" cy="23" r="0.6" fill="#fff"/>
        <polygon points="28.5,26.5 33.5,26.5 31,30.5" fill="#f59e0b" stroke="#b45309" stroke-width="0.8"/>
        <ellipse cx="31" cy="32" rx="2.3" ry="2.6" fill="#ef4444"/>`;
      break;

    case 'horse':
      body = `
        <defs>
          <radialGradient id="${gid}f" cx="35%" cy="28%" r="72%">
            <stop offset="0%" stop-color="#d97706"/><stop offset="52%" stop-color="#92400e"/><stop offset="100%" stop-color="#451a03"/>
          </radialGradient>
        </defs>
        <path d="M47 35 C55 37 56 48 51 51" stroke="#451a03" stroke-width="4.5" stroke-linecap="round" fill="none"/>
        <rect x="20" y="42" width="4.8" height="13" rx="2.2" fill="#78350f"/>
        <rect x="40" y="42" width="4.8" height="13" rx="2.2" fill="#78350f"/>
        <ellipse cx="33" cy="38" rx="16" ry="9.5" fill="url(#${gid}f)" stroke="#451a03" stroke-width="1.2"/>
        <rect x="27" y="29" width="12" height="10" rx="3" fill="#0ea5e9" stroke="#0369a1" stroke-width="0.9"/>
        <rect x="24" y="43" width="4.8" height="12.5" rx="2.2" fill="url(#${gid}f)" stroke="#451a03" stroke-width="0.8"/>
        <rect x="36" y="43" width="4.8" height="12.5" rx="2.2" fill="url(#${gid}f)" stroke="#451a03" stroke-width="0.8"/>
        <rect x="24" y="53" width="4.8" height="2.6" rx="1" fill="#1e293b"/>
        <rect x="36" y="53" width="4.8" height="2.6" rx="1" fill="#1e293b"/>
        <path d="M23 34 L25 18 L34 20 L31 35 Z" fill="url(#${gid}f)" stroke="#451a03" stroke-width="1"/>
        <path d="M31 18 C36 20 37 28 34 33" stroke="#451a03" stroke-width="4.2" stroke-linecap="round" fill="none"/>
        <polygon points="24,18 22,10 28,15" fill="#78350f" stroke="#451a03" stroke-width="0.9"/>
        <polygon points="31,18 33,10 27,15" fill="#78350f" stroke="#451a03" stroke-width="0.9"/>
        <ellipse cx="26" cy="21" rx="8.5" ry="6.5" transform="rotate(-14 26 21)" fill="url(#${gid}f)" stroke="#451a03" stroke-width="1.1"/>
        <path d="M24 16 L21 24" stroke="#fef3c7" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="24" cy="19.5" r="1.6" fill="#0f172a"/><circle cx="24.5" cy="19" r="0.55" fill="#fff"/>
        <circle cx="19.2" cy="23.5" r="1" fill="#451a03"/>`;
      break;

    default:
      return '';
  }

  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${shadow}${body}</svg>`;
}

/**
 * Ballymena, Broughshane & Ahoghill Roads Dataset
 * - Uses real OpenStreetMap coordinates for starter/offline roads.
 * - `js/overpass.js` automatically loads ALL named roads & streets from OpenStreetMap
 *   Overpass API in the user's browser and caches them locally for offline use.
 */

export const AREA_CENTER = [54.8645, -6.2820];

// Tight bounding box covering Ahoghill (west), Ballymena (center), Broughshane (east)
export const AREA_BOUNDS = [
  [54.8350, -6.3850], // SW corner (past Ahoghill / Gracehill)
  [54.8960, -6.1820]  // NE corner (past Broughshane)
];

// Area classification longitude boundaries
export function classifyArea(lat, lng) {
  if (lng <= -6.322) return 'Ahoghill';
  if (lng >= -6.228) return 'Broughshane';
  return 'Ballymena';
}

export const AREAS = ['Ballymena', 'Broughshane', 'Ahoghill'];

export const ROAD_CATEGORIES = {
  motorway: { label: 'Motorway', xp: 200, weight: 5.5 },
  trunk: { label: 'Trunk', xp: 150, weight: 4.8 },
  primary: { label: 'Main Road', xp: 120, weight: 4.5 },
  secondary: { label: 'Secondary', xp: 100, weight: 4.2 },
  tertiary: { label: 'Local Road', xp: 80, weight: 3.8 },
  residential: { label: 'Street', xp: 60, weight: 3.5 },
  unclassified: { label: 'Lane', xp: 60, weight: 3.4 },
  pedestrian: { label: 'Walkway', xp: 50, weight: 3.2 },
  service: { label: 'Access Road', xp: 40, weight: 3.0 }
};

/**
 * Built-in fallback starter roads across Ballymena, Broughshane & Ahoghill.
 * Replaced automatically with the COMPLETE OpenStreetMap road list when online.
 */
export const FALLBACK_ROADS = [
  // ── BALLYMENA ──────────────────────────────────────────────────────────────
  {
    id: 'ballymena-ballymoney-street',
    code: 'A26',
    name: 'Ballymoney Street',
    area: 'Ballymena',
    category: 'primary',
    lengthKm: 0.42,
    coords: [[54.8642, -6.2775], [54.8658, -6.2788], [54.8674, -6.2797]]
  },
  {
    id: 'ballymena-church-street',
    code: 'ST',
    name: 'Church Street',
    area: 'Ballymena',
    category: 'pedestrian',
    lengthKm: 0.34,
    coords: [[54.8642, -6.2775], [54.8634, -6.2762], [54.8622, -6.2750]]
  },
  {
    id: 'ballymena-bridge-street',
    code: 'ST',
    name: 'Bridge Street',
    area: 'Ballymena',
    category: 'primary',
    lengthKm: 0.31,
    coords: [[54.8622, -6.2750], [54.8608, -6.2742], [54.8596, -6.2738]]
  },
  {
    id: 'ballymena-wellington-street',
    code: 'ST',
    name: 'Wellington Street',
    area: 'Ballymena',
    category: 'primary',
    lengthKm: 0.28,
    coords: [[54.8634, -6.2762], [54.8642, -6.2796], [54.8648, -6.2826]]
  },
  {
    id: 'ballymena-greenvale-street',
    code: 'ST',
    name: 'Greenvale Street',
    area: 'Ballymena',
    category: 'pedestrian',
    lengthKm: 0.25,
    coords: [[54.8648, -6.2826], [54.8635, -6.2800], [54.8626, -6.2772]]
  },
  {
    id: 'ballymena-broughshane-street',
    code: 'A42',
    name: 'Broughshane Street',
    area: 'Ballymena',
    category: 'primary',
    lengthKm: 0.56,
    coords: [[54.8642, -6.2775], [54.8646, -6.2738], [54.8650, -6.2695], [54.8655, -6.2652]]
  },
  {
    id: 'ballymena-broughshane-road',
    code: 'A42',
    name: 'Broughshane Road',
    area: 'Ballymena',
    category: 'primary',
    lengthKm: 2.8,
    coords: [
      [54.8655, -6.2652], [54.8672, -6.2565], [54.8698, -6.2450],
      [54.8732, -6.2335], [54.8758, -6.2240]
    ]
  },
  {
    id: 'ballymena-galgorm-road',
    code: 'A42',
    name: 'Galgorm Road',
    area: 'Ballymena',
    category: 'primary',
    lengthKm: 2.4,
    coords: [
      [54.8648, -6.2826], [54.8638, -6.2905], [54.8628, -6.2995],
      [54.8620, -6.3095], [54.8615, -6.3190]
    ]
  },
  {
    id: 'ballymena-larne-road',
    code: 'A36',
    name: 'Larne Road',
    area: 'Ballymena',
    category: 'primary',
    lengthKm: 1.9,
    coords: [
      [54.8596, -6.2738], [54.8576, -6.2665], [54.8555, -6.2580], [54.8532, -6.2490]
    ]
  },
  {
    id: 'ballymena-queen-street',
    code: 'ST',
    name: 'Queen Street',
    area: 'Ballymena',
    category: 'secondary',
    lengthKm: 0.45,
    coords: [[54.8596, -6.2738], [54.8602, -6.2782], [54.8612, -6.2830]]
  },
  {
    id: 'ballymena-waveney-road',
    code: 'RD',
    name: 'Waveney Road',
    area: 'Ballymena',
    category: 'secondary',
    lengthKm: 0.85,
    coords: [[54.8612, -6.2830], [54.8625, -6.2885], [54.8648, -6.2918]]
  },
  {
    id: 'ballymena-high-street',
    code: 'ST',
    name: 'High Street',
    area: 'Ballymena',
    category: 'secondary',
    lengthKm: 0.30,
    coords: [[54.8658, -6.2788], [54.8655, -6.2752], [54.8646, -6.2738]]
  },
  {
    id: 'ballymena-thomas-street',
    code: 'ST',
    name: 'Thomas Street',
    area: 'Ballymena',
    category: 'residential',
    lengthKm: 0.28,
    coords: [[54.8658, -6.2788], [54.8665, -6.2758], [54.8672, -6.2732]]
  },
  {
    id: 'ballymena-ballymoney-road',
    code: 'A26',
    name: 'Ballymoney Road',
    area: 'Ballymena',
    category: 'primary',
    lengthKm: 1.65,
    coords: [[54.8674, -6.2797], [54.8722, -6.2818], [54.8778, -6.2848], [54.8832, -6.2875]]
  },
  {
    id: 'ballymena-cushendall-road',
    code: 'A43',
    name: 'Cushendall Road',
    area: 'Ballymena',
    category: 'primary',
    lengthKm: 1.75,
    coords: [[54.8672, -6.2732], [54.8720, -6.2695], [54.8780, -6.2650], [54.8842, -6.2610]]
  },
  {
    id: 'ballymena-dundermot-way',
    code: 'RD',
    name: 'Harryville - Henry Street',
    area: 'Ballymena',
    category: 'residential',
    lengthKm: 0.52,
    coords: [[54.8596, -6.2738], [54.8578, -6.2762], [54.8555, -6.2788]]
  },
  {
    id: 'ballymena-wakehurst-road',
    code: 'RD',
    name: 'Wakehurst Road',
    area: 'Ballymena',
    category: 'residential',
    lengthKm: 0.90,
    coords: [[54.8555, -6.2788], [54.8520, -6.2815], [54.8492, -6.2838]]
  },
  {
    id: 'ballymena-m2-bypass',
    code: 'M2',
    name: 'M2 Ballymena Bypass',
    area: 'Ballymena',
    category: 'motorway',
    lengthKm: 3.4,
    coords: [
      [54.8455, -6.2560], [54.8535, -6.2455], [54.8625, -6.2420],
      [54.8715, -6.2415], [54.8805, -6.2480]
    ]
  },

  // ── BROUGHSHANE ────────────────────────────────────────────────────────────
  {
    id: 'broughshane-main-street',
    code: 'A42',
    name: 'Main Street',
    area: 'Broughshane',
    category: 'primary',
    lengthKm: 1.05,
    coords: [
      [54.8780, -6.2215], [54.8808, -6.2165], [54.8832, -6.2112], [54.8855, -6.2055]
    ]
  },
  {
    id: 'broughshane-raceview-road',
    code: 'RD',
    name: 'Raceview Road',
    area: 'Broughshane',
    category: 'secondary',
    lengthKm: 1.35,
    coords: [
      [54.8832, -6.2112], [54.8868, -6.2145], [54.8902, -6.2178]
    ]
  },
  {
    id: 'broughshane-knockan-road',
    code: 'RD',
    name: 'Knockan Road',
    area: 'Broughshane',
    category: 'secondary',
    lengthKm: 1.4,
    coords: [
      [54.8808, -6.2165], [54.8778, -6.2102], [54.8745, -6.2035]
    ]
  },
  {
    id: 'broughshane-ballygarvey-road',
    code: 'RD',
    name: 'Ballygarvey Road',
    area: 'Broughshane',
    category: 'tertiary',
    lengthKm: 1.15,
    coords: [
      [54.8780, -6.2215], [54.8740, -6.2202], [54.8698, -6.2190]
    ]
  },
  {
    id: 'broughshane-carnlough-road',
    code: 'A42',
    name: 'Carnlough Road',
    area: 'Broughshane',
    category: 'primary',
    lengthKm: 1.5,
    coords: [
      [54.8855, -6.2055], [54.8888, -6.1985], [54.8920, -6.1905]
    ]
  },
  {
    id: 'broughshane-slemish-lane',
    code: 'LN',
    name: 'Braid Valley Road',
    area: 'Broughshane',
    category: 'residential',
    lengthKm: 0.72,
    coords: [
      [54.8832, -6.2112], [54.8842, -6.2060], [54.8812, -6.2045]
    ]
  },

  // ── AHOGHILL ───────────────────────────────────────────────────────────────
  {
    id: 'ahoghill-church-street',
    code: 'A42',
    name: 'Church Street',
    area: 'Ahoghill',
    category: 'primary',
    lengthKm: 0.65,
    coords: [[54.8665, -6.3420], [54.8662, -6.3478], [54.8658, -6.3525]]
  },
  {
    id: 'ahoghill-main-street',
    code: 'A42',
    name: 'Main Street',
    area: 'Ahoghill',
    category: 'primary',
    lengthKm: 0.58,
    coords: [[54.8658, -6.3525], [54.8648, -6.3578], [54.8638, -6.3628]]
  },
  {
    id: 'ahoghill-ballymena-road',
    code: 'A42',
    name: 'Ballymena Road',
    area: 'Ahoghill',
    category: 'primary',
    lengthKm: 1.45,
    coords: [[54.8615, -6.3225], [54.8635, -6.3302], [54.8655, -6.3375], [54.8665, -6.3420]]
  },
  {
    id: 'ahoghill-glebe-road',
    code: 'RD',
    name: 'Glebe Road',
    area: 'Ahoghill',
    category: 'secondary',
    lengthKm: 1.05,
    coords: [[54.8658, -6.3525], [54.8698, -6.3555], [54.8738, -6.3585]]
  },
  {
    id: 'ahoghill-straid-road',
    code: 'RD',
    name: 'Straid Road',
    area: 'Ahoghill',
    category: 'tertiary',
    lengthKm: 1.25,
    coords: [[54.8648, -6.3578], [54.8602, -6.3595], [54.8555, -6.3612]]
  },
  {
    id: 'ahoghill-cullybackey-road',
    code: 'RD',
    name: 'Cullybackey Road',
    area: 'Ahoghill',
    category: 'secondary',
    lengthKm: 1.30,
    coords: [[54.8662, -6.3478], [54.8712, -6.3468], [54.8768, -6.3455]]
  }
];

export const LOCAL_LANDMARKS = [
  {
    id: 'ballymena-town-hall',
    name: 'The Braid & Town Hall',
    area: 'Ballymena',
    lat: 54.8628,
    lng: -6.2768,
    xp: 120,
    fact: 'Ballymena’s civic heart and arts centre sitting along Bridge Street.'
  },
  {
    id: 'peoples-park',
    name: "People's Park",
    area: 'Ballymena',
    lat: 54.8682,
    lng: -6.2832,
    xp: 100,
    fact: 'A historic Victorian park with duck pond and tree-lined walking paths.'
  },
  {
    id: 'ballymena-showgrounds',
    name: 'Ballymena Showgrounds',
    area: 'Ballymena',
    lat: 54.8608,
    lng: -6.2655,
    xp: 110,
    fact: 'Home of Ballymena United FC and the annual Antrim Agricultural Show.'
  },
  {
    id: 'ecos-centre',
    name: 'ECOS Centre',
    area: 'Ballymena',
    lat: 54.8572,
    lng: -6.2448,
    xp: 120,
    fact: 'Surrounded by wetland nature trails on the eastern edge of Ballymena.'
  },
  {
    id: 'galgorm-castle',
    name: 'Galgorm Castle',
    area: 'Ballymena',
    lat: 54.8548,
    lng: -6.3185,
    xp: 150,
    fact: 'A 17th-century Plantation castle set in wooded grounds along the River Maine.'
  },
  {
    id: 'gracehill-village',
    name: 'Gracehill Moravian Village',
    area: 'Ahoghill',
    lat: 54.8576,
    lng: -6.3324,
    xp: 180,
    fact: 'A UNESCO World Heritage Moravian settlement founded in 1759.'
  },
  {
    id: 'broughshane-diamond',
    name: 'Broughshane Village Green',
    area: 'Broughshane',
    lat: 54.8814,
    lng: -6.2156,
    xp: 140,
    fact: 'Known as the Garden Village of Ulster for its famous floral displays.'
  },
  {
    id: 'houstons-mill',
    name: "Houston's Mill",
    area: 'Broughshane',
    lat: 54.8842,
    lng: -6.2088,
    xp: 150,
    fact: 'Historic flax and corn mill beside the River Braid in Broughshane.'
  },
  {
    id: 'raceview-mill',
    name: 'Raceview Mill',
    area: 'Broughshane',
    lat: 54.8895,
    lng: -6.2165,
    xp: 160,
    fact: 'Restored historic woollen mill along Raceview Road.'
  },
  {
    id: 'ahoghill-diamond',
    name: 'Ahoghill Diamond',
    area: 'Ahoghill',
    lat: 54.8658,
    lng: -6.3525,
    xp: 140,
    fact: 'The central crossroads of Ahoghill linking Ballymena, Randalstown and Cullybackey.'
  }
];

export const ACHIEVEMENTS = [
  { id: 'first-road', title: 'First Street Cleared', desc: 'Complete your first road (90%+ travelled).', target: 1, metric: 'roads', xp: 80 },
  { id: 'five-roads', title: 'Local Walker', desc: 'Complete 5 streets across the area.', target: 5, metric: 'roads', xp: 150 },
  { id: 'fifteen-roads', title: 'Town Explorer', desc: 'Complete 15 roads.', target: 15, metric: 'roads', xp: 300 },
  { id: 'fifty-roads', title: 'Street Sweep', desc: 'Complete 50 roads in Ballymena, Broughshane or Ahoghill.', target: 50, metric: 'roads', xp: 600 },
  { id: 'hundred-roads', title: 'Century Club', desc: 'Complete 100 roads!', target: 100, metric: 'roads', xp: 1200 },
  { id: 'halfway', title: 'Halfway There', desc: 'Complete 50% of all loaded streets.', target: 50, metric: 'pct', xp: 1000 },
  { id: 'all-roads', title: 'Legend of Ballymena', desc: 'Travel every single road across Ballymena, Broughshane & Ahoghill!', target: 100, metric: 'pct', xp: 2500 },
  { id: 'all-three-areas', title: 'Tri-Town Tour', desc: 'Complete at least one road in Ballymena, Broughshane & Ahoghill.', target: 3, metric: 'areas', xp: 350 },
  { id: 'dist-5', title: 'First 5 km', desc: 'Log 5 km on foot or by car.', target: 5, metric: 'distanceKm', xp: 120 },
  { id: 'dist-25', title: '25 km Strider', desc: 'Log 25 km exploring local roads.', target: 25, metric: 'distanceKm', xp: 350 },
  { id: 'dist-100', title: '100 km Explorer', desc: 'Log 100 km exploring.', target: 100, metric: 'distanceKm', xp: 800 },
  { id: 'lm-3', title: 'Local Historian', desc: 'Reveal 3 local landmarks through the fog.', target: 3, metric: 'landmarks', xp: 200 },
  { id: 'lm-all', title: 'Every Landmark Found', desc: 'Discover all 10 landmarks across the three towns.', target: LOCAL_LANDMARKS.length, metric: 'landmarks', xp: 750 },
  { id: 'rain-walker', title: 'True Ulster Weather', desc: 'Complete a road while rain is falling on screen.', target: 1, metric: 'rainRoad', xp: 180 },
  { id: 'saver-used', title: 'Pocket Explorer', desc: 'Use the upside-down OLED battery saver mode.', target: 1, metric: 'batterySaverUsed', xp: 50 }
];

export const DEMO_ROUTES = [
  {
    id: 'ballymena-centre',
    name: 'Ballymena Town Centre Loop',
    desc: 'Ballymoney Street, Church Street, Bridge Street & Wellington Street',
    area: 'Ballymena',
    keywords: ['Ballymoney Street', 'Church Street', 'Bridge Street', 'Wellington Street']
  },
  {
    id: 'broughshane-village',
    name: 'Broughshane Village Walk',
    desc: 'Main Street, Raceview Road & Knockan Road',
    area: 'Broughshane',
    keywords: ['Main Street', 'Raceview Road', 'Knockan Road']
  },
  {
    id: 'ahoghill-village',
    name: 'Ahoghill Village Walk',
    desc: 'Church Street, Main Street & Glebe Road',
    area: 'Ahoghill',
    keywords: ['Church Street', 'Main Street', 'Glebe Road']
  },
  {
    id: 'broughshane-corridor',
    name: 'Ballymena → Broughshane Run',
    desc: 'Broughshane Street along Broughshane Road into the village',
    area: 'Ballymena',
    keywords: ['Broughshane Street', 'Broughshane Road']
  }
];

export const RANKS = [
  { name: 'Pavement Rookie', minXp: 0 },
  { name: 'Braid Stroller', minXp: 200 },
  { name: 'Estate Scout', minXp: 550 },
  { name: 'Village Pathfinder', minXp: 1100 },
  { name: 'Mid-Antrim Explorer', minXp: 2000 },
  { name: 'Ballymena Legend', minXp: 3500 }
];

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

// Area classification prioritizing Ballymena, Ahoghill & Broughshane
export function classifyArea(lat, lng) {
  if (lat >= 54.825 && lat <= 54.908) {
    if (lng >= -6.405 && lng <= -6.322) return 'Ahoghill';
    if (lng >= -6.228 && lng <= -6.140) return 'Broughshane';
    if (lng > -6.322 && lng < -6.228) return 'Ballymena';
  }
  if (lat > 54.908 && lng <= -6.220) {
    if (lat >= 55.025) return 'Ballymoney';
    if (lng <= -6.355 && lat < 54.950) return 'Cullybackey';
    return 'North Antrim';
  }
  if (lat >= 54.880 && lat <= 54.935 && lng >= -6.400 && lng <= -6.300) {
    return 'Cullybackey';
  }
  if (lat < 54.825 && lng >= -6.360 && lng <= -6.160) {
    return 'Kells & Connor';
  }
  if (lng >= -6.140) return 'Glens & Coast';
  return 'County Antrim';
}

export const AREAS = [
  'Ballymena',
  'Ahoghill',
  'Broughshane',
  'Cullybackey',
  'Kells & Connor',
  'Glens & Coast',
  'Ballymoney',
  'North Antrim',
  'County Antrim'
];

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
  },
  {
    id: 'slemish-mountain',
    name: 'Slemish Mountain',
    area: 'Broughshane',
    lat: 54.8806,
    lng: -6.1030,
    xp: 220,
    fact: 'An iconic volcanic plug towering over the Braid Valley where St. Patrick tended sheep.'
  },
  {
    id: 'ballee-fields',
    name: 'Ballee Playing Fields',
    area: 'Ballymena',
    lat: 54.8465,
    lng: -6.2710,
    xp: 100,
    fact: 'Community sports hub serving the Ballee estate in southern Ballymena.'
  },
  {
    id: 'ballykeel-hub',
    name: 'Ballykeel Green',
    area: 'Ballymena',
    lat: 54.8495,
    lng: -6.2565,
    xp: 100,
    fact: 'Heart of the Ballykeel estate on the south-eastern side of Ballymena.'
  },
  {
    id: 'harryville-bridge',
    name: 'Harryville Bridge',
    area: 'Ballymena',
    lat: 54.8595,
    lng: -6.2738,
    xp: 90,
    fact: 'The historic Braid River crossing linking Ballymena town centre to Harryville.'
  },
  {
    id: 'galgorm-resort',
    name: 'Galgorm Village & River Maine',
    area: 'Ballymena',
    lat: 54.8615,
    lng: -6.3185,
    xp: 130,
    fact: 'Scenic riverside village just west of Ballymena known for its spa & thermal village.'
  },
  {
    id: 'cullybackey-green',
    name: 'Cullybackey Village Green',
    area: 'Cullybackey',
    lat: 54.8925,
    lng: -6.3422,
    xp: 150,
    fact: 'Riverside village along the Maine with strong historical ties to US President Chester A. Arthur.'
  },
  {
    id: 'arthur-cottage',
    name: 'Arthur Cottage',
    area: 'Cullybackey',
    lat: 54.9012,
    lng: -6.3578,
    xp: 180,
    fact: 'Restored 18th-century ancestral home of the 21st US President, Chester A. Arthur.'
  },
  {
    id: 'kells-connor',
    name: 'Kells & Connor Crossroads',
    area: 'Kells & Connor',
    lat: 54.8038,
    lng: -6.2248,
    xp: 160,
    fact: 'Twin villages south of Ballymena famous for the historic Kells Abbey site.'
  },
  {
    id: 'glenarm-castle',
    name: 'Glenarm Castle & Village',
    area: 'Glens & Coast',
    lat: 54.9665,
    lng: -5.9552,
    xp: 240,
    fact: 'One of the oldest continuously inhabited estates in Ireland, nestled on the Antrim Coast.'
  },
  {
    id: 'carnlough-harbour',
    name: 'Carnlough Harbour',
    area: 'Glens & Coast',
    lat: 54.9918,
    lng: -5.9875,
    xp: 240,
    fact: 'Picturesque limestone harbour village along the Causeway Coastal Route.'
  },
  {
    id: 'ballymoney-clock',
    name: 'Ballymoney Town Hall & Clock',
    area: 'Ballymoney',
    lat: 55.0705,
    lng: -6.5078,
    xp: 200,
    fact: 'Historic market town in North Antrim, home to motorbike racing legend Joey Dunlop.'
  },
  {
    id: 'cloughmills-village',
    name: 'Cloughmills Village',
    area: 'North Antrim',
    lat: 54.9718,
    lng: -6.3325,
    xp: 160,
    fact: 'Gateway village connecting Mid-Antrim north toward Ballymoney and the Causeway Coast.'
  }
];

export const ACHIEVEMENTS = [
  // Road Milestones
  { id: 'first-road', title: 'First Street Cleared', desc: 'Complete your first road (90%+ travelled).', target: 1, metric: 'roads', xp: 80 },
  { id: 'five-roads', title: 'Local Walker', desc: 'Complete 5 streets across the map.', target: 5, metric: 'roads', xp: 150 },
  { id: 'fifteen-roads', title: 'Town Explorer', desc: 'Complete 15 roads.', target: 15, metric: 'roads', xp: 300 },
  { id: 'fifty-roads', title: 'Street Sweep', desc: 'Complete 50 roads across County Antrim.', target: 50, metric: 'roads', xp: 600 },
  { id: 'hundred-roads', title: 'Century Club', desc: 'Complete 100 roads!', target: 100, metric: 'roads', xp: 1200 },
  { id: 'roads-250', title: 'Quarter-Thousand', desc: 'Complete 250 roads!', target: 250, metric: 'roads', xp: 2000 },
  { id: 'roads-500', title: 'Road Warrior 500', desc: 'Complete 500 roads across the map!', target: 500, metric: 'roads', xp: 3500 },
  { id: 'roads-1000', title: 'Antrim Thousand', desc: 'Complete 1,000 real County Antrim roads!', target: 1000, metric: 'roads', xp: 6000 },
  { id: 'halfway', title: 'Halfway There', desc: 'Complete 50% of all loaded streets.', target: 50, metric: 'pct', xp: 2500 },
  { id: 'all-roads', title: 'Legend of Antrim', desc: 'Travel every single loaded road in the app!', target: 100, metric: 'pct', xp: 10000 },

  // Priority Town Mastery (Ballymena, Ahoghill, Broughshane)
  { id: 'ballymena-25', title: 'Ballymena Regular', desc: 'Complete 25 streets in Ballymena.', target: 25, metric: 'area:Ballymena', xp: 350 },
  { id: 'ballymena-100', title: 'Ballymena Estate Boss', desc: 'Complete 100 streets & estates in Ballymena.', target: 100, metric: 'area:Ballymena', xp: 1200 },
  { id: 'ahoghill-15', title: 'Ahoghill Explorer', desc: 'Complete 15 streets in Ahoghill & Gracehill.', target: 15, metric: 'area:Ahoghill', xp: 300 },
  { id: 'broughshane-15', title: 'Broughshane Gardener', desc: 'Complete 15 streets in Broughshane.', target: 15, metric: 'area:Broughshane', xp: 300 },
  { id: 'all-three-areas', title: 'Tri-Town Tour', desc: 'Complete at least one road in Ballymena, Ahoghill & Broughshane.', target: 3, metric: 'priorityAreas', xp: 400 },
  { id: 'areas-5', title: 'Mid-Antrim Wanderer', desc: 'Complete roads in 5 different areas.', target: 5, metric: 'areas', xp: 550 },
  { id: 'areas-7', title: 'County Antrim Grand Tour', desc: 'Complete roads in 7 different County Antrim areas.', target: 7, metric: 'areas', xp: 900 },

  // Road Type Challenges
  { id: 'estates-25', title: 'Estate Sweeper', desc: 'Complete 25 residential housing estate streets.', target: 25, metric: 'residential', xp: 400 },
  { id: 'backroads-15', title: 'Backroad Rebel', desc: 'Complete 15 unclassified lanes & service roads.', target: 15, metric: 'backroads', xp: 350 },
  { id: 'mainroads-10', title: 'Main Road Monarch', desc: 'Complete 10 primary, secondary or trunk roads.', target: 10, metric: 'mainRoads', xp: 350 },
  { id: 'walkways-3', title: 'Pedestrian Pioneer', desc: 'Complete 3 walkways or living streets.', target: 3, metric: 'pedestrian', xp: 200 },

  // Distance Milestones
  { id: 'dist-5', title: 'First 5 km', desc: 'Log 5 km on foot or by car.', target: 5, metric: 'distanceKm', xp: 120 },
  { id: 'dist-25', title: '25 km Strider', desc: 'Log 25 km exploring local roads.', target: 25, metric: 'distanceKm', xp: 350 },
  { id: 'dist-100', title: '100 km Explorer', desc: 'Log 100 km exploring.', target: 100, metric: 'distanceKm', xp: 800 },
  { id: 'dist-250', title: '250 km Roadtrip', desc: 'Log 250 km across County Antrim!', target: 250, metric: 'distanceKm', xp: 1600 },

  // Landmarks
  { id: 'lm-3', title: 'Local Historian', desc: 'Reveal 3 landmarks through the fog.', target: 3, metric: 'landmarks', xp: 200 },
  { id: 'lm-10', title: 'Heritage Hunter', desc: 'Reveal 10 landmarks across Antrim.', target: 10, metric: 'landmarks', xp: 600 },
  { id: 'lm-all', title: 'Every Landmark Found', desc: 'Discover all landmarks across Ballymena & Antrim.', target: 22, metric: 'landmarks', xp: 1500 },

  // Fun Challenges, Weather, Time & Features
  { id: 'daily-1', title: 'Daily Challenger', desc: 'Complete a Daily Street Challenge.', target: 1, metric: 'dailyDone', xp: 200 },
  { id: 'streak-3', title: '3-Day Streak', desc: 'Complete roads on 3 consecutive days.', target: 3, metric: 'streak', xp: 300 },
  { id: 'rain-walker', title: 'True Ulster Weather', desc: 'Complete a road while rain is falling on screen.', target: 1, metric: 'rainRoad', xp: 180 },
  { id: 'storm-chaser', title: 'Storm Chaser', desc: 'Complete a road in heavy rain or thunderstorm weather.', target: 1, metric: 'stormRoad', xp: 280 },
  { id: 'night-owl', title: 'Night Owl', desc: 'Complete a road after 8 PM or before 6 AM.', target: 1, metric: 'nightRoad', xp: 220 },
  { id: 'early-bird', title: 'Early Bird', desc: 'Complete a road between 5 AM and 9 AM.', target: 1, metric: 'earlyRoad', xp: 220 },
  { id: 'used-3d', title: '3D Navigator', desc: 'Zoom in to explore the streets in 3D view.', target: 1, metric: 'used3d', xp: 75 },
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
    id: 'ballee-ballykeel',
    name: 'Ballee & Ballykeel Estate Sweep',
    desc: 'Explore residential estates in south Ballymena',
    area: 'Ballymena',
    keywords: ['Ballee Road West', 'Ballykeel Road', 'Wakehurst Road', 'Queen Street']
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
    id: 'galgorm-gracehill',
    name: 'Galgorm & Gracehill Heritage Run',
    desc: 'Galgorm Road into historic UNESCO Gracehill village',
    area: 'Ballymena',
    keywords: ['Galgorm Road', 'High Street', 'Thomas Street']
  },
  {
    id: 'broughshane-corridor',
    name: 'Ballymena → Broughshane Run',
    desc: 'Broughshane Street along Broughshane Road into the village',
    area: 'Ballymena',
    keywords: ['Broughshane Street', 'Broughshane Road']
  },
  {
    id: 'cullybackey-run',
    name: 'Cullybackey & River Maine Run',
    desc: 'Quick village tour through Cullybackey',
    area: 'Cullybackey',
    keywords: ['Main Street', 'Kilmakevit Road', 'Tobbermore Road', 'Ballymena Road']
  },
  {
    id: 'kells-connor-loop',
    name: 'Kells & Connor Country Loop',
    desc: 'Rural run through Kells and Connor south of Ballymena',
    area: 'Kells & Connor',
    keywords: ['Main Street', 'Kells Road', 'Connor Road', 'Glenburn Road']
  }
];

export const RANKS = [
  { name: 'Pavement Rookie', minXp: 0 },
  { name: 'Braid Stroller', minXp: 250 },
  { name: 'Estate Scout', minXp: 650 },
  { name: 'Village Pathfinder', minXp: 1300 },
  { name: 'Tri-Town Regular', minXp: 2400 },
  { name: 'Mid-Antrim Explorer', minXp: 4000 },
  { name: 'Glens Voyager', minXp: 6500 },
  { name: 'Antrim Trailblazer', minXp: 10000 },
  { name: 'Ballymena Legend', minXp: 16000 },
  { name: 'County Antrim Sovereign', minXp: 25000 }
];

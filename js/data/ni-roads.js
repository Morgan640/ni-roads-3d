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
  },
  // ── Real Local Shops & Shopping Hubs (tap beacons for sparing Supply Drops!) ──
  {
    id: 'shop-fairhill-centre',
    name: 'Fairhill Shopping Centre',
    area: 'Ballymena',
    kind: 'shop',
    lat: 54.86939,
    lng: -6.27380,
    xp: 90,
    fact: 'Ballymena’s major indoor shopping hub off Thomas Street, William Street & Broughshane Street.'
  },
  {
    id: 'shop-tower-centre',
    name: 'Tower Centre',
    area: 'Ballymena',
    kind: 'shop',
    lat: 54.86529,
    lng: -6.28022,
    xp: 90,
    fact: 'Long-running indoor shopping centre right along Wellington Street in town centre.'
  },
  {
    id: 'shop-midtown-makers',
    name: 'Midtown Makers',
    area: 'Ballymena',
    kind: 'shop',
    lat: 54.86320,
    lng: -6.27600,
    xp: 85,
    fact: '51–53 Church Street — home to 50+ local Northern Ireland makers, crafts & visitor info.'
  },
  {
    id: 'shop-variety-market',
    name: 'Ballymena Variety Market',
    area: 'Ballymena',
    kind: 'shop',
    lat: 54.86750,
    lng: -6.28000,
    xp: 85,
    fact: 'Ballymena’s lively Saturday market off Ballymoney Road with fresh produce & baking.'
  },
  {
    id: 'shop-robin-adair',
    name: 'Robin Adair Jewellers',
    area: 'Ballymena',
    kind: 'shop',
    lat: 54.86280,
    lng: -6.27560,
    xp: 80,
    fact: 'Independent Church Street jeweller and watchmaker serving Ballymena.'
  },
  {
    id: 'shop-moore-electrics',
    name: 'Moore Electrics',
    area: 'Ballymena',
    kind: 'shop',
    lat: 54.86560,
    lng: -6.27840,
    xp: 80,
    fact: 'Family-style local electrical & appliance shop right on Ballymoney Street.'
  },
  {
    id: 'shop-country-furnishings',
    name: 'Country Furnishings',
    area: 'Ballymena',
    kind: 'shop',
    lat: 54.86480,
    lng: -6.27180,
    xp: 80,
    fact: 'Homeware and furniture store along Broughshane Street.'
  },
  {
    id: 'shop-brendans-harryville',
    name: "Brendan's Store Harryville",
    area: 'Ballymena',
    kind: 'shop',
    lat: 54.85860,
    lng: -6.27460,
    xp: 80,
    fact: 'Well-known local furniture & home store in the heart of Harryville.'
  },
  {
    id: 'shop-lidl-ballymena',
    name: 'Lidl Castle Demesne',
    area: 'Ballymena',
    kind: 'shop',
    lat: 54.86690,
    lng: -6.28620,
    xp: 80,
    fact: 'Supermarket along Castle Demesne Link near People’s Park.'
  },
  {
    id: 'shop-dunclug-centre',
    name: 'Dunclug Shopping Centre',
    area: 'Ballymena',
    kind: 'shop',
    lat: 54.87940,
    lng: -6.27150,
    xp: 85,
    fact: 'Neighbourhood shops serving Dunclug & northern Ballymena along Doury Road.'
  },
  {
    id: 'shop-eurospar-doury',
    name: 'EUROSPAR Doury Road',
    area: 'Ballymena',
    kind: 'shop',
    lat: 54.87460,
    lng: -6.27120,
    xp: 80,
    fact: 'Popular local supermarket & coffee stop on Doury Road.'
  },
  {
    id: 'shop-spar-rosses',
    name: 'SPAR The Rosses',
    area: 'Ballymena',
    kind: 'shop',
    lat: 54.85480,
    lng: -6.29250,
    xp: 80,
    fact: 'Retail park local store on Tullygarley Road serving western Ballymena.'
  },
  {
    id: 'shop-spar-galgorm',
    name: 'SPAR Galgorm',
    area: 'Ballymena',
    kind: 'shop',
    lat: 54.86120,
    lng: -6.31680,
    xp: 85,
    fact: 'Handy village convenience store on Fenaghy Road in Galgorm.'
  },
  {
    id: 'shop-spar-ahoghill',
    name: 'SPAR Ahoghill',
    area: 'Ahoghill',
    kind: 'shop',
    lat: 54.86550,
    lng: -6.34850,
    xp: 90,
    fact: '301 Galgorm Road — Ahoghill’s busy local shop, barista bar & post office stop.'
  },
  {
    id: 'shop-spar-broughshane',
    name: 'SPAR Broughshane',
    area: 'Broughshane',
    kind: 'shop',
    lat: 54.88190,
    lng: -6.21450,
    xp: 90,
    fact: 'Village grocery store right in the centre of Broughshane.'
  },
  {
    id: 'shop-merchant-broughshane',
    name: 'Merchant Fish & Chips',
    area: 'Broughshane',
    kind: 'shop',
    lat: 54.88250,
    lng: -6.21300,
    xp: 90,
    fact: '82 Main Street — favourite local chippy on Broughshane’s award-winning Main Street.'
  },
  {
    id: 'shop-nigel-allison-gallery',
    name: 'Nigel Allison Art Gallery',
    area: 'Broughshane',
    kind: 'shop',
    lat: 54.88060,
    lng: -6.21720,
    xp: 95,
    fact: '5 Main Street — independent gallery showcasing County Antrim landscapes.'
  },
  {
    id: 'shop-maine-bakeries',
    name: 'Maine Bakeries',
    area: 'Cullybackey',
    kind: 'shop',
    lat: 54.89290,
    lng: -6.34260,
    xp: 90,
    fact: '77 Main Street — beloved traditional bakery serving Cullybackey.'
  },
  {
    id: 'shop-hub-cullybackey',
    name: 'The Hub Gift Shop',
    area: 'Cullybackey',
    kind: 'shop',
    lat: 54.89190,
    lng: -6.34140,
    xp: 90,
    fact: 'Community craft & gift shop supporting Bann Maine West on Main Street.'
  },
  {
    id: 'shop-moby-chip',
    name: 'The Moby Chip',
    area: 'Cullybackey',
    kind: 'shop',
    lat: 54.89310,
    lng: -6.34320,
    xp: 85,
    fact: '80 Main Street — popular fish & chip shop in Cullybackey village.'
  },
  {
    id: 'shop-supervalu-portglenone',
    name: 'SuperValu Portglenone',
    area: 'Ahoghill',
    kind: 'shop',
    lat: 54.87120,
    lng: -6.46950,
    xp: 110,
    fact: 'Main Street supermarket along the scenic River Bann crossing.'
  }
];

export const ACHIEVEMENTS = [
  // Road Milestones (18)
  { id: 'first-road', title: 'First Street Cleared', desc: 'Complete your first road (90%+ travelled).', target: 1, metric: 'roads', xp: 80 },
  { id: 'three-roads', title: 'Warming Up', desc: 'Complete 3 streets on foot.', target: 3, metric: 'roads', xp: 110 },
  { id: 'five-roads', title: 'Local Walker', desc: 'Complete 5 streets across the map.', target: 5, metric: 'roads', xp: 150 },
  { id: 'ten-roads', title: 'Double Digits', desc: 'Complete 10 streets.', target: 10, metric: 'roads', xp: 220 },
  { id: 'fifteen-roads', title: 'Town Explorer', desc: 'Complete 15 roads.', target: 15, metric: 'roads', xp: 300 },
  { id: 'roads-25', title: 'Quarter Century', desc: 'Complete 25 roads.', target: 25, metric: 'roads', xp: 400 },
  { id: 'roads-35', title: 'Street Collector', desc: 'Complete 35 roads.', target: 35, metric: 'roads', xp: 500 },
  { id: 'fifty-roads', title: 'Street Sweep', desc: 'Complete 50 roads across County Antrim.', target: 50, metric: 'roads', xp: 600 },
  { id: 'roads-75', title: 'Neighbourhood Regular', desc: 'Complete 75 roads.', target: 75, metric: 'roads', xp: 850 },
  { id: 'hundred-roads', title: 'Century Club', desc: 'Complete 100 roads!', target: 100, metric: 'roads', xp: 1200 },
  { id: 'roads-150', title: 'Ballymena Pace Maker', desc: 'Complete 150 roads.', target: 150, metric: 'roads', xp: 1500 },
  { id: 'roads-200', title: 'Double Century', desc: 'Complete 200 roads.', target: 200, metric: 'roads', xp: 1800 },
  { id: 'roads-250', title: 'Quarter-Thousand', desc: 'Complete 250 roads!', target: 250, metric: 'roads', xp: 2000 },
  { id: 'roads-350', title: 'Fog Crusher', desc: 'Complete 350 roads.', target: 350, metric: 'roads', xp: 2600 },
  { id: 'roads-500', title: 'Road Warrior 500', desc: 'Complete 500 roads across the map!', target: 500, metric: 'roads', xp: 3500 },
  { id: 'roads-750', title: 'Antrim Master Mapper', desc: 'Complete 750 roads.', target: 750, metric: 'roads', xp: 4800 },
  { id: 'roads-1000', title: 'Antrim Thousand', desc: 'Complete 1,000 real County Antrim roads!', target: 1000, metric: 'roads', xp: 6000 },
  { id: 'roads-1250', title: 'Almost Every Lane', desc: 'Complete 1,250 real streets.', target: 1250, metric: 'roads', xp: 8000 },

  // Map Percentage Milestones (11)
  { id: 'pct-1', title: 'First Spark', desc: 'Clear 1% of all loaded streets.', target: 1, metric: 'pct', xp: 100 },
  { id: 'pct-2', title: 'Breaking the Fog', desc: 'Clear 2% of all loaded streets.', target: 2, metric: 'pct', xp: 160 },
  { id: 'pct-5', title: 'Five Percent Club', desc: 'Clear 5% of all loaded streets.', target: 5, metric: 'pct', xp: 320 },
  { id: 'pct-10', title: 'Decade of Roads', desc: 'Clear 10% of all loaded streets.', target: 10, metric: 'pct', xp: 650 },
  { id: 'pct-20', title: 'One Fifth Cleared', desc: 'Clear 20% of all loaded streets.', target: 20, metric: 'pct', xp: 1100 },
  { id: 'pct-30', title: 'Cartographer Rising', desc: 'Clear 30% of all loaded streets.', target: 30, metric: 'pct', xp: 1600 },
  { id: 'pct-40', title: 'Deep Explorer', desc: 'Clear 40% of all loaded streets.', target: 40, metric: 'pct', xp: 2000 },
  { id: 'halfway', title: 'Halfway There', desc: 'Complete 50% of all loaded streets.', target: 50, metric: 'pct', xp: 2500 },
  { id: 'pct-65', title: 'Fog Banisher', desc: 'Clear 65% of all loaded streets.', target: 65, metric: 'pct', xp: 4000 },
  { id: 'pct-80', title: 'Final Stretch', desc: 'Clear 80% of all loaded streets.', target: 80, metric: 'pct', xp: 6500 },
  { id: 'all-roads', title: 'Legend of Antrim', desc: 'Travel every single loaded road in the app!', target: 100, metric: 'pct', xp: 10000 },

  // Town & Area Mastery (28)
  { id: 'ballymena-1', title: 'Hello Ballymena', desc: 'Complete your first street in Ballymena.', target: 1, metric: 'area:Ballymena', xp: 80 },
  { id: 'ballymena-10', title: 'Town Centre Stroll', desc: 'Complete 10 streets in Ballymena.', target: 10, metric: 'area:Ballymena', xp: 200 },
  { id: 'ballymena-25', title: 'Ballymena Regular', desc: 'Complete 25 streets in Ballymena.', target: 25, metric: 'area:Ballymena', xp: 350 },
  { id: 'ballymena-50', title: 'Braid Valley Local', desc: 'Complete 50 streets in Ballymena.', target: 50, metric: 'area:Ballymena', xp: 650 },
  { id: 'ballymena-100', title: 'Ballymena Estate Boss', desc: 'Complete 100 streets & estates in Ballymena.', target: 100, metric: 'area:Ballymena', xp: 1200 },
  { id: 'ballymena-200', title: 'Seven Towers Legend', desc: 'Complete 200 streets in Ballymena.', target: 200, metric: 'area:Ballymena', xp: 2200 },
  { id: 'ballymena-300', title: 'Mayor of Ballymena', desc: 'Complete 300 streets in Ballymena.', target: 300, metric: 'area:Ballymena', xp: 3200 },
  { id: 'ahoghill-1', title: 'Hello Ahoghill', desc: 'Complete your first street in Ahoghill.', target: 1, metric: 'area:Ahoghill', xp: 80 },
  { id: 'ahoghill-5', title: 'Gracehill Visitor', desc: 'Complete 5 streets in Ahoghill & Gracehill.', target: 5, metric: 'area:Ahoghill', xp: 160 },
  { id: 'ahoghill-15', title: 'Ahoghill Explorer', desc: 'Complete 15 streets in Ahoghill & Gracehill.', target: 15, metric: 'area:Ahoghill', xp: 300 },
  { id: 'ahoghill-30', title: 'Ahoghill Insider', desc: 'Complete 30 streets in Ahoghill & Gracehill.', target: 30, metric: 'area:Ahoghill', xp: 550 },
  { id: 'ahoghill-50', title: 'Ahoghill Champion', desc: 'Complete 50 streets in Ahoghill & Gracehill.', target: 50, metric: 'area:Ahoghill', xp: 850 },
  { id: 'broughshane-1', title: 'Hello Broughshane', desc: 'Complete your first street in Broughshane.', target: 1, metric: 'area:Broughshane', xp: 80 },
  { id: 'broughshane-5', title: 'Garden Village Walk', desc: 'Complete 5 streets in Broughshane.', target: 5, metric: 'area:Broughshane', xp: 160 },
  { id: 'broughshane-15', title: 'Broughshane Gardener', desc: 'Complete 15 streets in Broughshane.', target: 15, metric: 'area:Broughshane', xp: 300 },
  { id: 'broughshane-30', title: 'Raceview Regular', desc: 'Complete 30 streets in Broughshane.', target: 30, metric: 'area:Broughshane', xp: 550 },
  { id: 'broughshane-50', title: 'Slemish Shadow', desc: 'Complete 50 streets in Broughshane.', target: 50, metric: 'area:Broughshane', xp: 850 },
  { id: 'cullybackey-1', title: 'Maine Crossing', desc: 'Complete a street in Cullybackey.', target: 1, metric: 'area:Cullybackey', xp: 100 },
  { id: 'cullybackey-10', title: 'Cullybackey Trekker', desc: 'Complete 10 streets in Cullybackey.', target: 10, metric: 'area:Cullybackey', xp: 300 },
  { id: 'kells-1', title: 'Kells & Connor Hello', desc: 'Complete a street in Kells & Connor.', target: 1, metric: 'area:Kells & Connor', xp: 100 },
  { id: 'kells-10', title: 'Kells Country Walker', desc: 'Complete 10 streets in Kells & Connor.', target: 10, metric: 'area:Kells & Connor', xp: 300 },
  { id: 'glens-1', title: 'To the Glens', desc: 'Complete a road in Glens & Coast.', target: 1, metric: 'area:Glens & Coast', xp: 140 },
  { id: 'glens-5', title: 'Glen Explorer', desc: 'Complete 5 roads in Glens & Coast.', target: 5, metric: 'area:Glens & Coast', xp: 320 },
  { id: 'ballymoney-1', title: 'Northbound', desc: 'Complete a road in Ballymoney.', target: 1, metric: 'area:Ballymoney', xp: 150 },
  { id: 'northantrim-1', title: 'North Antrim Step', desc: 'Complete a road in North Antrim.', target: 1, metric: 'area:North Antrim', xp: 150 },
  { id: 'all-three-areas', title: 'Tri-Town Tour', desc: 'Complete at least one road in Ballymena, Ahoghill & Broughshane.', target: 3, metric: 'priorityAreas', xp: 400 },
  { id: 'areas-5', title: 'Mid-Antrim Wanderer', desc: 'Complete roads in 5 different areas.', target: 5, metric: 'areas', xp: 550 },
  { id: 'areas-7', title: 'County Antrim Grand Tour', desc: 'Complete roads in 7 different County Antrim areas.', target: 7, metric: 'areas', xp: 900 },

  // Road Type Challenges (14)
  { id: 'estates-5', title: 'Cul-de-Sac Curious', desc: 'Complete 5 residential streets.', target: 5, metric: 'residential', xp: 140 },
  { id: 'estates-25', title: 'Estate Sweeper', desc: 'Complete 25 residential housing estate streets.', target: 25, metric: 'residential', xp: 400 },
  { id: 'estates-50', title: 'Estate Completionist', desc: 'Complete 50 residential streets.', target: 50, metric: 'residential', xp: 750 },
  { id: 'estates-100', title: 'Pavement King', desc: 'Complete 100 residential streets.', target: 100, metric: 'residential', xp: 1400 },
  { id: 'estates-200', title: 'Every Avenue', desc: 'Complete 200 residential streets.', target: 200, metric: 'residential', xp: 2400 },
  { id: 'backroads-3', title: 'Lane Finder', desc: 'Complete 3 unclassified lanes or service roads.', target: 3, metric: 'backroads', xp: 130 },
  { id: 'backroads-15', title: 'Backroad Rebel', desc: 'Complete 15 unclassified lanes & service roads.', target: 15, metric: 'backroads', xp: 350 },
  { id: 'backroads-40', title: 'Hidden Lane Scout', desc: 'Complete 40 lanes or service roads.', target: 40, metric: 'backroads', xp: 700 },
  { id: 'mainroads-3', title: 'High Road Starter', desc: 'Complete 3 primary, secondary or trunk roads.', target: 3, metric: 'mainRoads', xp: 150 },
  { id: 'mainroads-10', title: 'Main Road Monarch', desc: 'Complete 10 primary, secondary or trunk roads.', target: 10, metric: 'mainRoads', xp: 350 },
  { id: 'mainroads-25', title: 'Arterial Boss', desc: 'Complete 25 primary, secondary or trunk roads.', target: 25, metric: 'mainRoads', xp: 750 },
  { id: 'walkways-1', title: 'Footpath First', desc: 'Complete 1 walkway or living street.', target: 1, metric: 'pedestrian', xp: 100 },
  { id: 'walkways-3', title: 'Pedestrian Pioneer', desc: 'Complete 3 walkways or living streets.', target: 3, metric: 'pedestrian', xp: 200 },
  { id: 'walkways-10', title: 'Greenway Guide', desc: 'Complete 10 walkways or living streets.', target: 10, metric: 'pedestrian', xp: 500 },

  // Distance Milestones (12)
  { id: 'dist-1', title: 'First Kilometre', desc: 'Walk 1 km exploring local streets.', target: 1, metric: 'distanceKm', xp: 75 },
  { id: 'dist-2', title: 'Two km Cruise', desc: 'Log 2 km on foot.', target: 2, metric: 'distanceKm', xp: 95 },
  { id: 'dist-5', title: 'First 5 km', desc: 'Log 5 km on foot.', target: 5, metric: 'distanceKm', xp: 150 },
  { id: 'dist-10', title: '10 km Pacer', desc: 'Log 10 km exploring.', target: 10, metric: 'distanceKm', xp: 240 },
  { id: 'dist-15', title: '15 km Rambler', desc: 'Log 15 km across local roads.', target: 15, metric: 'distanceKm', xp: 300 },
  { id: 'dist-21', title: 'Half Marathon', desc: 'Log 21 km total — a half marathon!', target: 21, metric: 'distanceKm', xp: 450 },
  { id: 'dist-25', title: '25 km Strider', desc: 'Log 25 km exploring local roads.', target: 25, metric: 'distanceKm', xp: 500 },
  { id: 'dist-42', title: 'Full Marathon', desc: 'Log 42 km total — marathon legend!', target: 42, metric: 'distanceKm', xp: 750 },
  { id: 'dist-65', title: 'To Giant’s Causeway', desc: 'Log 65 km — Ballymena to the Causeway!', target: 65, metric: 'distanceKm', xp: 950 },
  { id: 'dist-100', title: '100 km Explorer', desc: 'Log 100 km exploring.', target: 100, metric: 'distanceKm', xp: 1200 },
  { id: 'dist-250', title: '250 km Roadtrip', desc: 'Log 250 km across County Antrim!', target: 250, metric: 'distanceKm', xp: 2000 },
  { id: 'dist-500', title: '500 km Odyssey', desc: 'Log 500 km exploring Northern Ireland!', target: 500, metric: 'distanceKm', xp: 4000 },

  // Landmarks (6)
  { id: 'lm-1', title: 'First Discovery', desc: 'Reveal your first landmark through the fog.', target: 1, metric: 'landmarks', xp: 100 },
  { id: 'lm-3', title: 'Local Historian', desc: 'Reveal 3 landmarks through the fog.', target: 3, metric: 'landmarks', xp: 200 },
  { id: 'lm-6', title: 'Story Seeker', desc: 'Reveal 6 landmarks.', target: 6, metric: 'landmarks', xp: 380 },
  { id: 'lm-10', title: 'Heritage Hunter', desc: 'Reveal 10 landmarks across Antrim.', target: 10, metric: 'landmarks', xp: 600 },
  { id: 'lm-15', title: 'Antrim Archivist', desc: 'Reveal 15 landmarks.', target: 15, metric: 'landmarks', xp: 950 },
  { id: 'lm-all', title: 'Every Landmark Found', desc: 'Discover all 22 landmarks across Ballymena & Antrim.', target: 22, metric: 'landmarks', xp: 1500 },

  // Streaks, Daily Challenges, Wardrobe Gear, Weather & Features (11)
  { id: 'daily-1', title: 'Daily Challenger', desc: 'Complete a Daily Street Challenge.', target: 1, metric: 'dailyDone', xp: 200 },
  { id: 'daily-5', title: 'Challenge Regular', desc: 'Complete 5 Daily Street Challenges.', target: 5, metric: 'dailyDone', xp: 600 },
  { id: 'streak-2', title: 'Back-to-Back', desc: 'Walk roads on 2 consecutive days.', target: 2, metric: 'streak', xp: 160 },
  { id: 'streak-3', title: '3-Day Streak', desc: 'Complete roads on 3 consecutive days.', target: 3, metric: 'streak', xp: 300 },
  { id: 'streak-7', title: 'Week Warrior', desc: 'Complete roads on 7 consecutive days.', target: 7, metric: 'streak', xp: 650 },
  { id: 'streak-14', title: 'Fortnight Fire', desc: 'Reach a 14-day walking streak!', target: 14, metric: 'streak', xp: 1300 },
  { id: 'gear-5', title: 'Fresh Outfit', desc: 'Unlock 5 character wardrobe items.', target: 5, metric: 'gearUnlocked', xp: 180 },
  { id: 'gear-12', title: 'Trail Fashionista', desc: 'Unlock 12 character wardrobe items.', target: 12, metric: 'gearUnlocked', xp: 500 },
  { id: 'rain-walker', title: 'True Ulster Weather', desc: 'Complete a road while rain is falling.', target: 1, metric: 'rainRoad', xp: 180 },
  { id: 'storm-chaser', title: 'Storm Chaser', desc: 'Complete a road in heavy rain or thunderstorm weather.', target: 1, metric: 'stormRoad', xp: 280 },
  { id: 'night-owl', title: 'Night Owl', desc: 'Complete a road after 8 PM or before 6 AM.', target: 1, metric: 'nightRoad', xp: 220 }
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

export const MAX_LEVEL = 30;

/**
 * Cumulative XP required to reach a given level (1..30).
 * Smooth, motivating early curve (Lv 2 at 150 XP) scaling up to Level 30 (~52,200 XP).
 */
export function xpForLevel(level) {
  const lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(level) || 1)));
  if (lv <= 1) return 0;
  let total = 0;
  for (let i = 1; i < lv; i++) {
    total += 150 + (i - 1) * 120;
  }
  return total;
}

export function getLevelInfo(xp) {
  const safeXp = Math.max(0, Math.floor(Number(xp) || 0));
  let level = 1;
  for (let lv = 2; lv <= MAX_LEVEL; lv++) {
    if (safeXp >= xpForLevel(lv)) level = lv;
    else break;
  }
  const isMax = level >= MAX_LEVEL;
  const currentLevelXp = xpForLevel(level);
  const nextLevelXp = isMax ? currentLevelXp : xpForLevel(level + 1);
  const xpIntoLevel = Math.max(0, safeXp - currentLevelXp);
  const xpSpan = isMax ? 1 : Math.max(1, nextLevelXp - currentLevelXp);
  const xpNeededForNext = isMax ? 0 : Math.max(0, nextLevelXp - safeXp);
  const pct = isMax ? 100 : Math.max(0, Math.min(100, (xpIntoLevel / xpSpan) * 100));

  let rank = RANKS[0];
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (safeXp >= RANKS[i].minXp) {
      rank = RANKS[i];
      break;
    }
  }

  return {
    level,
    maxLevel: MAX_LEVEL,
    isMax,
    currentLevelXp,
    nextLevelXp,
    xpIntoLevel,
    xpSpan,
    xpNeededForNext,
    pct,
    rank
  };
}


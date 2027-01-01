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
  // Exact OpenStreetMap coordinates — minimum 266m spacing between every pair of beacons!
  {
    id: 'ballymena-town-hall',
    name: 'The Braid & Town Hall',
    area: 'Ballymena',
    lat: 54.86400,
    lng: -6.27649,
    xp: 120,
    fact: 'Ballymena’s civic heart, museum and arts centre on Bridge Street.'
  },
  {
    id: 'shop-fairhill-centre',
    name: 'Fairhill Shopping Centre',
    area: 'Ballymena',
    kind: 'shop',
    lat: 54.86922,
    lng: -6.27389,
    xp: 90,
    fact: 'Ballymena’s major indoor shopping hub off Thomas Street & Fairhill Lane.'
  },
  {
    id: 'peoples-park',
    name: "People's Park",
    area: 'Ballymena',
    lat: 54.87210,
    lng: -6.28111,
    xp: 100,
    fact: 'A historic Victorian park with duck pond and tree-lined walking paths.'
  },
  {
    id: 'ballymena-showgrounds',
    name: 'Ballymena Showgrounds',
    area: 'Ballymena',
    lat: 54.87009,
    lng: -6.26505,
    xp: 110,
    fact: 'Home of Ballymena United FC and the annual Antrim Agricultural Show.'
  },
  {
    id: 'ecos-centre',
    name: 'ECOS Centre',
    area: 'Ballymena',
    lat: 54.86731,
    lng: -6.25766,
    xp: 120,
    fact: 'Surrounded by wetland nature trails on the eastern edge of Ballymena.'
  },
  {
    id: 'shop-sainsburys-ballymena',
    name: "Sainsbury's Ballymena",
    area: 'Ballymena',
    kind: 'shop',
    lat: 54.86039,
    lng: -6.26946,
    xp: 85,
    fact: 'Major local supermarket on the Larne Road Link beside the Showgrounds area.'
  },
  {
    id: 'shop-tesco-ballymena',
    name: 'Tesco Superstore',
    area: 'Ballymena',
    kind: 'shop',
    lat: 54.85637,
    lng: -6.26120,
    xp: 85,
    fact: 'Large local supermarket on Crebilly Road serving Ballykeel & Harryville.'
  },
  {
    id: 'shop-lidl-ballymena',
    name: 'Lidl Ballymena',
    area: 'Ballymena',
    kind: 'shop',
    lat: 54.86229,
    lng: -6.27198,
    xp: 80,
    fact: 'Supermarket right off Larne Road in central Ballymena.'
  },
  {
    id: 'ballymena-station',
    name: 'Ballymena Train Station',
    area: 'Ballymena',
    lat: 54.86407,
    lng: -6.28464,
    xp: 100,
    fact: 'Key Northern Ireland Railways hub along Galgorm Road linking Belfast & Derry.'
  },
  {
    id: 'ballymena-academy',
    name: 'Ballymena Academy Grounds',
    area: 'Ballymena',
    lat: 54.86492,
    lng: -6.29336,
    xp: 95,
    fact: 'Historic school campus along Galgorm Road west of the station.'
  },
  {
    id: 'ballee-fields',
    name: 'Ballee Playing Fields',
    area: 'Ballymena',
    lat: 54.84486,
    lng: -6.27614,
    xp: 100,
    fact: 'Community sports hub serving the Ballee estate in southern Ballymena.'
  },
  {
    id: 'ballykeel-hub',
    name: 'Ballykeel Green',
    area: 'Ballymena',
    lat: 54.85950,
    lng: -6.25746,
    xp: 100,
    fact: 'Heart of the Ballykeel estate on the south-eastern side of Ballymena.'
  },
  {
    id: 'galgorm-castle',
    name: 'Galgorm Castle',
    area: 'Ballymena',
    lat: 54.85183,
    lng: -6.31085,
    xp: 150,
    fact: 'A 17th-century Plantation castle set in wooded grounds along the River Maine.'
  },
  {
    id: 'gracehill-village',
    name: 'Gracehill Moravian Village',
    area: 'Ahoghill',
    lat: 54.85385,
    lng: -6.32718,
    xp: 180,
    fact: 'A UNESCO World Heritage Moravian settlement founded in 1759.'
  },
  {
    id: 'shop-spar-ahoghill',
    name: 'SPAR Ahoghill',
    area: 'Ahoghill',
    kind: 'shop',
    lat: 54.85210,
    lng: -6.35629,
    xp: 90,
    fact: 'Ahoghill’s busy local shop & coffee stop on Galgorm Road.'
  },
  {
    id: 'ahoghill-diamond',
    name: 'Ahoghill Village',
    area: 'Ahoghill',
    lat: 54.85133,
    lng: -6.36569,
    xp: 140,
    fact: 'The central crossroads of Ahoghill linking Ballymena, Randalstown and Cullybackey.'
  },
  {
    id: 'broughshane-diamond',
    name: 'Broughshane Village Green',
    area: 'Broughshane',
    lat: 54.89369,
    lng: -6.20378,
    xp: 140,
    fact: 'Known as the Garden Village of Ulster for its famous floral displays.'
  },
  {
    id: 'raceview-mill',
    name: 'Raceview Heritage Road',
    area: 'Broughshane',
    lat: 54.89114,
    lng: -6.21408,
    xp: 140,
    fact: 'Scenic approach beside historic Raceview Mill in Broughshane.'
  },
  {
    id: 'slemish-mountain',
    name: 'Slemish Mountain',
    area: 'Broughshane',
    lat: 54.88137,
    lng: -6.09741,
    xp: 220,
    fact: 'An iconic volcanic plug towering over the Braid Valley where St. Patrick tended sheep.'
  },
  {
    id: 'cullybackey-green',
    name: 'Cullybackey Village',
    area: 'Cullybackey',
    lat: 54.88813,
    lng: -6.34453,
    xp: 150,
    fact: 'Riverside village along the Maine with strong historical ties to US President Chester A. Arthur.'
  },
  {
    id: 'shop-eurospar-cullybackey',
    name: 'EUROSPAR Cullybackey',
    area: 'Cullybackey',
    kind: 'shop',
    lat: 54.88854,
    lng: -6.35554,
    xp: 90,
    fact: 'Main village supermarket & barista stop on Cullybackey Road.'
  },
  {
    id: 'kells-connor',
    name: 'Kells & Connor',
    area: 'Kells & Connor',
    lat: 54.80842,
    lng: -6.22044,
    xp: 160,
    fact: 'Twin villages south of Ballymena famous for the historic Kells Abbey site.'
  },
  {
    id: 'shop-supervalu-portglenone',
    name: 'Portglenone Village Shops',
    area: 'Ahoghill',
    kind: 'shop',
    lat: 54.87339,
    lng: -6.47515,
    xp: 110,
    fact: 'Village shopping hub along the scenic River Bann crossing.'
  },
  {
    id: 'glenarm-castle',
    name: 'Glenarm Castle',
    area: 'Glens & Coast',
    lat: 54.96618,
    lng: -5.95613,
    xp: 240,
    fact: 'One of the oldest continuously inhabited estates in Ireland, nestled on the Antrim Coast.'
  },
  {
    id: 'carnlough-harbour',
    name: 'Carnlough Harbour',
    area: 'Glens & Coast',
    lat: 54.99317,
    lng: -5.98767,
    xp: 240,
    fact: 'Picturesque limestone harbour village along the Causeway Coastal Route.'
  },
  {
    id: 'ballymoney-clock',
    name: 'Ballymoney Town Hall & Museum',
    area: 'Ballymoney',
    lat: 55.07163,
    lng: -6.51827,
    xp: 200,
    fact: 'Historic market town civic building in North Antrim, home to motorbike legend Joey Dunlop.'
  },
  {
    id: 'cloughmills-village',
    name: 'Cloughmills Village',
    area: 'North Antrim',
    lat: 54.99876,
    lng: -6.33099,
    xp: 160,
    fact: 'Gateway village connecting Mid-Antrim north toward Ballymoney and the Causeway Coast.'
  },

  // ── COUNTY ANTRIM (Belfast, Causeway Coast & East Antrim) ──────────────────
  {
    id: 'giants-causeway',
    name: "Giant's Causeway",
    area: 'County Antrim',
    lat: 55.24081,
    lng: -6.51156,
    xp: 350,
    fact: 'UNESCO World Heritage site of 40,000 interlocking basalt columns on the North Antrim coast.'
  },
  {
    id: 'carrick-a-rede',
    name: 'Carrick-a-Rede Rope Bridge',
    area: 'County Antrim',
    lat: 55.23953,
    lng: -6.33245,
    xp: 300,
    fact: 'Famous rope bridge suspended 30 metres above the Atlantic near Ballintoy.'
  },
  {
    id: 'dunluce-castle',
    name: 'Dunluce Castle',
    area: 'County Antrim',
    lat: 55.21107,
    lng: -6.57941,
    xp: 280,
    fact: 'Dramatic medieval clifftop castle ruins overlooking the North Coast.'
  },
  {
    id: 'bushmills-distillery',
    name: 'Old Bushmills Distillery',
    area: 'County Antrim',
    lat: 55.20201,
    lng: -6.51936,
    xp: 220,
    fact: 'Licensed in 1608, the oldest licensed whiskey distillery in the world.'
  },
  {
    id: 'portrush-harbour',
    name: 'Portrush Harbour',
    area: 'County Antrim',
    lat: 55.20726,
    lng: -6.65624,
    xp: 220,
    fact: 'Bustling coastal resort harbour famous for golden beaches and Royal Portrush Golf Club.'
  },
  {
    id: 'glenariff-forest',
    name: 'Glenariff Forest Park',
    area: 'County Antrim',
    lat: 55.01327,
    lng: -6.11035,
    xp: 260,
    fact: 'Known as the Queen of the Glens, famed for its cascading waterfall boardwalk trails.'
  },
  {
    id: 'carrickfergus-castle',
    name: 'Carrickfergus Castle',
    area: 'County Antrim',
    lat: 54.71357,
    lng: -5.80653,
    xp: 280,
    fact: 'Norman castle built in 1177 standing guard over Belfast Lough.'
  },
  {
    id: 'belfast-city-hall',
    name: 'Belfast City Hall',
    area: 'County Antrim',
    lat: 54.59648,
    lng: -5.93012,
    xp: 320,
    fact: 'Grand Edwardian civic landmark in Donegall Square at the heart of Belfast.'
  },
  {
    id: 'titanic-belfast',
    name: 'Titanic Belfast',
    area: 'County Antrim',
    lat: 54.60809,
    lng: -5.90989,
    xp: 340,
    fact: 'Iconic aluminium-clad museum on the slipways where RMS Titanic was built.'
  },
  {
    id: 'shop-st-georges-market',
    name: "St George's Market",
    area: 'County Antrim',
    kind: 'shop',
    lat: 54.59555,
    lng: -5.92282,
    xp: 180,
    fact: 'Victorian covered market in Belfast famed for local food, crafts and live music.'
  },
  {
    id: 'shop-victoria-square',
    name: 'Victoria Square Belfast',
    area: 'County Antrim',
    kind: 'shop',
    lat: 54.59826,
    lng: -5.92556,
    xp: 180,
    fact: 'Belfast’s flagship shopping dome with panoramic 360° city views.'
  },

  // ── COUNTY LONDONDERRY ─────────────────────────────────────────────────────
  {
    id: 'derry-guildhall-walls',
    name: 'Derry Guildhall & City Walls',
    area: 'County Londonderry',
    lat: 54.99742,
    lng: -7.31932,
    xp: 340,
    fact: 'The only completely intact 17th-century walled city in Ireland, beside the red-sandstone Guildhall.'
  },
  {
    id: 'derry-peace-bridge',
    name: 'Peace Bridge (River Foyle)',
    area: 'County Londonderry',
    lat: 54.99672,
    lng: -7.31458,
    xp: 260,
    fact: 'S-curved pedestrian bridge linking the Cityside and Waterside across the River Foyle.'
  },
  {
    id: 'shop-foyleside',
    name: 'Foyleside Shopping Centre',
    area: 'County Londonderry',
    kind: 'shop',
    lat: 54.99422,
    lng: -7.31892,
    xp: 170,
    fact: 'Major riverside shopping hub in the heart of Derry~Londonderry.'
  },
  {
    id: 'mussenden-temple',
    name: 'Mussenden Temple & Downhill',
    area: 'County Londonderry',
    lat: 55.16714,
    lng: -6.81267,
    xp: 320,
    fact: '18th-century rotunda perched dramatically on a 36-metre cliff above Downhill Strand.'
  },
  {
    id: 'coleraine-town-hall',
    name: 'Coleraine Town Hall (The Diamond)',
    area: 'County Londonderry',
    lat: 55.13224,
    lng: -6.66813,
    xp: 210,
    fact: 'Historic civic centrepiece on the Diamond beside the River Bann.'
  },
  {
    id: 'portstewart-strand',
    name: 'Portstewart Strand',
    area: 'County Londonderry',
    lat: 55.16650,
    lng: -6.74295,
    xp: 240,
    fact: 'Two-mile golden sand beach and coastal dunes managed by the National Trust.'
  },
  {
    id: 'roe-valley-park',
    name: 'Roe Valley Country Park',
    area: 'County Londonderry',
    lat: 55.02585,
    lng: -6.93550,
    xp: 220,
    fact: 'Wooded riverside gorge near Limavady with historic linen-weaving heritage.'
  },
  {
    id: 'magherafelt-diamond',
    name: 'Magherafelt Market Square',
    area: 'County Londonderry',
    lat: 54.75560,
    lng: -6.60790,
    xp: 180,
    fact: 'Historic South Derry market town square surrounded by independent shops.'
  },

  // ── COUNTY DOWN ────────────────────────────────────────────────────────────
  {
    id: 'scrabo-tower',
    name: 'Scrabo Tower',
    area: 'County Down',
    lat: 54.57904,
    lng: -5.71458,
    xp: 290,
    fact: '19th-century sandstone tower overlooking Newtownards and Strangford Lough.'
  },
  {
    id: 'mount-stewart',
    name: 'Mount Stewart House & Gardens',
    area: 'County Down',
    lat: 54.55292,
    lng: -5.60615,
    xp: 280,
    fact: 'World-renowned subtropical gardens on the eastern shore of Strangford Lough.'
  },
  {
    id: 'bangor-marina',
    name: 'Bangor Marina & Seafront',
    area: 'County Down',
    lat: 54.66489,
    lng: -5.66936,
    xp: 220,
    fact: 'Northern Ireland’s largest marina and vibrant North Down coastal promenade.'
  },
  {
    id: 'shop-bloomfield-bangor',
    name: 'Bloomfield Shopping Centre',
    area: 'County Down',
    kind: 'shop',
    lat: 54.64266,
    lng: -5.65792,
    xp: 150,
    fact: 'Popular North Down shopping centre on South Circular Road, Bangor.'
  },
  {
    id: 'newcastle-slieve-donard',
    name: 'Newcastle Promenade & Mourne Gate',
    area: 'County Down',
    lat: 54.21210,
    lng: -5.88912,
    xp: 330,
    fact: 'Where the Mountains of Mourne sweep down to the sea — trailhead for Slieve Donard.'
  },
  {
    id: 'down-cathedral',
    name: 'Down Cathedral (Downpatrick)',
    area: 'County Down',
    lat: 54.32702,
    lng: -5.71912,
    xp: 260,
    fact: 'Historic hilltop cathedral beside the traditional burial stone of St Patrick.'
  },
  {
    id: 'hillsborough-castle',
    name: 'Hillsborough Castle & Gardens',
    area: 'County Down',
    lat: 54.46142,
    lng: -6.08465,
    xp: 270,
    fact: 'Late-Georgian royal residence set within 100 acres of ornamental gardens.'
  },
  {
    id: 'shop-buttercrane-newry',
    name: 'Buttercrane Centre Newry',
    area: 'County Down',
    kind: 'shop',
    lat: 54.17266,
    lng: -6.33722,
    xp: 170,
    fact: 'Waterfront shopping centre along the historic Newry Canal.'
  },

  // ── COUNTY ARMAGH ──────────────────────────────────────────────────────────
  {
    id: 'armagh-cathedral',
    name: "St Patrick's Cathedral (Armagh)",
    area: 'County Armagh',
    lat: 54.35165,
    lng: -6.65620,
    xp: 300,
    fact: 'Twin-spired Gothic cathedral crowning Armagh, the ecclesiastical capital of Ireland.'
  },
  {
    id: 'armagh-planetarium',
    name: 'Armagh Observatory & Planetarium',
    area: 'County Armagh',
    lat: 54.35325,
    lng: -6.64972,
    xp: 270,
    fact: 'Astronomical observatory founded in 1790 set inside a leafy astropark.'
  },
  {
    id: 'navan-fort',
    name: 'Navan Fort (Emain Macha)',
    area: 'County Armagh',
    lat: 54.34532,
    lng: -6.71855,
    xp: 280,
    fact: 'Ancient ceremonial royal capital of Ulster dating back over 2,000 years.'
  },
  {
    id: 'shop-rushmere-craigavon',
    name: 'Rushmere Shopping Centre',
    area: 'County Armagh',
    kind: 'shop',
    lat: 54.44862,
    lng: -6.38942,
    xp: 160,
    fact: 'Central County Armagh shopping hub beside Craigavon Lakes.'
  },
  {
    id: 'slieve-gullion',
    name: 'Slieve Gullion Forest Park',
    area: 'County Armagh',
    lat: 54.11572,
    lng: -6.45812,
    xp: 290,
    fact: 'Ring of Gullion volcanic mountain park with scenic forest drive and Giant’s Lair trail.'
  },

  // ── COUNTY TYRONE ──────────────────────────────────────────────────────────
  {
    id: 'ulster-american-folk-park',
    name: 'Ulster American Folk Park',
    area: 'County Tyrone',
    lat: 54.65425,
    lng: -7.32665,
    xp: 300,
    fact: 'Open-air heritage museum near Omagh telling the story of Ulster emigration.'
  },
  {
    id: 'omagh-strule-arts',
    name: 'Omagh Town Centre & Strule Arts',
    area: 'County Tyrone',
    lat: 54.59990,
    lng: -7.30095,
    xp: 210,
    fact: 'County town of Tyrone sitting where the Drumragh and Camowen rivers meet.'
  },
  {
    id: 'beaghmore-stones',
    name: 'Beaghmore Stone Circles',
    area: 'County Tyrone',
    lat: 54.70244,
    lng: -6.93555,
    xp: 290,
    fact: 'Bronze Age complex of seven stone circles and cairns on the edge of the Sperrins.'
  },
  {
    id: 'hill-of-the-oneill',
    name: "Hill of The O'Neill (Dungannon)",
    area: 'County Tyrone',
    lat: 54.50712,
    lng: -6.76822,
    xp: 240,
    fact: 'Historic hilltop stronghold of the O’Neill dynasty overlooking seven Ulster counties.'
  },
  {
    id: 'shop-linen-green',
    name: 'The Linen Green (Moygashel)',
    area: 'County Tyrone',
    kind: 'shop',
    lat: 54.48766,
    lng: -6.74785,
    xp: 160,
    fact: 'Designer outlet village housed in a restored historic linen mill near Dungannon.'
  },

  // ── COUNTY FERMANAGH ───────────────────────────────────────────────────────
  {
    id: 'enniskillen-castle',
    name: 'Enniskillen Castle',
    area: 'County Fermanagh',
    lat: 54.34556,
    lng: -7.64438,
    xp: 310,
    fact: '15th-century Maguire fortress guarding the island town of Enniskillen on Lough Erne.'
  },
  {
    id: 'shop-erneside',
    name: 'Erneside Shopping Centre',
    area: 'County Fermanagh',
    kind: 'shop',
    lat: 54.34222,
    lng: -7.63820,
    xp: 160,
    fact: 'Waterside shopping hub along the River Erne in Enniskillen.'
  },
  {
    id: 'marble-arch-caves',
    name: 'Marble Arch Caves Geopark',
    area: 'County Fermanagh',
    lat: 54.25842,
    lng: -7.81302,
    xp: 330,
    fact: 'UNESCO Global Geopark limestone cave network with underground river passages.'
  },
  {
    id: 'cuilcagh-boardwalk',
    name: 'Cuilcagh Legnabrocky Trail',
    area: 'County Fermanagh',
    lat: 54.24142,
    lng: -7.81228,
    xp: 350,
    fact: 'Famous wooden boardwalk known as the Stairway to Heaven climbing Cuilcagh Mountain.'
  },
  {
    id: 'florence-court',
    name: 'Florence Court Estate',
    area: 'County Fermanagh',
    lat: 54.25910,
    lng: -7.72765,
    xp: 260,
    fact: '18th-century Georgian mansion and woodland park beneath Benaughlin Mountain.'
  },
  {
    id: 'belleek-pottery',
    name: 'Belleek Pottery',
    area: 'County Fermanagh',
    kind: 'shop',
    lat: 54.48090,
    lng: -8.09135,
    xp: 250,
    fact: 'World-famous fine parian china pottery crafted beside the River Erne since 1857.'
  },

  // ── MORE COUNTY ANTRIM LANDMARKS & SHOPS ──────────────────────────────────
  {
    id: 'belfast-castle',
    name: 'Belfast Castle & Cave Hill',
    area: 'County Antrim',
    lat: 54.64272,
    lng: -5.94228,
    xp: 290,
    fact: 'Scottish baronial castle perched on the slopes of Cave Hill overlooking Belfast Lough.'
  },
  {
    id: 'ulster-museum-botanic',
    name: 'Ulster Museum & Botanic Gardens',
    area: 'County Antrim',
    lat: 54.58215,
    lng: -5.93520,
    xp: 280,
    fact: 'Northern Ireland’s national museum set inside Victorian Botanic Gardens and the Palm House.'
  },
  {
    id: 'crumlin-road-gaol',
    name: 'Crumlin Road Gaol',
    area: 'County Antrim',
    lat: 54.60880,
    lng: -5.94270,
    xp: 260,
    fact: 'Historic 19th-century Victorian prison in North Belfast with underground tunnel to the Courthouse.'
  },
  {
    id: 'shop-abbey-centre',
    name: 'Abbey Centre Newtownabbey',
    area: 'County Antrim',
    kind: 'shop',
    lat: 54.66480,
    lng: -5.91540,
    xp: 160,
    fact: 'Major North Belfast & Newtownabbey shopping destination on Longwood Road.'
  },
  {
    id: 'shop-bow-street-mall',
    name: 'Bow Street Mall Lisburn',
    area: 'County Antrim',
    kind: 'shop',
    lat: 54.51120,
    lng: -6.04680,
    xp: 170,
    fact: 'Lisburn’s flagship indoor shopping mall right off Bow Street.'
  },
  {
    id: 'lisburn-castle-gardens',
    name: 'Lisburn Castle Gardens & Linen Centre',
    area: 'County Antrim',
    lat: 54.51310,
    lng: -6.03890,
    xp: 220,
    fact: 'Restored 17th-century terraced gardens overlooking the River Lagan beside the Irish Linen Centre.'
  },
  {
    id: 'antrim-castle-gardens',
    name: 'Antrim Castle Gardens & Clotworthy House',
    area: 'County Antrim',
    lat: 54.71860,
    lng: -6.22480,
    xp: 250,
    fact: 'Four centuries of formal canals, parterre gardens, and woodland walks along the Six Mile Water.'
  },
  {
    id: 'shop-junction-antrim',
    name: 'The Junction Retail Park Antrim',
    area: 'County Antrim',
    kind: 'shop',
    lat: 54.73240,
    lng: -6.23890,
    xp: 160,
    fact: 'Large outlet shopping & leisure park on the northern edge of Antrim town.'
  },
  {
    id: 'randalstown-viaduct',
    name: 'Randalstown Viaduct & World of Owls',
    area: 'County Antrim',
    lat: 54.75010,
    lng: -6.31680,
    xp: 210,
    fact: 'Soaring stone railway viaduct framing the River Maine beside Shane’s Castle estate.'
  },
  {
    id: 'larne-harbour-promenade',
    name: 'Larne Harbour & Chaine Memorial Tower',
    area: 'County Antrim',
    lat: 54.85350,
    lng: -5.80040,
    xp: 230,
    fact: 'Iconic Irish round-tower lighthouse guarding the entrance to Larne Lough.'
  },
  {
    id: 'shop-larne-main-street',
    name: 'Laharna Retail Park & Larne Shops',
    area: 'County Antrim',
    kind: 'shop',
    lat: 54.85050,
    lng: -5.81780,
    xp: 140,
    fact: 'East Antrim coastal town shopping hub along Main Street and Laharna.'
  },
  {
    id: 'whitehead-blackhead-path',
    name: 'Whitehead Promenade & Blackhead Path',
    area: 'County Antrim',
    lat: 54.75450,
    lng: -5.70680,
    xp: 260,
    fact: 'Colourful Victorian seaside promenade leading to the dramatic Blackhead cliff lighthouse.'
  },
  {
    id: 'ballyclare-sixmilewater',
    name: 'Ballyclare Sixmilewater Park',
    area: 'County Antrim',
    lat: 54.74980,
    lng: -5.99960,
    xp: 180,
    fact: 'Leafy riverside park in the heart of Ballyclare beside the historic May Fair square.'
  },
  {
    id: 'ballycastle-harbour',
    name: 'Ballycastle Harbour & Seafront',
    area: 'County Antrim',
    lat: 55.20690,
    lng: -6.24060,
    xp: 270,
    fact: 'North Coast harbour famed for the Ould Lammas Fair and ferries to Rathlin Island.'
  },
  {
    id: 'rathlin-west-light',
    name: 'Rathlin Island Harbour',
    area: 'County Antrim',
    lat: 55.29180,
    lng: -6.19720,
    xp: 360,
    fact: 'Northern Ireland’s only inhabited offshore island, famous for puffins and upside-down lighthouse.'
  },
  {
    id: 'cushendall-curfew-tower',
    name: 'Cushendall Curfew Tower',
    area: 'County Antrim',
    lat: 55.07850,
    lng: -6.06280,
    xp: 240,
    fact: 'Distinctive 1817 sandstone tower at the crossroads of the Glens of Antrim.'
  },
  {
    id: 'cushendun-caves',
    name: 'Cushendun Village & Caves',
    area: 'County Antrim',
    lat: 55.12590,
    lng: -6.04220,
    xp: 270,
    fact: 'Cornish-style coastal conservation village with 400-million-year-old sea caves.'
  },
  {
    id: 'dark-hedges',
    name: 'The Dark Hedges (Bregagh Road)',
    area: 'County Antrim',
    lat: 55.13440,
    lng: -6.38060,
    xp: 310,
    fact: 'Atmospheric 18th-century avenue of intertwined beech trees near Armoy.'
  },
  {
    id: 'crumlin-glen',
    name: 'Crumlin Glen & Main Street',
    area: 'County Antrim',
    lat: 54.61980,
    lng: -6.21340,
    xp: 180,
    fact: 'Wooded waterfall glen just outside Crumlin village near Lough Neagh.'
  },
  {
    id: 'shop-sprucefield',
    name: 'Sprucefield Retail Park',
    area: 'County Antrim',
    kind: 'shop',
    lat: 54.49260,
    lng: -6.04340,
    xp: 160,
    fact: 'Major M1 retail hub on the southern edge of Lisburn.'
  },

  // ── MORE COUNTY DOWN LANDMARKS & SHOPS ────────────────────────────────────
  {
    id: 'holywood-maypole',
    name: 'Holywood Maypole & High Street',
    area: 'County Down',
    lat: 54.64010,
    lng: -5.83420,
    xp: 210,
    fact: 'Ireland’s only permanent maypole standing at the centre of seaside Holywood.'
  },
  {
    id: 'ulster-folk-museum',
    name: 'Ulster Folk & Transport Museum',
    area: 'County Down',
    lat: 54.65120,
    lng: -5.79850,
    xp: 290,
    fact: 'Living-history village and Ireland’s largest transport museum at Cultra.'
  },
  {
    id: 'shop-ards-shopping',
    name: 'Ards Shopping Centre (Newtownards)',
    area: 'County Down',
    kind: 'shop',
    lat: 54.58820,
    lng: -5.70240,
    xp: 160,
    fact: 'Busy Newtownards indoor shopping centre on Circular Road.'
  },
  {
    id: 'donaghadee-lighthouse',
    name: 'Donaghadee Harbour & Lighthouse',
    area: 'County Down',
    lat: 54.64480,
    lng: -5.53180,
    xp: 250,
    fact: 'Historic 1836 harbour lighthouse looking across the North Channel to Scotland.'
  },
  {
    id: 'portaferry-exploris',
    name: 'Portaferry Marina & Exploris Aquarium',
    area: 'County Down',
    lat: 54.37920,
    lng: -5.54580,
    xp: 260,
    fact: 'Ferry town at the tip of the Ards Peninsula beside Northern Ireland’s only aquarium.'
  },
  {
    id: 'strangford-village',
    name: 'Strangford Harbour & Castle',
    area: 'County Down',
    lat: 54.37280,
    lng: -5.55540,
    xp: 240,
    fact: 'Picturesque Lecale harbour opposite Portaferry at the Narrows of Strangford Lough.'
  },
  {
    id: 'castle-ward',
    name: 'Castle Ward Estate',
    area: 'County Down',
    lat: 54.37360,
    lng: -5.58180,
    xp: 290,
    fact: '18th-century gothic-classical mansion and walled demesne overlooking Strangford Lough.'
  },
  {
    id: 'comber-square',
    name: 'Comber Square & Greenway Hub',
    area: 'County Down',
    lat: 54.54940,
    lng: -5.74450,
    xp: 190,
    fact: 'Market town famed for Comber Earlies potatoes and the scenic Comber Greenway.'
  },
  {
    id: 'rowallane-garden',
    name: 'Rowallane Garden (Saintfield)',
    area: 'County Down',
    lat: 54.44880,
    lng: -5.84040,
    xp: 240,
    fact: 'National Trust woodland & walled gardens bursting with rare spring rhododendrons.'
  },
  {
    id: 'ballynahinch-square',
    name: 'Ballynahinch Market Square',
    area: 'County Down',
    lat: 54.40180,
    lng: -5.89720,
    xp: 170,
    fact: 'Historic Mid-Down market town on the gateway road to the Mountains of Mourne.'
  },
  {
    id: 'tollymore-forest',
    name: 'Tollymore Forest Park',
    area: 'County Down',
    lat: 54.22480,
    lng: -5.93250,
    xp: 310,
    fact: 'Northern Ireland’s first state forest park with Gothic follies and Shimna River stepping stones.'
  },
  {
    id: 'castlewellan-peace-maze',
    name: 'Castlewellan Forest Park & Peace Maze',
    area: 'County Down',
    lat: 54.25840,
    lng: -5.95620,
    xp: 290,
    fact: 'Victorian castle, lake loop, and one of the world’s largest permanent hedge mazes.'
  },
  {
    id: 'silent-valley',
    name: 'Silent Valley Mountain Park',
    area: 'County Down',
    lat: 54.13280,
    lng: -5.99360,
    xp: 330,
    fact: 'Dramatic mountain reservoir ringed by the granite peaks of the Mournes and Mourne Wall.'
  },
  {
    id: 'kilkeel-harbour',
    name: 'Kilkeel Harbour & Kingdom of Mourne',
    area: 'County Down',
    lat: 54.05880,
    lng: -5.99850,
    xp: 230,
    fact: 'Northern Ireland’s largest fishing port nestled beneath the southern Mourne slopes.'
  },
  {
    id: 'rostrevor-kilbroney',
    name: 'Kilbroney Park & Cloughmore Stone',
    area: 'County Down',
    lat: 54.10160,
    lng: -6.18820,
    xp: 280,
    fact: 'Narnia-inspired woodland trails above Carlingford Lough leading to the giant glacial boulder.'
  },
  {
    id: 'warrenpoint-promenade',
    name: 'Warrenpoint Seafront & Bandstand',
    area: 'County Down',
    lat: 54.09820,
    lng: -6.25480,
    xp: 220,
    fact: 'Edwardian coastal promenade with views across Carlingford Lough to the Cooley Mountains.'
  },
  {
    id: 'shop-boulevard-banbridge',
    name: 'The Boulevard Outlet (Banbridge)',
    area: 'County Down',
    kind: 'shop',
    lat: 54.33150,
    lng: -6.27120,
    xp: 170,
    fact: 'Open-air designer outlet village and Game of Thrones Studio Tour hub on the A1.'
  },
  {
    id: 'dromore-cathedral',
    name: 'Dromore Cathedral & Mound',
    area: 'County Down',
    lat: 54.41480,
    lng: -6.15080,
    xp: 200,
    fact: 'Historic Lagan Valley town crowned by a well-preserved Norman motte-and-bailey.'
  },
  {
    id: 'shop-forestside-belfast',
    name: 'Forestside Shopping Centre',
    area: 'County Down',
    kind: 'shop',
    lat: 54.56560,
    lng: -5.90820,
    xp: 160,
    fact: 'Popular South/East Belfast shopping centre on Upper Galwally.'
  },
  {
    id: 'stormont-estate',
    name: 'Stormont Parliament Buildings & Estate',
    area: 'County Down',
    lat: 54.60480,
    lng: -5.83220,
    xp: 300,
    fact: 'Grand neoclassical Parliament Buildings approached by the mile-long Prince of Wales Avenue.'
  },

  // ── MORE COUNTY LONDONDERRY LANDMARKS & SHOPS ─────────────────────────────
  {
    id: 'ebrington-square',
    name: 'Ebrington Square (Waterside)',
    area: 'County Londonderry',
    lat: 54.99790,
    lng: -7.30920,
    xp: 230,
    fact: 'Reimagined former parade ground overlooking the River Foyle and Peace Bridge.'
  },
  {
    id: 'st-columbs-park',
    name: "St Columb's Park (Derry)",
    area: 'County Londonderry',
    lat: 54.99850,
    lng: -7.29950,
    xp: 200,
    fact: 'Historic 70-acre riverside park on the Waterside with manor house and woodland trails.'
  },
  {
    id: 'shop-crescent-link',
    name: 'Crescent Link Retail Park',
    area: 'County Londonderry',
    kind: 'shop',
    lat: 55.00460,
    lng: -7.28120,
    xp: 150,
    fact: 'Major Waterside retail park on the eastern approach to Derry~Londonderry.'
  },
  {
    id: 'ness-country-park',
    name: 'Ness Country Park & Waterfall',
    area: 'County Londonderry',
    lat: 54.92250,
    lng: -7.17240,
    xp: 250,
    fact: '55 hectares of wooded gorge and one of Northern Ireland’s highest waterfalls.'
  },
  {
    id: 'benone-strand',
    name: 'Benone Strand & Binevenagh',
    area: 'County Londonderry',
    lat: 55.16420,
    lng: -6.88540,
    xp: 300,
    fact: 'Seven miles of golden Atlantic beach backed by the towering basalt cliffs of Binevenagh.'
  },
  {
    id: 'castlerock-beach',
    name: 'Castlerock Beach & Promenade',
    area: 'County Londonderry',
    lat: 55.16690,
    lng: -6.78640,
    xp: 220,
    fact: 'Scenic railway-side coastal village between the River Bann estuary and Downhill.'
  },
  {
    id: 'shop-riverside-coleraine',
    name: 'Riverside Retail Park Coleraine',
    area: 'County Londonderry',
    kind: 'shop',
    lat: 55.12580,
    lng: -6.68060,
    xp: 150,
    fact: 'Causeway Coast shopping park beside the River Bann in Coleraine.'
  },
  {
    id: 'garvagh-forest',
    name: 'Garvagh Forest & Pyramid',
    area: 'County Londonderry',
    lat: 54.98220,
    lng: -6.67880,
    xp: 220,
    fact: 'Peaceful woodland trails hiding a quirky 19th-century stone pyramid.'
  },
  {
    id: 'kilrea-bann-bridge',
    name: 'Kilrea Diamond & River Bann',
    area: 'County Londonderry',
    lat: 54.94880,
    lng: -6.55780,
    xp: 180,
    fact: 'Historic Lower Bann market village known for angling and country walks.'
  },
  {
    id: 'maghera-old-church',
    name: 'Maghera Old Church & Walled Garden',
    area: 'County Londonderry',
    lat: 54.84420,
    lng: -6.67450,
    xp: 210,
    fact: 'Early Christian stone church ruins featuring a famous 10th-century carved lintel.'
  },
  {
    id: 'draperstown-sperrins',
    name: 'Draperstown & Sperrins Gateway',
    area: 'County Londonderry',
    lat: 54.79240,
    lng: -6.78120,
    xp: 210,
    fact: 'Planned Georgian village nestled beneath Slieve Gallion in the Sperrin foothills.'
  },
  {
    id: 'dungiven-priory',
    name: 'Dungiven Priory',
    area: 'County Londonderry',
    lat: 54.92250,
    lng: -6.91820,
    xp: 240,
    fact: '12th-century Augustinian priory ruins above the River Roe housing the O’Cahan tomb.'
  },

  // ── MORE COUNTY ARMAGH LANDMARKS & SHOPS ──────────────────────────────────
  {
    id: 'the-mall-armagh',
    name: 'The Mall & Armagh County Museum',
    area: 'County Armagh',
    lat: 54.34840,
    lng: -6.65120,
    xp: 220,
    fact: 'Georgian tree-lined cricket green and Ireland’s oldest county museum.'
  },
  {
    id: 'oxford-island',
    name: 'Oxford Island & Lough Neagh Discovery Centre',
    area: 'County Armagh',
    lat: 54.49680,
    lng: -6.38220,
    xp: 270,
    fact: 'National Nature Reserve peninsula jutting into the southern shore of Lough Neagh.'
  },
  {
    id: 'lurgan-park',
    name: 'Lurgan Park & Brownlow House',
    area: 'County Armagh',
    lat: 54.46280,
    lng: -6.32640,
    xp: 220,
    fact: 'Northern Ireland’s largest urban park with a 50-acre lake and Elizabethan-style mansion.'
  },
  {
    id: 'shop-high-street-mall-portadown',
    name: 'High Street Mall Portadown',
    area: 'County Armagh',
    kind: 'shop',
    lat: 54.42220,
    lng: -6.44460,
    xp: 150,
    fact: 'Central Portadown shopping centre right beside the River Bann.'
  },
  {
    id: 'peatlands-park',
    name: 'Peatlands Park',
    area: 'County Armagh',
    lat: 54.48760,
    lng: -6.61520,
    xp: 240,
    fact: 'Unique bogland boardwalks, orchard wildlife trails, and narrow-gauge heritage railway.'
  },
  {
    id: 'tandragee-castle',
    name: 'Tandragee Castle & Tayto Village',
    area: 'County Armagh',
    lat: 54.35540,
    lng: -6.41620,
    xp: 240,
    fact: '19th-century hilltop castle famously home to the Tayto crisp factory.'
  },
  {
    id: 'gosford-forest-park',
    name: 'Gosford Forest Park (Markethill)',
    area: 'County Armagh',
    lat: 54.30160,
    lng: -6.51740,
    xp: 280,
    fact: '240 hectares of woodland trails, red deer herd, and dramatic mock-Norman Gosford Castle.'
  },
  {
    id: 'bessbrook-model-village',
    name: 'Bessbrook Pond & Model Village',
    area: 'County Armagh',
    lat: 54.19720,
    lng: -6.39580,
    xp: 200,
    fact: 'Historic Quaker-founded linen model village set beside a scenic mill pond.'
  },
  {
    id: 'crossmaglen-square',
    name: 'Crossmaglen Cardinal Ó Fiaich Square',
    area: 'County Armagh',
    lat: 54.07850,
    lng: -6.60940,
    xp: 190,
    fact: 'South Armagh’s lively market town square in the heart of the Ring of Gullion.'
  },

  // ── MORE COUNTY TYRONE LANDMARKS & SHOPS ──────────────────────────────────
  {
    id: 'gortin-glen-forest',
    name: 'Gortin Glen Forest Park',
    area: 'County Tyrone',
    lat: 54.66120,
    lng: -7.24650,
    xp: 280,
    fact: 'Scenic Sperrin forest drive, mountain-bike trails, and Sika deer enclosures.'
  },
  {
    id: 'om-dark-sky-davagh',
    name: 'OM Dark Sky Park & Davagh Forest',
    area: 'County Tyrone',
    lat: 54.72540,
    lng: -6.88520,
    xp: 310,
    fact: 'Northern Ireland’s first official International Dark Sky Park & Observatory.'
  },
  {
    id: 'cookstown-burnavon',
    name: 'Cookstown Wide Street & Burnavon',
    area: 'County Tyrone',
    lat: 54.64420,
    lng: -6.74580,
    xp: 190,
    fact: 'Famous for having the widest and longest main street in Ireland.'
  },
  {
    id: 'wellbrook-beetling-mill',
    name: 'Wellbrook Beetling Mill',
    area: 'County Tyrone',
    lat: 54.65160,
    lng: -6.81720,
    xp: 230,
    fact: 'Water-powered 18th-century linen beetling mill in a leafy Ballinderry River glen.'
  },
  {
    id: 'strabane-alley-theatre',
    name: 'Strabane Alley Theatre & Town Centre',
    area: 'County Tyrone',
    lat: 54.82860,
    lng: -7.46640,
    xp: 200,
    fact: 'Historic West Tyrone town where the Mourne and Finn rivers join to form the Foyle.'
  },
  {
    id: 'shop-asda-strabane',
    name: 'Strabane Retail Park',
    area: 'County Tyrone',
    kind: 'shop',
    lat: 54.82140,
    lng: -7.47520,
    xp: 140,
    fact: 'West Tyrone riverside shopping hub along Branch Road.'
  },
  {
    id: 'castlederg-castle',
    name: 'Castlederg Castle & River Derg',
    area: 'County Tyrone',
    lat: 54.70760,
    lng: -7.59340,
    xp: 210,
    fact: '17th-century plantation castle ruins overlooking the winding River Derg.'
  },
  {
    id: 'parkanaur-forest',
    name: 'Parkanaur Forest Park',
    area: 'County Tyrone',
    lat: 54.48640,
    lng: -6.85480,
    xp: 240,
    fact: 'Woodland estate near Castlecaulfield famous for its rare herd of white fallow deer.'
  },
  {
    id: 'moy-village-square',
    name: 'The Moy Georgian Square',
    area: 'County Tyrone',
    lat: 54.44520,
    lng: -6.69380,
    xp: 200,
    fact: 'Tree-lined Italian-inspired village square on the banks of the River Blackwater.'
  },
  {
    id: 'coalisland-canal',
    name: 'Coalisland Canal Basin & Heritage Centre',
    area: 'County Tyrone',
    lat: 54.54260,
    lng: -6.69940,
    xp: 190,
    fact: 'Historic 18th-century inland canal basin built to transport Tyrone coal to Lough Neagh.'
  },
  {
    id: 'shop-oaks-dungannon',
    name: 'The Oaks Centre Dungannon',
    area: 'County Tyrone',
    kind: 'shop',
    lat: 54.50420,
    lng: -6.77450,
    xp: 150,
    fact: 'South Tyrone retail & community shopping centre on Oaks Road.'
  },

  // ── MORE COUNTY FERMANAGH LANDMARKS & SHOPS ───────────────────────────────
  {
    id: 'castle-coole',
    name: 'Castle Coole Estate',
    area: 'County Fermanagh',
    lat: 54.33640,
    lng: -7.60320,
    xp: 280,
    fact: 'Magnificent 18th-century neoclassical mansion surrounded by lakeside woodland walks.'
  },
  {
    id: 'devenish-island-jetty',
    name: 'Trory Jetty & Devenish Island View',
    area: 'County Fermanagh',
    lat: 54.37120,
    lng: -7.64840,
    xp: 270,
    fact: 'Ferry departure point to the 6th-century monastic round tower of Devenish Island.'
  },
  {
    id: 'castle-archdale',
    name: 'Castle Archdale Country Park',
    area: 'County Fermanagh',
    lat: 54.47740,
    lng: -7.71760,
    xp: 290,
    fact: 'Lakeside country park on Lower Lough Erne with WWII flying-boat heritage and marina.'
  },
  {
    id: 'lough-navar-cliffs',
    name: 'Lough Navar Cliffs of Magho Viewpoint',
    area: 'County Fermanagh',
    lat: 54.45520,
    lng: -7.89860,
    xp: 340,
    fact: 'Breathtaking 300-metre cliff panoramic view across Lower Lough Erne to Donegal Bay.'
  },
  {
    id: 'crom-estate',
    name: 'Crom Estate (Upper Lough Erne)',
    area: 'County Fermanagh',
    lat: 54.16720,
    lng: -7.44680,
    xp: 290,
    fact: '2,000-acre conservation estate of ancient oak woods, ruined castle, and tranquil islands.'
  },
  {
    id: 'irvinestown-clock',
    name: 'Irvinestown Main Street & Necarne',
    area: 'County Fermanagh',
    lat: 54.47340,
    lng: -7.63480,
    xp: 180,
    fact: 'Gateway market town to Lower Lough Erne and historic Necarne Castle woodland.'
  },
  {
    id: 'lisnaskea-corn-market',
    name: 'Lisnaskea Main Street & Castle Balfour',
    area: 'County Fermanagh',
    lat: 54.25280,
    lng: -7.44360,
    xp: 190,
    fact: 'Second-largest town in Fermanagh beside the 17th-century ruins of Castle Balfour.'
  },
  {
    id: 'kesh-marina',
    name: 'Kesh Village & Lough Erne Marina',
    area: 'County Fermanagh',
    lat: 54.53180,
    lng: -7.71020,
    xp: 200,
    fact: 'Charming North Fermanagh lakeside village popular for boating and shoreline walks.'
  },
  {
    id: 'shop-belcoo-village',
    name: 'Belcoo Village & Lough Macnean Shops',
    area: 'County Fermanagh',
    kind: 'shop',
    lat: 54.29420,
    lng: -7.88250,
    xp: 170,
    fact: 'Picturesque border village nestled between Upper and Lower Lough Macnean.'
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
  { id: 'roads-2000', title: 'Two Thousand Streets', desc: 'Complete 2,000 roads across Northern Ireland.', target: 2000, metric: 'roads', xp: 11000 },
  { id: 'roads-3500', title: 'Province Pathmaker', desc: 'Complete 3,500 roads across Northern Ireland.', target: 3500, metric: 'roads', xp: 16000 },
  { id: 'roads-5000', title: 'Five Thousand Club', desc: 'Complete 5,000 real NI roads & cul-de-sacs!', target: 5000, metric: 'roads', xp: 22000 },
  { id: 'roads-10000', title: 'Ten Thousand Legend', desc: 'Complete 10,000 roads across Northern Ireland!', target: 10000, metric: 'roads', xp: 40000 },
  { id: 'roads-20000', title: 'Ulster Grand Cartographer', desc: 'Complete 20,000 roads across Northern Ireland!', target: 20000, metric: 'roads', xp: 75000 },
  { id: 'roads-30000', title: 'Northern Ireland Completionist', desc: 'Complete 30,000 roads across all six counties!', target: 30000, metric: 'roads', xp: 125000 },

  // Six Counties Mastery (27)
  { id: 'county-antrim-25', title: 'Antrim Adventurer', desc: 'Complete 25 roads in County Antrim.', target: 25, metric: 'county:County Antrim', xp: 350 },
  { id: 'county-antrim-250', title: 'Antrim Trailblazer', desc: 'Complete 250 roads in County Antrim.', target: 250, metric: 'county:County Antrim', xp: 2200 },
  { id: 'county-antrim-1000', title: 'Antrim Sovereign', desc: 'Complete 1,000 roads in County Antrim.', target: 1000, metric: 'county:County Antrim', xp: 7500 },
  { id: 'county-londonderry-1', title: 'Hello Londonderry', desc: 'Complete your first road in County Londonderry.', target: 1, metric: 'county:County Londonderry', xp: 150 },
  { id: 'county-londonderry-25', title: 'Foyle & Bann Walker', desc: 'Complete 25 roads in County Londonderry.', target: 25, metric: 'county:County Londonderry', xp: 500 },
  { id: 'county-londonderry-150', title: 'Oak Leaf Explorer', desc: 'Complete 150 roads in County Londonderry.', target: 150, metric: 'county:County Londonderry', xp: 1800 },
  { id: 'county-londonderry-500', title: 'Londonderry Legend', desc: 'Complete 500 roads in County Londonderry.', target: 500, metric: 'county:County Londonderry', xp: 5000 },
  { id: 'county-down-1', title: 'Hello County Down', desc: 'Complete your first road in County Down.', target: 1, metric: 'county:County Down', xp: 150 },
  { id: 'county-down-25', title: 'Mourne & Strangford Walker', desc: 'Complete 25 roads in County Down.', target: 25, metric: 'county:County Down', xp: 500 },
  { id: 'county-down-150', title: 'Ards & Mourne Explorer', desc: 'Complete 150 roads in County Down.', target: 150, metric: 'county:County Down', xp: 1800 },
  { id: 'county-down-500', title: 'County Down Legend', desc: 'Complete 500 roads in County Down.', target: 500, metric: 'county:County Down', xp: 5000 },
  { id: 'county-armagh-1', title: 'Hello Orchard County', desc: 'Complete your first road in County Armagh.', target: 1, metric: 'county:County Armagh', xp: 150 },
  { id: 'county-armagh-25', title: 'Orchard County Strider', desc: 'Complete 25 roads in County Armagh.', target: 25, metric: 'county:County Armagh', xp: 500 },
  { id: 'county-armagh-150', title: 'Armagh Heritage Walker', desc: 'Complete 150 roads in County Armagh.', target: 150, metric: 'county:County Armagh', xp: 1800 },
  { id: 'county-armagh-500', title: 'Armagh Champion', desc: 'Complete 500 roads in County Armagh.', target: 500, metric: 'county:County Armagh', xp: 5000 },
  { id: 'county-tyrone-1', title: 'Hello County Tyrone', desc: 'Complete your first road in County Tyrone.', target: 1, metric: 'county:County Tyrone', xp: 150 },
  { id: 'county-tyrone-25', title: 'Sperrins Pathfinder', desc: 'Complete 25 roads in County Tyrone.', target: 25, metric: 'county:County Tyrone', xp: 500 },
  { id: 'county-tyrone-150', title: 'Red Hand Roamer', desc: 'Complete 150 roads in County Tyrone.', target: 150, metric: 'county:County Tyrone', xp: 1800 },
  { id: 'county-tyrone-500', title: 'Tyrone Titan', desc: 'Complete 500 roads in County Tyrone.', target: 500, metric: 'county:County Tyrone', xp: 5000 },
  { id: 'county-fermanagh-1', title: 'Hello Lakelands', desc: 'Complete your first road in County Fermanagh.', target: 1, metric: 'county:County Fermanagh', xp: 150 },
  { id: 'county-fermanagh-25', title: 'Lough Erne Explorer', desc: 'Complete 25 roads in County Fermanagh.', target: 25, metric: 'county:County Fermanagh', xp: 500 },
  { id: 'county-fermanagh-150', title: 'Fermanagh Voyager', desc: 'Complete 150 roads in County Fermanagh.', target: 150, metric: 'county:County Fermanagh', xp: 1800 },
  { id: 'county-fermanagh-500', title: 'Fermanagh Sovereign', desc: 'Complete 500 roads in County Fermanagh.', target: 500, metric: 'county:County Fermanagh', xp: 5000 },
  { id: 'counties-2', title: 'Cross-County Traveller', desc: 'Complete roads in 2 different Northern Ireland counties.', target: 2, metric: 'counties', xp: 400 },
  { id: 'counties-3', title: 'Three-County Trekker', desc: 'Complete roads in 3 different Northern Ireland counties.', target: 3, metric: 'counties', xp: 900 },
  { id: 'counties-4', title: 'Ulster Roamer', desc: 'Complete roads in 4 different Northern Ireland counties.', target: 4, metric: 'counties', xp: 1600 },
  { id: 'counties-6', title: 'All Six Counties!', desc: 'Complete at least one road in every county of Northern Ireland!', target: 6, metric: 'counties', xp: 4500 },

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
  { id: 'all-roads', title: 'Legend of Northern Ireland', desc: 'Travel every single road in Northern Ireland!', target: 100, metric: 'pct', xp: 50000 },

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
  { id: 'areas-7', title: 'County Antrim Grand Tour', desc: 'Complete roads in 7 different areas.', target: 7, metric: 'areas', xp: 900 },

  // Road Type Challenges (17)
  { id: 'estates-5', title: 'Cul-de-Sac Curious', desc: 'Complete 5 residential streets.', target: 5, metric: 'residential', xp: 140 },
  { id: 'estates-25', title: 'Estate Sweeper', desc: 'Complete 25 residential housing estate streets.', target: 25, metric: 'residential', xp: 400 },
  { id: 'estates-50', title: 'Estate Completionist', desc: 'Complete 50 residential streets.', target: 50, metric: 'residential', xp: 750 },
  { id: 'estates-100', title: 'Pavement King', desc: 'Complete 100 residential streets.', target: 100, metric: 'residential', xp: 1400 },
  { id: 'estates-200', title: 'Every Avenue', desc: 'Complete 200 residential streets.', target: 200, metric: 'residential', xp: 2400 },
  { id: 'estates-500', title: 'Cul-de-Sac Conqueror', desc: 'Complete 500 residential estates & cul-de-sacs.', target: 500, metric: 'residential', xp: 5500 },
  { id: 'estates-1000', title: 'Suburban Sovereign', desc: 'Complete 1,000 residential estates & cul-de-sacs!', target: 1000, metric: 'residential', xp: 12000 },
  { id: 'backroads-3', title: 'Lane Finder', desc: 'Complete 3 unclassified lanes or service roads.', target: 3, metric: 'backroads', xp: 130 },
  { id: 'backroads-15', title: 'Backroad Rebel', desc: 'Complete 15 unclassified lanes & service roads.', target: 15, metric: 'backroads', xp: 350 },
  { id: 'backroads-40', title: 'Hidden Lane Scout', desc: 'Complete 40 lanes or service roads.', target: 40, metric: 'backroads', xp: 700 },
  { id: 'mainroads-3', title: 'High Road Starter', desc: 'Complete 3 primary, secondary or trunk roads.', target: 3, metric: 'mainRoads', xp: 150 },
  { id: 'mainroads-10', title: 'Main Road Monarch', desc: 'Complete 10 primary, secondary or trunk roads.', target: 10, metric: 'mainRoads', xp: 350 },
  { id: 'mainroads-25', title: 'Arterial Boss', desc: 'Complete 25 primary, secondary or trunk roads.', target: 25, metric: 'mainRoads', xp: 750 },
  { id: 'mainroads-100', title: 'Highway Commander', desc: 'Complete 100 primary, secondary or trunk roads across NI!', target: 100, metric: 'mainRoads', xp: 3200 },
  { id: 'walkways-1', title: 'Footpath First', desc: 'Complete 1 walkway or living street.', target: 1, metric: 'pedestrian', xp: 100 },
  { id: 'walkways-3', title: 'Pedestrian Pioneer', desc: 'Complete 3 walkways or living streets.', target: 3, metric: 'pedestrian', xp: 200 },
  { id: 'walkways-10', title: 'Greenway Guide', desc: 'Complete 10 walkways or living streets.', target: 10, metric: 'pedestrian', xp: 500 },

  // Distance Milestones (14)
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
  { id: 'dist-250', title: '250 km Roadtrip', desc: 'Log 250 km across Northern Ireland!', target: 250, metric: 'distanceKm', xp: 2000 },
  { id: 'dist-500', title: '500 km Odyssey', desc: 'Log 500 km exploring Northern Ireland!', target: 500, metric: 'distanceKm', xp: 4000 },
  { id: 'dist-1000', title: '1,000 km Ulster Ultra', desc: 'Log 1,000 km on foot across Northern Ireland!', target: 1000, metric: 'distanceKm', xp: 9000 },
  { id: 'dist-2500', title: '2,500 km Wayfarer', desc: 'Log 2,500 km — equivalent to circling Ireland!', target: 2500, metric: 'distanceKm', xp: 22000 },

  // Landmarks (8)
  { id: 'lm-1', title: 'First Discovery', desc: 'Reveal your first landmark through the fog.', target: 1, metric: 'landmarks', xp: 100 },
  { id: 'lm-3', title: 'Local Historian', desc: 'Reveal 3 landmarks through the fog.', target: 3, metric: 'landmarks', xp: 200 },
  { id: 'lm-6', title: 'Story Seeker', desc: 'Reveal 6 landmarks.', target: 6, metric: 'landmarks', xp: 380 },
  { id: 'lm-10', title: 'Heritage Hunter', desc: 'Reveal 10 landmarks across Northern Ireland.', target: 10, metric: 'landmarks', xp: 600 },
  { id: 'lm-15', title: 'Ulster Archivist', desc: 'Reveal 15 landmarks.', target: 15, metric: 'landmarks', xp: 950 },
  { id: 'lm-25', title: 'Province Sightseer', desc: 'Discover 25 landmarks & shops across Northern Ireland.', target: 25, metric: 'landmarks', xp: 1800 },
  { id: 'lm-45', title: 'Grand Heritage Master', desc: 'Discover 45 landmarks & shops across all six counties.', target: 45, metric: 'landmarks', xp: 3800 },
  { id: 'lm-75', title: 'Half-Province Explorer', desc: 'Discover 75 landmarks & shops across Northern Ireland.', target: 75, metric: 'landmarks', xp: 6500 },
  { id: 'lm-110', title: 'Ulster Landmark Legend', desc: 'Discover 110 landmarks & shops across all six counties.', target: 110, metric: 'landmarks', xp: 10500 },
  { id: 'lm-all', title: 'Every NI Landmark Found', desc: 'Discover all 151 landmarks & shops across Northern Ireland!', target: 151, metric: 'landmarks', xp: 16000 },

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
  { name: 'Braid Stroller', minXp: 350 },
  { name: 'Estate Scout', minXp: 900 },
  { name: 'Village Pathfinder', minXp: 1800 },
  { name: 'Tri-Town Regular', minXp: 3500 },
  { name: 'County Explorer', minXp: 6500 },
  { name: 'Glens & Coast Voyager', minXp: 12000 },
  { name: 'Foyle & Bann Trailblazer', minXp: 22000 },
  { name: 'Mourne Summit Strider', minXp: 40000 },
  { name: 'Sperrins Navigator', minXp: 70000 },
  { name: 'Lakelands Ranger', minXp: 115000 },
  { name: 'Orchard County Marshal', minXp: 185000 },
  { name: 'Six-County Cartographer', minXp: 300000 },
  { name: 'Ulster Grand Explorer', minXp: 520000 },
  { name: 'Northern Ireland Legend', minXp: 900000 },
  { name: 'Sovereign of Northern Ireland', minXp: 1600000 }
];

export const MAX_LEVEL = 100;

/**
 * Cumulative XP required to reach a given level (1..100), scaled for all 32,697+ NI roads.
 * Early levels remain crisp (Lv 2 at 450 XP, Lv 10 at ~16k XP, Lv 30 at ~365k XP),
 * extending smoothly up to Level 100 (~2.8M XP) for province-wide completionists.
 */
export function xpForLevel(level) {
  const lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(level) || 1)));
  if (lv <= 1) return 0;
  let total = 0;
  for (let i = 1; i < lv; i++) {
    if (i < 30) {
      total += 450 + (i - 1) * 320 + Math.floor((i - 1) * (i - 1) * 28);
    } else {
      const k = i - 29;
      total += 32000 + k * 420 + Math.floor(k * k * 4);
    }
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


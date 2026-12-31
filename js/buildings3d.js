/**
 * Real-time 3D Extruded Buildings Canvas Layer synced to Leaflet.
 * Fetches real OpenStreetMap building footprints via Overpass API around the player
 * or viewport center, caches tiles in localStorage for instant offline reuse, and
 * extrudes roofs outward/upward from the camera vanishing point with directional
 * lighting, cast ground shadows, and subtle window details (warm-lit at night!).
 */

const BUILDINGS_CACHE_KEY = 'ni_roads_buildings_cache_v1';
const MAX_CACHED_TILES = 6;
const TILE_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

const OVERPASS_ENDPOINTS = [
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass-api.de/api/interpreter'
];

const PALETTES = {
  day: {
    roof: [232, 244, 250],
    roofAlt: [216, 236, 246],
    roofEdge: 'rgba(255, 255, 255, 0.72)',
    wallLit: [198, 222, 236],
    wallShade: [148, 178, 198],
    wallStroke: 'rgba(51, 84, 110, 0.34)',
    shadow: 'rgba(14, 38, 60, 0.22)',
    window: 'rgba(110, 168, 206, 0.42)'
  },
  night: {
    roof: [36, 54, 96],
    roofAlt: [28, 44, 82],
    roofEdge: 'rgba(125, 211, 252, 0.42)',
    wallLit: [30, 48, 86],
    wallShade: [18, 29, 58],
    wallStroke: 'rgba(56, 189, 248, 0.22)',
    shadow: 'rgba(2, 6, 23, 0.42)',
    window: 'rgba(253, 224, 118, 0.56)'
  },
  dusk: {
    roof: [216, 192, 206],
    roofAlt: [196, 172, 194],
    roofEdge: 'rgba(253, 186, 116, 0.58)',
    wallLit: [168, 138, 166],
    wallShade: [104, 84, 122],
    wallStroke: 'rgba(76, 29, 109, 0.32)',
    shadow: 'rgba(30, 20, 56, 0.30)',
    window: 'rgba(253, 214, 116, 0.55)'
  },
  rain: {
    roof: [182, 202, 218],
    roofAlt: [166, 186, 204],
    roofEdge: 'rgba(226, 240, 255, 0.54)',
    wallLit: [148, 170, 190],
    wallShade: [104, 126, 148],
    wallStroke: 'rgba(30, 54, 82, 0.38)',
    shadow: 'rgba(12, 28, 48, 0.28)',
    window: 'rgba(186, 222, 246, 0.42)'
  }
};

function estimateBuildingHeight(tags) {
  if (tags.height) {
    const parsed = parseFloat(String(tags.height).replace(/[^\d.]/g, ''));
    if (Number.isFinite(parsed) && parsed >= 2.5 && parsed <= 160) return parsed;
  }
  if (tags['building:levels']) {
    const lv = parseFloat(tags['building:levels']);
    if (Number.isFinite(lv) && lv >= 1 && lv <= 45) return lv * 3.4 + 1.2;
  }
  const type = String(tags.building || '').toLowerCase();
  if (type === 'cathedral' || type === 'church' || type === 'chapel') return 18;
  if (type === 'apartments' || type === 'office' || type === 'hotel') return 13.5;
  if (type === 'commercial' || type === 'retail' || type === 'supermarket') return 9.5;
  if (type === 'school' || type === 'hospital' || type === 'public' || type === 'civic') return 11;
  if (type === 'industrial' || type === 'warehouse') return 8.8;
  if (type === 'garage' || type === 'garages' || type === 'shed' || type === 'hut') return 3.4;
  return 6.8;
}

function rgbStr(arr, mult = 1, alpha = 1) {
  const r = Math.max(0, Math.min(255, Math.round(arr[0] * mult)));
  const g = Math.max(0, Math.min(255, Math.round(arr[1] * mult)));
  const b = Math.max(0, Math.min(255, Math.round(arr[2] * mult)));
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
}

function tileKeyFor(lat, lng) {
  // ~0.01° grid (~1.1 km N-S, ~0.65 km E-W in NI)
  const gLat = (Math.floor(lat * 100) / 100).toFixed(2);
  const gLng = (Math.floor(lng * 100) / 100).toFixed(2);
  return `${gLat},${gLng}`;
}

export class Buildings3DLayer {
  constructor(map, canvas) {
    this.map = map;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    this.theme = 'atlas';
    this.weather = 'cloudy';
    this.timeOfDay = 'day';
    this.tiltFactor = 0;
    this.enabled = true;

    this.tileCache = this._loadCache();
    this.activeBuildings = []; // flat array of visible/loaded footprints
    this.buildingIds = new Set();
    this.inFlightKeys = new Set();
    this.lastFetchCenter = null;
    this.pending = false;

    this._rebuildActiveList();

    this._onUpdate = () => this.scheduleRender();
    this._onMoveEnd = () => {
      this.scheduleRender();
      if (this.map.getZoom() >= 14.2) {
        const c = this.map.getCenter();
        this.ensureBuildingsNear(c.lat, c.lng);
      }
    };
    this.map.on('move zoom zoomend resize viewreset', this._onUpdate);
    this.map.on('moveend zoomend', this._onMoveEnd);
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  _loadCache() {
    try {
      const raw = localStorage.getItem(BUILDINGS_CACHE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  _saveCache() {
    try {
      const keys = Object.keys(this.tileCache);
      if (keys.length > MAX_CACHED_TILES) {
        keys.sort((a, b) => (this.tileCache[a].ts || 0) - (this.tileCache[b].ts || 0));
        for (let i = 0; i < keys.length - MAX_CACHED_TILES; i++) {
          delete this.tileCache[keys[i]];
        }
      }
      localStorage.setItem(BUILDINGS_CACHE_KEY, JSON.stringify(this.tileCache));
    } catch (_) {
      // Ignore quota errors gracefully
    }
  }

  _rebuildActiveList() {
    this.activeBuildings = [];
    this.buildingIds.clear();
    for (const tile of Object.values(this.tileCache)) {
      if (!tile || !Array.isArray(tile.items)) continue;
      for (const b of tile.items) {
        if (this.buildingIds.has(b.id)) continue;
        this.buildingIds.add(b.id);
        this.activeBuildings.push(b);
      }
    }
  }

  /** Allow seeding buildings directly (useful for instant offline/demo hydration). */
  addBuildings(tileKey, items) {
    if (!Array.isArray(items) || !items.length) return;
    this.tileCache[tileKey] = { ts: Date.now(), items };
    this._rebuildActiveList();
    this._saveCache();
    this.scheduleRender();
  }

  setAtmosphere({ theme, weather, timeOfDay, tiltFactor }) {
    if (theme) this.theme = theme;
    if (weather) this.weather = weather;
    if (timeOfDay) this.timeOfDay = timeOfDay;
    if (typeof tiltFactor === 'number') this.tiltFactor = tiltFactor;
    this.scheduleRender();
  }

  setEcoMode(eco) {
    const next = Boolean(eco);
    if (this.ecoMode === next) return;
    this.ecoMode = next;
    this.resize();
  }

  resize() {
    const size = this.map.getSize();
    const maxDpr = this.ecoMode ? 1.0 : 1.5;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.canvas.width = Math.max(1, Math.floor(size.x * dpr));
    this.canvas.height = Math.max(1, Math.floor(size.y * dpr));
    this.canvas.style.width = `${size.x}px`;
    this.canvas.style.height = `${size.y}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = size.x;
    this.height = size.y;
    this.scheduleRender();
  }

  scheduleRender() {
    if (this.pending || document.hidden) return;
    this.pending = true;
    requestAnimationFrame(() => {
      this.pending = false;
      if (!document.hidden) this.render();
    });
  }

  async ensureBuildingsNear(lat, lng) {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const key = tileKeyFor(lat, lng);
    const cached = this.tileCache[key];
    if (cached && Date.now() - (cached.ts || 0) < TILE_TTL_MS && Array.isArray(cached.items) && cached.items.length > 0) {
      return;
    }
    if (this.inFlightKeys.has(key)) return;
    this.inFlightKeys.add(key);

    const gLat = Math.floor(lat * 100) / 100;
    const gLng = Math.floor(lng * 100) / 100;
    const south = (gLat - 0.002).toFixed(4);
    const north = (gLat + 0.012).toFixed(4);
    const west = (gLng - 0.003).toFixed(4);
    const east = (gLng + 0.013).toFixed(4);

    const query = `[out:json][timeout:14];way["building"](${south},${west},${north},${east});out geom 420;`;
    const body = `data=${encodeURIComponent(query)}`;

    try {
      for (const endpoint of OVERPASS_ENDPOINTS) {
        try {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 9000);
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
            body,
            signal: ctrl.signal
          });
          clearTimeout(timer);
          if (!res.ok) continue;
          const data = await res.json();
          const items = this._parseElements(data?.elements || []);
          if (items.length > 0) {
            this.tileCache[key] = { ts: Date.now(), items };
            this._rebuildActiveList();
            this._saveCache();
            this.scheduleRender();
            break;
          }
        } catch (_) {
          // Try next Overpass mirror
        }
      }
    } finally {
      this.inFlightKeys.delete(key);
    }
  }

  _parseElements(elements) {
    const out = [];
    for (const el of elements) {
      if (el.type !== 'way' || !Array.isArray(el.geometry) || el.geometry.length < 4) continue;
      // Keep footprint compact for smooth mobile FPS (stride if huge)
      const step = el.geometry.length > 16 ? 2 : 1;
      const pts = [];
      for (let i = 0; i < el.geometry.length; i += step) {
        const g = el.geometry[i];
        if (!g || !Number.isFinite(Number(g.lat)) || !Number.isFinite(Number(g.lon))) continue;
        pts.push([Number(Number(g.lat).toFixed(5)), Number(Number(g.lon).toFixed(5))]);
      }
      if (pts.length < 3) continue;
      // Drop closing duplicate vertex if present
      const first = pts[0];
      const last = pts[pts.length - 1];
      if (Math.abs(first[0] - last[0]) < 1e-6 && Math.abs(first[1] - last[1]) < 1e-6) {
        pts.pop();
      }
      if (pts.length < 3) continue;

      let minLat = Infinity;
      let maxLat = -Infinity;
      let minLng = Infinity;
      let maxLng = -Infinity;
      for (const p of pts) {
        if (p[0] < minLat) minLat = p[0];
        if (p[0] > maxLat) maxLat = p[0];
        if (p[1] < minLng) minLng = p[1];
        if (p[1] > maxLng) maxLng = p[1];
      }
      // Skip tiny garden sheds (< ~2.8m across)
      if ((maxLat - minLat) < 0.000025 && (maxLng - minLng) < 0.000035) continue;

      const tags = el.tags || {};
      const h = estimateBuildingHeight(tags);
      out.push({
        id: String(el.id),
        pts,
        h: Number(h.toFixed(1)),
        sLat: Number(minLat.toFixed(5)),
        cx: Number(((minLat + maxLat) * 0.5).toFixed(5)),
        cy: Number(((minLng + maxLng) * 0.5).toFixed(5)),
        tall: h >= 10 ? 1 : 0
      });
    }
    return out;
  }

  _pickPalette() {
    if (this.theme === 'dark' || this.timeOfDay === 'night') return PALETTES.night;
    if (this.timeOfDay === 'dusk' || this.timeOfDay === 'dawn') return PALETTES.dusk;
    if (['rain', 'heavy_rain', 'thunder'].includes(this.weather)) return PALETTES.rain;
    return PALETTES.day;
  }

  render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    ctx.clearRect(0, 0, w, h);

    if (!this.enabled || !this.activeBuildings.length) return;
    const zoom = this.map.getZoom();
    if (zoom < 13.7) return;

    // Smooth fade-in between zoom 13.7 and 14.9
    const zoomFade = Math.max(0, Math.min(1, (zoom - 13.7) / 1.2));
    // Perspective extrusion ramps gracefully with both zoom and 3D tilt angle
    const extrudeStrength = 0.28 + 0.72 * Math.max(0, Math.min(1, this.tiltFactor));
    const refLat = this.map.getCenter().lat;
    const metersPerPx = (156543.03392 * Math.cos((refLat * Math.PI) / 180)) / Math.pow(2, zoom);

    const pal = this._pickPalette();
    const vanishX = w * 0.5;
    const vanishY = h * 0.60;
    const pad = 110;

    // Collect on-screen buildings and sort back-to-front (north -> south)
    const visible = [];
    for (let i = 0; i < this.activeBuildings.length; i++) {
      const b = this.activeBuildings[i];
      const cp = this.map.latLngToContainerPoint([b.cx, b.cy]);
      if (cp.x < -pad || cp.x > w + pad || cp.y < -pad || cp.y > h + pad) continue;
      visible.push({ b, cyPx: cp.y });
    }
    visible.sort((a, b) => a.cyPx - b.cyPx);

    // Cap on super wide views so phones always stay silky & cool
    const maxCount = this.ecoMode ? 160 : 360;
    const list = visible.length > maxCount ? visible.slice(visible.length - maxCount) : visible;

    ctx.save();
    ctx.globalAlpha = zoomFade;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const drawNightGlow = this.theme === 'dark' || this.timeOfDay === 'night' || this.timeOfDay === 'dusk';

    for (let i = 0; i < list.length; i++) {
      const { b } = list[i];
      const pts = b.pts;
      const n = pts.length;
      const heightPx = Math.min(88, Math.max(8, (b.h / Math.max(metersPerPx, 0.08)) * 2.45 * extrudeStrength));

      const base = new Array(n);
      const roof = new Array(n);

      for (let j = 0; j < n; j++) {
        const p = this.map.latLngToContainerPoint(pts[j]);
        base[j] = p;
        // Perspective push: slightly outward from camera vanishing point + straight upward
        const dx = (p.x - vanishX) * 0.00058 * heightPx;
        const dy = (p.y - vanishY) * 0.00042 * heightPx;
        roof[j] = {
          x: p.x + dx,
          y: p.y - heightPx + dy
        };
      }

      // 1. Soft diagonal ground contact shadow
      ctx.fillStyle = pal.shadow;
      ctx.beginPath();
      const sDx = -heightPx * 0.24;
      const sDy = heightPx * 0.16;
      ctx.moveTo(base[0].x + sDx, base[0].y + sDy);
      for (let j = 1; j < n; j++) ctx.lineTo(base[j].x + sDx, base[j].y + sDy);
      ctx.closePath();
      ctx.fill();

      // 2. Extruded side walls sorted back-to-front (north -> south) for crisp 3D occlusion
      const edgeOrder = [];
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n;
        edgeOrder.push({ j, k, midY: (base[j].y + base[k].y) * 0.5 });
      }
      edgeOrder.sort((u, v) => u.midY - v.midY);

      for (let eIdx = 0; eIdx < edgeOrder.length; eIdx++) {
        const { j, k } = edgeOrder[eIdx];
        const a = base[j];
        const c = base[k];
        const ra = roof[j];
        const rc = roof[k];

        // Basic facing normal check for warm sunlit vs cool shaded face
        const ex = c.x - a.x;
        const ey = c.y - a.y;
        const len = Math.hypot(ex, ey);
        if (len < 1.2) continue;
        // Draw lower/visible walls smoothly (simple depth cue from edge angle)
        const sunDot = (-ey * 0.72 + ex * 0.69) / len;
        const shade = sunDot > 0 ? 0.96 + sunDot * 0.10 : 0.86 + (1 + sunDot) * 0.10;
        const wallBase = sunDot > -0.1 ? pal.wallLit : pal.wallShade;

        ctx.fillStyle = rgbStr(wallBase, shade, 0.95);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(c.x, c.y);
        ctx.lineTo(rc.x, rc.y);
        ctx.lineTo(ra.x, ra.y);
        ctx.closePath();
        ctx.fill();

        // Subtle vertical edge seam
        ctx.strokeStyle = pal.wallStroke;
        ctx.lineWidth = 0.75;
        ctx.stroke();

        // Tiny glowing/reflective window dots on taller/wider visible walls
        if (!this.ecoMode && b.h >= 8 && heightPx >= 12 && len >= 18 && sunDot > -0.55) {
          const rows = Math.min(3, Math.floor(heightPx / 9));
          const cols = Math.min(5, Math.floor(len / 9));
          ctx.fillStyle = pal.window;
          for (let r = 1; r <= rows; r++) {
            const vf = r / (rows + 1);
            for (let col = 1; col <= cols; col++) {
              // Skip a few windows deterministically at night so it feels lived-in
              if (drawNightGlow && ((i * 7 + j * 3 + r * 5 + col * 11) % 3 === 0)) continue;
              const uf = col / (cols + 1);
              const wx = a.x + (c.x - a.x) * uf + (ra.x - a.x) * vf;
              const wy = a.y + (c.y - a.y) * uf + (ra.y - a.y) * vf;
              ctx.fillRect(wx - 1.1, wy - 1.3, 2.2, 2.6);
            }
          }
        }
      }

      // 3. Sunlit 3D roof cap + crisp bevel edge highlight
      ctx.fillStyle = rgbStr(b.tall ? pal.roofAlt : pal.roof, 1, 0.96);
      ctx.beginPath();
      ctx.moveTo(roof[0].x, roof[0].y);
      for (let j = 1; j < n; j++) ctx.lineTo(roof[j].x, roof[j].y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = pal.roofEdge;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    ctx.restore();
  }
}

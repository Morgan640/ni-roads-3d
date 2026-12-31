/**
 * Fog-of-War Canvas Engine synced to Leaflet map viewport.
 * Draws a moody matte greyed-out fog layer across the map and smoothly
 * carves feathered holes wherever the user has travelled.
 */

export class FogOfWar {
  constructor(map, canvas) {
    this.map = map;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.opacity = 0.56;
    this.defaultRadiusMeters = 80;
    this.theme = 'atlas';
    this.points = [];
    this.completedPolylines = [];
    this.pending = false;

    this._onUpdate = () => this.scheduleRender();
    this.map.on('move zoom zoomend moveend resize viewreset', this._onUpdate);
    window.addEventListener('resize', this._onUpdate);
    this.resize();
  }

  setTheme(theme) {
    this.theme = theme || 'atlas';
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
    const isLarge = Math.max(size.x, size.y) > 1000;
    const maxDpr = (this.ecoMode || isLarge) ? 1.0 : 1.25;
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

  setOpacity(opacity) {
    this.opacity = Math.max(0.15, Math.min(0.98, opacity));
    this.scheduleRender();
  }

  setDefaultRadius(meters) {
    this.defaultRadiusMeters = meters;
    this.scheduleRender();
  }

  setData(revealedPoints, completedRoadCoordsList = []) {
    this.points = revealedPoints;
    this.completedPolylines = completedRoadCoordsList;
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

  /** Convert meters to screen pixels at a given latitude & current zoom */
  _metersToPixels(meters, lat) {
    const zoom = this.map.getZoom();
    const metersPerPixel = (156543.03392 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, zoom);
    return meters / Math.max(metersPerPixel, 0.01);
  }

  setBeacons(beacons = []) {
    this.beacons = Array.isArray(beacons) ? beacons : [];
    this.scheduleRender();
  }

  render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    if (!w || !h) return;

    if (this.map && this.canvas.parentElement?.classList.contains('leaflet-pane')) {
      const topLeft = this.map.containerPointToLayerPoint([0, 0]);
      this.canvas.style.transform = `translate3d(${Math.round(topLeft.x)}px, ${Math.round(topLeft.y)}px, 0)`;
    }

    ctx.clearRect(0, 0, w, h);

    // 1. Hide unexplored base map & 3D buildings beneath lush atmospheric cartographic fog
    ctx.globalCompositeOperation = 'source-over';
    const baseAlpha = Math.max(0.18, Math.min(0.985, this.opacity));
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.08, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    if (this.theme === 'dark') {
      grad.addColorStop(0, `rgba(18, 28, 58, ${baseAlpha})`);
      grad.addColorStop(1, `rgba(10, 16, 38, ${Math.min(0.99, baseAlpha + 0.04)})`);
    } else if (this.theme === 'topo') {
      grad.addColorStop(0, `rgba(34, 52, 54, ${baseAlpha})`);
      grad.addColorStop(1, `rgba(20, 34, 38, ${Math.min(0.985, baseAlpha + 0.03)})`);
    } else if (this.theme === 'trails') {
      grad.addColorStop(0, `rgba(30, 52, 58, ${baseAlpha})`);
      grad.addColorStop(1, `rgba(18, 36, 44, ${Math.min(0.985, baseAlpha + 0.03)})`);
    } else {
      // Soft atmospheric twilight-slate fog matching the game's sky & horizon
      grad.addColorStop(0, `rgba(26, 42, 76, ${baseAlpha})`);
      grad.addColorStop(1, `rgba(16, 28, 58, ${Math.min(0.99, baseAlpha + 0.03)})`);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle unexplored parchment/radar grid so fog feels crafted & invites exploring
    if (baseAlpha >= 0.45 && !this.ecoMode) {
      const z = this.map.getZoom();
      if (z >= 12) {
        const step = 64;
        ctx.strokeStyle = 'rgba(148, 197, 255, 0.055)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        const origin = this.map.getPixelOrigin();
        const offX = ((-origin.x) % step + step) % step;
        const offY = ((-origin.y) % step + step) % step;
        for (let x = offX; x < w; x += step) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
        }
        for (let y = offY; y < h; y += step) {
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
        }
        ctx.stroke();
      }
    }

    // 2. Carve out generous coloured reveals for every completed road + surrounding buildings
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const refLat = this.map.getCenter().lat || 54.8645;
    const roadRadiusPx = Math.max(1.5, this._metersToPixels(Math.max(92, this.defaultRadiusMeters * 1.45), refLat));

    if (this.completedPolylines.length > 0) {
      // Soft outer feathered neighbourhood unlock (~105m each side)
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.lineWidth = roadRadiusPx * 2.15;
      for (const coords of this.completedPolylines) {
        if (!coords || coords.length < 2) continue;
        this._tracePolyline(ctx, coords);
        ctx.stroke();
      }
      // Crisp full-colour inner road + kerbside buildings unlock (~68m each side)
      ctx.strokeStyle = 'rgba(0, 0, 0, 1)';
      ctx.lineWidth = roadRadiusPx * 1.45;
      for (const coords of this.completedPolylines) {
        if (!coords || coords.length < 2) continue;
        this._tracePolyline(ctx, coords);
        ctx.stroke();
      }
    }

    // 3. Paint in the real map colour everywhere the player's white circle has walked!
    // Uses true world-meter radius (no large pixel floor) so zooming out never expands revealed fog.
    for (let i = 0; i < this.points.length; i++) {
      const pt = this.points[i];
      const lat = pt[0];
      const lng = pt[1];
      const radiusM = pt[2] || this.defaultRadiusMeters;
      const p = this.map.latLngToContainerPoint([lat, lng]);
      const rPx = Math.max(0.8, this._metersToPixels(radiusM, lat));

      if (p.x + rPx < 0 || p.x - rPx > w || p.y + rPx < 0 || p.y - rPx > h) continue;

      const hole = ctx.createRadialGradient(p.x, p.y, rPx * 0.42, p.x, p.y, rPx);
      hole.addColorStop(0, 'rgba(0, 0, 0, 1)');
      hole.addColorStop(0.72, 'rgba(0, 0, 0, 0.96)');
      hole.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = hole;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rPx, 0, Math.PI * 2);
      ctx.fill();
    }

    // Reset composite mode; real tall interactive shop & landmark beacons render above fog on markerPane (z-index: 600)
    ctx.globalCompositeOperation = 'source-over';
  }

  _tracePolyline(ctx, coords) {
    ctx.beginPath();
    for (let i = 0; i < coords.length; i++) {
      const p = this.map.latLngToContainerPoint(coords[i]);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
  }
}

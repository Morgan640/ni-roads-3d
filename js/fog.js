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
    this.opacity = Math.max(0.15, Math.min(0.92, opacity));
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

  render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    if (!w || !h) return;

    ctx.clearRect(0, 0, w, h);

    // 1. Paint vibrant atmospheric overworld mist tinted to match the active map style
    ctx.globalCompositeOperation = 'source-over';
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.12, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
    if (this.theme === 'dark') {
      grad.addColorStop(0, `rgba(28, 52, 108, ${this.opacity * 0.44})`);
      grad.addColorStop(1, `rgba(18, 34, 78, ${Math.min(0.68, this.opacity + 0.06)})`);
    } else if (this.theme === 'topo') {
      grad.addColorStop(0, `rgba(26, 54, 48, ${this.opacity * 0.48})`);
      grad.addColorStop(1, `rgba(16, 38, 36, ${Math.min(0.70, this.opacity + 0.06)})`);
    } else if (this.theme === 'trails') {
      grad.addColorStop(0, `rgba(24, 58, 52, ${this.opacity * 0.44})`);
      grad.addColorStop(1, `rgba(14, 42, 46, ${Math.min(0.68, this.opacity + 0.06)})`);
    } else {
      // Crisp luminous cool indigo-teal mist so emerald parks & cobalt roads pop vividly
      grad.addColorStop(0, `rgba(38, 72, 122, ${this.opacity * 0.30})`);
      grad.addColorStop(1, `rgba(26, 52, 98, ${Math.min(0.56, this.opacity * 0.82)})`);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 2. Carve out soft feathered corridors for completed roads
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const refLat = 54.8645;
    const corridorPx = Math.max(12, this._metersToPixels(this.defaultRadiusMeters * 1.15, refLat));

    if (this.completedPolylines.length > 0) {
      // Soft outer feathered pass
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.lineWidth = corridorPx * 2.1;
      for (const coords of this.completedPolylines) {
        if (!coords || coords.length < 2) continue;
        this._tracePolyline(ctx, coords);
        ctx.stroke();
      }
      // Clear inner core pass
      ctx.strokeStyle = 'rgba(0, 0, 0, 1)';
      ctx.lineWidth = corridorPx * 1.25;
      for (const coords of this.completedPolylines) {
        if (!coords || coords.length < 2) continue;
        this._tracePolyline(ctx, coords);
        ctx.stroke();
      }
    }

    // 3. Carve out feathered circular reveals for every travelled breadcrumb
    for (let i = 0; i < this.points.length; i++) {
      const pt = this.points[i];
      const lat = pt[0];
      const lng = pt[1];
      const radiusM = pt[2] || this.defaultRadiusMeters;
      const p = this.map.latLngToContainerPoint([lat, lng]);
      const rPx = Math.max(14, this._metersToPixels(radiusM, lat));

      // Skip if completely offscreen
      if (p.x + rPx < 0 || p.x - rPx > w || p.y + rPx < 0 || p.y - rPx > h) continue;

      const hole = ctx.createRadialGradient(p.x, p.y, rPx * 0.25, p.x, p.y, rPx);
      hole.addColorStop(0, 'rgba(0, 0, 0, 1)');
      hole.addColorStop(0.62, 'rgba(0, 0, 0, 0.85)');
      hole.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = hole;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rPx, 0, Math.PI * 2);
      ctx.fill();
    }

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

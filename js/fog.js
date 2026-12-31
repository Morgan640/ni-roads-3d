/**
 * Fog-of-War Canvas Engine synced to Leaflet map viewport.
 *
 * Smart Territory & Field Fog Rules:
 * 1. Base map & 3D buildings start hidden under atmospheric fog.
 * 2. Completing a road lifts 50% of the fog over surrounding open fields/land
 *    (using an additive offscreen mask so 1 completed road = 50% field lift,
 *    and when the next road across the field is also completed, 50% + 50% = 100% full colour!).
 * 3. Unexplored roads nearby are re-shielded under fog so nearby unwalked streets
 *    stay hidden until you actually walk down them.
 * 4. Completed roads (+ immediate kerbs) and the player's road-width white circle
 *    trail are carved at 100% full colour.
 */

export class FogOfWar {
  constructor(map, canvas) {
    this.map = map;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.opacity = 0.94;
    this.defaultRadiusMeters = 15;
    this.theme = 'atlas';
    this.points = [];
    this.completedRoads = [];   // [{ bbox, segments: [coords, ...] }]
    this.uncompletedRoads = []; // [{ bbox, segments: [coords, ...] }]
    this.pending = false;

    // Offscreen mask for additive 50% + 50% = 100% field fog lifting across neighbouring completed roads
    this._fieldCanvas = document.createElement('canvas');
    this._fieldCtx = this._fieldCanvas.getContext('2d');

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
    const pxW = Math.max(1, Math.floor(size.x * dpr));
    const pxH = Math.max(1, Math.floor(size.y * dpr));

    this.canvas.width = pxW;
    this.canvas.height = pxH;
    this.canvas.style.width = `${size.x}px`;
    this.canvas.style.height = `${size.y}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this._fieldCanvas.width = pxW;
    this._fieldCanvas.height = pxH;
    this._fieldCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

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

  setData(revealedPoints, completedRoadGroups = [], uncompletedRoadGroups = []) {
    this.points = revealedPoints || [];
    this.completedRoads = completedRoadGroups || [];
    this.uncompletedRoads = uncompletedRoadGroups || [];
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

  _buildFogGradient(ctx, w, h, baseAlpha) {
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
      grad.addColorStop(0, `rgba(26, 42, 76, ${baseAlpha})`);
      grad.addColorStop(1, `rgba(16, 28, 58, ${Math.min(0.99, baseAlpha + 0.03)})`);
    }
    return grad;
  }

  _bboxIntersects(bbox, s, n, w, e, padDeg = 0.005) {
    if (!bbox) return true;
    return !(bbox.maxLat + padDeg < s || bbox.minLat - padDeg > n || bbox.maxLng + padDeg < w || bbox.minLng - padDeg > e);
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

    // 1. Hide unexplored base map & 3D buildings beneath atmospheric cartographic fog
    ctx.globalCompositeOperation = 'source-over';
    const baseAlpha = Math.max(0.18, Math.min(0.985, this.opacity));
    const fogGrad = this._buildFogGradient(ctx, w, h, baseAlpha);
    ctx.fillStyle = fogGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle unexplored radar grid so fog feels crafted & invites exploring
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

    const bounds = this.map.getBounds();
    const bS = bounds.getSouth();
    const bN = bounds.getNorth();
    const bW = bounds.getWest();
    const bE = bounds.getEast();
    const refLat = this.map.getCenter().lat || 54.8645;

    // 2. Lift 50% of the fog over open fields/surrounding land for each completed road.
    // Using 'lighter' on an offscreen mask: 1 road = 50% fog lifted; 2 neighbouring roads = 50% + 50% = 100% full colour!
    if (this.completedRoads.length > 0) {
      const fctx = this._fieldCtx;
      fctx.clearRect(0, 0, w, h);
      fctx.globalCompositeOperation = 'lighter';
      fctx.lineCap = 'round';
      fctx.lineJoin = 'round';
      fctx.strokeStyle = 'rgba(255, 255, 255, 0.50)';

      // Field territory reaches ~340m out from each completed road so rural fields meet halfway
      const fieldWidthPx = Math.max(3, this._metersToPixels(340, refLat) * 2);
      fctx.lineWidth = fieldWidthPx;

      let drewAnyField = false;
      for (let i = 0; i < this.completedRoads.length; i++) {
        const group = this.completedRoads[i];
        if (!this._bboxIntersects(group.bbox, bS, bN, bW, bE, 0.006)) continue;
        fctx.beginPath();
        for (const seg of group.segments) {
          if (!seg || seg.length < 2) continue;
          this._appendPolyline(fctx, seg);
        }
        fctx.stroke();
        drewAnyField = true;
      }

      if (drewAnyField) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.drawImage(this._fieldCanvas, 0, 0, w, h);
      }

      // 3. Protect nearby UNEXPLORED roads: re-apply fog along unwalked road corridors
      // so completing one street never uncovers an adjacent unexplored street!
      if (this.uncompletedRoads.length > 0) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = fogGrad;
        const shieldWidthPx = Math.max(2, this._metersToPixels(28, refLat));
        ctx.lineWidth = shieldWidthPx;
        ctx.beginPath();
        for (let i = 0; i < this.uncompletedRoads.length; i++) {
          const group = this.uncompletedRoads[i];
          if (!this._bboxIntersects(group.bbox, bS, bN, bW, bE, 0.002)) continue;
          for (const seg of group.segments) {
            if (!seg || seg.length < 2) continue;
            this._appendPolyline(ctx, seg);
          }
        }
        ctx.stroke();
      }

      // 4. Carve the completed road itself & immediate roadside in crisp 100% full colour!
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(0, 0, 0, 1)';
      const roadCoreWidthPx = Math.max(2, this._metersToPixels(34, refLat));
      ctx.lineWidth = roadCoreWidthPx;
      ctx.beginPath();
      for (let i = 0; i < this.completedRoads.length; i++) {
        const group = this.completedRoads[i];
        if (!this._bboxIntersects(group.bbox, bS, bN, bW, bE, 0.002)) continue;
        for (const seg of group.segments) {
          if (!seg || seg.length < 2) continue;
          this._appendPolyline(ctx, seg);
        }
      }
      ctx.stroke();
    }

    // 5. Paint in full colour everywhere the player's road-width white circle has walked!
    // Uses true world-meter radius (no large pixel floor) so zooming out never expands revealed fog.
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < this.points.length; i++) {
      const pt = this.points[i];
      const lat = pt[0];
      const lng = pt[1];
      const radiusM = pt[2] || this.defaultRadiusMeters;
      const p = this.map.latLngToContainerPoint([lat, lng]);
      const rPx = Math.max(0.8, this._metersToPixels(radiusM, lat));

      if (p.x + rPx < 0 || p.x - rPx > w || p.y + rPx < 0 || p.y - rPx > h) continue;

      const hole = ctx.createRadialGradient(p.x, p.y, rPx * 0.55, p.x, p.y, rPx);
      hole.addColorStop(0, 'rgba(0, 0, 0, 1)');
      hole.addColorStop(0.78, 'rgba(0, 0, 0, 0.96)');
      hole.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = hole;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rPx, 0, Math.PI * 2);
      ctx.fill();
    }

    // Reset composite mode; tall interactive shop & landmark beacons render above fog on markerPane (z-index: 600)
    ctx.globalCompositeOperation = 'source-over';
  }

  _appendPolyline(ctx, coords) {
    for (let i = 0; i < coords.length; i++) {
      const p = this.map.latLngToContainerPoint(coords[i]);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
  }
}

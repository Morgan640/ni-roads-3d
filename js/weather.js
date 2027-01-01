/**
 * Live Weather fetcher (Open-Meteo, no API key needed) & atmospheric Canvas overlay.
 * Renders subtle falling rain, drizzle, heavy rain, lightning flashes, snow,
 * drifting fog bands, or soft sun glow directly over the map screen.
 */

const WMO_LABELS = {
  0: { condition: 'clear', label: 'Clear', icon: 'sun' },
  1: { condition: 'clear', label: 'Mainly Clear', icon: 'sun' },
  2: { condition: 'cloudy', label: 'Partly Cloudy', icon: 'cloud' },
  3: { condition: 'cloudy', label: 'Overcast', icon: 'cloud' },
  45: { condition: 'fog', label: 'Foggy', icon: 'fog' },
  48: { condition: 'fog', label: 'Rime Fog', icon: 'fog' },
  51: { condition: 'drizzle', label: 'Light Drizzle', icon: 'rain' },
  53: { condition: 'drizzle', label: 'Drizzle', icon: 'rain' },
  55: { condition: 'rain', label: 'Dense Drizzle', icon: 'rain' },
  56: { condition: 'drizzle', label: 'Freezing Drizzle', icon: 'rain' },
  57: { condition: 'rain', label: 'Freezing Drizzle', icon: 'rain' },
  61: { condition: 'rain', label: 'Light Rain', icon: 'rain' },
  63: { condition: 'rain', label: 'Rain', icon: 'rain' },
  65: { condition: 'heavy_rain', label: 'Heavy Rain', icon: 'heavy-rain' },
  66: { condition: 'rain', label: 'Freezing Rain', icon: 'rain' },
  67: { condition: 'heavy_rain', label: 'Heavy Freezing Rain', icon: 'heavy-rain' },
  71: { condition: 'snow', label: 'Light Snow', icon: 'snow' },
  73: { condition: 'snow', label: 'Snow', icon: 'snow' },
  75: { condition: 'snow', label: 'Heavy Snow', icon: 'snow' },
  77: { condition: 'snow', label: 'Snow Grains', icon: 'snow' },
  80: { condition: 'drizzle', label: 'Light Showers', icon: 'rain' },
  81: { condition: 'rain', label: 'Rain Showers', icon: 'rain' },
  82: { condition: 'heavy_rain', label: 'Heavy Showers', icon: 'heavy-rain' },
  85: { condition: 'snow', label: 'Snow Showers', icon: 'snow' },
  86: { condition: 'snow', label: 'Heavy Snow Showers', icon: 'snow' },
  95: { condition: 'thunder', label: 'Thunderstorm', icon: 'storm' },
  96: { condition: 'thunder', label: 'Thunderstorm + Hail', icon: 'storm' },
  99: { condition: 'thunder', label: 'Severe Storm', icon: 'storm' }
};

export class WeatherEngine {
  constructor(canvas, onWeatherChange) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onWeatherChange = onWeatherChange;
    this.enabled = true;
    this.override = 'live';
    this.liveData = { condition: 'cloudy', label: 'Local', temp: null, wind: null, isLive: false };
    this.activeCondition = 'cloudy';
    this.particles = [];
    this.ripples = [];
    this.clouds = [];
    this.windStreaks = [];
    this.fogBands = [];
    this.boltPoints = [];
    this.rafId = null;
    this.lastTime = 0;
    this.lightningAlpha = 0;
    this.boltAlpha = 0;
    this.nextLightning = 5 + Math.random() * 6;
    this.nextRipple = 0.08;
    this.ecoMode = false;
    this.paused = false;
    this.targetFrameMs = 33; // ~30fps saves significant GPU battery vs 60-120fps
    this.lastDrawTime = 0;
    this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    window.addEventListener('resize', () => this.resize());
    this.resize();
    this._seedParticles();
    this.startLoop();
  }

  resize() {
    const maxDpr = this.ecoMode ? 1.0 : 1.5;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setEcoMode(eco) {
    const next = Boolean(eco);
    if (this.ecoMode === next) return;
    this.ecoMode = next;
    this.targetFrameMs = next ? 56 : 33; // ~18fps eco vs ~30fps normal
    this.resize();
    this._seedParticles();
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (this.paused) {
      this.stopLoop();
      this.ctx.clearRect(0, 0, this.width, this.height);
    } else if (this.enabled) {
      this.startLoop();
    }
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.stopLoop();
      this.ctx.clearRect(0, 0, this.width, this.height);
    } else if (!this.paused) {
      this.startLoop();
    }
  }

  stopLoop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  setZoomLevel(zoom) {
    const z = Number(zoom) || 15;
    // Zoomed-in street view (>= 15.5) shows full falling snow/rain/sunbeams on screen;
    // high-altitude zoom-out gently softens the overlay so the map stays readable.
    const t = Math.max(0, Math.min(1, (z - 13.0) / 3.0));
    const opacity = (0.30 + t * 0.70).toFixed(2);
    if (this.canvas) {
      this.canvas.style.opacity = opacity;
    }
  }

  setOverride(mode = 'live') {
    const allowed = new Set(['live', 'clear', 'cloudy', 'fog', 'drizzle', 'rain', 'heavy_rain', 'snow', 'thunder']);
    this.override = allowed.has(mode) ? mode : 'live';
    this._applyActiveWeather();
  }

  isRaining() {
    return ['drizzle', 'rain', 'heavy_rain', 'thunder'].includes(this.activeCondition);
  }

  getDisplayInfo() {
    if (this.override && this.override !== 'live') {
      const labels = {
        clear: { label: 'Clear', icon: 'sun' },
        cloudy: { label: 'Cloudy', icon: 'cloud' },
        fog: { label: 'Foggy', icon: 'fog' },
        drizzle: { label: 'Drizzle', icon: 'rain' },
        rain: { label: 'Rain', icon: 'rain' },
        heavy_rain: { label: 'Heavy Rain', icon: 'heavy-rain' },
        snow: { label: 'Snow', icon: 'snow' },
        thunder: { label: 'Storm', icon: 'storm' }
      };
      const meta = labels[this.override] || { label: this.override, icon: 'cloud' };
      return {
        ...this.liveData,
        condition: this.override,
        label: meta.label,
        icon: meta.icon,
        isPreview: true
      };
    }
    return {
      ...this.liveData,
      isPreview: false
    };
  }

  _applyActiveWeather() {
    const info = this.getDisplayInfo();
    this.activeCondition = info.condition;
    this._seedParticles();
    if (this.onWeatherChange) {
      this.onWeatherChange(info);
    }
  }

  async fetchLiveWeather(lat = 54.5973, lng = -5.9301) {
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto`;
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const cur = data.current;
      const meta = WMO_LABELS[cur.weather_code] || { condition: 'cloudy', label: 'Overcast', icon: 'cloud' };
      this.liveData = {
        condition: meta.condition,
        label: meta.label,
        temp: Math.round(cur.temperature_2m),
        wind: Math.round(cur.wind_speed_10m),
        isLive: true
      };
    } catch (_) {
      // Keep last known live reading if temporarily offline
      if (!this.liveData.isLive) {
        this.liveData = {
          condition: 'cloudy',
          label: 'Offline',
          temp: null,
          wind: null,
          isLive: false
        };
      }
    }
    this._applyActiveWeather();
  }

  _seedParticles() {
    this.particles = [];
    this.ripples = [];
    this.clouds = [];
    this.windStreaks = [];
    this.fogBands = [];
    this.boltPoints = [];
    const c = this.activeCondition;
    const ecoScale = this.ecoMode ? 0.45 : 1;
    const windBoost = Math.min(2.2, Math.max(0.7, ((this.liveData.wind || 12) / 14)));

    if (c === 'clear') {
      // Warm sparkling sun motes floating across the overworld
      const count = Math.round(36 * ecoScale);
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          r: 1.2 + Math.random() * 2.6,
          vx: (8 + Math.random() * 14) * (Math.random() > 0.5 ? 1 : -1),
          vy: -6 - Math.random() * 12,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.25 + Math.random() * 0.45
        });
      }
      return;
    }

    if (c === 'cloudy') {
      // Drifting translucent cloud shadows across the ground (Pokémon GO signature!)
      const cloudCount = Math.max(2, Math.round(5 * ecoScale));
      for (let i = 0; i < cloudCount; i++) {
        this.clouds.push({
          x: Math.random() * (this.width + 260) - 130,
          y: this.height * (0.12 + (i / cloudCount) * 0.78) + (Math.random() - 0.5) * 50,
          rx: 120 + Math.random() * 140,
          ry: 48 + Math.random() * 44,
          speed: (14 + Math.random() * 14) * windBoost,
          alpha: 0.08 + Math.random() * 0.06
        });
      }
      // Gentle swirling breeze streaks
      const streakCount = Math.max(3, Math.round(8 * ecoScale));
      for (let i = 0; i < streakCount; i++) {
        this.windStreaks.push({
          x: Math.random() * this.width,
          y: this.height * (0.15 + Math.random() * 0.72),
          len: 55 + Math.random() * 75,
          speed: (85 + Math.random() * 65) * windBoost,
          wave: Math.random() * Math.PI * 2,
          amp: 5 + Math.random() * 8,
          alpha: 0.14 + Math.random() * 0.16
        });
      }
      return;
    }

    if (c === 'drizzle' || c === 'rain' || c === 'heavy_rain' || c === 'thunder') {
      const baseCount = c === 'drizzle' ? 62 : c === 'rain' ? 130 : c === 'heavy_rain' ? 210 : 240;
      const count = Math.round(baseCount * ecoScale);
      const speedBase = c === 'drizzle' ? 370 : c === 'rain' ? 540 : 720;
      const lenBase = c === 'drizzle' ? 13 : c === 'rain' ? 20 : 28;
      for (let i = 0; i < count; i++) {
        const depth = 0.55 + Math.random() * 0.75;
        this.particles.push({
          x: Math.random() * (this.width + 180) - 90,
          y: Math.random() * this.height,
          len: (lenBase + Math.random() * 12) * depth,
          speed: (speedBase + Math.random() * 180) * depth,
          drift: (c === 'drizzle' ? -52 : c === 'rain' ? -92 : -140) * windBoost * depth,
          width: (c === 'drizzle' ? 1.15 : 1.55) * depth,
          alpha: ((c === 'drizzle' ? 0.32 : c === 'rain' ? 0.44 : 0.54) + Math.random() * 0.18) * Math.min(1, depth)
        });
      }
      // Subtle passing cloud shadows during rain
      for (let i = 0; i < 3; i++) {
        this.clouds.push({
          x: Math.random() * this.width,
          y: this.height * (0.2 + i * 0.3),
          rx: 180 + Math.random() * 110,
          ry: 70 + Math.random() * 40,
          speed: (22 + Math.random() * 16) * windBoost,
          alpha: c === 'thunder' ? 0.14 : 0.08
        });
      }
      return;
    }

    if (c === 'snow') {
      const snowCount = Math.round(140 * ecoScale);
      for (let i = 0; i < snowCount; i++) {
        const depth = 0.5 + Math.random() * 1.0;
        this.particles.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          r: (2.0 + Math.random() * 3.4) * depth,
          speed: (36 + Math.random() * 48) * depth,
          drift: (16 + Math.random() * 20) * windBoost,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.45 + Math.random() * 0.48
        });
      }
      return;
    }

    if (c === 'fog') {
      for (let i = 0; i < 8; i++) {
        this.fogBands.push({
          x: Math.random() * (this.width + 200) - 100,
          y: (i / 8) * this.height + Math.random() * 70,
          w: this.width * (0.62 + Math.random() * 0.55),
          h: 130 + Math.random() * 120,
          speed: (12 + Math.random() * 16) * windBoost,
          alpha: 0.11 + Math.random() * 0.10
        });
      }
    }
  }

  _spawnLightningBolt() {
    const pts = [];
    let x = this.width * (0.18 + Math.random() * 0.64);
    let y = -10;
    pts.push({ x, y });
    const steps = 9;
    for (let i = 1; i <= steps; i++) {
      x += (Math.random() - 0.5) * 62;
      y = (i / steps) * (this.height * 0.58);
      pts.push({ x, y });
    }
    this.boltPoints = pts;
    this.boltAlpha = 0.92;
  }

  startLoop() {
    if (this.rafId || !this.enabled || this.paused) return;
    this.lastTime = performance.now();
    this.lastDrawTime = 0;
    const tick = (now) => {
      if (!this.enabled || this.paused) {
        this.rafId = null;
        return;
      }
      if (!document.hidden && now - this.lastDrawTime >= this.targetFrameMs) {
        const dt = Math.min(0.08, (now - this.lastTime) / 1000);
        this.lastTime = now;
        this.lastDrawTime = now;
        this.draw(dt, now / 1000);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _drawCloudShadows(ctx, dt) {
    for (let i = 0; i < this.clouds.length; i++) {
      const cl = this.clouds[i];
      cl.x += cl.speed * dt;
      if (cl.x - cl.rx > this.width + 80) {
        cl.x = -cl.rx - 40;
      }
      ctx.save();
      ctx.translate(cl.x, cl.y);
      ctx.scale(1, cl.ry / cl.rx);
      const g = ctx.createRadialGradient(0, 0, cl.rx * 0.1, 0, 0, cl.rx);
      g.addColorStop(0, `rgba(15, 23, 42, ${cl.alpha})`);
      g.addColorStop(0.58, `rgba(15, 23, 42, ${cl.alpha * 0.55})`);
      g.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, cl.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  draw(dt, t) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    if (!this.enabled || this.reducedMotion) return;

    const c = this.activeCondition;

    if (c === 'clear') {
      // Diagonal golden Pokémon GO sunbeams radiating from top-right sky
      const sx = this.width * 0.88;
      const sy = -this.height * 0.06;
      const sun = ctx.createRadialGradient(sx, sy, 12, sx, sy, this.width * 0.85);
      sun.addColorStop(0, 'rgba(255, 240, 175, 0.34)');
      sun.addColorStop(0.32, 'rgba(255, 224, 130, 0.14)');
      sun.addColorStop(1, 'rgba(255, 224, 130, 0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, this.width, this.height);

      // Subtle animated god-rays
      ctx.save();
      ctx.translate(sx, sy);
      for (let r = 0; r < 4; r++) {
        const angle = 2.15 + r * 0.24 + Math.sin(t * 0.35 + r * 1.4) * 0.05;
        const beamAlpha = 0.045 + 0.025 * Math.sin(t * 0.8 + r * 2.1);
        ctx.save();
        ctx.rotate(angle);
        const ray = ctx.createLinearGradient(0, 0, this.height * 1.15, 0);
        ray.addColorStop(0, `rgba(255, 246, 196, ${beamAlpha * 1.8})`);
        ray.addColorStop(1, 'rgba(255, 246, 196, 0)');
        ctx.fillStyle = ray;
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(this.height * 1.15, -72);
        ctx.lineTo(this.height * 1.15, 72);
        ctx.lineTo(0, 18);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Sparkling golden pollen / light motes
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.x += (p.vx + Math.sin(t * 0.7 + p.phase) * 10) * dt;
        p.y += p.vy * dt;
        if (p.y < -12) {
          p.y = this.height + 10;
          p.x = Math.random() * this.width;
        }
        if (p.x < -12) p.x = this.width + 10;
        if (p.x > this.width + 12) p.x = -10;
        const twinkle = 0.55 + 0.45 * Math.sin(t * 2.4 + p.phase);
        ctx.fillStyle = `rgba(255, 247, 198, ${p.alpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (c === 'cloudy') {
      this._drawCloudShadows(ctx, dt);
      // Soft swirling breeze ribbons (iconic Pokémon GO cloudy/windy look)
      ctx.lineCap = 'round';
      for (let i = 0; i < this.windStreaks.length; i++) {
        const w = this.windStreaks[i];
        w.x += w.speed * dt;
        if (w.x - w.len > this.width + 30) {
          w.x = -w.len - 20;
          w.y = this.height * (0.14 + Math.random() * 0.72);
        }
        const grad = ctx.createLinearGradient(w.x - w.len, w.y, w.x, w.y);
        grad.addColorStop(0, 'rgba(226, 242, 255, 0)');
        grad.addColorStop(0.55, `rgba(241, 248, 255, ${w.alpha})`);
        grad.addColorStop(1, 'rgba(226, 242, 255, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let s = 0; s <= 10; s++) {
          const frac = s / 10;
          const px = w.x - w.len + frac * w.len;
          const py = w.y + Math.sin(frac * Math.PI * 2 + w.wave + t * 1.6) * w.amp;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      return;
    }

    if (c === 'drizzle' || c === 'rain' || c === 'heavy_rain' || c === 'thunder') {
      // Cool atmospheric overcast wash + drifting storm shadows
      const washAlpha = c === 'drizzle' ? 0.05 : c === 'rain' ? 0.11 : 0.18;
      ctx.fillStyle = `rgba(18, 32, 54, ${washAlpha})`;
      ctx.fillRect(0, 0, this.width, this.height);
      this._drawCloudShadows(ctx, dt);

      // Spawn expanding ground water-ripple rings (Pokémon GO rain effect!)
      this.nextRipple -= dt;
      if (this.nextRipple <= 0 && this.ripples.length < (c === 'drizzle' ? 8 : 22)) {
        this.ripples.push({
          x: Math.random() * this.width,
          y: this.height * (0.24 + Math.random() * 0.72),
          r: 2,
          maxR: (c === 'drizzle' ? 14 : 20) + Math.random() * 14,
          alpha: c === 'drizzle' ? 0.28 : 0.42
        });
        this.nextRipple = c === 'drizzle' ? 0.19 : c === 'rain' ? 0.08 : 0.045;
      }

      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.r += 34 * dt;
        const life = 1 - rp.r / rp.maxR;
        if (life <= 0) {
          this.ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(219, 238, 255, ${rp.alpha * life})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Crisp angled rain streaks with depth parallax
      ctx.lineCap = 'round';
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.x += p.drift * dt;
        p.y += p.speed * dt;
        if (p.y > this.height + 30 || p.x < -100) {
          p.y = -24 - Math.random() * 60;
          p.x = Math.random() * (this.width + 180) - 20;
        }
        ctx.lineWidth = p.width;
        ctx.strokeStyle = `rgba(210, 232, 255, ${p.alpha})`;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.drift * 0.036, p.y + p.len);
        ctx.stroke();
      }

      if (c === 'thunder') {
        this.nextLightning -= dt;
        if (this.nextLightning <= 0) {
          this.lightningAlpha = 0.34 + Math.random() * 0.24;
          this._spawnLightningBolt();
          this.nextLightning = 4.5 + Math.random() * 8;
        }
        if (this.lightningAlpha > 0.01) {
          ctx.fillStyle = `rgba(220, 240, 255, ${this.lightningAlpha})`;
          ctx.fillRect(0, 0, this.width, this.height);
          this.lightningAlpha *= Math.pow(0.05, dt);
        }
        if (this.boltAlpha > 0.02 && this.boltPoints.length > 1) {
          ctx.save();
          ctx.strokeStyle = `rgba(240, 250, 255, ${this.boltAlpha})`;
          ctx.lineWidth = 2.6;
          ctx.shadowColor = '#7dd3fc';
          ctx.shadowBlur = 16;
          ctx.beginPath();
          this.boltPoints.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
          ctx.stroke();
          ctx.restore();
          this.boltAlpha *= Math.pow(0.015, dt);
        }
      }
      return;
    }

    if (c === 'snow') {
      // Crisp frosty top atmospheric glow
      const glow = ctx.createLinearGradient(0, 0, 0, this.height * 0.35);
      glow.addColorStop(0, 'rgba(214, 236, 255, 0.22)');
      glow.addColorStop(1, 'rgba(214, 236, 255, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, this.width, this.height * 0.35);

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.y += p.speed * dt;
        p.x += (Math.sin(t * 0.95 + p.phase) * p.drift + 10) * dt;
        if (p.y > this.height + 12) {
          p.y = -10;
          p.x = Math.random() * this.width;
        }
        if (p.x > this.width + 12) p.x = -10;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 1.45);
        g.addColorStop(0, `rgba(255, 255, 255, ${p.alpha})`);
        g.addColorStop(0.55, `rgba(226, 242, 255, ${p.alpha * 0.65})`);
        g.addColorStop(1, 'rgba(226, 242, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 1.45, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (c === 'fog') {
      ctx.fillStyle = 'rgba(203, 213, 225, 0.08)';
      ctx.fillRect(0, 0, this.width, this.height);
      for (let i = 0; i < this.fogBands.length; i++) {
        const b = this.fogBands[i];
        b.x += b.speed * dt;
        if (b.x - b.w * 0.5 > this.width + 60) {
          b.x = -b.w * 0.5 - 40;
        }
        const g = ctx.createRadialGradient(b.x, b.y, 12, b.x, b.y, b.w * 0.5);
        g.addColorStop(0, `rgba(226, 236, 244, ${b.alpha})`);
        g.addColorStop(0.6, `rgba(208, 220, 232, ${b.alpha * 0.5})`);
        g.addColorStop(1, 'rgba(208, 220, 232, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(b.x - b.w * 0.5, b.y - b.h * 0.5, b.w, b.h);
      }
    }
  }
}

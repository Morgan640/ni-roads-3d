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

export const WEATHER_MODES = [
  { id: 'live', label: 'Live (GPS)' },
  { id: 'clear', label: 'Clear' },
  { id: 'drizzle', label: 'Light Drizzle' },
  { id: 'rain', label: 'Rain' },
  { id: 'heavy_rain', label: 'Heavy Rain' },
  { id: 'thunder', label: 'Thunderstorm' },
  { id: 'snow', label: 'Snow' },
  { id: 'fog', label: 'Mist / Fog' }
];

const OVERRIDE_META = {
  clear: { condition: 'clear', label: 'Clear', temp: 14, wind: 11 },
  drizzle: { condition: 'drizzle', label: 'Light Drizzle', temp: 11, wind: 16 },
  rain: { condition: 'rain', label: 'Raining', temp: 9, wind: 22 },
  heavy_rain: { condition: 'heavy_rain', label: 'Heavy Rain', temp: 8, wind: 34 },
  thunder: { condition: 'thunder', label: 'Thunderstorm', temp: 10, wind: 42 },
  snow: { condition: 'snow', label: 'Snowing', temp: 0, wind: 18 },
  fog: { condition: 'fog', label: 'Misty Fog', temp: 7, wind: 6 }
};

export class WeatherEngine {
  constructor(canvas, onWeatherChange) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onWeatherChange = onWeatherChange;
    this.enabled = true;
    this.override = 'live';
    this.liveData = { condition: 'drizzle', label: 'Checking…', temp: null, wind: null, isLive: false };
    this.activeCondition = 'drizzle';
    this.particles = [];
    this.fogBands = [];
    this.rafId = null;
    this.lastTime = 0;
    this.lightningAlpha = 0;
    this.nextLightning = 6 + Math.random() * 7;
    this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    window.addEventListener('resize', () => this.resize());
    this.resize();
    this._seedParticles();
    this.startLoop();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.ctx.clearRect(0, 0, this.width, this.height);
    }
  }

  setOverride(mode) {
    this.override = mode || 'live';
    this._applyActiveWeather();
  }

  isRaining() {
    return ['drizzle', 'rain', 'heavy_rain', 'thunder'].includes(this.activeCondition);
  }

  getDisplayInfo() {
    if (this.override !== 'live' && OVERRIDE_META[this.override]) {
      return {
        ...OVERRIDE_META[this.override],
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
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&current=temperature_2m,weather_code,wind_speed_10m&timezone=Europe%2FLondon`;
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
      // Friendly NI fallback when offline
      this.liveData = {
        condition: 'drizzle',
        label: 'NI Mist (Offline)',
        temp: 9,
        wind: 14,
        isLive: false
      };
    }
    this._applyActiveWeather();
  }

  _seedParticles() {
    this.particles = [];
    this.fogBands = [];
    const c = this.activeCondition;

    if (c === 'drizzle' || c === 'rain' || c === 'heavy_rain' || c === 'thunder') {
      const count = c === 'drizzle' ? 48 : c === 'rain' ? 105 : c === 'heavy_rain' ? 175 : 210;
      const speedBase = c === 'drizzle' ? 320 : c === 'rain' ? 480 : 650;
      const lenBase = c === 'drizzle' ? 10 : c === 'rain' ? 16 : 22;
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: Math.random() * (this.width + 120) - 60,
          y: Math.random() * this.height,
          len: lenBase + Math.random() * 10,
          speed: speedBase + Math.random() * 190,
          drift: (c === 'drizzle' ? -38 : c === 'rain' ? -72 : -115) * (0.8 + Math.random() * 0.4),
          alpha: (c === 'drizzle' ? 0.14 : c === 'rain' ? 0.22 : 0.30) + Math.random() * 0.12
        });
      }
    } else if (c === 'snow') {
      for (let i = 0; i < 85; i++) {
        this.particles.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          r: 1.4 + Math.random() * 2.8,
          speed: 28 + Math.random() * 44,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.28 + Math.random() * 0.45
        });
      }
    } else if (c === 'fog') {
      for (let i = 0; i < 6; i++) {
        this.fogBands.push({
          x: Math.random() * this.width,
          y: (i / 6) * this.height + Math.random() * 80,
          w: this.width * (0.55 + Math.random() * 0.45),
          h: 120 + Math.random() * 110,
          speed: 8 + Math.random() * 14,
          alpha: 0.08 + Math.random() * 0.08
        });
      }
    }
  }

  startLoop() {
    if (this.rafId) return;
    this.lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.draw(dt, now / 1000);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  draw(dt, t) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    if (!this.enabled || this.reducedMotion) return;

    const c = this.activeCondition;

    if (c === 'clear') {
      // Very subtle warm top-right sunlight sheen
      const sun = ctx.createRadialGradient(this.width * 0.86, this.height * 0.08, 10, this.width * 0.86, this.height * 0.08, this.width * 0.5);
      sun.addColorStop(0, 'rgba(255, 226, 150, 0.14)');
      sun.addColorStop(1, 'rgba(255, 226, 150, 0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, this.width, this.height);
      return;
    }

    if (c === 'drizzle' || c === 'rain' || c === 'heavy_rain' || c === 'thunder') {
      // Gentle cool atmospheric wash for heavy rain / storm
      if (c === 'heavy_rain' || c === 'thunder') {
        ctx.fillStyle = 'rgba(18, 28, 42, 0.10)';
        ctx.fillRect(0, 0, this.width, this.height);
      }

      ctx.lineWidth = c === 'drizzle' ? 1 : 1.35;
      ctx.lineCap = 'round';
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.x += p.drift * dt;
        p.y += p.speed * dt;
        if (p.y > this.height + 24 || p.x < -80) {
          p.y = -20 - Math.random() * 60;
          p.x = Math.random() * (this.width + 140) - 20;
        }
        ctx.strokeStyle = `rgba(195, 220, 248, ${p.alpha})`;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.drift * 0.032, p.y + p.len);
        ctx.stroke();
      }

      if (c === 'thunder') {
        this.nextLightning -= dt;
        if (this.nextLightning <= 0) {
          this.lightningAlpha = 0.28 + Math.random() * 0.22;
          this.nextLightning = 5 + Math.random() * 9;
        }
        if (this.lightningAlpha > 0.01) {
          ctx.fillStyle = `rgba(225, 240, 255, ${this.lightningAlpha})`;
          ctx.fillRect(0, 0, this.width, this.height);
          this.lightningAlpha *= Math.pow(0.06, dt);
        }
      }
      return;
    }

    if (c === 'snow') {
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.y += p.speed * dt;
        p.x += Math.sin(t * 0.9 + p.phase) * 18 * dt;
        if (p.y > this.height + 10) {
          p.y = -8;
          p.x = Math.random() * this.width;
        }
        ctx.fillStyle = `rgba(240, 246, 255, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (c === 'fog') {
      for (let i = 0; i < this.fogBands.length; i++) {
        const b = this.fogBands[i];
        b.x += b.speed * dt;
        if (b.x - b.w * 0.5 > this.width) {
          b.x = -b.w * 0.5;
        }
        const g = ctx.createRadialGradient(b.x, b.y, 10, b.x, b.y, b.w * 0.5);
        g.addColorStop(0, `rgba(210, 218, 228, ${b.alpha})`);
        g.addColorStop(1, 'rgba(210, 218, 228, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(b.x - b.w * 0.5, b.y - b.h * 0.5, b.w, b.h);
      }
    }
  }
}

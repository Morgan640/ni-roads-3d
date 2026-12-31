/**
 * Device sensors manager:
 * - GPS watchPosition tracking
 * - Real-time Compass heading via DeviceOrientationEvent (with iOS permission flow)
 * - Upside-down phone detection for automatic OLED Battery Saver mode
 */

/** Shortest signed angular delta from `fromDeg` to `toDeg` in [-180, 180) */
export function shortestAngleDelta(fromDeg, toDeg) {
  return ((((toDeg - fromDeg) % 360) + 540) % 360) - 180;
}

export class SensorManager {
  constructor({ onPosition, onHeading, onUpsideDownChange, onGpsStatus }) {
    this.onPosition = onPosition;
    this.onHeading = onHeading;
    this.onUpsideDownChange = onUpsideDownChange;
    this.onGpsStatus = onGpsStatus;

    this.watchId = null;
    this.orientationBound = false;
    this.upsideDownAutoEnabled = true;
    this.isCurrentlyUpsideDown = false;
    this.upsideDownTimer = null;
    this.hasDeviceHeading = false;
    this.hasAbsoluteOrientation = false;
    this.smoothedHeading = null;
    this.lastHeadingEmitMs = 0;
  }

  setBatterySaverAuto(enabled) {
    this.upsideDownAutoEnabled = Boolean(enabled);
  }

  _emitSmoothedHeading(rawDeg) {
    const normalized = ((rawDeg % 360) + 360) % 360;
    const now = performance.now ? performance.now() : Date.now();
    if (this.smoothedHeading === null) {
      this.smoothedHeading = normalized;
      this.lastHeadingEmitMs = now;
      this.hasDeviceHeading = true;
      this.onHeading?.(normalized);
      return;
    }

    const delta = shortestAngleDelta(this.smoothedHeading, normalized);
    // Ignore tiny magnetic micro-jitter under 1.5 degrees
    if (Math.abs(delta) < 1.5) return;

    // Gentle low-pass circular filter (0.14) eliminates compass flicking
    this.smoothedHeading = ((this.smoothedHeading + delta * 0.14) % 360 + 360) % 360;
    if (now - this.lastHeadingEmitMs < 60) return; // ~16 Hz smooth glide
    this.lastHeadingEmitMs = now;
    this.hasDeviceHeading = true;
    this.onHeading?.(this.smoothedHeading);
  }

  startGps() {
    if (!('geolocation' in navigator)) {
      this.onGpsStatus?.('unsupported');
      return false;
    }
    if (this.watchId !== null) return true;
    this.onGpsStatus?.('searching');

    this.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        this.onGpsStatus?.('active');
        const rawSpeed = pos.coords ? pos.coords.speed : null;
        const speedMs = typeof rawSpeed === 'number' && Number.isFinite(rawSpeed) && rawSpeed >= 0
          ? rawSpeed
          : null;
        this.onPosition?.({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          speedMs,
          speedKmh: speedMs !== null ? speedMs * 3.6 : null,
          heading: pos.coords.heading,
          timestamp: typeof pos.timestamp === 'number' && Number.isFinite(pos.timestamp)
            ? pos.timestamp
            : Date.now()
        });
      },
      (err) => {
        if (err.code === 1) this.onGpsStatus?.('denied');
        else this.onGpsStatus?.('unavailable');
      },
      {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 15000
      }
    );
    return true;
  }

  stopGps() {
    if (this.watchId !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
      this.onGpsStatus?.('off');
    }
  }

  /**
   * Request DeviceOrientation permission on iOS 13+ or attach listeners directly on Android/desktop.
   */
  async enableOrientation() {
    if (this.orientationBound) return true;

    try {
      if (
        typeof DeviceOrientationEvent !== 'undefined' &&
        typeof DeviceOrientationEvent.requestPermission === 'function'
      ) {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== 'granted') return false;
      }
    } catch (_) {
      return false;
    }

    const handleOrientation = (ev) => {
      // Prevent Android dual-event conflict (absolute vs relative flipping the needle!)
      if (ev.type === 'deviceorientationabsolute' && ev.absolute === true) {
        this.hasAbsoluteOrientation = true;
      } else if (ev.type === 'deviceorientation' && this.hasAbsoluteOrientation) {
        // Still allow upside-down beta check below, just don't overwrite compass heading
        this._checkUpsideDown(ev);
        return;
      }

      // 1. Compass heading (0 = North, 90 = East, 180 = South, 270 = West)
      let heading = null;
      if (typeof ev.webkitCompassHeading === 'number' && !Number.isNaN(ev.webkitCompassHeading)) {
        // Ignore uncalibrated negative accuracy readings on iOS
        if (typeof ev.webkitCompassAccuracy !== 'number' || ev.webkitCompassAccuracy >= 0) {
          heading = ev.webkitCompassHeading;
        }
      } else if (ev.absolute === true && typeof ev.alpha === 'number' && !Number.isNaN(ev.alpha)) {
        heading = (360 - ev.alpha) % 360;
      }
      if (heading !== null) {
        this._emitSmoothedHeading(heading);
      }

      this._checkUpsideDown(ev);
    };

    window.addEventListener('deviceorientationabsolute', handleOrientation, true);
    window.addEventListener('deviceorientation', handleOrientation, true);
    this.orientationBound = true;
    return true;
  }

  _checkUpsideDown(ev) {
    if (!this.upsideDownAutoEnabled) return;
    const beta = typeof ev.beta === 'number' ? ev.beta : null;
    if (beta === null) return;

    const looksUpsideDown = beta <= -115 || beta >= 145;
    if (looksUpsideDown !== this.isCurrentlyUpsideDown) {
      clearTimeout(this.upsideDownTimer);
      this.upsideDownTimer = setTimeout(() => {
        this.isCurrentlyUpsideDown = looksUpsideDown;
        this.onUpsideDownChange?.(looksUpsideDown);
      }, 650);
    } else {
      clearTimeout(this.upsideDownTimer);
    }
  }
}

/** Calculate bearing in degrees between two [lat, lng] coordinates */
export function bearingBetween(a, b) {
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const dLng = toRad(b[1] - a[1]);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/** Haversine distance in kilometers between two [lat, lng] points */
export function distanceKm(a, b) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export const SPEED_WARN_MS = 6.7;       // ~15 mph
export const SPEED_RESET_MS = 2.2352;   // 5 mph — re-arms warning after slowing down
export const SPEED_SUSTAIN_MS = 3000;   // 3 consecutive seconds above threshold

/**
 * Safety speed monitor that ignores null/invalid GPS speeds, requires speed > 15 mph (6.7 m/s)
 * sustained for >= 3 consecutive seconds across at least 2 readings (to prevent GPS drift spikes),
 * and supports "I'm a Passenger" dismissal until speed drops below 5 mph (or session end).
 */
export class SpeedSafetyMonitor {
  constructor({
    warnMs = SPEED_WARN_MS,
    resetMs = SPEED_RESET_MS,
    sustainMs = SPEED_SUSTAIN_MS,
    onChange = null
  } = {}) {
    this.warnMs = warnMs;
    this.resetMs = resetMs;
    this.sustainMs = sustainMs;
    this.onChange = onChange;

    this.highSpeedSinceMs = null;
    this.highSpeedSamples = 0;
    this.passengerDismissed = false;
    this.modalVisible = false;
    this.lastSpeedMs = null;
  }

  update(speedMs, nowMs = Date.now()) {
    // Ignore null, undefined, NaN, or negative speeds gracefully
    if (typeof speedMs !== 'number' || !Number.isFinite(speedMs) || speedMs < 0) {
      return { visible: this.modalVisible, changed: false, speedMs: this.lastSpeedMs };
    }

    const t = typeof nowMs === 'number' && Number.isFinite(nowMs) ? nowMs : Date.now();
    this.lastSpeedMs = speedMs;
    let changed = false;

    if (speedMs < this.resetMs) {
      // Dropped below 5 mph: reset timer, re-arm passenger dismissal, auto-clear modal
      this.highSpeedSinceMs = null;
      this.highSpeedSamples = 0;
      this.passengerDismissed = false;
      if (this.modalVisible) {
        this.modalVisible = false;
        changed = true;
      }
    } else if (speedMs > this.warnMs) {
      if (this.highSpeedSinceMs === null) {
        this.highSpeedSinceMs = t;
        this.highSpeedSamples = 1;
      } else {
        this.highSpeedSamples += 1;
      }
      const sustainedMs = t - this.highSpeedSinceMs;
      if (!this.passengerDismissed && this.highSpeedSamples >= 2 && sustainedMs >= this.sustainMs) {
        if (!this.modalVisible) {
          this.modalVisible = true;
          changed = true;
        }
      }
    } else {
      // Between 5 mph and 15 mph: not consecutively exceeding 15 mph
      this.highSpeedSinceMs = null;
      this.highSpeedSamples = 0;
    }

    const snapshot = { visible: this.modalVisible, changed, speedMs };
    if (changed && this.onChange) this.onChange(snapshot);
    return snapshot;
  }

  dismissAsPassenger() {
    this.passengerDismissed = true;
    const changed = this.modalVisible;
    this.modalVisible = false;
    this.highSpeedSinceMs = null;
    this.highSpeedSamples = 0;
    const snapshot = { visible: false, changed, speedMs: this.lastSpeedMs };
    if (changed && this.onChange) this.onChange(snapshot);
    return snapshot;
  }

  reset() {
    this.highSpeedSinceMs = null;
    this.highSpeedSamples = 0;
    this.passengerDismissed = false;
    const changed = this.modalVisible;
    this.modalVisible = false;
    this.lastSpeedMs = null;
    const snapshot = { visible: false, changed, speedMs: null };
    if (changed && this.onChange) this.onChange(snapshot);
    return snapshot;
  }
}

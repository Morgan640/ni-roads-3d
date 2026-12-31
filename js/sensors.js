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
  constructor({ onPosition, onHeading, onUpsideDownChange, onGpsStatus, onRawSpeed }) {
    this.onPosition = onPosition;
    this.onHeading = onHeading;
    this.onUpsideDownChange = onUpsideDownChange;
    this.onGpsStatus = onGpsStatus;
    this.onRawSpeed = onRawSpeed;

    this.watchId = null;
    this.orientationBound = false;
    this.upsideDownAutoEnabled = true;
    this.isCurrentlyUpsideDown = false;
    this.upsideDownTimer = null;
    this.hasDeviceHeading = false;
    this.hasAbsoluteOrientation = false;
    this.smoothedHeading = null;
    this.lastHeadingEmitMs = 0;
    this.ecoMode = false;
    this.gpsFilter = new GpsDriftFilter();
  }

  setBatterySaverAuto(enabled) {
    this.upsideDownAutoEnabled = Boolean(enabled);
  }

  setEcoMode(eco) {
    this.ecoMode = Boolean(eco);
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
    const minInterval = this.ecoMode ? 120 : 60;
    if (now - this.lastHeadingEmitMs < minInterval) return;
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
        const ts = typeof pos.timestamp === 'number' && Number.isFinite(pos.timestamp)
          ? pos.timestamp
          : Date.now();
        this.onRawSpeed?.(speedMs, ts);
        const filtered = this.gpsFilter.update({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          speedMs,
          timestamp: ts
        });
        if (!filtered) return; // Rejected poor-accuracy or teleport spike

        this.onPosition?.({
          lat: filtered.lat,
          lng: filtered.lng,
          rawLat: pos.coords.latitude,
          rawLng: pos.coords.longitude,
          accuracy: filtered.accuracy,
          isStationary: filtered.isStationary,
          speedMs,
          speedKmh: speedMs !== null ? speedMs * 3.6 : null,
          heading: pos.coords.heading,
          timestamp: ts
        });
      },
      (err) => {
        if (err.code === 1) this.onGpsStatus?.('denied');
        else this.onGpsStatus?.('unavailable');
      },
      {
        enableHighAccuracy: true,
        maximumAge: 1000,
        timeout: 12000
      }
    );
    return true;
  }

  stopGps() {
    if (this.watchId !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
      this.gpsFilter.reset();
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

/**
 * Tight GPS Drift Filter:
 * - Rejects inaccurate fixes (> 65m cold start, > 35m once locked).
 * - Rejects sudden GPS teleport spikes (> 45 m/s implied speed) unless sustained 3x.
 * - Uses accuracy-weighted exponential/Kalman-like smoothing.
 * - Locks position inside a stationary dead-zone so standing still produces zero jitter
 *   and zero phantom distance.
 */
export class GpsDriftFilter {
  constructor({
    coldMaxAccuracyM = 65,
    lockedMaxAccuracyM = 35,
    maxJumpSpeedMs = 45,
    minDeadZoneM = 5.5,
    stationarySpeedMs = 0.6
  } = {}) {
    this.coldMaxAccuracyM = coldMaxAccuracyM;
    this.lockedMaxAccuracyM = lockedMaxAccuracyM;
    this.maxJumpSpeedMs = maxJumpSpeedMs;
    this.minDeadZoneM = minDeadZoneM;
    this.stationarySpeedMs = stationarySpeedMs;
    this.reset();
  }

  reset() {
    this.anchor = null;      // { lat, lng, accuracy, timestamp }
    this.smoothed = null;    // { lat, lng, accuracy, timestamp }
    this.jumpCount = 0;
  }

  update({ lat, lng, accuracy = 15, speedMs = null, timestamp = Date.now() }) {
    if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return null;
    }
    const acc = typeof accuracy === 'number' && Number.isFinite(accuracy) && accuracy > 0 ? accuracy : 18;
    const ts = typeof timestamp === 'number' && Number.isFinite(timestamp) ? timestamp : Date.now();

    // Cold start: accept first reasonably accurate reading
    if (!this.smoothed) {
      if (acc > this.coldMaxAccuracyM) return null;
      this.smoothed = { lat, lng, accuracy: acc, timestamp: ts };
      this.anchor = { lat, lng, accuracy: acc, timestamp: ts };
      this.jumpCount = 0;
      return { lat, lng, accuracy: acc, isStationary: true };
    }

    // Drop poor-accuracy scatter fixes once locked
    if (acc > this.lockedMaxAccuracyM) {
      return null;
    }

    const dtSec = Math.max(0.25, Math.min(30, (ts - this.smoothed.timestamp) / 1000));
    const distFromSmoothM = distanceKm([this.smoothed.lat, this.smoothed.lng], [lat, lng]) * 1000;
    const impliedSpeedMs = distFromSmoothM / dtSec;

    // Reject impossible teleport spikes (unless confirmed by 3 consecutive fixes)
    if (impliedSpeedMs > this.maxJumpSpeedMs && distFromSmoothM > 35) {
      this.jumpCount += 1;
      if (this.jumpCount < 3) {
        return null;
      }
      // Confirmed relocation (e.g. reopened in another town) — re-anchor cleanly
      this.jumpCount = 0;
      this.smoothed = { lat, lng, accuracy: acc, timestamp: ts };
      this.anchor = { lat, lng, accuracy: acc, timestamp: ts };
      return { lat, lng, accuracy: acc, isStationary: false };
    }
    this.jumpCount = 0;

    // Stationary dead-zone: suppress small GPS wobble around the anchor
    const distFromAnchorM = distanceKm([this.anchor.lat, this.anchor.lng], [lat, lng]) * 1000;
    const deadZoneM = Math.max(this.minDeadZoneM, Math.min(14, acc * 0.48));
    const speedLooksStill = speedMs === null || speedMs < this.stationarySpeedMs;

    if (distFromAnchorM < deadZoneM && speedLooksStill) {
      // Gently refine the anchor only if the new reading has strictly better accuracy
      if (acc < this.anchor.accuracy) {
        this.anchor = {
          lat: this.anchor.lat * 0.7 + lat * 0.3,
          lng: this.anchor.lng * 0.7 + lng * 0.3,
          accuracy: acc,
          timestamp: ts
        };
      }
      this.smoothed.timestamp = ts;
      return {
        lat: this.anchor.lat,
        lng: this.anchor.lng,
        accuracy: Math.min(this.anchor.accuracy, acc),
        isStationary: true
      };
    }

    // Accuracy-weighted adaptive smoothing (tighter when accurate, calmer when noisy)
    const accFactor = Math.max(0.6, acc / 6.0);
    const baseGain = dtSec / (dtSec + accFactor);
    const speedBoost = speedMs !== null && speedMs > 1.8 ? 0.16 : 0;
    const alpha = Math.max(0.16, Math.min(0.76, baseGain + speedBoost));

    const nextLat = this.smoothed.lat + (lat - this.smoothed.lat) * alpha;
    const nextLng = this.smoothed.lng + (lng - this.smoothed.lng) * alpha;
    this.smoothed = { lat: nextLat, lng: nextLng, accuracy: acc, timestamp: ts };
    this.anchor = { lat: nextLat, lng: nextLng, accuracy: acc, timestamp: ts };

    return { lat: nextLat, lng: nextLng, accuracy: acc, isStationary: false };
  }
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

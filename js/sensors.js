/**
 * Device sensors manager:
 * - GPS watchPosition tracking
 * - Real-time Compass heading via DeviceOrientationEvent (with iOS permission flow)
 * - Upside-down phone detection for automatic OLED Battery Saver mode
 */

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
  }

  setBatterySaverAuto(enabled) {
    this.upsideDownAutoEnabled = Boolean(enabled);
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
        this.onPosition?.({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          speedKmh: pos.coords.speed ? Math.max(0, pos.coords.speed * 3.6) : 0,
          heading: pos.coords.heading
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
      // 1. Compass heading (0 = North, 90 = East, 180 = South, 270 = West)
      let heading = null;
      if (typeof ev.webkitCompassHeading === 'number' && !Number.isNaN(ev.webkitCompassHeading)) {
        heading = ev.webkitCompassHeading;
      } else if (typeof ev.alpha === 'number' && !Number.isNaN(ev.alpha)) {
        heading = (360 - ev.alpha) % 360;
      }
      if (heading !== null) {
        this.hasDeviceHeading = true;
        this.onHeading?.(heading);
      }

      // 2. Upside-down phone detection for OLED Battery Saver mode
      if (!this.upsideDownAutoEnabled) return;
      const beta = typeof ev.beta === 'number' ? ev.beta : null;
      if (beta === null) return;

      // When held normally upright portrait: beta is ~ +45 to +90.
      // When flipped upside down (portrait inverted) or face down on seat: beta <= -45 or |beta| >= 135
      const looksUpsideDown = beta <= -115 || beta >= 145;

      if (looksUpsideDown !== this.isCurrentlyUpsideDown) {
        clearTimeout(this.upsideDownTimer);
        this.upsideDownTimer = setTimeout(() => {
          this.isCurrentlyUpsideDown = looksUpsideDown;
          this.onUpsideDownChange?.(looksUpsideDown);
        }, 650); // debounce to ignore brief bumps while driving
      } else {
        clearTimeout(this.upsideDownTimer);
      }
    };

    window.addEventListener('deviceorientationabsolute', handleOrientation, true);
    window.addEventListener('deviceorientation', handleOrientation, true);
    this.orientationBound = true;
    return true;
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

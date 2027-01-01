/**
 * NI Roads 3D — Client-Side Security & Account Manager
 * Uses Web Crypto API (PBKDF2-SHA256, 210,000 iterations, random 16-byte salts)
 * so plaintext passwords and recovery codes are NEVER stored.
 *
 * Includes:
 * - Sign Up with email, display name, password strength validation & one-time Recovery Code
 * - Log In with rate-limiting / brute-force lockout protection
 * - Forgot Password reset verified via Recovery Code (rotates code on reset)
 * - Persistent session (stays logged in across reloads until explicit Log Out)
 * - Safe XSS escaping helper
 * - Lossless progress merge so signing in or up NEVER loses explored roads
 */

const USERS_KEY = 'ni_roads_users_v1';
const SESSION_KEY = 'ni_roads_auth_session_v1';
const GUEST_DISMISSED_KEY = 'ni_roads_guest_dismissed_v1';
const ACCOUNT_STATE_PREFIX = 'ni_roads_acct_state_v1_';
const LOCKOUT_KEY = 'ni_roads_login_lockout_v1';

const PBKDF2_ITERATIONS = 210000;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_BASE_MS = 30 * 1000; // 30s base lockout with exponential backoff after 5 failed tries

const COMMON_WEAK_PASSWORDS = new Set([
  'password', 'password1', 'password123', '12345678', '123456789', '1234567890',
  'qwerty123', 'qwertyui', 'letmein1', 'iloveyou', 'admin123', 'welcome1',
  'football', 'monkey123', 'sunshine', 'princess', 'passw0rd', 'abc12345',
  'ballymena', 'niroads1', 'niroads123'
]);

const enc = new TextEncoder();

function assertWebCrypto() {
  if (
    typeof crypto === 'undefined' ||
    !crypto.subtle ||
    typeof crypto.getRandomValues !== 'function'
  ) {
    throw new Error('Secure sign-in requires HTTPS or localhost in this browser.');
  }
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(aHex, bHex) {
  if (typeof aHex !== 'string' || typeof bHex !== 'string' || aHex.length !== bHex.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < aHex.length; i++) {
    diff |= aHex.charCodeAt(i) ^ bHex.charCodeAt(i);
  }
  return diff === 0;
}

function randomHex(byteLen = 16) {
  const arr = new Uint8Array(byteLen);
  crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

async function sha256Hex(value) {
  assertWebCrypto();
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(String(value)));
  return bytesToHex(new Uint8Array(digest));
}

function isHexToken(token) {
  return typeof token === 'string' && /^[0-9a-f]{64}$/i.test(token);
}

/** Generate a human-readable 16-char recovery code (unambiguous alphabet) */
export function generateRecoveryCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let raw = '';
  for (let i = 0; i < 16; i++) {
    raw += alphabet[bytes[i] % alphabet.length];
  }
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}`;
}

function normalizeRecoveryCode(code) {
  return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function isValidEmail(email) {
  const clean = normalizeEmail(email);
  return clean.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean);
}

export function evaluatePasswordStrength(pw, email = '') {
  const s = String(pw || '');
  const lower = s.toLowerCase();
  const cleanEmail = normalizeEmail(email);
  const localPart = cleanEmail.split('@')[0] || '';

  if (s.length < 8) return { score: 0, label: 'Min 8 characters', ok: false };
  if (/^(.)\1+$/.test(s)) return { score: 0, label: 'Too repetitive — mix characters', ok: false };
  if (COMMON_WEAK_PASSWORDS.has(lower)) return { score: 0, label: 'Too common — pick a stronger password', ok: false };
  if (cleanEmail && (lower === cleanEmail || (localPart.length >= 4 && lower === localPart))) {
    return { score: 0, label: 'Avoid using your email as password', ok: false };
  }

  let score = 0;
  if (s.length >= 8) score++;
  if (s.length >= 12) score++;
  if (/[a-z]/.test(s) && /[A-Z]/.test(s)) score++;
  if (/\d/.test(s)) score++;
  if (/[^A-Za-z0-9]/.test(s)) score++;
  if (score <= 2) return { score: 1, label: 'Fair', ok: true };
  if (score === 3) return { score: 2, label: 'Good', ok: true };
  return { score: 3, label: 'Strong', ok: true };
}

async function hashSecret(secret, saltHex) {
  assertWebCrypto();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: hexToBytes(saltHex),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(derived));
}

function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((u) => u && typeof u === 'object' && typeof u.id === 'string' && typeof u.email === 'string') : [];
  } catch (_) {
    return [];
  }
}

function saveUsers(users) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch (_) {
    throw new Error('Could not save account on this device (storage full or blocked).');
  }
}

function getLockoutState() {
  try {
    const raw = localStorage.getItem(LOCKOUT_KEY);
    if (!raw) return { attempts: 0, lockUntil: 0 };
    const parsed = JSON.parse(raw);
    return {
      attempts: Number.isFinite(parsed?.attempts) ? parsed.attempts : 0,
      lockUntil: Number.isFinite(parsed?.lockUntil) ? parsed.lockUntil : 0
    };
  } catch (_) {
    return { attempts: 0, lockUntil: 0 };
  }
}

function setLockoutState(st) {
  try {
    localStorage.setItem(LOCKOUT_KEY, JSON.stringify(st));
  } catch (_) {}
}

export function getLockoutRemainingSec() {
  const st = getLockoutState();
  const rem = st.lockUntil - Date.now();
  return rem > 0 ? Math.ceil(rem / 1000) : 0;
}

function recordFailedAttempt() {
  const st = getLockoutState();
  const attempts = (st.attempts || 0) + 1;
  let lockUntil = st.lockUntil || 0;
  if (attempts >= MAX_FAILED_ATTEMPTS) {
    const mult = Math.min(8, Math.pow(2, attempts - MAX_FAILED_ATTEMPTS));
    lockUntil = Date.now() + LOCKOUT_BASE_MS * mult;
  }
  setLockoutState({ attempts, lockUntil });
  return getLockoutRemainingSec();
}

function clearFailedAttempts() {
  setLockoutState({ attempts: 0, lockUntil: 0 });
}

function clearGuestDismissed() {
  try {
    sessionStorage.removeItem(GUEST_DISMISSED_KEY);
  } catch (_) {}
  try {
    localStorage.removeItem(GUEST_DISMISSED_KEY);
  } catch (_) {}
}

function formatSession(user, token, createdAt) {
  return {
    userId: user.id,
    email: user.email,
    displayName: user.displayName,
    token,
    createdAt
  };
}

export function getActiveSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const sess = JSON.parse(raw);
    if (!sess || typeof sess.userId !== 'string' || !isHexToken(sess.token)) return null;
    const user = loadUsers().find((u) => u.id === sess.userId);
    if (!user) return null;
    if (typeof user.sessionIssuedAt === 'number' && sess.createdAt !== user.sessionIssuedAt) {
      return null;
    }
    return formatSession(user, sess.token, sess.createdAt);
  } catch (_) {
    return null;
  }
}

/**
 * Cryptographically verify the active session token hash against the stored user record.
 * Seamlessly upgrades legacy sessions (created before sessionTokenHash existed)
 * so logged-in users stay logged in.
 */
export async function verifyActiveSession() {
  const sess = getActiveSession();
  if (!sess) return null;
  try {
    const users = loadUsers();
    const idx = users.findIndex((u) => u.id === sess.userId);
    if (idx === -1) {
      logoutUser();
      return null;
    }
    const user = users[idx];
    const tokenHash = await sha256Hex(sess.token);
    if (typeof user.sessionTokenHash === 'string' && user.sessionTokenHash.length === 64) {
      if (!constantTimeEqual(tokenHash, user.sessionTokenHash)) {
        logoutUser();
        return null;
      }
      return sess;
    }
    // Upgrade legacy session from earlier build without logging the user out
    users[idx] = {
      ...user,
      sessionTokenHash: tokenHash,
      sessionIssuedAt: sess.createdAt
    };
    saveUsers(users);
    return sess;
  } catch (_) {
    return sess;
  }
}

async function createSession(user, usersList = null) {
  const token = randomHex(32);
  const createdAt = Date.now();
  const tokenHash = await sha256Hex(token);

  const users = usersList || loadUsers();
  const idx = users.findIndex((u) => u.id === user.id);
  if (idx !== -1) {
    users[idx] = {
      ...users[idx],
      sessionTokenHash: tokenHash,
      sessionIssuedAt: createdAt
    };
    saveUsers(users);
  }

  const session = {
    userId: user.id,
    token,
    createdAt
  };
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch (_) {
    throw new Error('Could not save session on this device (storage full or blocked).');
  }
  clearGuestDismissed();
  return formatSession(user, token, createdAt);
}

export function isGuestDismissed() {
  try {
    return sessionStorage.getItem(GUEST_DISMISSED_KEY) === '1';
  } catch (_) {
    return false;
  }
}

export function dismissAuthAsGuest() {
  try {
    sessionStorage.setItem(GUEST_DISMISSED_KEY, '1');
  } catch (_) {}
}

export function logoutUser() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) {
      const sess = JSON.parse(raw);
      if (sess?.userId) {
        const users = loadUsers();
        const idx = users.findIndex((u) => u.id === sess.userId);
        if (idx !== -1) {
          const updated = { ...users[idx] };
          delete updated.sessionTokenHash;
          delete updated.sessionIssuedAt;
          users[idx] = updated;
          saveUsers(users);
        }
      }
    }
  } catch (_) {}
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch (_) {}
  clearGuestDismissed();
}

/**
 * Permanently delete an explorer account and its saved progress on this device
 * (required by Apple App Store Guideline 5.1.1(v) and Google Play User Data Policy).
 */
export function deleteAccount(userId) {
  if (!userId) return false;
  try {
    const users = loadUsers().filter((u) => u.id !== userId);
    saveUsers(users);
    localStorage.removeItem(ACCOUNT_STATE_PREFIX + userId);
    const rawSess = localStorage.getItem(SESSION_KEY);
    if (rawSess) {
      const sess = JSON.parse(rawSess);
      if (sess?.userId === userId) {
        localStorage.removeItem(SESSION_KEY);
      }
    }
    clearGuestDismissed();
    return true;
  } catch (_) {
    return false;
  }
}

export function saveAccountState(userId, state) {
  if (!userId || !state) return false;
  try {
    const copy = { ...state };
    if (Array.isArray(copy.revealedPoints) && copy.revealedPoints.length > 4500) {
      copy.revealedPoints = copy.revealedPoints.slice(-4500);
    }
    localStorage.setItem(ACCOUNT_STATE_PREFIX + userId, JSON.stringify(copy));
    return true;
  } catch (err) {
    console.warn('Could not save account state:', err);
    return false;
  }
}

export function loadAccountState(userId) {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(ACCOUNT_STATE_PREFIX + userId);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (_) {
    return null;
  }
}

function safeStringArray(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.filter((v) => typeof v === 'string' && v.length > 0 && v.length <= 160);
}

/**
 * Losslessly merge two exploration states (e.g. Guest progress + Account progress)
 * so logging in or signing up NEVER loses any explored road, landmark, or achievement,
 * while preventing blank guest defaults from overwriting saved account settings.
 */
export function mergeStates(accountState, guestState) {
  if (!accountState || typeof accountState !== 'object') return guestState;
  if (!guestState || typeof guestState !== 'object') return accountState;

  const union = (a, b) => Array.from(new Set([...safeStringArray(a), ...safeStringArray(b)]));

  // Merge roadProgress index arrays per road ID
  const roadProgress = Object.create(null);
  const mergeProgressMap = (src) => {
    if (!src || typeof src !== 'object') return;
    for (const [roadId, indices] of Object.entries(src)) {
      if (roadId === '__proto__' || roadId === 'constructor' || roadId === 'prototype') continue;
      if (!Array.isArray(indices)) continue;
      const clean = indices.filter((n) => Number.isInteger(n) && n >= 0 && n < 100000);
      const prev = roadProgress[roadId] || [];
      roadProgress[roadId] = Array.from(new Set([...prev, ...clean]));
    }
  };
  mergeProgressMap(accountState.roadProgress);
  mergeProgressMap(guestState.roadProgress);

  // Dedupe valid revealedPoints to 5 decimals
  const seenPts = new Set();
  const revealedPoints = [];
  const allPts = [
    ...(Array.isArray(accountState.revealedPoints) ? accountState.revealedPoints : []),
    ...(Array.isArray(guestState.revealedPoints) ? guestState.revealedPoints : [])
  ];
  for (const pt of allPts) {
    if (!Array.isArray(pt) || pt.length < 2) continue;
    const lat = Number(pt[0]);
    const lng = Number(pt[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) continue;
    const rad = Number.isFinite(Number(pt[2])) ? Number(pt[2]) : 75;
    const key = `${lat.toFixed(5)},${lng.toFixed(5)}`;
    if (!seenPts.has(key)) {
      seenPts.add(key);
      revealedPoints.push([lat, lng, rad]);
    }
  }

  // Pick latest daily challenge metadata without losing completion status
  const acctDate = typeof accountState.dailyChallengeDate === 'string' ? accountState.dailyChallengeDate : '';
  const guestDate = typeof guestState.dailyChallengeDate === 'string' ? guestState.dailyChallengeDate : '';
  let dailyChallengeDate = acctDate || guestDate || null;
  let dailyChallengeRoadId = accountState.dailyChallengeRoadId || guestState.dailyChallengeRoadId || null;
  let dailyChallengeDone = Boolean(accountState.dailyChallengeDone || guestState.dailyChallengeDone);
  if (acctDate && guestDate && acctDate !== guestDate) {
    if (acctDate > guestDate) {
      dailyChallengeDate = acctDate;
      dailyChallengeRoadId = accountState.dailyChallengeRoadId;
      dailyChallengeDone = Boolean(accountState.dailyChallengeDone);
    } else {
      dailyChallengeDate = guestDate;
      dailyChallengeRoadId = guestState.dailyChallengeRoadId;
      dailyChallengeDone = Boolean(guestState.dailyChallengeDone);
    }
  }

  // Keep latest active date for streak continuity
  const acctActive = typeof accountState.lastActiveDate === 'string' ? accountState.lastActiveDate : '';
  const guestActive = typeof guestState.lastActiveDate === 'string' ? guestState.lastActiveDate : '';
  const lastActiveDate = acctActive >= guestActive ? (acctActive || null) : (guestActive || null);

  // Merge today's distance/road count cleanly
  const acctToday = typeof accountState.todayDate === 'string' ? accountState.todayDate : '';
  const guestToday = typeof guestState.todayDate === 'string' ? guestState.todayDate : '';
  let todayDate = acctToday || guestToday || null;
  let todayDistanceKm = Math.max(Number(accountState.todayDistanceKm) || 0, Number(guestState.todayDistanceKm) || 0);
  let todayRoadsCount = Math.max(Number(accountState.todayRoadsCount) || 0, Number(guestState.todayRoadsCount) || 0);
  if (acctToday && guestToday && acctToday !== guestToday) {
    if (acctToday > guestToday) {
      todayDate = acctToday;
      todayDistanceKm = Number(accountState.todayDistanceKm) || 0;
      todayRoadsCount = Number(accountState.todayRoadsCount) || 0;
    } else {
      todayDate = guestToday;
      todayDistanceKm = Number(guestState.todayDistanceKm) || 0;
      todayRoadsCount = Number(guestState.todayRoadsCount) || 0;
    }
  }

  // Only let guest settings override account settings if guest actually modified them more recently
  const acctSettingsTs = Number(accountState.settingsModifiedAt) || 0;
  const guestSettingsTs = Number(guestState.settingsModifiedAt) || 0;
  const preferGuestSettings = guestSettingsTs > acctSettingsTs;
  const settings = preferGuestSettings
    ? { ...(accountState.settings || {}), ...(guestState.settings || {}) }
    : { ...(guestState.settings || {}), ...(accountState.settings || {}) };
  const character = preferGuestSettings
    ? (guestState.character || accountState.character)
    : (accountState.character || guestState.character);
  const settingsModifiedAt = Math.max(acctSettingsTs, guestSettingsTs);

  const isValidPos = (p) => Array.isArray(p) && p.length >= 2 && Number.isFinite(Number(p[0])) && Number.isFinite(Number(p[1]));
  const lastPosition = isValidPos(guestState.lastPosition)
    ? [Number(guestState.lastPosition[0]), Number(guestState.lastPosition[1])]
    : (isValidPos(accountState.lastPosition) ? [Number(accountState.lastPosition[0]), Number(accountState.lastPosition[1])] : null);

  const streakDays = Math.max(Number(accountState.streakDays) || 0, Number(guestState.streakDays) || 0);
  const bestStreakDays = Math.max(
    streakDays,
    Number(accountState.bestStreakDays) || 0,
    Number(guestState.bestStreakDays) || 0
  );

  // Preserve consumable items (take max per item), active buffs, and beacon claim cooldowns
  const items = {};
  const itemKeys = new Set([
    ...Object.keys(accountState.items || {}),
    ...Object.keys(guestState.items || {})
  ]);
  for (const k of itemKeys) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    items[k] = Math.max(Number(accountState.items?.[k]) || 0, Number(guestState.items?.[k]) || 0);
  }
  const activeBuffs = {
    radarPulseUntil: Math.max(Number(accountState.activeBuffs?.radarPulseUntil) || 0, Number(guestState.activeBuffs?.radarPulseUntil) || 0),
    xpFlaskUntil: Math.max(Number(accountState.activeBuffs?.xpFlaskUntil) || 0, Number(guestState.activeBuffs?.xpFlaskUntil) || 0)
  };
  const landmarkClaims = {};
  const claimKeys = new Set([
    ...Object.keys(accountState.landmarkClaims || {}),
    ...Object.keys(guestState.landmarkClaims || {})
  ]);
  for (const k of claimKeys) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    landmarkClaims[k] = Math.max(Number(accountState.landmarkClaims?.[k]) || 0, Number(guestState.landmarkClaims?.[k]) || 0);
  }

  return {
    ...accountState,
    completedRoads: union(accountState.completedRoads, guestState.completedRoads),
    discoveredLandmarks: union(accountState.discoveredLandmarks, guestState.discoveredLandmarks),
    unlockedAchievements: union(accountState.unlockedAchievements, guestState.unlockedAchievements),
    unlockedGear: union(accountState.unlockedGear, guestState.unlockedGear),
    character,
    items,
    activeBuffs,
    landmarkClaims,
    rouletteBonusRoadId: accountState.rouletteBonusRoadId || guestState.rouletteBonusRoadId || null,
    roadProgress: { ...roadProgress },
    revealedPoints: revealedPoints.slice(-4500),
    totalDistanceKm: Math.max(Number(accountState.totalDistanceKm) || 0, Number(guestState.totalDistanceKm) || 0),
    todayDate,
    todayDistanceKm,
    todayRoadsCount,
    xp: Math.max(Number(accountState.xp) || 0, Number(guestState.xp) || 0),
    streakDays,
    bestStreakDays,
    lastActiveDate,
    dailyChallengesCount: Math.max(Number(accountState.dailyChallengesCount) || 0, Number(guestState.dailyChallengesCount) || 0),
    dailyChallengeDate,
    dailyChallengeRoadId,
    dailyChallengeDone,
    rainRoadCompleted: Boolean(accountState.rainRoadCompleted || guestState.rainRoadCompleted),
    stormRoadCompleted: Boolean(accountState.stormRoadCompleted || guestState.stormRoadCompleted),
    nightRoadCompleted: Boolean(accountState.nightRoadCompleted || guestState.nightRoadCompleted),
    earlyBirdRoadCompleted: Boolean(accountState.earlyBirdRoadCompleted || guestState.earlyBirdRoadCompleted),
    used3dMode: Boolean(accountState.used3dMode || guestState.used3dMode),
    batterySaverUsed: Boolean(accountState.batterySaverUsed || guestState.batterySaverUsed),
    lastPosition,
    settings,
    settingsModifiedAt
  };
}

/**
 * Return public-safe leaderboard rows for all local accounts (never exposes
 * emails, password hashes, salts, recovery codes, or session tokens).
 */
export function getLeaderboardEntries(activeUserId = null, activeState = null) {
  const users = loadUsers();
  const rows = [];
  for (const u of users) {
    const isYou = Boolean(activeUserId && u.id === activeUserId);
    const st = isYou && activeState ? activeState : loadAccountState(u.id);
    if (!st) continue;
    rows.push({
      id: u.id,
      displayName: String(u.displayName || 'Explorer').slice(0, 32),
      roadsCount: Array.isArray(st.completedRoads) ? st.completedRoads.length : 0,
      distanceKm: Math.max(0, Number(st.totalDistanceKm) || 0),
      xp: Math.max(0, Number(st.xp) || 0),
      streakDays: Math.max(0, Number(st.streakDays) || 0),
      character: st.character || null,
      isYou,
      isBot: false
    });
  }
  return rows;
}

export async function signUp({ displayName, email, password }) {
  assertWebCrypto();
  const cleanEmail = normalizeEmail(email);
  const cleanName = String(displayName || '').trim().slice(0, 32);

  if (!cleanName || cleanName.length < 2) {
    throw new Error('Please enter a display name (at least 2 characters).');
  }
  if (!isValidEmail(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  const strength = evaluatePasswordStrength(password, cleanEmail);
  if (!strength.ok) {
    throw new Error(strength.label === 'Min 8 characters'
      ? 'Password must be at least 8 characters long.'
      : strength.label);
  }

  const users = loadUsers();
  if (users.some((u) => u.email === cleanEmail)) {
    throw new Error('An account with that email already exists on this device. Try logging in.');
  }

  const salt = randomHex(16);
  const passwordHash = await hashSecret(password, salt);

  const recoveryCode = generateRecoveryCode();
  const recoverySalt = randomHex(16);
  const recoveryHash = await hashSecret(normalizeRecoveryCode(recoveryCode), recoverySalt);

  const user = {
    id: `u_${randomHex(12)}`,
    email: cleanEmail,
    displayName: cleanName,
    salt,
    passwordHash,
    recoverySalt,
    recoveryHash,
    createdAt: Date.now()
  };

  users.push(user);
  saveUsers(users);
  clearFailedAttempts();

  const session = await createSession(user, users);
  return { session, recoveryCode };
}

export async function login({ email, password }) {
  assertWebCrypto();
  const waitSec = getLockoutRemainingSec();
  if (waitSec > 0) {
    throw new Error(`Too many failed attempts. Please wait ${waitSec}s before trying again.`);
  }

  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail || !password) {
    throw new Error('Please enter your email and password.');
  }

  const users = loadUsers();
  const user = users.find((u) => u.email === cleanEmail);
  if (!user) {
    const rem = recordFailedAttempt();
    // Run a dummy hash so timing matches an existing account
    await hashSecret(password, randomHex(16));
    if (rem > 0) {
      throw new Error(`Too many failed attempts. Please wait ${rem}s before trying again.`);
    }
    throw new Error('Incorrect email or password.');
  }

  const computed = await hashSecret(password, user.salt);
  if (!constantTimeEqual(computed, user.passwordHash)) {
    const rem = recordFailedAttempt();
    if (rem > 0) {
      throw new Error(`Too many failed attempts. Account locked for ${rem}s.`);
    }
    throw new Error('Incorrect email or password.');
  }

  clearFailedAttempts();
  return createSession(user, users);
}

export async function resetPasswordWithRecoveryCode({ email, recoveryCode, newPassword }) {
  assertWebCrypto();
  const waitSec = getLockoutRemainingSec();
  if (waitSec > 0) {
    throw new Error(`Too many failed attempts. Please wait ${waitSec}s before trying again.`);
  }

  const cleanEmail = normalizeEmail(email);
  const cleanCode = normalizeRecoveryCode(recoveryCode);
  if (!isValidEmail(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (cleanCode.length !== 16) {
    throw new Error('Please enter your full 16-character Recovery Code.');
  }
  const strength = evaluatePasswordStrength(newPassword, cleanEmail);
  if (!strength.ok) {
    throw new Error(strength.label === 'Min 8 characters'
      ? 'New password must be at least 8 characters long.'
      : strength.label);
  }

  const users = loadUsers();
  const idx = users.findIndex((u) => u.email === cleanEmail);
  if (idx === -1) {
    const rem = recordFailedAttempt();
    await hashSecret(cleanCode, randomHex(16));
    if (rem > 0) {
      throw new Error(`Too many failed attempts. Please wait ${rem}s before trying again.`);
    }
    throw new Error('Email or recovery code did not match.');
  }

  const user = users[idx];
  const computedCode = await hashSecret(cleanCode, user.recoverySalt);
  if (!constantTimeEqual(computedCode, user.recoveryHash)) {
    const rem = recordFailedAttempt();
    if (rem > 0) {
      throw new Error(`Too many failed attempts. Account locked for ${rem}s.`);
    }
    throw new Error('Email or recovery code did not match.');
  }

  // Rotate BOTH password salt/hash AND recovery code salt/hash, plus session token!
  const newSalt = randomHex(16);
  const newPasswordHash = await hashSecret(newPassword, newSalt);
  const newRecoveryCode = generateRecoveryCode();
  const newRecoverySalt = randomHex(16);
  const newRecoveryHash = await hashSecret(normalizeRecoveryCode(newRecoveryCode), newRecoverySalt);

  users[idx] = {
    ...user,
    salt: newSalt,
    passwordHash: newPasswordHash,
    recoverySalt: newRecoverySalt,
    recoveryHash: newRecoveryHash,
    passwordResetAt: Date.now()
  };
  saveUsers(users);
  clearFailedAttempts();

  const session = await createSession(users[idx], users);
  return { session, newRecoveryCode };
}

export async function changePassword({ userId, currentPassword, newPassword }) {
  assertWebCrypto();
  const waitSec = getLockoutRemainingSec();
  if (waitSec > 0) {
    throw new Error(`Too many failed attempts. Please wait ${waitSec}s before trying again.`);
  }
  if (!userId || !currentPassword) {
    throw new Error('Please enter your current password.');
  }

  const users = loadUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) throw new Error('Account not found.');
  const user = users[idx];

  const strength = evaluatePasswordStrength(newPassword, user.email);
  if (!strength.ok) {
    throw new Error(strength.label === 'Min 8 characters'
      ? 'New password must be at least 8 characters long.'
      : strength.label);
  }

  const computed = await hashSecret(currentPassword, user.salt);
  if (!constantTimeEqual(computed, user.passwordHash)) {
    const rem = recordFailedAttempt();
    if (rem > 0) {
      throw new Error(`Too many failed attempts. Account locked for ${rem}s.`);
    }
    throw new Error('Current password is incorrect.');
  }

  const newSalt = randomHex(16);
  const newPasswordHash = await hashSecret(newPassword, newSalt);
  users[idx] = {
    ...user,
    salt: newSalt,
    passwordHash: newPasswordHash,
    passwordChangedAt: Date.now()
  };
  saveUsers(users);
  clearFailedAttempts();

  // Rotate session token so any older copied token becomes invalid
  return createSession(users[idx], users);
}

export async function regenerateRecoveryCode({ userId, currentPassword }) {
  assertWebCrypto();
  const waitSec = getLockoutRemainingSec();
  if (waitSec > 0) {
    throw new Error(`Too many failed attempts. Please wait ${waitSec}s before trying again.`);
  }
  if (!userId || !currentPassword) {
    throw new Error('Please enter your current password.');
  }

  const users = loadUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) throw new Error('Account not found.');
  const user = users[idx];

  const computed = await hashSecret(currentPassword, user.salt);
  if (!constantTimeEqual(computed, user.passwordHash)) {
    const rem = recordFailedAttempt();
    if (rem > 0) {
      throw new Error(`Too many failed attempts. Account locked for ${rem}s.`);
    }
    throw new Error('Current password is incorrect.');
  }

  const newRecoveryCode = generateRecoveryCode();
  const newRecoverySalt = randomHex(16);
  const newRecoveryHash = await hashSecret(normalizeRecoveryCode(newRecoveryCode), newRecoverySalt);

  users[idx] = {
    ...user,
    recoverySalt: newRecoverySalt,
    recoveryHash: newRecoveryHash,
    recoveryRotatedAt: Date.now()
  };
  saveUsers(users);
  clearFailedAttempts();

  return newRecoveryCode;
}

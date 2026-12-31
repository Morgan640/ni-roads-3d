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
const LOCKOUT_BASE_MS = 30 * 1000; // 30s lockout after 5 failed tries

const enc = new TextEncoder();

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
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(email));
}

export function evaluatePasswordStrength(pw) {
  const s = String(pw || '');
  let score = 0;
  if (s.length >= 8) score++;
  if (s.length >= 12) score++;
  if (/[a-z]/.test(s) && /[A-Z]/.test(s)) score++;
  if (/\d/.test(s)) score++;
  if (/[^A-Za-z0-9]/.test(s)) score++;
  if (s.length < 8) return { score: 0, label: 'Min 8 characters', ok: false };
  if (score <= 2) return { score: 1, label: 'Fair', ok: true };
  if (score === 3) return { score: 2, label: 'Good', ok: true };
  return { score: 3, label: 'Strong', ok: true };
}

async function hashSecret(secret, saltHex) {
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
    return Array.isArray(list) ? list : [];
  } catch (_) {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getLockoutState() {
  try {
    const raw = localStorage.getItem(LOCKOUT_KEY);
    return raw ? JSON.parse(raw) : { attempts: 0, lockUntil: 0 };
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
}

function clearFailedAttempts() {
  setLockoutState({ attempts: 0, lockUntil: 0 });
}

export function getActiveSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const sess = JSON.parse(raw);
    if (!sess || !sess.userId || !sess.token) return null;
    const user = loadUsers().find((u) => u.id === sess.userId);
    if (!user) return null;
    return {
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
      token: sess.token,
      createdAt: sess.createdAt
    };
  } catch (_) {
    return null;
  }
}

function createSession(user) {
  const session = {
    userId: user.id,
    token: randomHex(32),
    createdAt: Date.now()
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  localStorage.removeItem(GUEST_DISMISSED_KEY);
  return {
    userId: user.id,
    email: user.email,
    displayName: user.displayName,
    token: session.token,
    createdAt: session.createdAt
  };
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
    localStorage.removeItem(SESSION_KEY);
  } catch (_) {}
}

export function saveAccountState(userId, state) {
  if (!userId || !state) return;
  try {
    const copy = { ...state };
    if (Array.isArray(copy.revealedPoints) && copy.revealedPoints.length > 4500) {
      copy.revealedPoints = copy.revealedPoints.slice(-4500);
    }
    localStorage.setItem(ACCOUNT_STATE_PREFIX + userId, JSON.stringify(copy));
  } catch (err) {
    console.warn('Could not save account state:', err);
  }
}

export function loadAccountState(userId) {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(ACCOUNT_STATE_PREFIX + userId);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

/**
 * Losslessly merge two exploration states (e.g. Guest progress + Account progress)
 * so logging in or signing up NEVER loses any explored road, landmark, or achievement.
 */
export function mergeStates(accountState, guestState) {
  if (!accountState) return guestState;
  if (!guestState) return accountState;

  const union = (a = [], b = []) => Array.from(new Set([...a, ...b]));

  // Merge roadProgress index arrays per road ID
  const roadProgress = { ...(accountState.roadProgress || {}) };
  for (const [roadId, indices] of Object.entries(guestState.roadProgress || {})) {
    roadProgress[roadId] = union(roadProgress[roadId] || [], indices || []);
  }

  // Dedupe revealedPoints roughly to 5 decimals
  const seenPts = new Set();
  const revealedPoints = [];
  for (const pt of [...(accountState.revealedPoints || []), ...(guestState.revealedPoints || [])]) {
    const key = `${Number(pt[0]).toFixed(4)},${Number(pt[1]).toFixed(4)}`;
    if (!seenPts.has(key)) {
      seenPts.add(key);
      revealedPoints.push(pt);
    }
  }

  return {
    ...accountState,
    ...guestState,
    completedRoads: union(accountState.completedRoads, guestState.completedRoads),
    discoveredLandmarks: union(accountState.discoveredLandmarks, guestState.discoveredLandmarks),
    unlockedAchievements: union(accountState.unlockedAchievements, guestState.unlockedAchievements),
    roadProgress,
    revealedPoints: revealedPoints.slice(-4500),
    totalDistanceKm: Math.max(accountState.totalDistanceKm || 0, guestState.totalDistanceKm || 0),
    xp: Math.max(accountState.xp || 0, guestState.xp || 0),
    streakDays: Math.max(accountState.streakDays || 0, guestState.streakDays || 0),
    dailyChallengesCount: Math.max(accountState.dailyChallengesCount || 0, guestState.dailyChallengesCount || 0),
    rainRoadCompleted: Boolean(accountState.rainRoadCompleted || guestState.rainRoadCompleted),
    stormRoadCompleted: Boolean(accountState.stormRoadCompleted || guestState.stormRoadCompleted),
    nightRoadCompleted: Boolean(accountState.nightRoadCompleted || guestState.nightRoadCompleted),
    earlyBirdRoadCompleted: Boolean(accountState.earlyBirdRoadCompleted || guestState.earlyBirdRoadCompleted),
    used3dMode: Boolean(accountState.used3dMode || guestState.used3dMode),
    batterySaverUsed: Boolean(accountState.batterySaverUsed || guestState.batterySaverUsed),
    lastPosition: guestState.lastPosition || accountState.lastPosition,
    settings: {
      ...(accountState.settings || {}),
      ...(guestState.settings || {})
    }
  };
}

export async function signUp({ displayName, email, password }) {
  const cleanEmail = normalizeEmail(email);
  const cleanName = String(displayName || '').trim().slice(0, 32);

  if (!cleanName || cleanName.length < 2) {
    throw new Error('Please enter a display name (at least 2 characters).');
  }
  if (!isValidEmail(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  const strength = evaluatePasswordStrength(password);
  if (!strength.ok) {
    throw new Error('Password must be at least 8 characters long.');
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

  const session = createSession(user);
  return { session, recoveryCode };
}

export async function login({ email, password }) {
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
    recordFailedAttempt();
    // Run a dummy hash so timing matches an existing account
    await hashSecret(password, randomHex(16));
    throw new Error('Incorrect email or password.');
  }

  const computed = await hashSecret(password, user.salt);
  if (!constantTimeEqual(computed, user.passwordHash)) {
    recordFailedAttempt();
    const rem = getLockoutRemainingSec();
    if (rem > 0) {
      throw new Error(`Too many failed attempts. Account locked for ${rem}s.`);
    }
    throw new Error('Incorrect email or password.');
  }

  clearFailedAttempts();
  return createSession(user);
}

export async function resetPasswordWithRecoveryCode({ email, recoveryCode, newPassword }) {
  const waitSec = getLockoutRemainingSec();
  if (waitSec > 0) {
    throw new Error(`Too many failed attempts. Please wait ${waitSec}s before trying again.`);
  }

  const cleanEmail = normalizeEmail(email);
  const cleanCode = normalizeRecoveryCode(recoveryCode);
  if (!isValidEmail(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (cleanCode.length < 16) {
    throw new Error('Please enter your full 16-character Recovery Code.');
  }
  const strength = evaluatePasswordStrength(newPassword);
  if (!strength.ok) {
    throw new Error('New password must be at least 8 characters long.');
  }

  const users = loadUsers();
  const idx = users.findIndex((u) => u.email === cleanEmail);
  if (idx === -1) {
    recordFailedAttempt();
    await hashSecret(cleanCode, randomHex(16));
    throw new Error('Email or recovery code did not match.');
  }

  const user = users[idx];
  const computedCode = await hashSecret(cleanCode, user.recoverySalt);
  if (!constantTimeEqual(computedCode, user.recoveryHash)) {
    recordFailedAttempt();
    throw new Error('Email or recovery code did not match.');
  }

  // Rotate BOTH password salt/hash AND recovery code salt/hash!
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

  const session = createSession(users[idx]);
  return { session, newRecoveryCode };
}

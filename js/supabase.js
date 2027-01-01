/**
 * Zero-dependency Supabase Auth & Cloud Profile Sync client for NI Roads 3D.
 * Auto-discovers the Supabase project attached to Vercel via `/api/config`
 * (or optional `window.__SUPABASE_CONFIG__`).
 * Supports:
 *  - Email + Password Sign Up & Log In
 *  - Email Password Reset (`resetPasswordForEmail` + automatic `#type=recovery` link handling)
 *  - Saving & restoring full user profile, game progress & Terms acceptance in `public.profiles`
 *  - Live cloud Northern Ireland Leaderboard
 */

const SB_SESSION_KEY = 'ni_roads_supabase_session_v1';
const SB_PENDING_RECOVERY_KEY = 'ni_roads_pending_recovery_v1';

let sbUrl = '';
let sbAnonKey = '';
let sbReady = false;
let pendingRecoveryToken = null;
let pendingRecoveryTokenHash = null;
let pendingRecoveryError = null;

function cleanUrl(u) {
  return String(u || '').trim().replace(/\/+$/, '');
}

function loadSessionRecoveryToken() {
  try {
    return sessionStorage.getItem(SB_PENDING_RECOVERY_KEY) || null;
  } catch (_) {
    return null;
  }
}

function saveSessionRecoveryToken(token) {
  try {
    if (!token) {
      sessionStorage.removeItem(SB_PENDING_RECOVERY_KEY);
    } else {
      sessionStorage.setItem(SB_PENDING_RECOVERY_KEY, token);
    }
  } catch (_) {}
}

export function isSupabaseEnabled() {
  return Boolean(sbReady && sbUrl && sbAnonKey);
}

export function getPendingRecoveryToken() {
  if (!pendingRecoveryToken) {
    pendingRecoveryToken = loadSessionRecoveryToken();
  }
  return pendingRecoveryToken;
}

export function clearPendingRecoveryToken() {
  pendingRecoveryToken = null;
  pendingRecoveryTokenHash = null;
  saveSessionRecoveryToken(null);
}

export function getPendingRecoveryError() {
  return pendingRecoveryError;
}

export function clearPendingRecoveryError() {
  pendingRecoveryError = null;
}

function loadStoredTokens() {
  try {
    const raw = localStorage.getItem(SB_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (_) {
    return null;
  }
}

function saveStoredTokens(data) {
  try {
    if (!data) {
      localStorage.removeItem(SB_SESSION_KEY);
      return;
    }
    localStorage.setItem(SB_SESSION_KEY, JSON.stringify(data));
  } catch (_) {}
}

function formatSupabaseSession(authData, fallbackDisplayName = '') {
  const user = authData?.user || {};
  const meta = user.user_metadata || {};
  const displayName = String(meta.username || meta.display_name || fallbackDisplayName || user.email?.split('@')[0] || 'Explorer').trim();
  const expiresIn = Number(authData?.expires_in) || 3600;
  const expiresAt = Number(authData?.expires_at)
    ? Number(authData.expires_at) * 1000
    : Date.now() + expiresIn * 1000;

  return {
    userId: user.id,
    email: user.email || '',
    displayName,
    username: displayName,
    provider: 'supabase',
    accessToken: authData?.access_token || '',
    refreshToken: authData?.refresh_token || '',
    expiresAt,
    createdAt: Date.now()
  };
}

function sbHeaders(accessToken = null, extra = {}) {
  const h = {
    apikey: sbAnonKey,
    'Content-Type': 'application/json',
    ...extra
  };
  if (accessToken) {
    h.Authorization = `Bearer ${accessToken}`;
  } else {
    h.Authorization = `Bearer ${sbAnonKey}`;
  }
  return h;
}

async function sbFetchJson(path, options = {}) {
  const res = await fetch(`${sbUrl}${path}`, options);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch (_) {}
  if (!res.ok) {
    let msg = json?.msg || json?.error_description || json?.message || json?.error || `Request failed (${res.status})`;
    if (res.status === 429 || json?.error_code === 'over_email_send_rate_limit' || /rate limit/i.test(String(msg))) {
      msg = 'Too many emails requested. Please wait a few minutes (or check your inbox for an earlier email) and try again.';
    }
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return json;
}

function parseCombinedAuthParams() {
  const merged = new URLSearchParams();
  try {
    const search = window.location.search || '';
    if (search) {
      const sp = new URLSearchParams(search.replace(/^\?/, ''));
      for (const [k, v] of sp.entries()) merged.set(k, v);
    }
    const rawHash = window.location.hash || '';
    if (rawHash) {
      // Handle #access_token=..., #/access_token=..., #?access_token=...
      const cleanedHash = rawHash.replace(/^#[/?]*/, '');
      if (cleanedHash.includes('=')) {
        const hp = new URLSearchParams(cleanedHash);
        for (const [k, v] of hp.entries()) merged.set(k, v);
      }
    }
  } catch (_) {}
  return merged;
}

function cleanAuthParamsFromUrl() {
  try {
    const url = new URL(window.location.href);
    const keysToStrip = [
      'access_token',
      'refresh_token',
      'expires_at',
      'expires_in',
      'token_type',
      'type',
      'token_hash',
      'token',
      'code',
      'error',
      'error_code',
      'error_description'
    ];
    keysToStrip.forEach((k) => url.searchParams.delete(k));
    const cleanSearch = url.searchParams.toString();
    const nextUrl = `${url.pathname}${cleanSearch ? `?${cleanSearch}` : ''}`;
    window.history.replaceState(null, '', nextUrl);
  } catch (_) {}
}

/**
 * Inspect current URL hash & query string for Supabase password-reset redirects:
 *  - Implicit hash: `#access_token=...&type=recovery`
 *  - Token hash query/hash: `?token_hash=...&type=recovery` (or `?token=...&type=recovery`)
 *  - Auth error redirect: `#error=access_denied&error_code=otp_expired&error_description=...`
 */
export function captureRecoveryFromUrl() {
  if (typeof window === 'undefined') return false;
  try {
    const params = parseCombinedAuthParams();
    const type = String(params.get('type') || '').toLowerCase();
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    const tokenHash = params.get('token_hash') || params.get('token');
    const error = params.get('error');
    const errorCode = params.get('error_code');
    const errorDesc = params.get('error_description');

    if (error || errorCode) {
      if (errorCode === 'otp_expired' || /expired|invalid/i.test(String(errorDesc || ''))) {
        pendingRecoveryError = 'That password reset link has expired or was already opened. Enter your email below to send a fresh reset link.';
      } else {
        pendingRecoveryError = String(errorDesc || error || 'Could not verify your reset link. Please request a new reset email.');
      }
      cleanAuthParamsFromUrl();
      return false;
    }

    if (accessToken && (type === 'recovery' || params.get('reset') === '1')) {
      pendingRecoveryToken = accessToken;
      saveSessionRecoveryToken(accessToken);
      if (refreshToken) {
        saveStoredTokens({
          accessToken,
          refreshToken,
          expiresAt: Date.now() + 3000 * 1000
        });
      }
      cleanAuthParamsFromUrl();
      return true;
    }

    if (tokenHash && type === 'recovery') {
      pendingRecoveryTokenHash = tokenHash;
      cleanAuthParamsFromUrl();
      return true;
    }

    if (params.get('code')) {
      pendingRecoveryError = 'Please request a fresh password reset email from this browser and open the link again.';
      cleanAuthParamsFromUrl();
      return false;
    }
  } catch (_) {}
  return Boolean(getPendingRecoveryToken());
}

// Capture immediately on module load before any redirects or SPA state changes
captureRecoveryFromUrl();

/**
 * Exchange a `?token_hash=...&type=recovery` link with Supabase `/auth/v1/verify`
 * to obtain an access token for updating the user's password.
 */
async function exchangePendingTokenHashIfNeeded() {
  if (!pendingRecoveryTokenHash || !isSupabaseEnabled()) return false;
  const hashToVerify = pendingRecoveryTokenHash;
  pendingRecoveryTokenHash = null;
  try {
    const data = await sbFetchJson('/auth/v1/verify', {
      method: 'POST',
      headers: sbHeaders(null),
      body: JSON.stringify({
        token_hash: hashToVerify,
        type: 'recovery'
      })
    });
    if (data?.access_token) {
      pendingRecoveryToken = data.access_token;
      saveSessionRecoveryToken(data.access_token);
      if (data.refresh_token) {
        saveStoredTokens(formatSupabaseSession(data));
      }
      return true;
    }
    pendingRecoveryError = 'That password reset link has expired or was already used. Please request a new reset email.';
    return false;
  } catch (err) {
    pendingRecoveryError = err?.message || 'That password reset link has expired or was already used. Please request a new reset email.';
    return false;
  }
}

export async function processUrlRecovery() {
  captureRecoveryFromUrl();
  if (pendingRecoveryTokenHash && isSupabaseEnabled()) {
    await exchangePendingTokenHashIfNeeded();
  }
  return Boolean(getPendingRecoveryToken());
}

/**
 * Discover Supabase credentials from Vercel `/api/config` (or `window.__SUPABASE_CONFIG__`)
 * and check the URL for an incoming Email Password Reset link (`#access_token=...&type=recovery`
 * or `?token_hash=...&type=recovery`).
 */
export async function initSupabase() {
  captureRecoveryFromUrl();

  // 1. Check inline window config if provided
  if (typeof window !== 'undefined' && window.__SUPABASE_CONFIG__) {
    const cfg = window.__SUPABASE_CONFIG__;
    if (cfg.supabaseUrl && cfg.supabaseAnonKey) {
      sbUrl = cleanUrl(cfg.supabaseUrl);
      sbAnonKey = String(cfg.supabaseAnonKey).trim();
      sbReady = true;
      await exchangePendingTokenHashIfNeeded();
      return true;
    }
  }

  // 2. Auto-discover from Vercel `/api/config` serverless endpoint
  try {
    const res = await fetch('/api/config', { cache: 'no-store' });
    if (res.ok) {
      const cfg = await res.json();
      if (cfg?.supabaseUrl && cfg?.supabaseAnonKey) {
        sbUrl = cleanUrl(cfg.supabaseUrl);
        sbAnonKey = String(cfg.supabaseAnonKey).trim();
        sbReady = true;
        await exchangePendingTokenHashIfNeeded();
        return true;
      }
    }
  } catch (_) {
    // Static host (e.g. GitHub Pages or offline) without /api/config
  }

  sbReady = false;
  return false;
}

export async function sbGetValidAccessToken() {
  if (!isSupabaseEnabled()) return null;
  const stored = loadStoredTokens();
  if (!stored || !stored.accessToken) return null;

  // Still fresh (with 60s buffer)
  if (stored.expiresAt && Date.now() < stored.expiresAt - 60000) {
    return stored.accessToken;
  }
  if (!stored.refreshToken) return stored.accessToken;

  try {
    const refreshed = await sbFetchJson('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      headers: sbHeaders(null),
      body: JSON.stringify({ refresh_token: stored.refreshToken })
    });
    const next = formatSupabaseSession(refreshed, stored.displayName);
    saveStoredTokens(next);
    return next.accessToken;
  } catch (_) {
    return stored.accessToken;
  }
}

export async function sbRestoreSession() {
  if (!isSupabaseEnabled()) return null;
  const stored = loadStoredTokens();
  if (!stored || !stored.userId || !stored.accessToken) return null;
  const token = await sbGetValidAccessToken();
  if (!token) return null;
  try {
    const user = await sbFetchJson('/auth/v1/user', {
      method: 'GET',
      headers: sbHeaders(token)
    });
    const updated = loadStoredTokens() || stored;
    const displayName = user?.user_metadata?.username || updated.displayName || user?.email?.split('@')[0] || 'Explorer';
    const sess = {
      ...updated,
      userId: user.id,
      email: user.email || updated.email || '',
      displayName,
      username: displayName,
      provider: 'supabase'
    };
    saveStoredTokens(sess);
    return sess;
  } catch (err) {
    if (err?.status === 401 || err?.status === 403) {
      saveStoredTokens(null);
      return null;
    }
    // Offline: keep cached session so user stays logged in while walking without signal!
    return stored;
  }
}

export async function sbSignUp({ displayName, email, password }) {
  if (!isSupabaseEnabled()) throw new Error('Supabase is not connected.');
  const cleanName = String(displayName || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (cleanName.length < 2) throw new Error('Please enter an Explorer Name (at least 2 characters).');
  if (!cleanEmail.includes('@')) throw new Error('Please enter a valid email address.');
  if (String(password || '').length < 8) throw new Error('Password must be at least 8 characters.');

  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const data = await sbFetchJson('/auth/v1/signup', {
    method: 'POST',
    headers: sbHeaders(null),
    body: JSON.stringify({
      email: cleanEmail,
      password,
      data: { username: cleanName, display_name: cleanName },
      gotrue_meta_security: {},
      options: { emailRedirectTo: redirectTo }
    })
  });

  // If email confirmation is enabled in Supabase, access_token may be absent until email link clicked
  if (!data?.access_token) {
    return {
      session: null,
      needsEmailConfirmation: true,
      email: cleanEmail
    };
  }

  const session = formatSupabaseSession(data, cleanName);
  saveStoredTokens(session);
  return { session, needsEmailConfirmation: false };
}

export async function sbLogin({ email, password }) {
  if (!isSupabaseEnabled()) throw new Error('Supabase is not connected.');
  const cleanEmail = String(email || '').trim().toLowerCase();
  const data = await sbFetchJson('/auth/v1/token?grant_type=password', {
    method: 'POST',
    headers: sbHeaders(null),
    body: JSON.stringify({ email: cleanEmail, password })
  });
  const session = formatSupabaseSession(data);
  saveStoredTokens(session);
  return session;
}

export async function sbSendPasswordResetEmail(email) {
  if (!isSupabaseEnabled()) {
    throw new Error('Cloud email reset requires Supabase connection.');
  }
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  await sbFetchJson(`/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`, {
    method: 'POST',
    headers: sbHeaders(null),
    body: JSON.stringify({ email: cleanEmail })
  });
  return true;
}

export async function sbUpdatePassword(newPassword, tokenOverride = null) {
  if (!isSupabaseEnabled()) throw new Error('Supabase is not connected.');
  if (String(newPassword || '').length < 8) {
    throw new Error('New password must be at least 8 characters.');
  }
  const token = tokenOverride || getPendingRecoveryToken() || (await sbGetValidAccessToken());
  if (!token) throw new Error('Your reset link expired. Please request a new reset email.');
  const user = await sbFetchJson('/auth/v1/user', {
    method: 'PUT',
    headers: sbHeaders(token),
    body: JSON.stringify({ password: newPassword })
  });
  clearPendingRecoveryToken();
  const stored = loadStoredTokens();
  const displayName = user?.user_metadata?.username || stored?.displayName || user?.email?.split('@')[0] || 'Explorer';
  const session = {
    ...(stored || {}),
    userId: user.id,
    email: user.email || '',
    displayName,
    username: displayName,
    provider: 'supabase',
    accessToken: token
  };
  saveStoredTokens(session);
  return session;
}

export async function sbLogout() {
  const token = loadStoredTokens()?.accessToken;
  saveStoredTokens(null);
  if (!isSupabaseEnabled() || !token) return;
  try {
    await fetch(`${sbUrl}/auth/v1/logout`, {
      method: 'POST',
      headers: sbHeaders(token)
    });
  } catch (_) {}
}

/**
 * Sync ONLY the public leaderboard score (username, xp, roads_walked) for the signed-in user.
 * Guests (no Supabase session) are skipped. Never sends email.
 */
export async function sbSyncScore(session, state) {
  if (!isSupabaseEnabled() || !session?.userId || session.provider !== 'supabase') return false;
  const token = await sbGetValidAccessToken();
  if (!token) return false;
  try {
    const res = await fetch(`${sbUrl}/rest/v1/profiles?on_conflict=id`, {
      method: 'POST',
      headers: sbHeaders(token, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify({
        id: session.userId,
        username: String(session.displayName || session.username || 'Explorer').slice(0, 32),
        xp: Math.max(0, Math.floor(Number(state?.xp) || 0)),
        roads_walked: Array.isArray(state?.completedRoads) ? state.completedRoads.length : 0,
        updated_at: new Date().toISOString()
      })
    });
    return res.ok;
  } catch (_) {
    return false;
  }
}

/**
 * Save public score (`public.profiles`) + private game state (`public.player_state`).
 */
export async function sbSaveProfile(session, state, termsAcceptedAt = null) {
  if (!isSupabaseEnabled() || !session?.userId) return false;
  const token = await sbGetValidAccessToken();
  if (!token) return false;
  const scoreOk = await sbSyncScore(session, state);
  try {
    const payload = {
      id: session.userId,
      state: state || {},
      total_distance_km: Number(state?.totalDistanceKm) || 0,
      updated_at: new Date().toISOString()
    };
    if (termsAcceptedAt) payload.terms_accepted_at = termsAcceptedAt;
    const res = await fetch(`${sbUrl}/rest/v1/player_state?on_conflict=id`, {
      method: 'POST',
      headers: sbHeaders(token, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify(payload)
    });
    return scoreOk && res.ok;
  } catch (_) {
    return false;
  }
}

export async function sbLoadProfile(userId) {
  if (!isSupabaseEnabled() || !userId) return null;
  const token = await sbGetValidAccessToken();
  if (!token) return null;
  try {
    const [stateRows, profRows] = await Promise.all([
      sbFetchJson(`/rest/v1/player_state?id=eq.${encodeURIComponent(userId)}&select=state,terms_accepted_at`, {
        method: 'GET',
        headers: sbHeaders(token)
      }),
      sbFetchJson(`/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=username,xp,roads_walked`, {
        method: 'GET',
        headers: sbHeaders(token)
      })
    ]);
    const st = Array.isArray(stateRows) && stateRows[0] ? stateRows[0] : null;
    const pr = Array.isArray(profRows) && profRows[0] ? profRows[0] : null;
    if (!st && !pr) return null;
    return { ...(pr || {}), ...(st || {}) };
  } catch (_) {
    return null;
  }
}

export async function sbDeleteProfile(userId) {
  if (!isSupabaseEnabled() || !userId) return false;
  const token = await sbGetValidAccessToken();
  if (!token) return false;
  try {
    const a = await fetch(`${sbUrl}/rest/v1/player_state?id=eq.${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: sbHeaders(token)
    });
    const b = await fetch(`${sbUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: sbHeaders(token)
    });
    return a.ok && b.ok;
  } catch (_) {
    return false;
  }
}

/**
 * Global leaderboard — readable by everyone (guests included).
 * Only requests username, xp, roads_walked (never email). Top 50 by XP.
 */
export async function sbFetchLeaderboard(limit = 50) {
  if (!isSupabaseEnabled()) return null;
  try {
    const rows = await sbFetchJson(
      `/rest/v1/profiles?select=username,xp,roads_walked&order=xp.desc&limit=${Math.min(50, limit)}`,
      { method: 'GET', headers: sbHeaders(null) }
    );
    return Array.isArray(rows) ? rows : null;
  } catch (_) {
    return null;
  }
}

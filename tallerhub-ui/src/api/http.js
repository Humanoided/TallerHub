// API fetch wrapper (industry-style)
// - Attaches JWT access token (Bearer)
// - Uses HttpOnly refresh cookie via credentials: 'include'
// - Auto-refreshes access token on 401 once

const DEFAULT_BASE_URL = (typeof window !== 'undefined' && window.location?.origin)
  ? window.location.origin
  : 'http://localhost:8080'

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, '')

let accessToken = null;

export function setAccessToken(token) {
  accessToken = token || null;
}

export function getAccessToken() {
  return accessToken;
}

export function getBaseUrl() {
  return BASE_URL;
}

function buildUrl(path) {
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  if (!path.startsWith('/')) return `${BASE_URL}/${path}`;
  return `${BASE_URL}${path}`;
}

async function safeJson(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

async function refreshAccessToken() {
  const res = await fetch(buildUrl('/api/auth/refresh'), {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  });

  if (!res.ok) {
    // No refresh possible
    setAccessToken(null)
    window.dispatchEvent(new CustomEvent('tallerhub:auth-expired'))
    return null;
  }
  const data = await safeJson(res);
  if (data?.accessToken) {
    setAccessToken(data.accessToken);
  }
  return data;
}

/**
 * apiFetch
 * @param {string} path
 * @param {RequestInit & { retry?: boolean, auth?: boolean }} options
 */
export async function apiFetch(path, options = {}) {
  const {
    retry = true,
    auth = true,
    headers,
    body,
    ...rest
  } = options;

  const finalHeaders = { ...(headers || {}) };

  const isFormData = body instanceof FormData;
  if (!isFormData && body != null && !finalHeaders['Content-Type']) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  if (auth && accessToken) {
    finalHeaders.Authorization = `Bearer ${accessToken}`;
  }

  const res = await fetch(buildUrl(path), {
    credentials: 'include',
    headers: finalHeaders,
    body: isFormData || body == null || typeof body === 'string' ? body : JSON.stringify(body),
    ...rest,
  });

  if (res.status === 401 && retry && auth) {
    const refreshed = await refreshAccessToken();
    if (refreshed?.accessToken) {
      // retry once
      return apiFetch(path, { ...options, retry: false, auth: true });
    }
  }

  if (!res.ok) {
    const data = await safeJson(res);
    // Prefer `message` (often contains the real cause in 5xx responses)
    // and fall back to `error` (used by our ApiException handler).
    const message = data?.message || data?.error || `HTTP ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  // 204 No Content
  if (res.status === 204) return null;

  return safeJson(res);
}

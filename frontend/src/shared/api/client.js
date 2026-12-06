// Client HTTP unique : ajoute le jeton, renouvelle l'acces au besoin, normalise les erreurs
// ({ code, message, details }) renvoyees par l'API.
const BASE = '/api/v1';

let accessToken = null;
export const setAccessToken = (token) => {
  accessToken = token;
  if (!token) setActiveRole(null);
};

const ACTIVE_ROLE_KEY = 'latchoplala-active-role';

export function setActiveRole(role) {
  if (typeof window === 'undefined') return;
  if (role) window.sessionStorage.setItem(ACTIVE_ROLE_KEY, role);
  else window.sessionStorage.removeItem(ACTIVE_ROLE_KEY);
}

export function getActiveRole() {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage.getItem(ACTIVE_ROLE_KEY);
}

export function getAccessToken() {
  return accessToken;
}

export async function api(path, { method = 'GET', body, headers } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const error = new Error(data?.message ?? 'Erreur reseau');
    error.status = res.status;
    error.code = data?.code;
    error.details = data?.details;
    throw error;
  }
  return data;
}

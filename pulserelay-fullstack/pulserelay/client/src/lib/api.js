const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

const TOKEN_KEY = "pulserelay_token";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, { method = "GET", body, token } = {}) {
  const headers = { "Content-Type": "application/json" };
  const activeToken = token || getStoredToken();
  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.details = data.details;
    throw err;
  }
  return data;
}

export const api = {
  getInterests: () => request("/api/auth/interests"),
  createGuestSession: (payload) =>
    request("/api/auth/guest", { method: "POST", body: payload }),
  register: (payload) =>
    request("/api/auth/register", { method: "POST", body: payload }),
  login: (payload) => request("/api/auth/login", { method: "POST", body: payload }),
  getMe: () => request("/api/auth/me"),
  updateInterests: (interests) =>
    request("/api/auth/me/interests", { method: "PATCH", body: { interests } }),
  getIceServers: () => request("/api/ice-servers"),
  getCallHistory: (limit = 20) => request(`/api/sessions/history?limit=${limit}`),
  submitReport: (payload) =>
    request("/api/reports", { method: "POST", body: payload }),
  getHealth: () => request("/api/health"),
};

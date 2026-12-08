const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

function clearStoredAuth() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("role");
}

export async function apiFetch(path, options = {}, { onUnauthorized } = {}) {
  const { skipAuth = false, headers: customHeaders, ...fetchOptions } = options;

  const headers = {
    ...(fetchOptions.body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...customHeaders,
  };

  if (!skipAuth) {
    const token = localStorage.getItem("token");
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...fetchOptions,
    headers,
  });

  let data = {};
  try {
    const text = await res.text();
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {};
  }

  if (res.status === 401) {
    clearStoredAuth();
    onUnauthorized?.();
    const err = new Error(data.message || "Unauthorized");
    err.status = 401;
    throw err;
  }

  if (res.status === 403) {
    const err = new Error(data.message || "Access denied");
    err.status = 403;
    throw err;
  }

  if (!res.ok) {
    const err = new Error(data.message || "Request failed");
    err.status = res.status;
    throw err;
  }

  return data;
}

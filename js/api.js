import { getInstallId } from "./storage.js";

function apiBase() {
  const cfg = window.RRH_MOBILE_CONFIG || {};
  return String(cfg.apiBaseUrl || "").replace(/\/$/, "");
}

async function parseJsonSafe(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { ok: false, error: "invalid_json", raw: text };
  }
}

export async function apiRequest(path, { method = "GET", body = null, headers = {} } = {}) {
  const url = `${apiBase()}${path}`;
  const init = {
    method,
    headers: Object.assign({}, headers, {
      "x-install-id": getInstallId(),
    }),
  };

  if (body !== null && body !== undefined) {
    init.body = JSON.stringify(body);
    init.headers["Content-Type"] = "application/json";
  }

  const response = await fetch(url, init);
  const payload = await parseJsonSafe(response);
  if (!response.ok || payload.ok === false) {
    const err = new Error(payload.error || `http_${response.status}`);
    err.status = response.status;
    err.payload = payload;
    throw err;
  }
  return payload;
}

export function getPublicConfig() {
  return window.RRH_MOBILE_CONFIG || {};
}

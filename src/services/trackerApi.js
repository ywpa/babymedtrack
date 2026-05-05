import { isNativeApp } from "./platform";

async function parseResponse(response) {
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.message || "Unable to reach the shared tracker.");
  }

  return payload;
}

function normalizeApiBaseUrl(apiBaseUrl = "") {
  const trimmedUrl = apiBaseUrl.trim();

  if (trimmedUrl) {
    return trimmedUrl.replace(/\/+$/, "");
  }

  if (typeof window !== "undefined" && !isNativeApp()) {
    return "";
  }

  return (import.meta.env.VITE_DEFAULT_API_BASE_URL ?? "").replace(/\/+$/, "");
}

function createApiUrl(apiBaseUrl, path) {
  const normalizedApiBaseUrl = normalizeApiBaseUrl(apiBaseUrl);

  if (!normalizedApiBaseUrl) {
    if (typeof window !== "undefined" && !isNativeApp()) {
      return path;
    }

    throw new Error(
      "Set a shared server URL before using shared sync from the Android app."
    );
  }

  return `${normalizedApiBaseUrl}${path}`;
}

export async function openSharedTrackerSession(payload) {
  const response = await fetch(createApiUrl(payload.apiBaseUrl, "/api/tracker/session"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      ...payload,
      apiBaseUrl: undefined
    })
  });

  return parseResponse(response);
}

export async function saveSharedTrackerState(payload) {
  const response = await fetch(createApiUrl(payload.apiBaseUrl, "/api/tracker"), {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      ...payload,
      apiBaseUrl: undefined
    })
  });

  return parseResponse(response);
}

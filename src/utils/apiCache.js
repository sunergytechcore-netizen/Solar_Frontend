// src/utils/apiCache.js
// Lightweight user-scoped API cache with request deduplication and TTL.
// Works seamlessly with both AuthContext fetchAPI and axiosInstance.

const DEFAULT_TTL_MS = 2 * 60 * 1000; // 2 minutes fresh
const STORAGE_PREFIX = "sunergy_api_cache_v1:";
const MAX_MEMORY_ENTRIES = 120;

const memoryCache = new Map();
const inFlightRequests = new Map();

const getCurrentUserScope = () => {
  try {
    const raw = localStorage.getItem("user");
    if (!raw) return "anon";
    const parsed = JSON.parse(raw);
    return String(parsed?._id || parsed?.id || parsed?.email || "anon");
  } catch {
    return "anon";
  }
};

export const buildCacheKey = (url, params = null) => {
  const scope = getCurrentUserScope();
  const paramStr =
    params && typeof params === "object"
      ? Object.keys(params)
          .sort()
          .map((k) => `${k}=${JSON.stringify(params[k])}`)
          .join("&")
      : "";
  return `${scope}::${url}${paramStr ? `?${paramStr}` : ""}`;
};

const readFromStorage = (key) => {
  try {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return null;
    const entry = JSON.parse(raw);
    if (!entry || typeof entry.expiresAt !== "number") return null;
    if (Date.now() > entry.expiresAt) {
      sessionStorage.removeItem(STORAGE_PREFIX + key);
      return null;
    }
    return entry;
  } catch {
    return null;
  }
};

const writeToStorage = (key, entry) => {
  try {
    const serialized = JSON.stringify(entry);
    // Avoid filling sessionStorage with huge payloads (> 500 KB)
    if (serialized.length > 500_000) return;
    sessionStorage.setItem(STORAGE_PREFIX + key, serialized);
  } catch {
    // Ignore quota / privacy mode errors
  }
};

export const getCachedData = (key) => {
  const mem = memoryCache.get(key);
  if (mem) {
    if (Date.now() <= mem.expiresAt) {
      return mem.data;
    }
    memoryCache.delete(key);
  }

  const stored = readFromStorage(key);
  if (stored) {
    memoryCache.set(key, stored);
    return stored.data;
  }

  return null;
};

export const setCachedData = (key, data, ttlMs = DEFAULT_TTL_MS) => {
  const entry = {
    data,
    timestamp: Date.now(),
    expiresAt: Date.now() + ttlMs,
  };

  if (memoryCache.size >= MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }

  memoryCache.set(key, entry);
  writeToStorage(key, entry);
};

export const getInFlightRequest = (key) => inFlightRequests.get(key) || null;

export const setInFlightRequest = (key, promise) => {
  inFlightRequests.set(key, promise);
  promise.finally(() => {
    if (inFlightRequests.get(key) === promise) {
      inFlightRequests.delete(key);
    }
  });
  return promise;
};

/**
 * Invalidate cache entries whose URL segment matches any prefix (or resource name).
 */
export const invalidateCacheByUrl = (urlOrPrefix) => {
  if (!urlOrPrefix) return;

  // Derive resource root e.g. "/api/v1/lead/updateLead/123" -> "/lead"
  const clean = String(urlOrPrefix).split("?")[0];
  const match = clean.match(/\/(?:api\/v\d+\/)?([a-zA-Z0-9_-]+)/);
  const resourceToken = match ? `/${match[1]}` : clean;

  for (const key of Array.from(memoryCache.keys())) {
    if (key.includes(resourceToken) || key.includes(clean)) {
      memoryCache.delete(key);
    }
  }

  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const storageKey = sessionStorage.key(i);
      if (
        storageKey &&
        storageKey.startsWith(STORAGE_PREFIX) &&
        (storageKey.includes(resourceToken) || storageKey.includes(clean))
      ) {
        sessionStorage.removeItem(storageKey);
      }
    }
  } catch {
    // Ignore storage errors
  }
};

export const clearApiCache = () => {
  memoryCache.clear();
  inFlightRequests.clear();
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const storageKey = sessionStorage.key(i);
      if (storageKey && storageKey.startsWith(STORAGE_PREFIX)) {
        sessionStorage.removeItem(storageKey);
      }
    }
  } catch {
    // Ignore storage errors
  }
};

/**
 * Wrap any async fetcher with TTL cache + request deduplication.
 */
export const cachedRequest = async (key, fetcher, { ttlMs = DEFAULT_TTL_MS, forceRefresh = false } = {}) => {
  if (!forceRefresh) {
    const cached = getCachedData(key);
    if (cached !== null) return cached;

    const existing = getInFlightRequest(key);
    if (existing) return existing;
  }

  const promise = Promise.resolve()
    .then(fetcher)
    .then((result) => {
      setCachedData(key, result, ttlMs);
      return result;
    });

  return setInFlightRequest(key, promise);
};

export const API_CACHE_TTL = DEFAULT_TTL_MS;

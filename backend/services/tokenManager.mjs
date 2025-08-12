/**
 * Token Manager Service
 * Manages authentication tokens
 */

const tokenCache = new Map();

export function listCachedTokens() {
  return Array.from(tokenCache.entries()).map(([key, value]) => ({
    key,
    expiresAt: value.expiresAt,
    isValid: new Date() < new Date(value.expiresAt)
  }));
}

export function cacheToken(key, token, expiresIn = 3600) {
  tokenCache.set(key, {
    token,
    expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString()
  });
}

export function getToken(key) {
  const cached = tokenCache.get(key);
  if (!cached) return null;
  
  if (new Date() > new Date(cached.expiresAt)) {
    tokenCache.delete(key);
    return null;
  }
  
  return cached.token;
}

export function clearTokens() {
  tokenCache.clear();
}
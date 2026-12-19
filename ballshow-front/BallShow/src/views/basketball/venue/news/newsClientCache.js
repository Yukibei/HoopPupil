import cache from '../../../../plugins/cache.js'

export const NEWS_FEED_CACHE_TTL_MS = 3 * 60 * 1000

const CACHE_VERSION = 'v3'
const FEED_CACHE_PREFIX = `basketball:news:feed:${CACHE_VERSION}`

function isRecord(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function buildFeedCacheKey(limit, source) {
  const safeLimit = Number.isFinite(limit) && limit > 0 ? limit : 30
  const safeSource = encodeURIComponent(String(source || 'all'))
  return `${FEED_CACHE_PREFIX}:${safeLimit}:${safeSource}`
}

function normalizeCacheEntry(entry) {
  if (!isRecord(entry) || !Number.isFinite(entry.savedAt) || !('data' in entry)) {
    return null
  }

  return entry
}

function readCacheValue(key, ttlMs, options = {}) {
  const { acceptStale = false } = options
  const entry = normalizeCacheEntry(cache.session.getJSON(key))

  if (!entry) {
    return null
  }

  const ageMs = Math.max(0, Date.now() - entry.savedAt)
  const fresh = ageMs <= ttlMs

  if (!fresh && !acceptStale) {
    return null
  }

  return {
    ageMs,
    data: entry.data,
    fresh,
    key,
  }
}

function writeCacheValue(key, data) {
  cache.session.setJSON(key, {
    data,
    savedAt: Date.now(),
  })
}

function normalizeFeedPayload(payload) {
  return {
    items: Array.isArray(payload?.items) ? payload.items : [],
    sourcesStatus: isRecord(payload?.sourcesStatus) ? payload.sourcesStatus : {},
  }
}

export function readNewsFeedCache(params, options = {}) {
  return readCacheValue(
    buildFeedCacheKey(params?.limit, params?.source),
    NEWS_FEED_CACHE_TTL_MS,
    options
  )
}

export function saveNewsFeedCache(params, payload) {
  writeCacheValue(
    buildFeedCacheKey(params?.limit, params?.source),
    normalizeFeedPayload(payload)
  )
}

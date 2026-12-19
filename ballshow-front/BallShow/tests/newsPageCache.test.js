import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  NEWS_FEED_CACHE_TTL_MS,
  NEWS_SUMMARY_CACHE_TTL_MS,
  readNewsFeedCache,
  readNewsSummaryCache,
  saveNewsFeedCache,
  saveNewsSummaryCache,
} from '../src/views/basketball/venue/news/newsClientCache.js'

function createMemoryStorage() {
  const store = new Map()
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null
    },
    setItem(key, value) {
      store.set(key, String(value))
    },
    removeItem(key) {
      store.delete(key)
    },
  }
}

function ageCacheEntry(storage, key, ageMs) {
  const raw = storage.getItem(key)
  const parsed = JSON.parse(raw)
  parsed.savedAt = Date.now() - ageMs
  storage.setItem(key, JSON.stringify(parsed))
}

const currentDir = dirname(fileURLToPath(import.meta.url))
const useNewsPagePath = resolve(
  currentDir,
  '../src/views/basketball/venue/news/useNewsPage.js'
)

test('news feed cache should support fresh and stale reads', () => {
  globalThis.sessionStorage = createMemoryStorage()
  saveNewsFeedCache({ limit: 50 }, {
    feedStatus: { cacheReady: true },
    items: [{ id: 'n1', title: 'cached' }],
    sourcesStatus: { espn: 'database' },
  })

  const fresh = readNewsFeedCache({ limit: 50 })
  assert.equal(fresh?.fresh, true)
  assert.equal(fresh?.data?.items?.[0]?.title, 'cached')

  ageCacheEntry(globalThis.sessionStorage, fresh.key, NEWS_FEED_CACHE_TTL_MS + 1000)
  assert.equal(readNewsFeedCache({ limit: 50 }), null)
  assert.equal(readNewsFeedCache({ limit: 50 }, { acceptStale: true })?.fresh, false)

  delete globalThis.sessionStorage
})

test('news summary cache should persist by article url', () => {
  globalThis.sessionStorage = createMemoryStorage()
  const articleUrl = 'https://example.com/article?id=1'

  saveNewsSummaryCache(articleUrl, 'cached summary')
  const fresh = readNewsSummaryCache(articleUrl)

  assert.equal(fresh?.data?.summary, 'cached summary')
  ageCacheEntry(globalThis.sessionStorage, fresh.key, NEWS_SUMMARY_CACHE_TTL_MS + 1000)
  assert.equal(readNewsSummaryCache(articleUrl), null)
  assert.equal(readNewsSummaryCache(articleUrl, { acceptStale: true })?.data?.summary, 'cached summary')

  delete globalThis.sessionStorage
})

test('news page should read cache before remote retry and avoid blocking retry chain', () => {
  const source = readFileSync(useNewsPagePath, 'utf8')

  assert.match(source, /readNewsFeedCache/)
  assert.match(source, /readNewsSummaryCache/)
  assert.match(source, /scheduleLiveRetry/)
  assert.equal(source.includes('return retryLoadLive(limit)'), false)
})

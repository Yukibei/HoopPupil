import { ref } from 'vue'
import { getNewsFeed } from '@/api/basketball/venue/news'
import { normalizeNewsItem } from './newsItemSupport'
import { readNewsFeedCache, saveNewsFeedCache } from './newsClientCache'

const FEED_PARAMS = Object.freeze({ source: '' })

export function useNewsFeed() {
  const liveList = ref([])
  const sourcesStatus = ref({})
  const feedError = ref('')
  let retryTimer = 0

  function applySnapshot(snapshot) {
    liveList.value = (snapshot?.items || []).map(normalizeNewsItem)
    sourcesStatus.value = snapshot?.sourcesStatus || {}
  }

  function readSnapshot(limit) {
    return readNewsFeedCache({ ...FEED_PARAMS, limit }, { acceptStale: true })
  }

  function clearRetry() {
    if (retryTimer) clearTimeout(retryTimer)
    retryTimer = 0
  }

  function scheduleRetry(limit) {
    clearRetry()
    retryTimer = setTimeout(() => {
      retryTimer = 0
      void requestLiveData(limit, readSnapshot(limit)?.data || null)
    }, 1500)
  }

  function loadLiveData(limit, { force = false } = {}) {
    clearRetry()
    const cache = readSnapshot(limit)
    if (cache?.data?.items?.length && !force) {
      applySnapshot(cache.data)
      feedError.value = ''
      if (!cache.fresh) void requestLiveData(limit, cache.data)
      return Promise.resolve()
    }
    return requestLiveData(limit, cache?.data || null, true)
  }

  async function requestLiveData(limit, fallbackSnapshot, allowRetry = false) {
    try {
      const response = await getNewsFeed({ limit })
      const data = response.data || {}
      const snapshot = {
        items: data.items || [],
        sourcesStatus: data.sources_status || {},
      }
      applySnapshot(snapshot)
      feedError.value = ''
      if (snapshot.items.length) saveNewsFeedCache({ ...FEED_PARAMS, limit }, snapshot)
      return
    } catch {
      feedError.value = '实时资讯暂时无法连接，请稍后重试。'
    }

    if (fallbackSnapshot) {
      applySnapshot(fallbackSnapshot)
      return
    }
    applySnapshot({ items: [], sourcesStatus: {} })
    if (allowRetry) scheduleRetry(limit)
  }

  return { liveList, sourcesStatus, feedError, loadLiveData, clearLiveRetryTimer: clearRetry }
}

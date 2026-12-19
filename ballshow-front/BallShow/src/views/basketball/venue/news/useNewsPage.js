import { computed, getCurrentInstance, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import {
  delNews,
  getNews,
  getNewsArticle,
  listNews
} from '@/api/basketball/venue/news'
import { getNewsDetailId, getNewsSortValue, normalizeNewsItem } from './newsItemSupport'
import { createNewsQueryParams, MESSAGE_TEXT, TAB_TITLE_MAP } from './newsPageConstants'
import { useNewsFeed } from './useNewsFeed'

export function useNewsPage() {
  const { proxy } = getCurrentInstance()
  const activeTab = ref('live')
  const loading = ref(false)
  const localList = ref([])
  const localError = ref('')
  const { liveList, feedError, loadLiveData, clearLiveRetryTimer } = useNewsFeed()
  const total = ref(0)
  const articleViewVisible = ref(false)
  const formVisible = ref(false)
  const currentNews = ref({})
  const articleContent = ref('')
  const articleLoading = ref(false)
  const articleError = ref('')
  let activeDetailRequest = 0
  const editData = ref(null)
  const queryParams = reactive(createNewsQueryParams())

  const tabTitle = computed(() => TAB_TITLE_MAP[activeTab.value] || TAB_TITLE_MAP.live)
  const featuredList = computed(() => (liveList.value.length ? liveList.value : localList.value)
    .filter((item) => item.title && item.coverImg)
    .slice(0, 5))
  const showingLocalFallback = computed(() => activeTab.value === 'live' && liveList.value.length === 0 && localList.value.length > 0)
  const hasVisibleError = computed(() => {
    if (activeTab.value === 'live') return Boolean(feedError.value)
    if (activeTab.value === 'local') return Boolean(localError.value)
    return Boolean(feedError.value || localError.value)
  })
  const displayList = computed(() => {
    let list = activeTab.value === 'live' ? (showingLocalFallback.value ? localList.value : liveList.value)
      : activeTab.value === 'local' ? localList.value : [...localList.value, ...liveList.value]

    if (activeTab.value === 'all') {
      const seen = new Set()
      list = list.filter((item) => {
        const key = item.url || item.newsId || item.id
        if (!key || seen.has(key)) return false
        seen.add(key)
        return true
      })
    }

    if (queryParams.newsType) {
      list = list.filter((item) => item.newsType === queryParams.newsType)
    }

    if (queryParams.title?.trim()) {
      const keyword = queryParams.title.trim().toLowerCase()
      list = list.filter((item) => `${item.title || ''} ${item.content || ''} ${item.source || ''}`.toLowerCase().includes(keyword))
    }

    if (activeTab.value !== 'local') {
      list = list.sort((left, right) => getNewsSortValue(right).localeCompare(getNewsSortValue(left)))
    }

    return list
  })
  const visibleList = computed(() => activeTab.value === 'local'
    ? displayList.value
    : displayList.value.slice((queryParams.pageNum - 1) * queryParams.pageSize, queryParams.pageNum * queryParams.pageSize))
  const paginationTotal = computed(() => activeTab.value === 'local' ? total.value : displayList.value.length)
  const resultCountLabel = computed(() => activeTab.value === 'local'
    ? `共 ${total.value} 条平台资讯`
    : activeTab.value === 'all'
      ? `当前收录 ${displayList.value.length} 条资讯（平台资讯按当前页计）`
      : showingLocalFallback.value
        ? `当前显示 ${displayList.value.length} 条平台资讯`
        : `当前收录 ${displayList.value.length} 条媒体资讯`)

  function stopLoading() {
    loading.value = false
  }

  function getList({ forceLive = false } = {}) {
    loading.value = true
    if (activeTab.value === 'live') return Promise.all([loadLiveData(50, { force: forceLive }), loadLocalRaw()]).finally(stopLoading)
    if (activeTab.value === 'local') return loadLocal()
    return Promise.all([loadLiveData(50, { force: forceLive }), loadLocalRaw()]).finally(stopLoading)
  }

  function retryFeed() {
    return getList({ forceLive: true })
  }

  function retryEmpty() {
    if (hasVisibleError.value) return activeTab.value === 'local' ? getList() : retryFeed()
    return handleReset()
  }

  function loadLocal() {
    return requestLocal(queryParams).finally(stopLoading)
  }

  function loadLocalRaw() {
    return requestLocal({ ...queryParams, pageSize: 30 })
  }

  function requestLocal(params) {
    return listNews({ ...params, recordSource: 'manual' })
      .then((response) => {
        localList.value = (response.rows || []).map((row) => ({ ...normalizeNewsItem(row), isLocalRecord: true }))
        total.value = response.total || 0
        localError.value = ''
      })
      .catch(() => { localError.value = '平台资讯暂时无法连接，请稍后重试。' })
  }

  function onTabChange() {
    queryParams.pageNum = 1
    getList()
  }

  function handleQuery() {
    queryParams.pageNum = 1
    getList()
  }

  function onPageChange() {
    if (activeTab.value === 'local') getList()
  }

  function handleReset() {
    Object.assign(queryParams, createNewsQueryParams())
    getList()
  }

  function handleDetail(row) {
    const requestId = ++activeDetailRequest
    currentNews.value = normalizeNewsItem(row)
    articleContent.value = ''
    articleError.value = ''
    articleViewVisible.value = true

    if (currentNews.value.recordSource === 'feed' && currentNews.value.source && /^https:\/\//i.test(currentNews.value.url)) {
      articleLoading.value = true
      getNewsArticle(currentNews.value.source, currentNews.value.url)
        .then((response) => {
          if (requestId !== activeDetailRequest) return
          articleContent.value = response.data?.content || ''
          if (articleContent.value) articleError.value = ''
        })
        .catch(() => {
          if (requestId === activeDetailRequest) articleError.value = '正文获取失败，请通过原文链接阅读。'
        })
        .finally(() => {
          if (requestId === activeDetailRequest) articleLoading.value = false
        })
    }

    const detailId = getNewsDetailId(row)
    if (!detailId) return

    getNews(detailId)
      .then((response) => {
        if (requestId === activeDetailRequest) currentNews.value = normalizeNewsItem(response.data || row)
      })
      .catch(() => {
        if (requestId === activeDetailRequest && !articleContent.value) articleError.value = '资讯详情获取失败，请通过原文链接阅读。'
      })
  }

  function closeArticle() {
    activeDetailRequest += 1
    articleViewVisible.value = false
    currentNews.value = {}
    articleContent.value = ''
    articleError.value = ''
    articleLoading.value = false
  }

  function handleAdd() {
    editData.value = null
    formVisible.value = true
  }

  function handleEdit(row) {
    editData.value = { ...row }
    formVisible.value = true
  }

  function handleDelete(row) {
    proxy.$modal.confirm(MESSAGE_TEXT.deleteConfirm(row.title))
      .then(() => delNews(row.newsId))
      .then(() => {
        proxy.$modal.msgSuccess(MESSAGE_TEXT.deleteSuccess)
        getList()
      })
      .catch(() => {})
  }

  onMounted(() => {
    getList()
  })

  onBeforeUnmount(() => {
    clearLiveRetryTimer()
  })

  return {
    activeTab,
    loading,
    total,
    articleViewVisible,
    formVisible,
    currentNews,
    articleContent,
    articleLoading,
    articleError,
    editData,
    feedError,
    localError,
    showingLocalFallback,
    hasVisibleError,
    queryParams,
    tabTitle,
    featuredList,
    displayList,
    visibleList,
    paginationTotal,
    resultCountLabel,
    getList,
    retryFeed,
    retryEmpty,
    onTabChange,
    handleQuery,
    onPageChange,
    handleReset,
    handleDetail,
    closeArticle,
    handleAdd,
    handleEdit,
    handleDelete
  }
}

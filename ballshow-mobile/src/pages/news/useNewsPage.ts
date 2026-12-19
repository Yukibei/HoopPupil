import { ref } from 'vue'
import { listCommunityPosts } from '../../api/community'
import { getNews, getNewsFeed, listNews } from '../../api/news'
import { useAuthStore } from '../../store/auth'
import { resolveErrorMessage } from '../../utils/format'
import {
  normalizeCommunityPost,
  normalizeNewsItem,
  type NormalizedCommunityPost,
  type NormalizedNewsItem
} from '../../utils/content'

const COMMUNITY_FALLBACK_SIZE = 6
const NEWS_FEED_SIZE = 16

const resolveNewsIdentity = (item: NormalizedNewsItem) =>
  item.url || item.newsId || `${item.title}-${item.publishedTime}`

const mergeNewsItems = (items: NormalizedNewsItem[]) => {
  const seen = new Set<string>()

  return items
    .filter((item) => {
      const identity = resolveNewsIdentity(item)
      if (!identity || seen.has(identity)) {
        return false
      }

      seen.add(identity)
      return true
    })
    .sort((left, right) => right.publishedTime.localeCompare(left.publishedTime))
}

export const useNewsPage = () => {
  const authStore = useAuthStore()
  const loading = ref(false)
  const loadingDetail = ref(false)
  const errorMessage = ref('')
  const detailError = ref('')
  const total = ref(0)
  const newsItems = ref<NormalizedNewsItem[]>([])
  const fallbackPosts = ref<NormalizedCommunityPost[]>([])
  const currentNews = ref<NormalizedNewsItem | null>(null)

  const loadNewsList = async () => {
    authStore.bootstrap()

    loading.value = true
    errorMessage.value = ''

    try {
      const [feedResult, localResult, postResult] = await Promise.allSettled([
        getNewsFeed(NEWS_FEED_SIZE),
        listNews({
          pageNum: 1,
          pageSize: 12
        }),
        authStore.isLoggedIn
          ? listCommunityPosts({
              pageNum: 1,
              pageSize: COMMUNITY_FALLBACK_SIZE
            })
          : Promise.resolve({ rows: [] as NormalizedCommunityPost[] })
      ])

      const feedItems =
        feedResult.status === 'fulfilled'
          ? (feedResult.value.data?.items || []).map(normalizeNewsItem)
          : []
      const localItems =
        localResult.status === 'fulfilled'
          ? (localResult.value.rows || []).map(normalizeNewsItem)
          : []

      newsItems.value = mergeNewsItems([...feedItems, ...localItems])
      total.value =
        localResult.status === 'fulfilled'
          ? Number(localResult.value.total || newsItems.value.length)
          : newsItems.value.length

      if (postResult.status === 'fulfilled') {
        fallbackPosts.value = authStore.isLoggedIn
          ? (postResult.value.rows || []).map(normalizeCommunityPost)
          : []
      } else {
        fallbackPosts.value = []
      }

      errorMessage.value =
        feedResult.status === 'rejected' && localResult.status === 'rejected'
          ? resolveErrorMessage(feedResult.reason, '资讯列表加载失败')
          : ''
    } catch (error) {
      newsItems.value = []
      fallbackPosts.value = []
      total.value = 0
      errorMessage.value = resolveErrorMessage(error, '资讯列表加载失败')
    } finally {
      loading.value = false
    }
  }

  const loadNewsDetail = async (newsId: string) => {
    loadingDetail.value = true
    detailError.value = ''

    try {
      const response = await getNews(newsId)
      currentNews.value = normalizeNewsItem(response.data || {})
    } catch (error) {
      currentNews.value = null
      detailError.value = error instanceof Error ? error.message : '资讯详情加载失败'
    } finally {
      loadingDetail.value = false
    }
  }

  return {
    loading,
    loadingDetail,
    errorMessage,
    detailError,
    total,
    newsItems,
    fallbackPosts,
    currentNews,
    loadNewsList,
    loadNewsDetail
  }
}

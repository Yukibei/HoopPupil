import { computed, ref } from 'vue'
import { createNewsCommunityPost, getNews, listRelatedNewsCommunityPosts } from '../../api/news'
import { useAuthStore } from '../../store/auth'
import { buildPageUrl, getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { resolveErrorMessage } from '../../utils/format'
import { COMMUNITY_PAGE_ROUTES } from '../../utils/pageRoutes'
import {
  normalizeCommunityPost,
  normalizeNewsItem,
  readNewsPreviewSnapshot,
  type NormalizedCommunityPost,
  type NormalizedNewsItem
} from '../../utils/content'

const RELATED_POST_LIMIT = 3

export const useNewsDetailPage = () => {
  const authStore = useAuthStore()
  const newsId = ref('')
  const currentNews = ref<NormalizedNewsItem | null>(null)
  const relatedPosts = ref<NormalizedCommunityPost[]>([])
  const loadingDetail = ref(false)
  const loadingRelated = ref(false)
  const creatingPost = ref(false)
  const detailError = ref('')
  const relatedError = ref('')

  const isLoggedIn = computed(() => authStore.isLoggedIn)

  const setNewsId = (value: string) => {
    newsId.value = value.trim()
  }

  const loadNewsDetail = async () => {
    if (!newsId.value) {
      currentNews.value = null
      detailError.value = '缺少资讯标识'
      return null
    }

    const previewSnapshot = readNewsPreviewSnapshot(newsId.value)
    const shouldUsePreviewOnly = !/^\d+$/.test(newsId.value)

    loadingDetail.value = true
    detailError.value = ''

    try {
      if (shouldUsePreviewOnly && previewSnapshot) {
        currentNews.value = previewSnapshot
        return previewSnapshot
      }

      const response = await getNews(newsId.value)
      const normalized = normalizeNewsItem(response.data || {})
      currentNews.value = previewSnapshot ? { ...previewSnapshot, ...normalized } : normalized
      return currentNews.value
    } catch (error) {
      if (previewSnapshot) {
        currentNews.value = previewSnapshot
        detailError.value = ''
        return previewSnapshot
      }

      currentNews.value = null
      detailError.value = resolveErrorMessage(error, '资讯详情加载失败')
      return null
    } finally {
      loadingDetail.value = false
    }
  }

  const loadRelatedPosts = async (news: NormalizedNewsItem) => {
    if (!authStore.isLoggedIn) {
      relatedPosts.value = []
      relatedError.value = ''
      return
    }

    loadingRelated.value = true
    relatedError.value = ''

    try {
      const response = await listRelatedNewsCommunityPosts(news.newsId, RELATED_POST_LIMIT)
      relatedPosts.value = (response.data || []).map(normalizeCommunityPost)
    } catch (error) {
      relatedPosts.value = []
      relatedError.value = resolveErrorMessage(error, '相关帖子加载失败')
    } finally {
      loadingRelated.value = false
    }
  }

  const refreshPage = async () => {
    authStore.bootstrap()
    const news = await loadNewsDetail()

    if (!news) {
      relatedPosts.value = []
      relatedError.value = ''
      return
    }

    await loadRelatedPosts(news)
  }

  const openCommunityCreate = async () => {
    if (!currentNews.value) {
      return
    }

    if (!authStore.isLoggedIn) {
      openLoginPage({
        redirect: getCurrentPageUrl()
      })
      return
    }

    if (creatingPost.value) {
      return
    }

    creatingPost.value = true

    try {
      const response = await createNewsCommunityPost(currentNews.value.newsId)
      const createdPostId = response.data?.postId ? String(response.data.postId) : ''

      uni.showToast({
        title: '转帖成功',
        icon: 'success'
      })

      if (createdPostId) {
        uni.navigateTo({ url: buildPageUrl(COMMUNITY_PAGE_ROUTES.detail, { postId: createdPostId }) })
        return
      }

      uni.reLaunch({ url: COMMUNITY_PAGE_ROUTES.center })
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '转帖失败'),
        icon: 'none'
      })
    } finally {
      creatingPost.value = false
    }
  }

  const openRelatedPostDetail = (postId: string) => {
    if (!authStore.isLoggedIn) {
      openLoginPage({
        redirect: getCurrentPageUrl()
      })
      return
    }

    uni.navigateTo({ url: buildPageUrl(COMMUNITY_PAGE_ROUTES.detail, { postId }) })
  }

  const openRelatedLogin = () => {
    openLoginPage({
      redirect: getCurrentPageUrl()
    })
  }

  return {
    currentNews,
    relatedPosts,
    loadingDetail,
    loadingRelated,
    creatingPost,
    detailError,
    relatedError,
    isLoggedIn,
    setNewsId,
    refreshPage,
    openCommunityCreate,
    openRelatedPostDetail,
    openRelatedLogin
  }
}

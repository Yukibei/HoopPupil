import { computed, ref } from 'vue'
import {
  listCommunityFavorites,
  toggleCommunityFavorite,
  type CommunityFavorite
} from '../../api/community'
import { useAuthStore } from '../../store/auth'
import { resolveErrorMessage } from '../../utils/format'

export interface NormalizedFavoritePost {
  favoriteId: string
  postId: string
  content: string
  authorName: string
  authorAvatar: string
  createTime: string
}

const formatDateTime = (value?: string) => {
  if (!value) {
    return '暂无时间'
  }

  return String(value).replace('T', ' ').slice(0, 16)
}

const normalizeFavoritePost = (favorite: CommunityFavorite): NormalizedFavoritePost => ({
  favoriteId: String(favorite.id ?? ''),
  postId: String(favorite.targetId ?? ''),
  content: favorite.targetContent || '暂无帖子摘要',
  authorName: favorite.targetUserName || '社区用户',
  authorAvatar: favorite.targetUserAvatar || '',
  createTime: formatDateTime(favorite.createTime)
})

export const useMyFavoritesPage = () => {
  const authStore = useAuthStore()
  const loading = ref(false)
  const actionPostId = ref('')
  const errorMessage = ref('')
  const favorites = ref<NormalizedFavoritePost[]>([])

  const isLoggedIn = computed(() => authStore.isLoggedIn)

  const loadMyFavorites = async () => {
    authStore.bootstrap()

    if (!authStore.isLoggedIn) {
      favorites.value = []
      errorMessage.value = ''
      return
    }

    loading.value = true
    errorMessage.value = ''

    try {
      const response = await listCommunityFavorites('post')
      favorites.value = (response.data || [])
        .filter((item) => item.targetType === 'post')
        .map(normalizeFavoritePost)
    } catch (error) {
      favorites.value = []
      errorMessage.value = resolveErrorMessage(error, '收藏列表加载失败')
    } finally {
      loading.value = false
    }
  }

  const removeFavorite = async (item: NormalizedFavoritePost) => {
    if (!item.postId || actionPostId.value) {
      return
    }

    actionPostId.value = item.postId

    try {
      await toggleCommunityFavorite('post', item.postId)
      favorites.value = favorites.value.filter((favorite) => favorite.postId !== item.postId)
      uni.showToast({
        title: '已取消收藏',
        icon: 'success'
      })
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '取消收藏失败'),
        icon: 'none'
      })
    } finally {
      actionPostId.value = ''
    }
  }

  return {
    loading,
    actionPostId,
    errorMessage,
    favorites,
    isLoggedIn,
    loadMyFavorites,
    removeFavorite
  }
}

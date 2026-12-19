import { computed, ref } from 'vue'
import {
  checkShoeFavorite,
  getMarketSellerInfo,
  getMarketShoe,
  getShoeFavoriteCount,
  getShoeRating,
  listShoeReviews,
  toggleShoeFavorite
} from '../../api/market'
import { useAuthStore } from '../../store/auth'
import { resolveErrorMessage } from '../../utils/format'
import {
  normalizeMarketReview,
  normalizeMarketSeller,
  normalizeMarketShoe,
  type NormalizedMarketReview,
  type NormalizedMarketSeller,
  type NormalizedMarketShoe
} from '../../utils/market'

export const useShoeDetailPage = () => {
  const authStore = useAuthStore()
  const shoeId = ref('')
  const currentShoe = ref<NormalizedMarketShoe | null>(null)
  const sellerInfo = ref<NormalizedMarketSeller | null>(null)
  const reviews = ref<NormalizedMarketReview[]>([])
  const averageRating = ref('0.0')
  const favoriteCount = ref(0)
  const favorited = ref(false)
  const loading = ref(false)
  const actionLoading = ref(false)
  const errorMessage = ref('')

  const isSeller = computed(() => {
    const userId = String(authStore.profile?.userId ?? '')
    return Boolean(currentShoe.value?.sellerId && currentShoe.value.sellerId === userId)
  })

  const canCreateTrade = computed(
    () => Boolean(currentShoe.value) && !isSeller.value && currentShoe.value?.status === '0'
  )

  const setShoeId = (value: string) => {
    shoeId.value = value.trim()
  }

  const loadShoeDetail = async () => {
    if (!shoeId.value) {
      errorMessage.value = '缺少球鞋标识'
      currentShoe.value = null
      sellerInfo.value = null
      reviews.value = []
      averageRating.value = '0.0'
      favoriteCount.value = 0
      favorited.value = false
      return
    }

    loading.value = true
    errorMessage.value = ''

    try {
      const shoeResponse = await getMarketShoe(shoeId.value)
      const normalizedShoe = normalizeMarketShoe(shoeResponse.data || {})
      currentShoe.value = normalizedShoe

      const [sellerResult, ratingResult, reviewResult, favoriteResult, countResult] =
        await Promise.allSettled([
          normalizedShoe.sellerId ? getMarketSellerInfo(normalizedShoe.sellerId) : Promise.resolve(null),
          getShoeRating(shoeId.value),
          listShoeReviews(shoeId.value),
          checkShoeFavorite(shoeId.value),
          getShoeFavoriteCount(shoeId.value)
        ])

      sellerInfo.value =
        sellerResult.status === 'fulfilled' && sellerResult.value
          ? normalizeMarketSeller(sellerResult.value.data || {})
          : null

      averageRating.value =
        ratingResult.status === 'fulfilled'
          ? Number(ratingResult.value.data || 0).toFixed(1)
          : '0.0'

      reviews.value =
        reviewResult.status === 'fulfilled'
          ? (reviewResult.value.data || []).map(normalizeMarketReview)
          : []

      favorited.value =
        favoriteResult.status === 'fulfilled'
          ? Boolean(favoriteResult.value.data?.favorited)
          : false

      favoriteCount.value =
        countResult.status === 'fulfilled'
          ? Number(countResult.value.data || 0)
          : 0
    } catch (error) {
      currentShoe.value = null
      sellerInfo.value = null
      reviews.value = []
      averageRating.value = '0.0'
      favoriteCount.value = 0
      favorited.value = false
      errorMessage.value = resolveErrorMessage(error, '球鞋详情加载失败')
    } finally {
      loading.value = false
    }
  }

  const toggleFavoriteStatus = async () => {
    if (!currentShoe.value || actionLoading.value) {
      return
    }

    actionLoading.value = true

    try {
      const response = await toggleShoeFavorite(currentShoe.value.shoeId)
      const nextFavorited = Boolean(response.data?.favorited)
      favorited.value = nextFavorited
      favoriteCount.value = Math.max(0, favoriteCount.value + (nextFavorited ? 1 : -1))
      uni.showToast({
        title: nextFavorited ? '已加入收藏' : '已取消收藏',
        icon: 'success'
      })
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '收藏操作失败'),
        icon: 'none'
      })
    } finally {
      actionLoading.value = false
    }
  }

  return {
    currentShoe,
    sellerInfo,
    reviews,
    averageRating,
    favoriteCount,
    favorited,
    loading,
    actionLoading,
    errorMessage,
    isSeller,
    canCreateTrade,
    setShoeId,
    loadShoeDetail,
    toggleFavoriteStatus
  }
}

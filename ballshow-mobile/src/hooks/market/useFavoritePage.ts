import { ref } from 'vue'
import { listFavoriteMarketShoes, toggleShoeFavorite } from '../../api/market'
import { resolveErrorMessage } from '../../utils/format'
import {
  normalizeMarketShoe,
  type NormalizedMarketShoe
} from '../../utils/market'

export const useFavoritePage = () => {
  const loading = ref(false)
  const errorMessage = ref('')
  const actionShoeId = ref('')
  const favorites = ref<NormalizedMarketShoe[]>([])

  const loadFavoriteShoes = async () => {
    loading.value = true
    errorMessage.value = ''

    try {
      const response = await listFavoriteMarketShoes()
      favorites.value = (response.data || []).map(normalizeMarketShoe)
    } catch (error) {
      favorites.value = []
      errorMessage.value = resolveErrorMessage(error, '收藏列表加载失败')
    } finally {
      loading.value = false
    }
  }

  const removeFavoriteShoe = async (shoe: NormalizedMarketShoe) => {
    if (actionShoeId.value) {
      return
    }

    actionShoeId.value = shoe.shoeId

    try {
      const response = await toggleShoeFavorite(shoe.shoeId)
      const stillFavorited = Boolean(response.data?.favorited)

      favorites.value = stillFavorited
        ? favorites.value
        : favorites.value.filter((item) => item.shoeId !== shoe.shoeId)

      uni.showToast({
        title: stillFavorited ? '收藏状态已刷新' : '已取消收藏',
        icon: 'success'
      })
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '取消收藏失败'),
        icon: 'none'
      })
    } finally {
      actionShoeId.value = ''
    }
  }

  return {
    loading,
    errorMessage,
    actionShoeId,
    favorites,
    loadFavoriteShoes,
    removeFavoriteShoe
  }
}

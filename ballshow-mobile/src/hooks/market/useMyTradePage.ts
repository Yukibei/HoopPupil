import { computed, ref } from 'vue'
import {
  addShoeReview,
  getMarketShoe,
  listMyMarketTrades,
  updateMarketTradeStatus
} from '../../api/market'
import { useAuthStore } from '../../store/auth'
import { buildPageUrl } from '../../utils/auth'
import { resolveErrorMessage } from '../../utils/format'
import { resolveDisplayImageUrl } from '../../utils/media/display'
import { MARKET_PAGE_ROUTES } from '../../utils/pageRoutes'
import {
  buildMockShipNo,
  marketReviewRatingOptions,
  normalizeMarketShoe,
  normalizeMarketTrade,
  type MarketTradeAction,
  type NormalizedMarketTrade
} from '../../utils/market'

const TRADE_PAGE_SIZE = 30

const withResolvedTradeCover = (trade: NormalizedMarketTrade): NormalizedMarketTrade => ({
  ...trade,
  coverImg: resolveDisplayImageUrl(trade.coverImg)
})

export const useMyTradePage = () => {
  const authStore = useAuthStore()
  const loading = ref(false)
  const errorMessage = ref('')
  const trades = ref<NormalizedMarketTrade[]>([])
  const actionTradeId = ref('')
  const reviewTradeId = ref('')
  const reviewRating = ref(5)
  const reviewContent = ref('')
  const reviewedTradeIds = ref<string[]>([])

  const currentUserId = computed(() => String(authStore.profile?.userId ?? ''))

  const mapTrades = (source: NormalizedMarketTrade[]) =>
    source.map((trade) => ({
      ...trade,
      actions: trade.actions.filter(
        (action) => action.key !== 'review' || !reviewedTradeIds.value.includes(trade.tradeId)
      )
    }))

  const fillTradeShoeMeta = async (source: NormalizedMarketTrade[]) => {
    const missingTradeShoeIds = Array.from(
      new Set(
        source
          .filter(
            (trade) =>
              trade.shoeId &&
              (!trade.coverImg ||
                trade.brand === '未知品牌' ||
                trade.size === '未标注尺码' ||
                trade.conditionLabel === '未知成色')
          )
          .map((trade) => trade.shoeId)
      )
    )

    if (!missingTradeShoeIds.length) {
      return source.map(withResolvedTradeCover)
    }

    const shoeResults = await Promise.allSettled(
      missingTradeShoeIds.map(async (shoeId) => {
        const response = await getMarketShoe(shoeId)
        return normalizeMarketShoe(response.data || {})
      })
    )

    const shoeMap = new Map(
      shoeResults.flatMap((result) =>
        result.status === 'fulfilled' ? [[result.value.shoeId, result.value] as const] : []
      )
    )

    return source
      .map((trade) => {
        const shoe = shoeMap.get(trade.shoeId)
        if (!shoe) {
          return trade
        }

        return {
          ...trade,
          shoeName: trade.shoeName === '未命名球鞋' ? shoe.shoeName : trade.shoeName,
          coverImg: trade.coverImg || shoe.coverImg,
          brand: trade.brand === '未知品牌' ? shoe.brand : trade.brand,
          size: trade.size === '未标注尺码' ? shoe.size : trade.size,
          condition: trade.condition === 'used' ? shoe.condition : trade.condition,
          conditionLabel:
            trade.conditionLabel === '未知成色' ? shoe.conditionLabel : trade.conditionLabel
        }
      })
      .map(withResolvedTradeCover)
  }

  const loadTradeList = async () => {
    loading.value = true
    errorMessage.value = ''

    try {
      const response = await listMyMarketTrades({
        pageNum: 1,
        pageSize: TRADE_PAGE_SIZE
      })

      const normalizedTrades = (response.rows || []).map((trade) =>
        normalizeMarketTrade(trade, currentUserId.value)
      )

      const hydratedTrades = await fillTradeShoeMeta(normalizedTrades)
      trades.value = mapTrades(hydratedTrades)
    } catch (error) {
      trades.value = []
      errorMessage.value = resolveErrorMessage(error, '交易列表加载失败')
    } finally {
      loading.value = false
    }
  }

  const closeReviewEditor = () => {
    reviewTradeId.value = ''
    reviewRating.value = 5
    reviewContent.value = ''
  }

  const startReview = (tradeId: string) => {
    reviewTradeId.value = tradeId
    reviewRating.value = 5
    reviewContent.value = ''
  }

  const handleTradeAction = async (
    trade: NormalizedMarketTrade,
    action: MarketTradeAction['key']
  ) => {
    if (actionTradeId.value) {
      return
    }

    if (action === 'review') {
      startReview(trade.tradeId)
      return
    }

    if (action === 'refund') {
      uni.navigateTo({
        url: buildPageUrl(MARKET_PAGE_ROUTES.refunds, {
          tradeId: trade.tradeId,
          shoeName: trade.shoeName
        })
      })
      return
    }

    if (action === 'pay') {
      uni.navigateTo({
        url: buildPageUrl(MARKET_PAGE_ROUTES.checkout, {
          shoeId: trade.shoeId,
          tradeId: trade.tradeId
        })
      })
      return
    }

    actionTradeId.value = trade.tradeId

    try {
      await updateMarketTradeStatus({
        tradeId: trade.tradeId,
        action,
        shipNo: action === 'ship' ? buildMockShipNo(trade.tradeId) : undefined
      })

      const successMessageMap: Record<string, string> = {
        cancel: '交易已取消',
        ship: '已模拟发货',
        confirm: '已确认收货'
      }

      uni.showToast({
        title: successMessageMap[action] || '交易状态已更新',
        icon: 'success'
      })

      await loadTradeList()
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '交易操作失败'),
        icon: 'none'
      })
    } finally {
      actionTradeId.value = ''
    }
  }

  const submitReview = async (trade: NormalizedMarketTrade) => {
    if (actionTradeId.value || reviewTradeId.value !== trade.tradeId) {
      return
    }

    if (!reviewContent.value.trim()) {
      uni.showToast({
        title: '请填写评价内容',
        icon: 'none'
      })
      return
    }

    actionTradeId.value = trade.tradeId

    try {
      await addShoeReview({
        tradeId: trade.tradeId,
        shoeId: trade.shoeId,
        rating: reviewRating.value,
        content: reviewContent.value.trim()
      })

      reviewedTradeIds.value = [...reviewedTradeIds.value, trade.tradeId]
      closeReviewEditor()

      uni.showToast({
        title: '评价提交成功',
        icon: 'success'
      })

      await loadTradeList()
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '评价提交失败'),
        icon: 'none'
      })
    } finally {
      actionTradeId.value = ''
    }
  }

  return {
    loading,
    errorMessage,
    trades,
    actionTradeId,
    reviewTradeId,
    reviewRating,
    reviewContent,
    ratingOptions: marketReviewRatingOptions,
    loadTradeList,
    closeReviewEditor,
    handleTradeAction,
    submitReview
  }
}

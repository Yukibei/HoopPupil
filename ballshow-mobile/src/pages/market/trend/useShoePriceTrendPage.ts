import { computed, ref } from 'vue'
import { listShoeTradeTrend, type MarketShoeTradeTrendPoint } from '../../../api/market'
import { extractErrorMessage } from '../../../utils/format'
import {
  buildShoePriceTrendPage,
  parseShoePriceTrendQuery,
  type ShoePriceTrendHistoryPoint,
  type ShoePriceTrendQuery,
  type ShoePriceTrendRange
} from './shoe-price-trend-directory.js'

const rangeToDays = (range: ShoePriceTrendRange) =>
  range === '7d' ? 7 : range === '90d' ? 90 : 30

const pickValue = (
  point: MarketShoeTradeTrendPoint,
  camelKey: keyof MarketShoeTradeTrendPoint,
  snakeKey: keyof MarketShoeTradeTrendPoint
) => point[camelKey] ?? point[snakeKey]

const toNumber = (value: unknown) => {
  const numberValue = Number(value)
  return Number.isFinite(numberValue) ? numberValue : 0
}

const normalizeTrendPoint = (point: MarketShoeTradeTrendPoint): ShoePriceTrendHistoryPoint => ({
  tradeDate: String(pickValue(point, 'tradeDate', 'trade_date') || ''),
  avgPrice: toNumber(pickValue(point, 'avgPrice', 'avg_price')),
  highPrice: toNumber(pickValue(point, 'highPrice', 'high_price')),
  lowPrice: toNumber(pickValue(point, 'lowPrice', 'low_price')),
  tradeCount: toNumber(pickValue(point, 'tradeCount', 'trade_count'))
})

const isTrendEndpointMissing = (error: unknown) =>
  extractErrorMessage(error).includes('状态码：404')

export const useShoePriceTrendPage = () => {
  const query = ref<ShoePriceTrendQuery>(parseShoePriceTrendQuery())
  const history = ref<ShoePriceTrendHistoryPoint[]>([])
  const historyLoading = ref(false)
  const historyError = ref('')
  const historyNotice = ref('')

  const pageModel = computed(() => buildShoePriceTrendPage(query.value, history.value))

  const loadHistory = async () => {
    historyLoading.value = true
    historyError.value = ''
    historyNotice.value = ''

    try {
      const response = await listShoeTradeTrend({
        shoeId: query.value.shoeId === 'market-benchmark' ? undefined : query.value.shoeId,
        brand: query.value.brand || undefined,
        days: rangeToDays(query.value.range)
      })

      history.value = (response.data || [])
        .map(normalizeTrendPoint)
        .filter((item) => item.tradeDate && item.avgPrice > 0)
    } catch (error) {
      history.value = []
      if (isTrendEndpointMissing(error)) {
        historyNotice.value = '当前服务暂未开放真实成交接口，已自动切换为参考曲线。'
      } else {
        historyError.value = '真实成交趋势暂时不可用，已先展示参考曲线。'
      }
    } finally {
      historyLoading.value = false
    }
  }

  const hydrate = async (options: Record<string, string | undefined> = {}) => {
    query.value = parseShoePriceTrendQuery(options)
    await loadHistory()
  }

  const selectRange = async (range: ShoePriceTrendRange) => {
    if (range === query.value.range) {
      return
    }

    query.value = {
      ...query.value,
      range
    }
    await loadHistory()
  }

  return {
    query,
    pageModel,
    historyLoading,
    historyError,
    historyNotice,
    hydrate,
    selectRange
  }
}

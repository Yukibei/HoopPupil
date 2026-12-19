export type ShoePriceTrendRange = '7d' | '30d' | '90d'

export interface ShoePriceTrendQuery {
  shoeId: string
  shoeName: string
  brand: string
  basePrice: number
  originalPrice: number
  range: ShoePriceTrendRange
}

export interface ShoePriceTrendHistoryPoint {
  tradeDate: string
  avgPrice: number
  highPrice: number
  lowPrice: number
  tradeCount: number
}

export interface ShoePriceTrendRangeOption {
  key: ShoePriceTrendRange
  label: string
}

export interface ShoePriceTrendMetricCard {
  label: string
  value: string
  hint: string
}

export interface ShoePriceTrendSignal {
  label: string
  value: string
  tone: 'blue' | 'amber' | 'emerald'
}

export interface ShoePriceTrendTip {
  title: string
  detail: string
  tone: 'primary' | 'secondary' | 'ghost'
}

export interface ShoePriceTrendCandle {
  key: string
  label: string
  openPrice: string
  closePrice: string
  highPrice: string
  lowPrice: string
  direction: 'up' | 'down'
  wickTopPercent: number
  wickHeightPercent: number
  bodyTopPercent: number
  bodyHeightPercent: number
}

export interface ShoePriceTrendPageModel {
  heroTitle: string
  heroDescription: string
  compareLine: string
  dataSourceLabel: string
  sampleCount: number
  selectedRange: ShoePriceTrendRange
  rangeOptions: ShoePriceTrendRangeOption[]
  summaryCards: ShoePriceTrendMetricCard[]
  candles: ShoePriceTrendCandle[]
  marketSignals: ShoePriceTrendSignal[]
  tradeTips: ShoePriceTrendTip[]
}

const RANGE_OPTIONS: ShoePriceTrendRangeOption[] = [
  { key: '7d', label: '7 天' },
  { key: '30d', label: '30 天' },
  { key: '90d', label: '90 天' }
]

const RANGE_TO_CANDLES: Record<ShoePriceTrendRange, number> = {
  '7d': 7,
  '30d': 10,
  '90d': 12
}

const toText = (value: unknown, fallback = '') => {
  if (value === null || value === undefined || value === '') {
    return fallback
  }

  return String(value)
}

const toNumber = (value: unknown, fallback: number) => {
  const numericValue = Number(value)
  return Number.isFinite(numericValue) && numericValue > 0 ? numericValue : fallback
}

const toPriceText = (value: number) => `￥${Math.round(value)}`

const clampPercent = (value: number) => Math.max(0, Math.min(100, value))

const normalizeRange = (value?: string): ShoePriceTrendRange =>
  value === '7d' || value === '30d' || value === '90d' ? value : '30d'

const createSeed = (text: string) => {
  let seed = 0

  for (const char of text) {
    seed = (seed * 131 + char.charCodeAt(0)) % 2147483647
  }

  return seed || 2026
}

const nextSeed = (seed: number) => (seed * 48271) % 2147483647

const createSeries = (query: ShoePriceTrendQuery) => {
  const candleCount = RANGE_TO_CANDLES[query.range]
  const dayStep = query.range === '90d' ? 7 : query.range === '30d' ? 3 : 1
  let seed = createSeed(`${query.shoeName}-${query.brand}-${query.range}-${query.basePrice}`)
  let previousClose = query.basePrice * 0.92
  const candles = []

  for (let index = 0; index < candleCount; index += 1) {
    seed = nextSeed(seed)
    const swing = ((seed % 170) - 85) / 10
    seed = nextSeed(seed)
    const spread = 46 + (seed % 60)
    const open = Math.max(260, previousClose + swing)
    const close = Math.max(260, open + ((seed % 120) - 60) / 10)
    const high = Math.max(open, close) + spread
    const low = Math.max(180, Math.min(open, close) - spread * 0.82)

    candles.push({
      index,
      label: `${index * dayStep + dayStep}d`,
      open,
      close,
      high,
      low
    })

    previousClose = close
  }

  return candles
}

const formatTradeDateLabel = (value: string) => {
  const normalized = value.includes('T') ? value.split('T')[0] : value
  const parts = normalized.split('-')
  if (parts.length >= 3) {
    return `${Number(parts[1])}/${Number(parts[2])}`
  }
  return normalized || '成交日'
}

const createSeriesFromHistory = (
  query: ShoePriceTrendQuery,
  history: ShoePriceTrendHistoryPoint[]
) => {
  let previousClose = history[0]?.avgPrice || query.basePrice

  return history.map((item, index) => {
    const avgPrice = item.avgPrice > 0 ? item.avgPrice : previousClose
    const high = item.highPrice > 0 ? item.highPrice : avgPrice
    const low = item.lowPrice > 0 ? item.lowPrice : avgPrice
    const open = index === 0 ? avgPrice : previousClose
    const close = avgPrice
    previousClose = close

    return {
      index,
      label: formatTradeDateLabel(item.tradeDate),
      open,
      close,
      high: Math.max(open, close, high),
      low: Math.min(open, close, low)
    }
  })
}

export const parseShoePriceTrendQuery = (
  query: Record<string, string | undefined> = {}
): ShoePriceTrendQuery => ({
  shoeId: toText(query.shoeId, 'market-benchmark'),
  shoeName: toText(query.shoeName, 'Air Jordan 1 Chicago'),
  brand: toText(query.brand, 'Jordan'),
  basePrice: toNumber(query.basePrice, 1899),
  originalPrice: toNumber(query.originalPrice, 1299),
  range: normalizeRange(query.range)
})

export const buildShoePriceTrendPage = (
  query: ShoePriceTrendQuery,
  history: ShoePriceTrendHistoryPoint[] = []
): ShoePriceTrendPageModel => {
  const hasRealHistory = history.length > 0
  const rawCandles = hasRealHistory ? createSeriesFromHistory(query, history) : createSeries(query)
  const highs = rawCandles.map((item) => item.high)
  const lows = rawCandles.map((item) => item.low)
  const globalHigh = Math.max(...highs)
  const globalLow = Math.min(...lows)
  const priceSpan = Math.max(1, globalHigh - globalLow)
  const lastCandle = rawCandles[rawCandles.length - 1]
  const firstCandle = rawCandles[0]
  const latestPrice = lastCandle?.close || query.basePrice
  const highPrice = Math.max(...highs)
  const lowPrice = Math.min(...lows)
  const changePercent = ((latestPrice - firstCandle.close) / Math.max(1, firstCandle.close)) * 100
  const amplitudePercent = ((highPrice - lowPrice) / Math.max(1, lowPrice)) * 100
  const premiumPercent = ((latestPrice - query.originalPrice) / Math.max(1, query.originalPrice)) * 100

  return {
    heroTitle: `${query.shoeName} 价格走势`,
    heroDescription: hasRealHistory
      ? `${query.brand} 已按真实成交样本生成移动端价格走势。`
      : `${query.brand} 暂无足够成交样本，当前展示挂单参考曲线。`,
    compareLine: `当前参考价 ${toPriceText(latestPrice)}，相对发售价 ${toPriceText(query.originalPrice)} ${
      premiumPercent >= 0 ? '溢价' : '回落'
    } ${Math.abs(premiumPercent).toFixed(1)}%。`,
    dataSourceLabel: hasRealHistory ? '真实成交' : '挂单参考',
    sampleCount: history.reduce((sum, item) => sum + item.tradeCount, 0),
    selectedRange: query.range,
    rangeOptions: RANGE_OPTIONS,
    summaryCards: [
      { label: '最新均价', value: toPriceText(latestPrice), hint: '最近一根 K 线收盘' },
      { label: '周期高点', value: toPriceText(highPrice), hint: `${query.range} 内高位` },
      { label: '周期低点', value: toPriceText(lowPrice), hint: `${query.range} 内低位` }
    ],
    candles: rawCandles.map((item) => {
      const bodyHigh = Math.max(item.open, item.close)
      const bodyLow = Math.min(item.open, item.close)
      const wickTopPercent = ((globalHigh - item.high) / priceSpan) * 100
      const wickHeightPercent = ((item.high - item.low) / priceSpan) * 100
      const bodyTopPercent = ((globalHigh - bodyHigh) / priceSpan) * 100
      const bodyHeightPercent = Math.max(8, ((bodyHigh - bodyLow) / priceSpan) * 100)

      return {
        key: `${query.range}-${item.index}`,
        label: item.label,
        openPrice: toPriceText(item.open),
        closePrice: toPriceText(item.close),
        highPrice: toPriceText(item.high),
        lowPrice: toPriceText(item.low),
        direction: item.close >= item.open ? 'up' : 'down',
        wickTopPercent: clampPercent(wickTopPercent),
        wickHeightPercent: clampPercent(wickHeightPercent),
        bodyTopPercent: clampPercent(bodyTopPercent),
        bodyHeightPercent: clampPercent(bodyHeightPercent)
      }
    }),
    marketSignals: [
      { label: '阶段涨跌', value: `${changePercent >= 0 ? '+' : ''}${changePercent.toFixed(1)}%`, tone: changePercent >= 0 ? 'emerald' : 'amber' },
      { label: '振幅区间', value: `${amplitudePercent.toFixed(1)}%`, tone: 'blue' },
      { label: '发售价差', value: `${premiumPercent >= 0 ? '+' : ''}${premiumPercent.toFixed(1)}%`, tone: premiumPercent >= 0 ? 'emerald' : 'amber' }
    ],
    tradeTips: [
      {
        title: changePercent >= 0 ? '继续观察高位承接' : '优先看低位回补',
        detail: changePercent >= 0
          ? '近期收盘仍在抬高，移动端先建议把挂单价贴近最新均价，不要直接追高。'
          : '近段价格回落更明显，优先把提醒价挂在低位区间，等放量再考虑成交。',
        tone: 'primary'
      },
      {
        title: '结合尺码与成色判断',
        detail: '当前趋势页先给出市场轮廓，后续可以继续挂接尺码分布、成色差价和成交频率。',
        tone: 'secondary'
      },
      {
        title: hasRealHistory ? '已接入真实成交样本' : '成交样本不足',
        detail: hasRealHistory
          ? `当前曲线来自 ${history.reduce((sum, item) => sum + item.tradeCount, 0)} 条成交记录，后续成交会继续刷新。`
          : '当前鞋款真实成交数据不足，页面先用挂单价生成参考，成交后会切换为真实曲线。',
        tone: 'ghost'
      }
    ]
  }
}

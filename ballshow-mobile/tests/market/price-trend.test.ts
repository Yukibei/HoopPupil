import { MARKET_PAGE_ROUTES } from '../../src/utils/pageRoutes.js'
import {
  buildShoePriceTrendPage,
  parseShoePriceTrendQuery
} from '../../src/pages/market/trend/shoe-price-trend-directory.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const assertTruthy = (value: unknown, message: string) => {
  if (!value) {
    throw new Error(message)
  }
}

const run = () => {
  assertEqual(
    MARKET_PAGE_ROUTES.trend,
    '/pages/market/trend/index',
    'market trend route should be registered'
  )

  const query = parseShoePriceTrendQuery({
    shoeId: 'shoe-aj1-chicago',
    shoeName: 'Air Jordan 1 Chicago',
    brand: 'Jordan',
    basePrice: '1899',
    originalPrice: '1299',
    range: '30d'
  })

  assertEqual(query.shoeName, 'Air Jordan 1 Chicago', 'trend query should keep shoe name')
  assertEqual(query.basePrice, 1899, 'trend query should parse base price')
  assertEqual(query.range, '30d', 'trend query should keep valid range')

  const page = buildShoePriceTrendPage(query)

  assertEqual(page.heroTitle, 'Air Jordan 1 Chicago 价格走势', 'trend page should expose hero title')
  assertEqual(page.summaryCards[0]?.label, '最新均价', 'trend page should expose summary cards')
  assertEqual(page.rangeOptions.length, 3, 'trend page should expose 3 range options')
  assertEqual(page.candles.length, 10, '30d trend should be compressed to 10 candles for mobile')
  assertTruthy(page.candles[0]?.bodyHeightPercent > 0, 'trend page should expose candle body height')
  assertEqual(page.marketSignals[1]?.label, '振幅区间', 'trend page should expose market signals')
  assertEqual(page.tradeTips[0]?.tone, 'primary', 'trend page should expose action tips')
  assertTruthy(page.compareLine.includes('发售价'), 'trend compare line should mention original price')
  assertEqual(page.dataSourceLabel, '挂单参考', 'trend page should mark fallback reference source')

  const realPage = buildShoePriceTrendPage(query, [
    { tradeDate: '2026-04-01', avgPrice: 1600, highPrice: 1680, lowPrice: 1520, tradeCount: 2 },
    { tradeDate: '2026-04-03', avgPrice: 1760, highPrice: 1800, lowPrice: 1720, tradeCount: 1 },
    { tradeDate: '2026-04-06', avgPrice: 1690, highPrice: 1730, lowPrice: 1650, tradeCount: 3 }
  ])

  assertEqual(realPage.dataSourceLabel, '真实成交', 'trend page should use real trade source')
  assertEqual(realPage.sampleCount, 6, 'trend page should count real trade samples')
  assertEqual(realPage.candles.length, 3, 'trend page should map real trend points to candles')

  console.log('Market price trend tests passed.')
}

run()

import {
  AI_PAGE_ROUTES,
  BASKETBALL_PAGE_ROUTES,
  DASHBOARD_PAGE_ROUTES,
  MARKET_PAGE_ROUTES
} from '../../src/utils/pageRoutes.js'
import {
  buildMobileDashboardPage,
  parseMobileDashboardOptions
} from '../../src/pages/dashboard/mobile/mobile-dashboard-directory.js'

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
    DASHBOARD_PAGE_ROUTES.mobile,
    '/pages/dashboard/mobile/index',
    'dashboard mobile route should be registered'
  )

  const query = parseMobileDashboardOptions({ range: '30d' })
  const page = buildMobileDashboardPage(query.range)

  assertEqual(query.range, '30d', 'dashboard query should keep valid range')
  assertEqual(page.rangeOptions.length, 2, 'dashboard should expose 2 range options')
  assertEqual(page.heroMetrics[0]?.label, 'ReID 命中', 'dashboard should expose hero metrics')
  assertEqual(page.kpiCards.length, 4, 'dashboard should expose 4 KPI cards')
  assertEqual(page.quickActions[0]?.url, AI_PAGE_ROUTES.reid, 'dashboard should point to ReID route')
  assertEqual(
    page.quickActions[1]?.url,
    BASKETBALL_PAGE_ROUTES.statsLeaderboard,
    'dashboard should point to leaderboard route'
  )
  assertEqual(
    page.quickActions[2]?.url,
    MARKET_PAGE_ROUTES.center,
    'dashboard should point to market center'
  )
  assertEqual(page.reidTrendBoard.points.length, 10, '30d ReID trend should compress to 10 points')
  assertEqual(page.tradeTrendBoard.points.length, 10, '30d trade trend should compress to 10 points')
  assertEqual(page.matches.length, 3, 'dashboard should expose 3 key matches')
  assertTruthy(page.hotPlayers[0]?.tags.includes('持球推进'), 'dashboard should expose player tags')
  assertEqual(page.regionDistribution[0]?.share, 31, 'dashboard should expose region distribution')

  console.log('Mobile dashboard tests passed.')
}

run()

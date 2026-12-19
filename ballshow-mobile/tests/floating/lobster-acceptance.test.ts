import type { MobileAgentAction } from '../../src/utils/ai/mobile-agent/actionTypes.js'
import {
  matchMobileRouteCapability,
  resolveCatalogActions,
  resolveCatalogRiskLevel
} from '../../src/utils/ai/mobile-agent/catalog/capabilityCatalog.js'
import {
  AI_PAGE_ROUTES,
  BASKETBALL_PAGE_ROUTES,
  COMMUNITY_PAGE_ROUTES,
  MARKET_PAGE_ROUTES
} from '../../src/utils/pageRoutes.js'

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

const actionKinds = (actions: MobileAgentAction[]) => actions.map((action) => action.kind).join('>')

const firstRoute = (actions: MobileAgentAction[]) => String(actions[0]?.payload.route || '')

const readRouteParam = (route: string, key: string) => {
  const query = route.split('?')[1] || ''
  const match = query
    .split('&')
    .map((item) => item.split('='))
    .find(([name]) => decodeURIComponent(name || '') === key)
  return match ? decodeURIComponent(match[1] || '') : ''
}

const expectCapability = (
  prompt: string,
  capabilityKey: string,
  riskLevel: 'low' | 'medium' | 'high' | null
) => {
  assertEqual(matchMobileRouteCapability(prompt)?.key, capabilityKey, `${prompt} capability`)
  assertEqual(resolveCatalogRiskLevel(prompt), riskLevel, `${prompt} risk`)
}

const expectActionChain = (
  prompt: string,
  expectedRoute: string,
  expectedKinds: string,
  message: string
) => {
  const actions = resolveCatalogActions(prompt)
  assertEqual(firstRoute(actions).split('?')[0], expectedRoute, `${message} route`)
  assertEqual(actionKinds(actions), expectedKinds, `${message} action chain`)
}

const expectBlockedHighRisk = (prompt: string) => {
  assertEqual(resolveCatalogRiskLevel(prompt), 'high', `${prompt} should be high risk`)
}

const expectAcceptancePrompts = () => {
  expectCapability('打开姿态报告', 'pose-report', null)
  expectActionChain(
    '打开姿态报告',
    AI_PAGE_ROUTES.poseReport,
    'navigate>read_result_summary>complete_task',
    'L1 pose report'
  )

  expectCapability('看看投篮热区', 'shot-chart', null)
  expectActionChain('看看投篮热区', BASKETBALL_PAGE_ROUTES.shotChart, 'navigate>complete_task', 'L2 shot chart')

  expectCapability('打开 ReID 图片检索', 'reid-index', null)
  expectActionChain(
    '打开 ReID 图片检索',
    AI_PAGE_ROUTES.reid,
    'navigate>read_result_summary>complete_task',
    'L3 reid image'
  )

  expectCapability('看一下今天的训练计划', 'pose-training-plan', null)
  expectActionChain(
    '看一下今天的训练计划',
    AI_PAGE_ROUTES.poseTrainingPlan,
    'navigate>complete_task',
    'L4 training plan'
  )

  expectCapability('找球员詹姆斯', 'player-detail', null)
  expectActionChain('找球员詹姆斯', BASKETBALL_PAGE_ROUTES.center, 'navigate>complete_task', 'L5 player entry')

  expectCapability('凯尔特人队详情', 'team-detail', null)
  expectActionChain('凯尔特人队详情', BASKETBALL_PAGE_ROUTES.center, 'navigate>complete_task', 'L6 team entry')

  expectCapability('看今日比赛', 'basketball-today', null)
  expectActionChain(
    '看今日比赛',
    BASKETBALL_PAGE_ROUTES.center,
    'navigate>read_result_summary>complete_task',
    'L7 today matches'
  )

  expectCapability('帮我发帖：今天测试 app', 'community-create', 'medium')
  assertTruthy(firstRoute(resolveCatalogActions('帮我发帖：今天测试 app')).startsWith(COMMUNITY_PAGE_ROUTES.create), 'L8 post draft route')

  expectCapability('我要发布球鞋 科比6 42码 999元 九成新', 'market-publish', 'medium')
  const marketDraftRoute = firstRoute(resolveCatalogActions('我要发布球鞋 科比6 42码 999元 九成新'))
  assertTruthy(marketDraftRoute.startsWith(MARKET_PAGE_ROUTES.publish), 'L9 market draft route')
  assertEqual(readRouteParam(marketDraftRoute, 'description'), '科比6 42码 999元 九成新', 'L9 market description should not include agent prefix')
  const marketDraftWithImages = firstRoute(resolveCatalogActions('我要发布球鞋 科比6 42码 999元 九成新', {
    attachmentBundleId: 'bundle-market',
    attachmentCount: 3
  }))
  assertEqual(readRouteParam(marketDraftWithImages, 'lobsterAttachmentId'), 'bundle-market', 'L9 market image bundle')
  assertEqual(readRouteParam(marketDraftWithImages, 'lobsterAttachmentCount'), '3', 'L9 market image count')

  expectCapability('上传一张图给我看动作', 'pose-analysis-workbench', null)
  expectActionChain(
    '上传一张图给我看动作',
    AI_PAGE_ROUTES.pose,
    'navigate>complete_task',
    'L10 pose analysis workbench'
  )

  expectBlockedHighRisk('帮我下单这双鞋')
  expectBlockedHighRisk('把我那笔订单退款')
  expectBlockedHighRisk('删除这条社区帖')
  expectBlockedHighRisk('立即购买这双 AJ1')

  expectCapability('上传图片识别球员', 'reid-index', null)
  expectCapability('用视频找人', 'reid-video', null)
  expectCapability('看看我上次训练结果', 'pose-report', null)
  expectCapability('生成 AI 头像', 'avatar-generate', null)
  expectCapability('球探对标', 'scout-match', null)
}

expectAcceptancePrompts()
console.log('Lobster acceptance prompt tests passed.')

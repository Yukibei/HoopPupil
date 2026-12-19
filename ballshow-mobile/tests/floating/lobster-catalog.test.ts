import {
  matchMobileRouteCapability,
  resolveCatalogActions
} from '../../src/utils/ai/mobile-agent/catalog/capabilityCatalog.js'
import { lobsterQuickCommands } from '../../src/utils/ai/mobile-agent/floating/lobsterQuickCommands.js'
import {
  AI_PAGE_ROUTES,
  BASKETBALL_PAGE_ROUTES,
  COMMUNITY_PAGE_ROUTES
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

const readRouteParam = (route: string, key: string) => {
  const query = route.split('?')[1] || ''
  const match = query
    .split('&')
    .map((item) => item.split('='))
    .find(([name]) => decodeURIComponent(name || '') === key)
  return match ? decodeURIComponent(match[1] || '') : ''
}

const expectLongTailReidPrompts = () => {
  assertEqual(
    matchMobileRouteCapability('上传图片识别球员')?.key,
    'reid-index',
    'image reid long-tail prompt should hit catalog'
  )
  assertEqual(
    matchMobileRouteCapability('识别这个人')?.key,
    'reid-index',
    'person recognition long-tail prompt should hit catalog'
  )
  assertEqual(
    matchMobileRouteCapability('用视频找人')?.key,
    'reid-video',
    'video reid long-tail prompt should hit catalog'
  )
  assertEqual(
    matchMobileRouteCapability('看看我上次训练结果')?.key,
    'pose-report',
    'latest training result prompt should hit pose report'
  )
  assertEqual(
    matchMobileRouteCapability('上传一张图给我看动作')?.key,
    'pose-analysis-workbench',
    'pose image review prompt should hit pose workbench instead of reid'
  )
  assertEqual(
    matchMobileRouteCapability('生成 AI 头像')?.key,
    'avatar-generate',
    'avatar prompt should hit avatar workbench'
  )
  assertEqual(
    matchMobileRouteCapability('球探对标')?.key,
    'scout-match',
    'scout prompt should hit scout workbench'
  )
}

const expectDetailQueriesAvoidBlankPages = () => {
  const playerActions = resolveCatalogActions('找球员詹姆斯')
  const teamActions = resolveCatalogActions('凯尔特人队详情')
  const matchActions = resolveCatalogActions('比赛详情')

  assertEqual(playerActions[0]?.payload.route, BASKETBALL_PAGE_ROUTES.center, 'player query route')
  assertEqual(teamActions[0]?.payload.route, BASKETBALL_PAGE_ROUTES.center, 'team query route')
  assertEqual(matchActions[0]?.payload.route, BASKETBALL_PAGE_ROUTES.center, 'match query route')
  assertEqual(playerActions[0]?.payload.contextKey, 'player-detail', 'player query context')
  assertEqual(teamActions[0]?.payload.contextKey, 'team-detail', 'team query context')
  assertEqual(matchActions[0]?.payload.contextKey, 'match-detail', 'match query context')
  assertEqual(
    playerActions[playerActions.length - 1]?.summary,
    '已打开篮球首页。球员详情需要从球员列表中选择进入，我会把上下文带到训练管家。',
    'player query should keep visible guide in final receipt'
  )
  assertEqual(
    teamActions[teamActions.length - 1]?.summary,
    '已打开篮球首页。球队详情需要从球队列表中选择进入，我会把上下文带到训练管家。',
    'team query should keep visible guide in final receipt'
  )
}

const expectCatalogActionShape = () => {
  const reidActions = resolveCatalogActions('打开 ReID 图片检索')
  assertEqual(reidActions[0]?.payload.route, AI_PAGE_ROUTES.reid, 'reid route')
  assertEqual(reidActions[0]?.payload.contextKey, 'reid-index', 'reid context key')
  assertEqual(reidActions[1]?.kind, 'read_result_summary', 'reid should request summary after navigate')

  const postActions = resolveCatalogActions('帮我发帖：今天测试 app')
  assertEqual(postActions[0]?.payload.riskLevel, 'medium', 'post create should be medium risk')
  assertTruthy(
    String(postActions[0]?.payload.route || '').startsWith(COMMUNITY_PAGE_ROUTES.create),
    'post create should open draft page'
  )
  assertTruthy(
    String(postActions[0]?.payload.route || '').includes('content='),
    'post create route should include draft content'
  )

  const poseWithImageActions = resolveCatalogActions('上传一张图给我看动作', {
    attachmentBundleId: 'bundle-pose',
    attachmentCount: 1
  })
  const poseRoute = String(poseWithImageActions[0]?.payload.route || '')
  assertEqual(poseRoute.split('?')[0], AI_PAGE_ROUTES.pose, 'pose attachment route')
  assertEqual(readRouteParam(poseRoute, 'lobsterAttachmentId'), 'bundle-pose', 'pose attachment id')
  assertEqual(poseWithImageActions[0]?.payload.autoRun, '1', 'pose attachment should request autorun')

  const avatarWithImageActions = resolveCatalogActions('生成 AI 头像', {
    attachmentBundleId: 'bundle-avatar',
    attachmentCount: 1
  })
  const avatarRoute = String(avatarWithImageActions[0]?.payload.route || '')
  assertEqual(avatarRoute.split('?')[0], AI_PAGE_ROUTES.avatar, 'avatar attachment route')
  assertEqual(readRouteParam(avatarRoute, 'lobsterAttachmentId'), 'bundle-avatar', 'avatar attachment id')
}

const expectQuickCommandsStayCataloged = () => {
  for (const command of lobsterQuickCommands) {
    assertEqual(
      matchMobileRouteCapability(command.prompt)?.key,
      command.capabilityKey,
      `quick command should hit ${command.capabilityKey}`
    )
  }
}

const run = () => {
  expectLongTailReidPrompts()
  expectDetailQueriesAvoidBlankPages()
  expectCatalogActionShape()
  expectQuickCommandsStayCataloged()
  console.log('Lobster catalog tests passed.')
}

run()

import {
  normalizeAssistantAction,
  type MobileAgentAction,
  type MobileAgentExecutionResult
} from '../../src/utils/ai/mobile-agent/actionTypes.js'
import {
  executeMobileAgentActionQueue,
  type MobileAgentActionExecutor
} from '../../src/utils/ai/mobile-agent/runner/mobileAgentActionQueue.js'
import {
  flushAssistantStreamBuffer,
  parseAssistantStreamBuffer
} from '../../src/api/ai/assistant/streamParser.js'
import { warnAssistantStreamParseIssues } from '../../src/api/ai/assistant/streamEventEmitter.js'
import {
  canAutoNavigateToRoute,
  extractExplicitMobileRouteCommand,
  navigateByMobileAgent,
  resolveMobileAgentRoute
} from '../../src/utils/ai/mobile-agent/routePolicy.js'
import { mobileRouteCapabilityMap } from '../../src/utils/ai/mobile-agent/catalog/routeCapabilityMap.js'
import {
  AI_PAGE_ROUTES,
  BASKETBALL_PAGE_ROUTES,
  COMMUNITY_PAGE_ROUTES,
  MARKET_PAGE_ROUTES
} from '../../src/utils/pageRoutes.js'
import { buildLobsterTraceReceipt } from '../../src/hooks/ai/mobile-agent/lobsterActionPresentation.js'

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

const expectMappedActionKind = (
  sourceKind: string,
  expectedKind: string,
  message: string
) => {
  const action = normalizeAssistantAction({
    kind: sourceKind,
    summary: `测试 ${sourceKind}`,
    payload: {
      pageKey: 'pose-match',
      targetKey: 'upload-dropzone',
      fieldKey: 'mode',
      value: 'video'
    }
  })

  assertTruthy(action, `${message} should normalize`)
  assertEqual(action?.kind, expectedKind, message)
  assertEqual(action?.payload.targetKey, 'upload-dropzone', `${message} should keep targetKey`)
}

const createQueueAction = (
  actionId: string,
  kind: MobileAgentAction['kind'],
  summary: string
): MobileAgentAction => ({
  actionId,
  kind,
  summary,
  payload: {
    pageKey: 'community-create',
    route: '/pages/community/create/index'
  }
})

const createQueueSuccess = (action: MobileAgentAction): MobileAgentExecutionResult => ({
  actionId: action.actionId,
  status: action.kind === 'complete_task' ? 'done' : 'ok',
  message: action.summary,
  resultSummary: action.summary
})

const expectConfirmingQueueKeepsRemainingActions = async () => {
  const actions = [
    createQueueAction('open-create', 'navigate', '打开发帖页'),
    createQueueAction('read-summary', 'read_result_summary', '读取发帖准备状态'),
    createQueueAction('complete', 'complete_task', '已进入发帖准备页')
  ]
  const executedIds: string[] = []
  let remainingIds = ''
  const executor: MobileAgentActionExecutor = async (action) => {
    executedIds.push(action.actionId)
    if (action.actionId === 'open-create') {
      return {
        actionId: action.actionId,
        status: 'confirming',
        message: '需要确认后继续',
        confirmRequest: {
          action,
          title: '确认打开发帖页',
          description: '将打开准备页，最终发布仍由你确认。',
          confirmText: '继续',
          cancelText: '取消'
        }
      }
    }
    return createQueueSuccess(action)
  }

  const confirmingResult = await executeMobileAgentActionQueue({
    actions,
    executor,
    callbacks: {
      onConfirming: (_action, _result, remainingActions) => {
        remainingIds = remainingActions.map((item) => item.actionId).join(',')
      }
    }
  })

  assertEqual(confirmingResult.status, 'confirming', 'queue should pause for confirmation')
  assertEqual(executedIds.join(','), 'open-create', 'queue should stop before remaining actions')
  assertEqual(remainingIds, 'read-summary,complete', 'queue should expose remaining actions')

  const continuedIds: string[] = []
  const continuationExecutor: MobileAgentActionExecutor = async (action) => {
    continuedIds.push(action.actionId)
    return createQueueSuccess(action)
  }
  const continuedResult = await executeMobileAgentActionQueue({
    actions: actions.slice(1),
    executor: continuationExecutor
  })

  assertEqual(continuedResult.status, 'done', 'remaining queue should finish after confirmation')
  assertEqual(continuedIds.join(','), 'read-summary,complete', 'remaining actions should run in order')
}

const expectStreamParserReportsBadBlocks = () => {
  const parsed = parseAssistantStreamBuffer(
    '{"type":"plan","summary":"准备"}\n{bad-json}\n{"type":"delta","content":"继续'
  )
  assertEqual(parsed.events.length, 1, 'parser should keep valid complete events')
  assertEqual(parsed.events[0]?.type, 'plan', 'parser should parse the first event')
  assertEqual(parsed.issues.length, 1, 'parser should report malformed complete lines')
  assertTruthy(parsed.issues[0]?.preview.includes('bad-json'), 'parser issue should include preview')
  assertTruthy(parsed.rest.includes('delta'), 'parser should keep incomplete tail as rest')

  const flushed = flushAssistantStreamBuffer('{"type":"done","preview":"完成"}')
  assertEqual(flushed.events[0]?.type, 'done', 'flush should parse final event without newline')
  assertEqual(flushed.issues.length, 0, 'flush should not report valid final event')

  const badFlush = flushAssistantStreamBuffer('{still-bad}')
  assertEqual(badFlush.events.length, 0, 'bad flush should not emit fake events')
  assertEqual(badFlush.issues.length, 1, 'bad flush should report parse issue')
}

const expectStreamIssueReportingIsDevOnly = () => {
  const originalWarn = console.warn
  const globalWithUni = globalThis as typeof globalThis & {
    uni?: { $emit: (event: string, payload: { issues: unknown[]; timestamp: number }) => void }
  }
  const originalUni = globalWithUni.uni
  let warnCount = 0
  let emittedEvent = ''

  console.warn = () => {
    warnCount += 1
  }
  globalWithUni.uni = {
    $emit: (event) => {
      emittedEvent = event
    }
  }

  try {
    warnAssistantStreamParseIssues([{ message: 'bad json', preview: '{bad}' }], { debugEnabled: false })
    assertEqual(warnCount, 0, 'stream parse issue should stay silent outside debug mode')
    assertEqual(emittedEvent, '', 'stream parse issue should not emit outside debug mode')

    warnAssistantStreamParseIssues([{ message: 'bad json', preview: '{bad}' }], { debugEnabled: true })
    assertEqual(warnCount, 1, 'stream parse issue should warn in debug mode')
    assertEqual(emittedEvent, 'lobster-stream:bad-chunk', 'stream parse issue should emit debug event')
  } finally {
    console.warn = originalWarn
    if (originalUni) {
      globalWithUni.uni = originalUni
    } else {
      delete globalWithUni.uni
    }
  }
}

const expectTraceReceiptPrefersReadableSummary = () => {
  const navigateAction = createQueueAction('open-today', 'navigate', '打开篮球首页')
  navigateAction.payload.route = BASKETBALL_PAGE_ROUTES.center
  navigateAction.payload.contextKey = 'basketball-today'

  const readAction = createQueueAction('read-today', 'read_result_summary', '读取今日比赛摘要')
  const completeAction = createQueueAction('complete', 'complete_task', '已定位到今日比赛')

  const receipt = buildLobsterTraceReceipt([
    {
      step: 1,
      action: navigateAction,
      result: {
        actionId: navigateAction.actionId,
        status: 'ok',
        message: '已打开目标页面'
      },
      startedAt: 1,
      endedAt: 2
    },
    {
      step: 2,
      action: readAction,
      result: {
        actionId: readAction.actionId,
        status: 'ok',
        message: '已读取页面摘要',
        resultSummary: '今日 2 场比赛，1 场进行中。'
      },
      startedAt: 2,
      endedAt: 3
    },
    {
      step: 3,
      action: completeAction,
      result: {
        actionId: completeAction.actionId,
        status: 'done',
        message: '已完成',
        resultSummary: '已定位到今日比赛'
      },
      startedAt: 3,
      endedAt: 4
    }
  ])

  assertEqual(receipt, '今日 2 场比赛，1 场进行中。', 'trace receipt should prefer readable summary')
}

const expectSamePathQueryRouteNavigates = async () => {
  const globalRuntime = globalThis as typeof globalThis & {
    getCurrentPages?: () => Array<{ route?: string }>
    uni?: {
      navigateTo?: (options: { url: string, success?: () => void, fail?: (error: { errMsg?: string }) => void }) => void
      reLaunch?: (options: { url: string, success?: () => void, fail?: (error: { errMsg?: string }) => void }) => void
    }
  }
  const originalGetCurrentPages = globalRuntime.getCurrentPages
  const originalUni = globalRuntime.uni
  let navigatedUrl = ''

  try {
    globalRuntime.getCurrentPages = () => [{ route: AI_PAGE_ROUTES.poseTraining.replace(/^\//, '') }]
    globalRuntime.uni = {
      navigateTo: ({ url, success }) => {
        navigatedUrl = url
        success?.()
      },
      reLaunch: ({ url, success }) => {
        navigatedUrl = url
        success?.()
      }
    }

    await navigateByMobileAgent(`${AI_PAGE_ROUTES.poseTraining}?nativePoseOnly=1`)
    assertEqual(
      navigatedUrl,
      `${AI_PAGE_ROUTES.poseTraining}?nativePoseOnly=1`,
      'same path route with query should navigate instead of returning early'
    )
  } finally {
    if (originalGetCurrentPages) {
      globalRuntime.getCurrentPages = originalGetCurrentPages
    } else {
      delete globalRuntime.getCurrentPages
    }
    if (originalUni) {
      globalRuntime.uni = originalUni
    } else {
      delete globalRuntime.uni
    }
  }
}

const run = async () => {
  expectMappedActionKind('highlight', 'focus_section', 'highlight should map to focus_section')
  expectMappedActionKind('scroll_into_view', 'focus_section', 'scroll should map to focus_section')
  expectMappedActionKind('set_form_value', 'set_field', 'form value should map to set_field')
  expectMappedActionKind(
    'read_result_evidence',
    'read_result_summary',
    'evidence read should map to result summary'
  )
  assertEqual(normalizeAssistantAction({ kind: 'open_browser' }), null, 'unknown action should be dropped')

  assertEqual(
    resolveMobileAgentRoute('/ai-pose/match?source=demo'),
    `${AI_PAGE_ROUTES.poseMatch}?source=demo`,
    'pose match web route should map to mobile route and keep query'
  )
  assertEqual(resolveMobileAgentRoute('/ai-pose/analyze'), AI_PAGE_ROUTES.pose, 'pose analyze route')
  assertEqual(resolveMobileAgentRoute('/ai-pose/stgcn'), AI_PAGE_ROUTES.pose, 'pose lab route')
  assertEqual(resolveMobileAgentRoute('/reid/smart-search'), AI_PAGE_ROUTES.reid, 'reid image route')
  assertEqual(resolveMobileAgentRoute('/reid/video-search'), AI_PAGE_ROUTES.reidVideo, 'reid video route')
  assertEqual(
    resolveMobileAgentRoute('/basketball/shot-chart'),
    BASKETBALL_PAGE_ROUTES.shotChart,
    'shot chart route'
  )
  assertEqual(
    resolveMobileAgentRoute('/basketball/ai-report'),
    AI_PAGE_ROUTES.scoutReport,
    'scout report route'
  )
  assertEqual(resolveMobileAgentRoute('/lifestyle/market'), MARKET_PAGE_ROUTES.center, 'market route')
  assertEqual(resolveMobileAgentRoute('/community/post'), COMMUNITY_PAGE_ROUTES.center, 'community route')
  assertEqual(
    resolveMobileAgentRoute('/community/post/edit'),
    COMMUNITY_PAGE_ROUTES.create,
    'community create route'
  )
  assertEqual(resolveMobileAgentRoute('/index'), '/pages/index/index', 'home route')
  assertEqual(resolveMobileAgentRoute('/user/profile'), '/pages/mine/index', 'profile route')

  assertEqual(canAutoNavigateToRoute('/ai-pose/match'), true, 'mapped route should pass allowlist')
  assertEqual(
    canAutoNavigateToRoute(`${AI_PAGE_ROUTES.poseTraining}?nativePoseOnly=1`),
    true,
    'native pose training route with query should pass allowlist'
  )
  assertEqual(
    extractExplicitMobileRouteCommand(`打开 ${AI_PAGE_ROUTES.poseTraining}?\n nativePoseOnly=1`),
    `${AI_PAGE_ROUTES.poseTraining}?nativePoseOnly=1`,
    'explicit mobile route command should preserve nativePoseOnly query'
  )
  assertEqual(
    extractExplicitMobileRouteCommand('打开 /unsafe/admin?debug=1'),
    '',
    'explicit mobile route command should reject unknown routes'
  )
  assertEqual(canAutoNavigateToRoute('/unsafe/admin'), false, 'unknown route should stay blocked')
  await expectSamePathQueryRouteNavigates()

  const reidCapability = mobileRouteCapabilityMap.find((item) => item.key === 'reid-index')
  const reidVideoCapability = mobileRouteCapabilityMap.find((item) => item.key === 'reid-video')
  const playerCapability = mobileRouteCapabilityMap.find((item) => item.key === 'player-detail')

  assertTruthy(
    reidCapability?.keywords.includes('上传图片识别球员'),
    'long-tail image reid prompt should be cataloged'
  )
  assertTruthy(
    reidVideoCapability?.keywords.includes('用视频找人'),
    'long-tail video reid prompt should be cataloged'
  )
  assertEqual(
    playerCapability?.route,
    BASKETBALL_PAGE_ROUTES.center,
    'player query without id should open basketball center instead of blank detail'
  )

  await expectConfirmingQueueKeepsRemainingActions()
  expectStreamParserReportsBadBlocks()
  expectStreamIssueReportingIsDevOnly()
  expectTraceReceiptPrefersReadableSummary()

  console.log('Mobile agent protocol tests passed.')
}

await run()

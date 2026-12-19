import {
  LOBSTER_ASSISTANT_CODE,
  type AssistantActionEvent,
  type AssistantAgentContext,
  type AssistantStreamEvent
} from '../../../../api/ai/assistant/types.js'
import { streamAssistantChat } from '../../../../api/ai/assistant/stream.js'
import { request, type ApiDataResponse } from '../../../../api/http.js'
import {
  normalizeAssistantAction,
  type MobileAgentAction,
  type MobileAgentExecutionResult
} from '../actionTypes.js'
import { resolveCatalogActions } from '../catalog/capabilityCatalog.js'
import { executeMobileAgentAction } from '../mobileAgentExecutor.js'
import { observeCurrentMobilePage } from '../observer/mobilePageObserver.js'
import { summarizeMobileAgentSnapshot } from '../observer/mobilePageSnapshotTypes.js'
import {
  getMobileAgentBuiltinScriptSummaries,
  resolveMobileAgentBuiltinActions
} from '../scripts/builtinScripts.js'
import { extractExplicitMobileRouteCommand } from '../routePolicy.js'
import { createMobileAgentLoopGuard } from './mobileAgentLoopGuard.js'
import {
  createTraceSummary,
  hasBlockingTraceResult,
  hasTraceActionKind,
  type MobileAgentTraceItem
} from './mobileAgentTrace.js'

export interface RunMobileAgentTaskOptions {
  content: string
  agentContext: AssistantAgentContext
  attachmentBundleId?: string
  attachmentCount?: number
  signal?: AbortSignal
  onPlan: (summary: string) => void
  onDelta: (content: string) => void
  onActionStart: (action: MobileAgentAction) => void
  onActionResult: (action: MobileAgentAction, result: MobileAgentExecutionResult) => void
  onConfirming: (
    action: MobileAgentAction,
    result: MobileAgentExecutionResult,
    remainingActions: MobileAgentAction[]
  ) => void
  onError: (message: string) => void
}

export interface RunMobileAgentTaskResult {
  preview: string
  trace: MobileAgentTraceItem[]
  executed: boolean
}

const NO_EXECUTABLE_ACTION_MESSAGE =
  '我还没有拿到可执行动作，已为你保留上下文，可展开训练管家继续处理。'

const mergeAgentContext = async (
  baseContext: AssistantAgentContext,
  trace: MobileAgentTraceItem[]
): Promise<AssistantAgentContext> => {
  const snapshot = await observeCurrentMobilePage()
  const snapshotSummary = summarizeMobileAgentSnapshot(snapshot)
  return {
    ...baseContext,
    currentPage: `${snapshot.title} ${snapshot.route}`,
    lastResult: snapshot.result?.summary || baseContext.lastResult,
    taskTarget: [baseContext.taskTarget, snapshotSummary, createTraceSummary(trace)]
      .filter(Boolean)
      .join('\n\n'),
    capabilities: [
      ...(baseContext.capabilities || []),
      ...snapshot.capabilities.map((item) => ({
        key: item.key,
        description: item.description,
        tags: item.actionKinds.join(','),
        route: snapshot.route,
        input: item.requiredParams?.map((param) => param.key).join(','),
        output: item.label
      }))
    ],
    scripts: [
      ...(baseContext.scripts || []),
      ...getMobileAgentBuiltinScriptSummaries()
    ],
    matchedCapabilities: [
      ...(baseContext.matchedCapabilities || []),
      ...snapshot.capabilities.map((item) => item.key)
    ]
  }
}

const createActionEventHandler = (
  options: RunMobileAgentTaskOptions,
  trace: MobileAgentTraceItem[],
  lastPreview: { value: string }
) => {
  const guard = createMobileAgentLoopGuard()
  let actionIndex = 0
  let blocked = false

  const runAction = async (action: MobileAgentAction, remainingActions: MobileAgentAction[] = []) => {
    const step = guard.nextStep()
    const startedAt = Date.now()
    options.onActionStart(action)
    const result = await executeMobileAgentAction(action)
    const traceItem = {
      step,
      action,
      result,
      startedAt,
      endedAt: Date.now()
    }
    trace.push(traceItem)
    guard.recordStatus(result.status)
    blocked = result.status !== 'ok' && result.status !== 'done'

    if (result.resultSummary) {
      lastPreview.value = result.resultSummary
    } else {
      lastPreview.value = result.message
    }

    if (result.status === 'confirming') {
      options.onConfirming(action, result, remainingActions)
    } else {
      options.onActionResult(action, result)
    }

    return result
  }

  const handleActionEvent = async (event: AssistantActionEvent) => {
    if (blocked || guard.shouldStop()) {
      return
    }

    const action = normalizeAssistantAction(event, actionIndex)
    actionIndex += 1
    if (!action) {
      blocked = true
      options.onError('当前页面不支持该操作，后续步骤已停止')
      return
    }

    await runAction(action)
  }

  return { handleActionEvent, runAction, blocked: () => blocked || guard.shouldStop() }
}

const shouldRunBuiltinFallback = (trace: MobileAgentTraceItem[]) => trace.length === 0

const resolveFollowUpActions = (goal: string, trace: MobileAgentTraceItem[]) => {
  if (hasTraceActionKind(trace, 'read_result_summary')) {
    return []
  }

  return resolveMobileAgentBuiltinActions(goal).filter((action) => action.kind === 'read_result_summary')
}

export const runMobileAgentTask = async (
  options: RunMobileAgentTaskOptions
): Promise<RunMobileAgentTaskResult> => {
  const trace: MobileAgentTraceItem[] = []
  const lastPreview = { value: '小龙虾已完成' }
  const runner = createActionEventHandler(options, trace, lastPreview)
  const explicitRoute = extractExplicitMobileRouteCommand(options.content)
  if (explicitRoute) {
    options.onPlan('小龙虾正在打开指定页面')
    await runner.runAction({
      actionId: `direct-route-mobile-action-${Date.now()}`,
      kind: 'navigate',
      summary: '打开指定页面',
      payload: {
        route: explicitRoute,
        riskLevel: 'low'
      }
    })
    return {
      preview: lastPreview.value,
      trace,
      executed: trace.length > 0
    }
  }

  const catalogActions = resolveCatalogActions(options.content, {
    attachmentBundleId: options.attachmentBundleId,
    attachmentCount: options.attachmentCount
  })
  if (catalogActions.length > 0) {
    const { data: id } = await request<ApiDataResponse<string>>({
      url: `/ai/assistant/pages/mobile/${catalogActions.length}`, method: 'POST'
    })
    if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error('页面任务编号无效')
    catalogActions.forEach((action, index) => { action.actionId = `page:${id}:${index}` })
    options.onPlan('小龙虾正在按已接入能力执行')
    for (const [index, action] of catalogActions.entries()) {
      if (options.signal?.aborted || runner.blocked()) break
      const result = await runner.runAction(action, catalogActions.slice(index + 1))
      if (result.status !== 'ok' && result.status !== 'done') {
        break
      }
    }
    return {
      preview: lastPreview.value,
      trace,
      executed: trace.length > 0
    }
  }

  const handleEvent = async (event: AssistantStreamEvent) => {
    if (event.type === 'plan') {
      options.onPlan(event.summary || '小龙虾正在处理')
      return
    }

    if (event.type === 'delta') {
      options.onDelta(event.content || '')
      return
    }

    if (event.type === 'action') {
      await runner.handleActionEvent(event)
      return
    }

    if (event.type === 'done') {
      if (!hasBlockingTraceResult(trace)) {
        lastPreview.value = event.preview || lastPreview.value
      }
      return
    }

    if (event.type === 'error') {
      options.onError(event.message || '小龙虾处理失败')
    }
  }

  await streamAssistantChat(
    {
      assistantCode: LOBSTER_ASSISTANT_CODE,
      content: options.content,
      agentContext: await mergeAgentContext(options.agentContext, trace)
    },
    {
      signal: options.signal,
      onEvent: handleEvent
    }
  )

  const fallbackActions = shouldRunBuiltinFallback(trace)
    ? resolveMobileAgentBuiltinActions(options.content)
    : hasBlockingTraceResult(trace) ? [] : resolveFollowUpActions(options.content, trace)
  for (const action of fallbackActions) {
    if (runner.blocked()) break
    await runner.runAction(action)
  }

  if (trace.length === 0) {
    lastPreview.value = NO_EXECUTABLE_ACTION_MESSAGE
  }

  return {
    preview: lastPreview.value,
    trace,
    executed: trace.length > 0
  }
}

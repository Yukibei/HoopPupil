import { generateActionNarration } from '../../ai-agent/narration/generateActionNarration.js'
import request from '@/utils/request'
import { interpretResult } from '../../ai-agent/narration/resultInterpreter.js'
import { getAgentPageContext } from '../../ai-agent/support/agentPageContextRegistry.js'
import { hasManifestInterpreter } from '../../ai-agent/manifest/manifestRegistry.js'
import { requiresManualButtonConfirmation } from '../../ai-agent/policy/agentExecutionPolicy.js'
import {
  recordActionResult,
  recordResultSummary,
  setCurrentPage
} from '../../ai-agent/support/agentTaskMemory.js'
import {
  normalizeAssistantChatContent,
  normalizeFollowUpPrompts
} from './assistantDisplayNormalization.js'

function createActionMessage(event, createAgentEventMessage, fallbackMessages) {
  return createAgentEventMessage(
    'action',
    event.summary || `正在执行 ${event.kind || fallbackMessages.actionRunning}`,
    {
      actionId: event.actionId || '',
      actionKind: event.kind || '',
      actionStatus: 'running'
    }
  )
}

function createActionResultMessage(event, result, createAgentEventMessage, fallbackMessages) {
  return createAgentEventMessage(
    'action_result',
    result?.message || (
      result?.status === 'ok'
        ? fallbackMessages.actionCompleted
        : fallbackMessages.actionFailed
    ),
    {
      actionId: event.actionId || '',
      actionKind: event.kind || '',
      actionStatus: result?.status || 'failed'
    }
  )
}

function persistAgentMessages(resolveSessionId, persistAgentEventMessages, ...messages) {
  persistAgentEventMessages(resolveSessionId(), ...messages)
}

function resolveSceneKey(pageKey) {
  if (typeof pageKey !== 'string') return ''
  if (pageKey.includes('reid') || pageKey.includes('video-search') || pageKey.includes('image-search')) return 'reid'
  if (pageKey.includes('shot-chart')) return 'shot-chart'
  if (pageKey.includes('shooting-lab') || pageKey.includes('stgcn')) return 'shooting-lab'
  if (pageKey.includes('pose-match')) return 'pose'
  if (pageKey.includes('pose-training') || pageKey === 'pose-training') return 'training'
  if (pageKey.includes('pose-analyze') || pageKey === 'pose-analyze') return 'pose-analyze'
  if (pageKey.includes('report')) return 'report'
  if (pageKey.includes('market') || pageKey.includes('shoe-verify')) return 'market'
  if (pageKey.includes('community')) return 'community'
  // manifest 动态页面: pageKey 即 sceneKey（interpretResult 通过 manifest 注册表分发）
  if (hasManifestInterpreter(pageKey)) return pageKey
  return ''
}

function flushPendingPlan(context, pendingPlanSummaryRef) {
  if (!pendingPlanSummaryRef.value) {
    return
  }

  const planMessage = context.createAgentEventMessage(
    'plan',
    pendingPlanSummaryRef.value || context.fallbackMessages.planning
  )
  context.appendMessages(planMessage)
  persistAgentMessages(
    context.resolveSessionId,
    context.persistAgentEventMessages,
    planMessage
  )
  pendingPlanSummaryRef.value = ''
}

async function handleActionEvent(event, context, pendingPlanSummaryRef) {
  const action = context.prepareAction?.(event) || event
  flushPendingPlan(context, pendingPlanSummaryRef)

  const narration = generateActionNarration(action)
  if (narration) {
    const narrationMessage = context.createAgentEventMessage('narration', narration)
    context.appendMessages(narrationMessage)
    persistAgentMessages(
      context.resolveSessionId,
      context.persistAgentEventMessages,
      narrationMessage
    )
  }

  const actionMessage = createActionMessage(
    action,
    context.createAgentEventMessage,
    context.fallbackMessages
  )
  context.appendMessages(actionMessage)

  try {
    let userConfirmed = false
    if (action.kind === 'trigger_button' && requiresManualButtonConfirmation(action)) {
      userConfirmed = await context.requestPageActionConfirmation?.(
        action,
        actionMessage,
        context.getActionSignal?.() || null
      )
      if (!userConfirmed) {
        const rejectedResult = { status: 'failed', message: '操作已取消或等待确认超时' }
        recordActionResult(action, rejectedResult)
        context.updateMessageById(actionMessage.id, { actionStatus: 'failed' })
        const actionResultMessage = createActionResultMessage(
          action,
          rejectedResult,
          context.createAgentEventMessage,
          context.fallbackMessages
        )
        context.appendMessages(actionResultMessage)
        persistAgentMessages(
          context.resolveSessionId,
          context.persistAgentEventMessages,
          actionMessage,
          actionResultMessage
        )
        return false
      }
    }
    const result = await context.dispatchAgentAction(action, {
      runId: context.agentRunId,
      signal: context.getActionSignal?.() || null,
      confirmedActionId: userConfirmed ? action.actionId : ''
    })
    recordActionResult(action, result)
    if (result?.status === 'ok' && action.kind === 'navigate' && action.payload?.pageKey) {
      setCurrentPage(action.payload.pageKey)
    }
    const updatedActionMessage = {
      ...actionMessage,
      actionStatus: result?.status === 'ok' ? 'done' : 'failed'
    }
    context.updateMessageById(actionMessage.id, {
      actionStatus: updatedActionMessage.actionStatus
    })
    const actionResultMessage = createActionResultMessage(
      action,
      result,
      context.createAgentEventMessage,
      context.fallbackMessages
    )
    context.appendMessages(actionResultMessage)
    persistAgentMessages(
      context.resolveSessionId,
      context.persistAgentEventMessages,
      updatedActionMessage,
      actionResultMessage
    )
    return result?.status === 'ok'
  } catch (error) {
    const updatedActionMessage = {
      ...actionMessage,
      actionStatus: 'failed'
    }
    context.updateMessageById(actionMessage.id, { actionStatus: 'failed' })
    const actionResultMessage = createActionResultMessage(
      action,
      { status: 'failed', message: error?.message || context.fallbackMessages.actionFailed },
      context.createAgentEventMessage,
      context.fallbackMessages
    )
    context.appendMessages(actionResultMessage)
    persistAgentMessages(
      context.resolveSessionId,
      context.persistAgentEventMessages,
      updatedActionMessage,
      actionResultMessage
    )
  }
}

function handleDoneEvent(event, context) {
  const nextAssistantMessageId = event.messageId || context.getAssistantMessageId()
  context.updateMessageById(context.getAssistantMessageId(), {
    id: nextAssistantMessageId,
    streamStatus: 'done',
    modelName: event.modelName || ''
  })
  context.setAssistantMessageId(nextAssistantMessageId)

  const currentAssistantMessage = context.getMessageById(nextAssistantMessageId)
  const normalizedContent = normalizeAssistantChatContent(currentAssistantMessage?.content || '')
  if (normalizedContent && normalizedContent !== currentAssistantMessage?.content) {
    context.updateMessageById(nextAssistantMessageId, { content: normalizedContent })
  }

  context.activeSession.value = context.applyAssistantDoneEvent(
    context.activeSession.value,
    event,
    normalizedContent || currentAssistantMessage?.content || ''
  )

  if (context.lastActionPageKey) {
    const sceneKey = resolveSceneKey(context.lastActionPageKey)
    if (sceneKey) {
      try {
        const pageContext = getAgentPageContext(context.lastActionPageKey)
        const resultData = pageContext?.getResultSummary?.() || null
        if (resultData) {
          recordResultSummary(context.lastActionPageKey, resultData)
        }
        const interpretation = interpretResult(sceneKey, resultData)
        if (interpretation) {
          const interpretMessage = context.createAgentEventMessage('narration', interpretation)
          context.appendMessages(interpretMessage)
          persistAgentMessages(
            context.resolveSessionId,
            context.persistAgentEventMessages,
            interpretMessage
          )
        }
      } catch {
        // noop
      }
    }
  }

  const followUpPrompts = normalizeFollowUpPrompts(event.followUpPrompts)
  if (followUpPrompts.length > 0) {
    const followUpMessage = context.createAgentEventMessage('followUp', '', {
      followUpPrompts
    })
    context.appendMessages(followUpMessage)
    persistAgentMessages(
      context.resolveSessionId,
      context.persistAgentEventMessages,
      followUpMessage
    )
  }
}

function handleErrorEvent(event, context) {
  context.updateMessageById(context.getAssistantMessageId(), {
    streamStatus: 'failed',
    errorMessage: event.message || context.fallbackMessages.stream
  })
  context.setError(event, context.fallbackMessages.stream)
}

export function createFloatingAiChatStreamHandlers(context) {
  let blocked = false
  let successfulNavigation = false
  let lastActionPageKey = ''
  const pendingPlanSummaryRef = { value: '' }
  const isProcessingAborted = () => Boolean(context.getActionSignal?.()?.aborted)

  return {
    async onEvent(event) {
      if (!event?.type || isProcessingAborted()) {
        return
      }

      if (event.type === 'session' && context.targetSessionId == null) {
        context.activeSession.value = context.mapAssistantSession({
          sessionId: event.sessionId,
          assistantCode: context.LOBSTER_ASSISTANT_CODE,
          title: event.title || context.fallbackMessages.newSessionTitle
        })
        return
      }

      if ((event.type === 'tool' || event.type === 'confirmation_required') && event.tool?.callId) {
        context.updateMessageById(context.getAssistantMessageId(), (item) => ({
          toolTraces: [...(item.toolTraces || []).filter(trace => trace.callId !== event.tool.callId), event.tool]
        }))
        return
      }

      if (event.type === 'delta') {
        context.updateMessageById(context.getAssistantMessageId(), (item) => ({
          content: `${item.content || ''}${event.content || ''}`
        }))
        return
      }

      if (event.type === 'plan') {
        pendingPlanSummaryRef.value = event.summary || context.fallbackMessages.planning
        return
      }

      if (event.type === 'action') {
        if (blocked) return
        const ticket = /^page:([a-f0-9-]{36}):(\d+)$/.exec(event.actionId || '')
        const receipt = operation => ticket && request({
          url: `/ai/assistant/pages/${ticket[1]}/${ticket[2]}/${operation}`, method: 'post'
        })
        await receipt('claim')
        if (event.kind === 'navigate') {
          context.requestRouteHandoff?.()
        }
        if (event.kind === 'trigger_button' && event.payload?.pageKey) {
          lastActionPageKey = event.payload.pageKey
        }
        const actionSucceeded = await handleActionEvent(event, context, pendingPlanSummaryRef)
        blocked = !actionSucceeded
        if (event.kind === 'navigate' && actionSucceeded) successfulNavigation = true
        await receipt(blocked ? 'failed' : 'ok')
        if (blocked) lastActionPageKey = ''
        return
      }

      if (event.type === 'action_result') {
        if (event.status && event.status !== 'ok' && event.status !== 'done') blocked = true
        flushPendingPlan(context, pendingPlanSummaryRef)
        const actionResultMessage = createActionResultMessage(
          event,
          { status: event.status || 'ok', message: event.message },
          context.createAgentEventMessage,
          context.fallbackMessages
        )
        context.appendMessages(actionResultMessage)
        persistAgentMessages(
          context.resolveSessionId,
          context.persistAgentEventMessages,
          actionResultMessage
        )
        return
      }

      if (event.type === 'done') {
        flushPendingPlan(context, pendingPlanSummaryRef)
        handleDoneEvent(event, { ...context, lastActionPageKey })
        lastActionPageKey = ''
        pendingPlanSummaryRef.value = ''
        return
      }

      if (event.type === 'error') {
        flushPendingPlan(context, pendingPlanSummaryRef)
        pendingPlanSummaryRef.value = ''
        handleErrorEvent(event, context)
      }
    },
    onAbort() {
      pendingPlanSummaryRef.value = ''
      context.updateMessageById(context.getAssistantMessageId(), {
        streamStatus: 'stopped'
      })
    },
    onError(error) {
      pendingPlanSummaryRef.value = ''
      const currentAssistantMessage = context.getMessageById(context.getAssistantMessageId())
      if (currentAssistantMessage?.streamStatus === 'streaming') {
        context.updateMessageById(context.getAssistantMessageId(), {
          streamStatus: 'failed',
          errorMessage: error?.message || context.fallbackMessages.stream
        })
      }
      context.setError(error, context.fallbackMessages.stream)
    },
    async onFinally() {
      try {
        pendingPlanSummaryRef.value = ''
        if (successfulNavigation && !blocked) context.onPageNavigationComplete?.()
        context.finishAgentActionRun(context.agentRunId)
        if (context.activeSession.value?.sessionId) {
          await context.loadMessages(context.activeSession.value.sessionId)
        }
        await context.loadSessions()
      } catch (error) {
        context.setError(error, context.fallbackMessages.refresh)
      }
    }
  }
}

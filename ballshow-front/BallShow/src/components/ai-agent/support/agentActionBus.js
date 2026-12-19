import {
  DEFAULT_ACTION_TIMEOUT_MS,
  MAX_ACTIONS_PER_RUN,
  TRIGGER_BUTTON_TIMEOUT_MS
} from '../policy/agentExecutionPolicy.js'

export const DEFAULT_AGENT_ACTION_HANDLER_KEY = '__default__'

const DEFAULT_STALE_RUN_TIMEOUT_MS =
  TRIGGER_BUTTON_TIMEOUT_MS + (DEFAULT_ACTION_TIMEOUT_MS * MAX_ACTIONS_PER_RUN) + 5000

const actionHandlers = new Map()
const actionCountsByRun = new Map()
const runReleaseTimers = new Map()
let activeRunId = ''

let onRunStartCallback = null
let onRunEndCallback = null

export function setAgentRunLifecycleCallbacks(callbacks) {
  onRunStartCallback = typeof callbacks?.onRunStart === 'function' ? callbacks.onRunStart : null
  onRunEndCallback = typeof callbacks?.onRunEnd === 'function' ? callbacks.onRunEnd : null
}

export function clearAgentRunLifecycleCallbacks() {
  onRunStartCallback = null
  onRunEndCallback = null
}

function normalizeHandlerKey(handlerKey) {
  return typeof handlerKey === 'string' && handlerKey.trim()
    ? handlerKey.trim()
    : DEFAULT_AGENT_ACTION_HANDLER_KEY
}

function normalizeRunId(runId) {
  return typeof runId === 'string' && runId.trim() ? runId.trim() : ''
}

function normalizeTimeoutMs(timeoutMs) {
  return Number.isFinite(timeoutMs) && timeoutMs > 0
    ? timeoutMs
    : DEFAULT_STALE_RUN_TIMEOUT_MS
}

function buildFailedDispatchResult(message) {
  return {
    status: 'failed',
    message
  }
}

function clearRunReleaseTimer(runId) {
  const timer = runReleaseTimers.get(runId)
  if (!timer) {
    return
  }

  clearTimeout(timer)
  runReleaseTimers.delete(runId)
}

function releaseRun(runId) {
  const normalizedRunId = normalizeRunId(runId)
  if (!normalizedRunId) {
    return
  }

  clearRunReleaseTimer(normalizedRunId)
  actionCountsByRun.delete(normalizedRunId)
  if (activeRunId === normalizedRunId) {
    activeRunId = ''
  }

  if (onRunEndCallback) {
    try {
      onRunEndCallback(normalizedRunId)
    } catch (_) {
      // noop
    }
  }
}

function scheduleRunRelease(runId, staleTimeoutMs) {
  const normalizedRunId = normalizeRunId(runId)
  if (!normalizedRunId) {
    return
  }

  clearRunReleaseTimer(normalizedRunId)
  const timer = setTimeout(() => {
    releaseRun(normalizedRunId)
  }, normalizeTimeoutMs(staleTimeoutMs))
  runReleaseTimers.set(normalizedRunId, timer)
}

function reserveActionRun(runId, staleTimeoutMs) {
  const normalizedRunId = normalizeRunId(runId)
  if (!normalizedRunId) {
    return { ok: true, isFirstAction: false, runId: '' }
  }

  if (activeRunId && activeRunId !== normalizedRunId) {
    return { ok: false, message: '当前已有执行中的动作链，请稍后再试' }
  }

  const nextCount = (actionCountsByRun.get(normalizedRunId) || 0) + 1
  if (nextCount > MAX_ACTIONS_PER_RUN) {
    return {
      ok: false,
      message: `单次动作链最多执行 ${MAX_ACTIONS_PER_RUN} 个动作`
    }
  }

  activeRunId = normalizedRunId
  actionCountsByRun.set(normalizedRunId, nextCount)
  scheduleRunRelease(normalizedRunId, staleTimeoutMs)

  return {
    ok: true,
    isFirstAction: nextCount === 1,
    runId: normalizedRunId
  }
}

export function finishAgentActionRun(runId) {
  releaseRun(runId)
}

export function clearAgentActionHandler(handlerKey) {
  if (handlerKey === undefined) {
    actionHandlers.clear()
    actionCountsByRun.clear()
    runReleaseTimers.forEach((timer) => {
      clearTimeout(timer)
    })
    runReleaseTimers.clear()
    activeRunId = ''
    clearAgentRunLifecycleCallbacks()
    return
  }
  actionHandlers.delete(normalizeHandlerKey(handlerKey))
}

export function setAgentActionHandler(handlerKey, handler) {
  let nextHandlerKey = handlerKey
  let nextHandler = handler

  if (typeof handlerKey === 'function' && handler === undefined) {
    nextHandlerKey = DEFAULT_AGENT_ACTION_HANDLER_KEY
    nextHandler = handlerKey
  }

  const normalizedHandlerKey = normalizeHandlerKey(nextHandlerKey)
  if (typeof nextHandler !== 'function') {
    actionHandlers.delete(normalizedHandlerKey)
    return
  }
  actionHandlers.set(normalizedHandlerKey, nextHandler)
}

export async function dispatchAgentAction(action, context = {}) {
  const reservation = reserveActionRun(context?.runId, context?.staleTimeoutMs)
  if (!reservation.ok) {
    return buildFailedDispatchResult(reservation.message)
  }

  if (reservation.isFirstAction && onRunStartCallback) {
    try {
      await onRunStartCallback(reservation.runId)
    } catch (_) {
      // noop
    }
  }

  const pageKey = action?.payload?.pageKey
  const candidateKeys = [
    typeof pageKey === 'string' && pageKey.trim() ? pageKey.trim() : '',
    DEFAULT_AGENT_ACTION_HANDLER_KEY
  ].filter((value, index, array) => value && array.indexOf(value) === index)

  for (const handlerKey of candidateKeys) {
    const handler = actionHandlers.get(handlerKey)
    if (!handler) continue
    return handler(action, context)
  }

  return buildFailedDispatchResult('受限演示代理尚未就绪')
}

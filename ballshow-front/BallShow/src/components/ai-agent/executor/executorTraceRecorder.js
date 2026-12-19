import { getManifestByRoute } from '../manifest/manifestRegistry.js'
import { safeRecordActionExecution } from '../meta-learning/support/metaLearningRuntime.js'

function normalizeKey(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : ''
}

function getNowMs() {
  return typeof globalThis !== 'undefined' && globalThis.performance?.now
    ? globalThis.performance.now()
    : Date.now()
}

function normalizeRoutePath(route) {
  const normalizedRoute = normalizeKey(route)
  return normalizedRoute ? normalizedRoute.split('?')[0] : ''
}

function resolveTracePageId(action, executionContext = {}) {
  const pageKey = normalizeKey(action?.payload?.pageKey) || normalizeKey(executionContext.pageKey)
  if (pageKey) {
    return pageKey
  }

  const route = normalizeRoutePath(action?.payload?.route)
  return route ? normalizeKey(getManifestByRoute(route)?.pageKey) : ''
}

export function createExecutorTraceRecorder(initialAction, executionContext = {}) {
  const startedAt = getNowMs()

  return function recordAndReturn(result, currentAction = initialAction) {
    if (executionContext.metaLearningEnabled === false) {
      return result
    }

    safeRecordActionExecution({
      pageId: resolveTracePageId(currentAction, executionContext),
      actionId: result?.actionId || currentAction?.actionId,
      actionType: normalizeKey(currentAction?.kind) || 'unknown',
      scriptId: currentAction?.payload?.scriptId || executionContext.scriptId,
      scriptStepId: currentAction?.payload?.scriptStepId || executionContext.scriptStepId,
      userPrompt: executionContext.userPrompt,
      success: result?.status === 'ok',
      latencyMs: Math.round(Math.max(0, getNowMs() - startedAt)),
      message: result?.message
    })

    return result
  }
}

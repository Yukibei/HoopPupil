const SCHEMA_VERSION = 'u4-d1-sidecar-v1'
const SCENARIO_ID = 'U4-D1-minimal'

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function number(value) {
  return Number.isFinite(value) ? value : 0
}

function asList(value) {
  return Array.isArray(value) ? value : []
}

function getActionPayload(action) {
  return action && typeof action === 'object' && action.payload && typeof action.payload === 'object'
    ? action.payload
    : {}
}

function getTracePayload(trace) {
  return trace && typeof trace === 'object' && trace.payload && typeof trace.payload === 'object'
    ? trace.payload
    : {}
}

function buildStepIndex(task) {
  const byStepId = new Map()
  const byActionId = new Map()
  for (const step of asList(task?.steps)) {
    if (step?.stepId) byStepId.set(step.stepId, step)
    if (step?.action?.actionId) byActionId.set(step.action.actionId, step)
  }
  return { byStepId, byActionId }
}

function inferStep(trace, indexes) {
  const payload = getTracePayload(trace)
  const directStepId = text(payload.stepId)
  if (directStepId && indexes.byStepId.has(directStepId)) {
    return indexes.byStepId.get(directStepId)
  }

  const actionId = text(payload.actionId)
  if (actionId && indexes.byActionId.has(actionId)) {
    return indexes.byActionId.get(actionId)
  }

  const winnerActionId = text(payload.winner?.action?.actionId)
  return winnerActionId ? indexes.byActionId.get(winnerActionId) || null : null
}

function inferPageKey(trace, step) {
  const payload = getTracePayload(trace)
  const winnerPayload = getActionPayload(payload.winner?.action)
  const actionPayload = getActionPayload(payload.action)
  return text(step?.pageId) ||
    text(payload.pageId) ||
    text(payload.winner?.pageId) ||
    text(actionPayload.pageKey) ||
    text(winnerPayload.pageKey)
}

function inferActionKind(trace, step) {
  const payload = getTracePayload(trace)
  return text(step?.action?.kind) ||
    text(payload.actionKind) ||
    text(payload.action?.kind) ||
    text(payload.winner?.action?.kind)
}

function createTraceSummary(trace, task, indexes) {
  const step = inferStep(trace, indexes)
  const payload = getTracePayload(trace)
  return Object.freeze({
    traceId: text(trace?.traceId),
    runId: text(task?.taskId),
    taskId: text(task?.taskId),
    stepId: text(step?.stepId || payload.stepId),
    role: text(trace?.role),
    stage: text(trace?.stage),
    type: text(trace?.type),
    status: text(trace?.status),
    pageKey: inferPageKey(trace, step),
    actionKind: inferActionKind(trace, step),
    riskLevel: text(step?.riskLevel || payload.riskLevel || payload.winner?.riskLevel),
    confirmationStatus: text(payload.confirmation?.status),
    timestamp: number(trace?.timestamp)
  })
}

function countWhere(items, predicate) {
  return items.filter(predicate).length
}

function createTrialSummary(result, traceSummary) {
  const task = result?.task || {}
  const actionEvents = traceSummary.filter((item) => item.type === 'action_executed')
  const verificationEvents = traceSummary.filter((item) => (
    item.type === 'verification_passed' || item.type === 'verification_failed'
  ))
  return Object.freeze({
    runId: text(task.taskId),
    scenarioId: SCENARIO_ID,
    pilotOrFormal: 'pilot',
    rawEventWrite: 'disabled',
    success: result?.status === 'done',
    elapsedMs: number(task.metrics?.latencyMs),
    domTrials: actionEvents.length,
    domFailures: countWhere(actionEvents, (item) => item.status !== 'ok'),
    verificationTrials: verificationEvents.length,
    verificationPasses: countWhere(verificationEvents, (item) => item.type === 'verification_passed'),
    confirmationRequiredCount: countWhere(traceSummary, (item) => item.type === 'awaiting_confirmation'),
    confirmationBlockedCount: countWhere(traceSummary, (item) => item.status === 'paused'),
    retryCount: number(task.metrics?.retryCount)
  })
}

export function createD1SidecarTelemetry(result = {}) {
  const task = result.task || {}
  const trace = asList(result.trace)
  const indexes = buildStepIndex(task)
  const traceSummary = trace.map((item) => createTraceSummary(item, task, indexes))
  return Object.freeze({
    schemaVersion: SCHEMA_VERSION,
    scenarioId: SCENARIO_ID,
    experimentLabel: 'multi-agent',
    rawEventWrite: 'disabled',
    traceSummary: Object.freeze(traceSummary),
    trialSummary: createTrialSummary(result, traceSummary)
  })
}

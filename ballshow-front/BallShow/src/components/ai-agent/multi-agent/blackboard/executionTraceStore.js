import { AGENT_ROLE_KEYS, AGENT_TASK_STAGES } from '../agentRoleProtocol.js'

function normalizeString(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function clonePayload(value) {
  if (Array.isArray(value)) {
    return value.map((item) => clonePayload(item))
  }
  if (!value || typeof value !== 'object') {
    return value
  }
  return { ...value }
}

function buildTraceId(taskId, index) {
  return `${taskId}-trace-${index + 1}`
}

function normalizeTraceEvent(taskId, raw = {}, index = 0) {
  return Object.freeze({
    traceId: normalizeString(raw.traceId, buildTraceId(taskId, index)),
    taskId,
    role: normalizeString(raw.role, AGENT_ROLE_KEYS.ORCHESTRATOR),
    stage: normalizeString(raw.stage, AGENT_TASK_STAGES.PLAN),
    type: normalizeString(raw.type, 'trace'),
    status: normalizeString(raw.status, 'ok'),
    message: normalizeString(raw.message),
    payload: clonePayload(raw.payload),
    timestamp: Number.isFinite(raw.timestamp) ? raw.timestamp : Date.now()
  })
}

export function createExecutionTraceStore() {
  const traces = new Map()

  function append(taskId, event = {}) {
    const normalizedTaskId = normalizeString(taskId)
    if (!normalizedTaskId) return null
    const current = traces.get(normalizedTaskId) || []
    const next = normalizeTraceEvent(normalizedTaskId, event, current.length)
    traces.set(normalizedTaskId, [...current, next])
    return next
  }

  function list(taskId) {
    const normalizedTaskId = normalizeString(taskId)
    if (!normalizedTaskId) return []
    return [...(traces.get(normalizedTaskId) || [])]
  }

  function clear(taskId) {
    const normalizedTaskId = normalizeString(taskId)
    if (!normalizedTaskId) {
      traces.clear()
      return
    }
    traces.delete(normalizedTaskId)
  }

  function snapshot() {
    return Object.fromEntries(
      [...traces.entries()].map(([taskId, events]) => [taskId, [...events]])
    )
  }

  return {
    append,
    list,
    clear,
    snapshot
  }
}

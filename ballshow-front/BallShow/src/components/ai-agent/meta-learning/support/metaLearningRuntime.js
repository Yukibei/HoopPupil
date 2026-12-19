import { createMetaEventId } from '../core/eventSchema.js'
import { createTraceCollector } from '../core/traceCollector.js'

const DISABLED_FLAG = '__BALLSHOW_META_LEARNING_DISABLED__'
const DEFAULT_SOURCE = 'frontend-ai-agent-runtime'
const DEFAULT_MAX_EVENTS = 1000

function isDisabledByGlobalFlag() {
  return typeof globalThis !== 'undefined' && globalThis[DISABLED_FLAG] === true
}

function normalizePositiveNumber(value, fallback) {
  return Number.isFinite(value) && value > 0 ? Number(value) : fallback
}

function createRuntimeCollector(options = {}) {
  return createTraceCollector({
    sessionId: options.sessionId || createMetaEventId('session'),
    traceId: options.traceId || createMetaEventId('trace'),
    source: options.source || DEFAULT_SOURCE
  })
}

const runtimeState = {
  enabled: !isDisabledByGlobalFlag(),
  maxEvents: DEFAULT_MAX_EVENTS,
  observer: null,
  collector: createRuntimeCollector()
}

const pendingRecords = new Set()

function hasCollectorOptions(options) {
  return Boolean(options?.reset) ||
    typeof options?.sessionId === 'string' ||
    typeof options?.traceId === 'string' ||
    typeof options?.source === 'string'
}

function trimCollectorBuffer() {
  const events = runtimeState.collector.getEvents()
  if (events.length <= runtimeState.maxEvents) {
    return
  }

  const retainedEvents = events.slice(-runtimeState.maxEvents)
  runtimeState.collector.clear()
  retainedEvents.forEach((event) => {
    runtimeState.collector.recordEvent(event)
  })
}

function notifyObserver(event) {
  if (!event || !runtimeState.observer) {
    return
  }

  try {
    const result = runtimeState.observer(event)
    if (result && typeof result.catch === 'function') {
      result.catch(() => {})
    }
  } catch {
    // 采集观察者不能影响 Agent 主链路。
  }
}

function scheduleRecord(operation) {
  if (!isMetaLearningEnabled()) {
    return null
  }

  const task = Promise.resolve()
    .then(() => {
      if (!isMetaLearningEnabled()) {
        return null
      }
      const event = operation()
      trimCollectorBuffer()
      notifyObserver(event)
      return event
    })
    .catch(() => null)
    .finally(() => {
      pendingRecords.delete(task)
    })

  pendingRecords.add(task)
  return null
}

export function configureMetaLearningRuntime(options = {}) {
  if (!options || typeof options !== 'object') {
    return getMetaLearningRuntimeState()
  }

  if (typeof options.enabled === 'boolean') {
    runtimeState.enabled = options.enabled
  }
  if ('maxEvents' in options) {
    runtimeState.maxEvents = normalizePositiveNumber(options.maxEvents, DEFAULT_MAX_EVENTS)
  }
  if ('onRecord' in options) {
    runtimeState.observer = typeof options.onRecord === 'function' ? options.onRecord : null
  }
  if (hasCollectorOptions(options)) {
    runtimeState.collector = createRuntimeCollector(options)
  }

  return getMetaLearningRuntimeState()
}

export function setMetaLearningEnabled(enabled) {
  runtimeState.enabled = Boolean(enabled)
  return isMetaLearningEnabled()
}

export function isMetaLearningEnabled() {
  return runtimeState.enabled && !isDisabledByGlobalFlag()
}

export function getMetaLearningRuntimeState() {
  return {
    enabled: isMetaLearningEnabled(),
    sessionId: runtimeState.collector.sessionId,
    traceId: runtimeState.collector.traceId,
    bufferedEventCount: runtimeState.collector.getEvents().length,
    maxEvents: runtimeState.maxEvents
  }
}

export function safeRecordIntentMatch(payload) {
  return scheduleRecord(() => runtimeState.collector.recordIntentMatch(payload))
}

export function safeRecordActionExecution(payload) {
  return scheduleRecord(() => runtimeState.collector.recordActionExecution(payload))
}

export function getMetaLearningEvents() {
  return runtimeState.collector.getEvents()
}

export function clearMetaLearningEvents() {
  runtimeState.collector.clear()
}

export async function flushMetaLearningRuntimeTasks() {
  while (pendingRecords.size > 0) {
    await Promise.allSettled([...pendingRecords])
  }
  return getMetaLearningEvents()
}

import {
  createMetaEventId,
  normalizeMetaLearningEvent
} from './eventSchema.js'

function normalizeString(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

/**
 * @typedef {Object} TraceCollectorOptions
 * @property {string} sessionId
 * @property {string} [traceId]
 * @property {string} [source]
 * @property {(events: import('./eventSchema.js').MetaLearningEvent[]) => Promise<void>|void} [onFlush]
 * @property {(event: import('./eventSchema.js').MetaLearningEvent) => void} [onRecord]
 */

/**
 * @param {TraceCollectorOptions} options
 */
export function createTraceCollector(options) {
  const sessionId = normalizeString(options?.sessionId, createMetaEventId('session'))
  const traceId = normalizeString(options?.traceId, createMetaEventId('trace'))
  const source = normalizeString(options?.source, 'frontend-ai-agent')
  const onFlush = typeof options?.onFlush === 'function' ? options.onFlush : null
  const onRecord = typeof options?.onRecord === 'function' ? options.onRecord : null
  const buffer = []

  function recordEvent(event) {
    const normalized = normalizeMetaLearningEvent({
      ...event,
      sessionId,
      traceId,
      metadata: {
        source,
        ...event?.metadata
      }
    })
    buffer.push(normalized)
    onRecord?.(normalized)
    return normalized
  }

  function recordIntentMatch(payload) {
    return recordEvent({
      eventType: 'intent.match',
      userPrompt: payload?.userPrompt,
      matchedPageIds: payload?.matchedPageIds,
      chosenPageId: payload?.chosenPageId,
      pageId: payload?.chosenPageId,
      intentTags: payload?.intentTags,
      latencyMs: payload?.latencyMs,
      success: payload?.success,
      metadata: {
        confidence: payload?.confidence,
        topScore: payload?.topScore
      }
    })
  }

  function recordCorrection(payload) {
    return recordEvent({
      eventType: 'intent.corrected',
      userPrompt: payload?.userPrompt,
      correctedPrompt: payload?.correctedPrompt,
      chosenPageId: payload?.previousPageId,
      pageId: payload?.nextPageId,
      matchedPageIds: payload?.matchedPageIds,
      success: payload?.success,
      corrected: true,
      latencyMs: payload?.latencyMs,
      metadata: {
        confidence: payload?.confidence,
        notes: payload?.reason
      }
    })
  }

  function recordActionExecution(payload) {
    return recordEvent({
      eventType: payload?.success === false ? 'action.failed' : 'action.executed',
      pageId: payload?.pageId,
      chosenPageId: payload?.pageId,
      actionId: payload?.actionId,
      actionType: payload?.actionType,
      scriptId: payload?.scriptId,
      scriptStepId: payload?.scriptStepId,
      userPrompt: payload?.userPrompt,
      success: payload?.success,
      latencyMs: payload?.latencyMs,
      metadata: {
        notes: payload?.message
      }
    })
  }

  function recordScriptProgress(payload) {
    return recordEvent({
      eventType: normalizeString(payload?.eventType, 'script.step'),
      pageId: payload?.pageId,
      chosenPageId: payload?.pageId,
      scriptId: payload?.scriptId,
      scriptStepId: payload?.scriptStepId,
      userPrompt: payload?.userPrompt,
      success: payload?.success,
      latencyMs: payload?.latencyMs,
      metadata: {
        notes: payload?.summary
      }
    })
  }

  async function flush() {
    const snapshot = [...buffer]
    if (snapshot.length === 0) {
      return snapshot
    }
    await onFlush?.(snapshot)
    buffer.length = 0
    return snapshot
  }

  return {
    sessionId,
    traceId,
    recordEvent,
    recordIntentMatch,
    recordCorrection,
    recordActionExecution,
    recordScriptProgress,
    getEvents() {
      return [...buffer]
    },
    clear() {
      buffer.length = 0
    },
    flush
  }
}

const META_LEARNING_SCHEMA_VERSION = 'u2.v1'

export const META_EVENT_TYPES = Object.freeze([
  'intent.match',
  'intent.corrected',
  'page.viewed',
  'script.started',
  'script.step',
  'script.completed',
  'action.executed',
  'action.failed'
])

const META_EVENT_TYPE_SET = new Set(META_EVENT_TYPES)

/**
 * @typedef {Object} MetaLearningEventMetadata
 * @property {string} [source]
 * @property {number} [confidence]
 * @property {number} [topScore]
 * @property {string} [notes]
 */

/**
 * @typedef {Object} MetaLearningEvent
 * @property {string} schemaVersion
 * @property {string} eventId
 * @property {string} sessionId
 * @property {string} traceId
 * @property {string} eventType
 * @property {string} timestamp
 * @property {string} userPrompt
 * @property {string|null} correctedPrompt
 * @property {string[]} matchedPageIds
 * @property {string|null} chosenPageId
 * @property {string|null} pageId
 * @property {string|null} actionId
 * @property {string|null} actionType
 * @property {string|null} scriptId
 * @property {string|null} scriptStepId
 * @property {boolean} success
 * @property {boolean} corrected
 * @property {number} latencyMs
 * @property {string[]} intentTags
 * @property {MetaLearningEventMetadata} metadata
 */

function normalizeString(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function normalizeNullableString(value) {
  const nextValue = normalizeString(value)
  return nextValue || null
}

function normalizeBoolean(value, fallback = false) {
  return typeof value === 'boolean' ? value : fallback
}

function normalizeNumber(value) {
  return Number.isFinite(value) && value >= 0 ? Number(value) : 0
}

function normalizeTimestamp(value) {
  if (typeof value === 'string' && value.trim()) {
    const date = new Date(value)
    if (!Number.isNaN(date.getTime())) {
      return date.toISOString()
    }
  }
  return new Date().toISOString()
}

function normalizeStringArray(value) {
  if (!Array.isArray(value)) {
    return []
  }
  return [...new Set(value.map((item) => normalizeString(item)).filter(Boolean))]
}

function normalizeEventType(value) {
  const eventType = normalizeString(value)
  if (META_EVENT_TYPE_SET.has(eventType)) {
    return eventType
  }
  return 'action.executed'
}

function normalizeMetadata(raw) {
  return {
    source: normalizeString(raw?.source, 'frontend-ai-agent'),
    confidence: Number.isFinite(raw?.confidence) ? Number(raw.confidence) : undefined,
    topScore: Number.isFinite(raw?.topScore) ? Number(raw.topScore) : undefined,
    notes: normalizeString(raw?.notes) || undefined
  }
}

export function createMetaEventId(prefix = 'meta') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/**
 * @param {Partial<MetaLearningEvent>} raw
 * @returns {MetaLearningEvent}
 */
export function normalizeMetaLearningEvent(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('[meta-learning] 行为事件不能为空')
  }

  const eventType = normalizeEventType(raw.eventType)
  const correctedPrompt = normalizeNullableString(raw.correctedPrompt)
  const userPrompt = normalizeString(raw.userPrompt)

  return {
    schemaVersion: META_LEARNING_SCHEMA_VERSION,
    eventId: normalizeString(raw.eventId, createMetaEventId('evt')),
    sessionId: normalizeString(raw.sessionId, 'unknown-session'),
    traceId: normalizeString(raw.traceId, 'unknown-trace'),
    eventType,
    timestamp: normalizeTimestamp(raw.timestamp),
    userPrompt,
    correctedPrompt,
    matchedPageIds: normalizeStringArray(raw.matchedPageIds),
    chosenPageId: normalizeNullableString(raw.chosenPageId),
    pageId: normalizeNullableString(raw.pageId),
    actionId: normalizeNullableString(raw.actionId),
    actionType: normalizeNullableString(raw.actionType),
    scriptId: normalizeNullableString(raw.scriptId),
    scriptStepId: normalizeNullableString(raw.scriptStepId),
    success: normalizeBoolean(raw.success, eventType !== 'action.failed'),
    corrected: normalizeBoolean(raw.corrected, Boolean(correctedPrompt)),
    latencyMs: normalizeNumber(raw.latencyMs),
    intentTags: normalizeStringArray(raw.intentTags),
    metadata: normalizeMetadata(raw.metadata)
  }
}

/**
 * @param {MetaLearningEvent} event
 * @returns {string[]}
 */
export function validateMetaLearningEvent(event) {
  const issues = []
  if (!event || typeof event !== 'object') {
    return ['事件对象为空']
  }
  if (!normalizeString(event.eventId)) {
    issues.push('缺少 eventId')
  }
  if (!normalizeString(event.sessionId)) {
    issues.push('缺少 sessionId')
  }
  if (!normalizeString(event.traceId)) {
    issues.push('缺少 traceId')
  }
  if (!META_EVENT_TYPE_SET.has(event.eventType)) {
    issues.push(`eventType 非法: ${event.eventType}`)
  }
  if (event.corrected && !event.correctedPrompt) {
    issues.push('corrected=true 时必须提供 correctedPrompt')
  }
  if (event.eventType === 'intent.match' && !event.userPrompt) {
    issues.push('intent.match 必须携带 userPrompt')
  }
  if (event.eventType.startsWith('script.') && !event.scriptId) {
    issues.push('script 事件必须携带 scriptId')
  }
  if (event.eventType.startsWith('action.') && !event.actionType) {
    issues.push('action 事件必须携带 actionType')
  }
  if (event.latencyMs < 0) {
    issues.push('latencyMs 不能为负数')
  }
  return issues
}

/**
 * @param {Array<Partial<MetaLearningEvent>>} events
 * @returns {MetaLearningEvent[]}
 */
export function normalizeMetaLearningEventBatch(events) {
  if (!Array.isArray(events)) {
    return []
  }
  return events.map((event) => normalizeMetaLearningEvent(event))
}

export function summarizeMetaLearningEvent(event) {
  const normalized = normalizeMetaLearningEvent(event)
  return {
    eventId: normalized.eventId,
    eventType: normalized.eventType,
    pageId: normalized.pageId || normalized.chosenPageId || '',
    success: normalized.success,
    latencyMs: normalized.latencyMs,
    prompt: normalized.correctedPrompt || normalized.userPrompt
  }
}

export { META_LEARNING_SCHEMA_VERSION }

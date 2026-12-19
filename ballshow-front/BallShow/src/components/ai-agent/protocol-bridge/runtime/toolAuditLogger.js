import {
  PERMISSION_LEVELS,
  RISK_LEVELS,
  SENSITIVE_AUDIT_FIELDS,
  TOOL_FAILURE_TYPES,
  TOOL_PROTOCOLS,
  TOOL_RESULT_STATUSES,
  TOOL_SOURCES,
  TRUST_LEVELS,
  buildAuditEventSkeleton,
  resolveToolTrustLevel
} from '../schemas/protocolConstants.js'

const STORAGE_PREFIX = 'ballshow.protocol-bridge.tool-audit'
const FALLBACK_STORE = new Map()
const DEFAULT_LIMIT = 120
const MAX_DEPTH = 5
const MAX_ARRAY_ITEMS = 20
const MAX_OBJECT_KEYS = 40
const MAX_STRING_LENGTH = 240
const REDACTED_VALUE = '[REDACTED]'
const UNSUPPORTED_VALUE = '[UNSUPPORTED]'
const TRUNCATED_VALUE = '[TRUNCATED]'

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function enumHas(enumObject, value) {
  return Object.values(enumObject).includes(text(value).toLowerCase())
}

function enumValue(enumObject, value, fallback) {
  const normalized = text(value).toLowerCase()
  return enumHas(enumObject, normalized) ? normalized : fallback
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function isExternalSource(source) {
  return [
    TOOL_SOURCES.MCP,
    TOOL_SOURCES.OPENAI_TOOLS,
    TOOL_SOURCES.ANTHROPIC_TOOLS
  ].includes(source)
}

function isSensitiveKey(key) {
  const normalized = text(key).toLowerCase()
  return SENSITIVE_AUDIT_FIELDS.some((field) => normalized.includes(field))
}

function clipString(value) {
  if (value.length <= MAX_STRING_LENGTH) return value
  return `${value.slice(0, MAX_STRING_LENGTH)}${TRUNCATED_VALUE}`
}

function getStorage() {
  const storage = globalThis?.sessionStorage
  if (
    storage &&
    typeof storage.getItem === 'function' &&
    typeof storage.setItem === 'function' &&
    typeof storage.removeItem === 'function'
  ) {
    return storage
  }

  return {
    getItem(key) {
      return FALLBACK_STORE.has(key) ? FALLBACK_STORE.get(key) : null
    },
    setItem(key, value) {
      FALLBACK_STORE.set(key, String(value))
    },
    removeItem(key) {
      FALLBACK_STORE.delete(key)
    }
  }
}

function getStorageKey(sessionId) {
  const normalizedSessionId = text(sessionId) || 'default'
  return `${STORAGE_PREFIX}:${normalizedSessionId}`
}

function readStoredEntries(storageKey) {
  const raw = getStorage().getItem(storageKey)
  if (!raw) return []

  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    getStorage().removeItem(storageKey)
    return []
  }
}

function createAuditId({ timestamp, toolName, sequence }) {
  const safeName = text(toolName)
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'tool'
  return `tool-audit-${timestamp}-${safeName}-${sequence}`
}

function resolveAuditTrustLevel({ source, trustLevel }) {
  if (isExternalSource(source)) return TRUST_LEVELS.UNTRUSTED
  return resolveToolTrustLevel({ source, trustLevel })
}

function normalizeResultStatus(result = {}, failureType = '') {
  if (enumHas(TOOL_RESULT_STATUSES, result.status)) return text(result.status).toLowerCase()
  return failureType ? TOOL_RESULT_STATUSES.FAILED : TOOL_RESULT_STATUSES.OK
}

function normalizeFailureType(value, status) {
  if (enumHas(TOOL_FAILURE_TYPES, value)) return text(value).toLowerCase()
  if (status === TOOL_RESULT_STATUSES.FAILED) return TOOL_FAILURE_TYPES.UNKNOWN
  if (status === TOOL_RESULT_STATUSES.BLOCKED) return TOOL_FAILURE_TYPES.PERMISSION
  return ''
}

function snapshotResult(result = {}) {
  return redactToolAuditValue({
    status: result.status,
    message: result.message,
    errorCode: result.errorCode,
    data: result.data
  })
}

export function redactToolAuditValue(value, depth = 0) {
  if (depth > MAX_DEPTH) return TRUNCATED_VALUE
  if (value === null) return null
  if (value === undefined) return null
  if (typeof value === 'string') return clipString(value)
  if (typeof value === 'number' || typeof value === 'boolean') return value
  if (typeof value === 'bigint') return String(value)
  if (typeof value === 'function' || typeof value === 'symbol') return UNSUPPORTED_VALUE
  if (value instanceof Date) return value.toISOString()
  if (Array.isArray(value)) {
    const items = value.slice(0, MAX_ARRAY_ITEMS).map((item) => redactToolAuditValue(item, depth + 1))
    if (value.length > MAX_ARRAY_ITEMS) items.push(TRUNCATED_VALUE)
    return items
  }
  if (!isPlainObject(value)) return UNSUPPORTED_VALUE

  const snapshot = {}
  const entries = Object.entries(value).slice(0, MAX_OBJECT_KEYS)
  for (const [key, item] of entries) {
    snapshot[key] = isSensitiveKey(key) ? REDACTED_VALUE : redactToolAuditValue(item, depth + 1)
  }
  if (Object.keys(value).length > MAX_OBJECT_KEYS) snapshot.__truncatedKeys = true
  return snapshot
}

export function createMemoryAuditSink(initialEntries = []) {
  const entries = Array.isArray(initialEntries) ? initialEntries : []
  return {
    entries,
    write(entry) {
      entries.push(entry)
      return { ok: true, size: entries.length }
    },
    list() {
      return [...entries]
    },
    clear() {
      entries.length = 0
    }
  }
}

export function createSessionStorageAuditSink({ sessionId = 'default', maxEntries = DEFAULT_LIMIT } = {}) {
  const storageKey = getStorageKey(sessionId)
  const limit = Number.isFinite(maxEntries) && maxEntries > 0 ? Math.floor(maxEntries) : DEFAULT_LIMIT
  return {
    storageKey,
    write(entry) {
      const nextEntries = [...readStoredEntries(storageKey), entry].slice(-limit)
      getStorage().setItem(storageKey, JSON.stringify(nextEntries))
      return { ok: true, size: nextEntries.length }
    },
    list() {
      return readStoredEntries(storageKey)
    },
    clear() {
      getStorage().removeItem(storageKey)
    }
  }
}

export function createAuditSinkChain({
  primarySink = createMemoryAuditSink(),
  secondarySink = null
} = {}) {
  return {
    primarySink,
    secondarySink,
    write(entry) {
      if (!primarySink || typeof primarySink.write !== 'function') {
        throw new Error('primary audit sink write method missing')
      }
      const primaryResult = primarySink.write(entry)
      if (secondarySink && typeof secondarySink.write === 'function') {
        try {
          secondarySink.write(entry)
        } catch (error) {
          return {
            ok: true,
            size: primaryResult?.size,
            warning: {
              reason: 'audit_secondary_sink_failed',
              message: text(error?.message) || 'secondary audit sink write failed'
            }
          }
        }
      }
      return { ok: true, size: primaryResult?.size }
    },
    list() {
      return typeof primarySink.list === 'function' ? primarySink.list() : []
    },
    clear() {
      if (typeof primarySink.clear === 'function') primarySink.clear()
      if (secondarySink && typeof secondarySink.clear === 'function') secondarySink.clear()
    }
  }
}

export function recordToolAuditEvent({
  tool = {},
  protocol = TOOL_PROTOCOLS.INTERNAL,
  arguments: args = {},
  result = {},
  startedAt = Date.now(),
  timestamp = Date.now(),
  durationMs,
  failureType = '',
  sink = createMemoryAuditSink()
} = {}) {
  const source = enumValue(TOOL_SOURCES, tool.source || result.source, TOOL_SOURCES.MANIFEST)
  const status = normalizeResultStatus(result, failureType)
  const category = normalizeFailureType(failureType || result.errorCode, status)
  const duration = Number.isFinite(durationMs)
    ? Math.max(0, durationMs)
    : Math.max(0, timestamp - startedAt)
  const toolName = text(tool.name || result.toolName)
  const event = {
    ...buildAuditEventSkeleton({
      auditId: createAuditId({ timestamp, toolName, sequence: Date.now() % 100000 }),
      toolName,
      protocol: enumValue(TOOL_PROTOCOLS, protocol || result.protocol, TOOL_PROTOCOLS.INTERNAL),
      source,
      trustLevel: resolveAuditTrustLevel({ source, trustLevel: tool.trustLevel }),
      permissionLevel: enumValue(PERMISSION_LEVELS, tool.permissionLevel, PERMISSION_LEVELS.CONFIRM),
      resultStatus: status,
      riskLevel: enumValue(RISK_LEVELS, tool.riskLevel || result.riskLevel, RISK_LEVELS.LOW),
      timestamp,
      durationMs: duration
    }),
    parameterSnapshot: redactToolAuditValue(args),
    resultSnapshot: snapshotResult(result)
  }
  if (category) {
    event.failureType = category
    event.failureCategory = category
  }

  try {
    if (!sink || typeof sink.write !== 'function') {
      throw new Error('audit sink write method missing')
    }
    const sinkResult = sink.write(event)
    return {
      ok: true,
      auditId: event.auditId,
      event,
      persisted: true,
      warning: sinkResult?.warning || null
    }
  } catch (error) {
    return {
      ok: true,
      auditId: event.auditId,
      event,
      persisted: false,
      warning: {
        reason: 'audit_sink_failed',
        message: text(error?.message) || 'audit sink write failed'
      }
    }
  }
}

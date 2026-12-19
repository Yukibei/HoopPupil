import {
  RISK_LEVELS,
  TOOL_PROTOCOLS,
  TOOL_RESULT_STATUSES,
  TOOL_SOURCES
} from '../schemas/protocolConstants.js'

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function enumValue(enumObject, value, fallback) {
  const normalized = text(value).toLowerCase()
  return Object.values(enumObject).includes(normalized) ? normalized : fallback
}

function baseBridgeResult({
  status,
  tool,
  protocol = TOOL_PROTOCOLS.INTERNAL,
  message = '',
  durationMs = 0,
  data,
  errorCode = '',
  auditId = '',
  auditWarning = ''
} = {}) {
  const result = {
    status,
    toolName: text(tool?.name),
    protocol,
    source: text(tool?.source) || TOOL_SOURCES.MANIFEST,
    message: text(message),
    durationMs: Number.isFinite(durationMs) ? durationMs : 0,
    riskLevel: enumValue(RISK_LEVELS, tool?.riskLevel, RISK_LEVELS.LOW)
  }

  if (data !== undefined) result.data = data
  if (errorCode) result.errorCode = errorCode
  if (auditId) result.auditId = auditId
  if (auditWarning) result.auditWarning = auditWarning
  return result
}

export function makeOkBridgeResult(options = {}) {
  return baseBridgeResult({
    ...options,
    status: TOOL_RESULT_STATUSES.OK
  })
}

export function makeFailedBridgeResult(options = {}) {
  return baseBridgeResult({
    ...options,
    status: TOOL_RESULT_STATUSES.FAILED
  })
}

export function makeBlockedBridgeResult(options = {}) {
  return baseBridgeResult({
    ...options,
    status: TOOL_RESULT_STATUSES.BLOCKED
  })
}

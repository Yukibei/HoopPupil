export const TOOL_ACTION_TYPES = Object.freeze({
  NAVIGATE: 'navigate',
  HIGHLIGHT: 'highlight',
  SCROLL: 'scroll',
  UPLOAD: 'upload',
  TRIGGER: 'trigger',
  SET_FORM_VALUE: 'set_form_value',
  READ_SUMMARY: 'read_summary',
  EXTERNAL_MCP: 'external_mcp'
})

export const TOOL_SOURCES = Object.freeze({
  MANIFEST: 'manifest',
  MCP: 'mcp',
  OPENAI_TOOLS: 'openai-tools',
  ANTHROPIC_TOOLS: 'anthropic-tools'
})

export const TOOL_PROTOCOLS = Object.freeze({
  INTERNAL: 'internal',
  MCP: 'mcp',
  OPENAI_TOOLS: 'openai-tools',
  ANTHROPIC_TOOLS: 'anthropic-tools'
})

export const TRUST_LEVELS = Object.freeze({
  TRUSTED: 'trusted',
  SANDBOXED: 'sandboxed',
  UNTRUSTED: 'untrusted'
})

export const PERMISSION_LEVELS = Object.freeze({
  SAFE: 'safe',
  CONFIRM: 'confirm',
  DANGEROUS: 'dangerous'
})

export const RISK_LEVELS = Object.freeze({
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high'
})

export const TOOL_RESULT_STATUSES = Object.freeze({
  OK: 'ok',
  FAILED: 'failed',
  BLOCKED: 'blocked'
})

export const TOOL_FAILURE_TYPES = Object.freeze({
  SCHEMA: 'schema',
  PERMISSION: 'permission',
  EXECUTION: 'execution',
  IMPORT: 'import',
  UNKNOWN: 'unknown'
})

export const DEFAULT_TRUST_LEVEL_BY_SOURCE = Object.freeze({
  [TOOL_SOURCES.MANIFEST]: TRUST_LEVELS.TRUSTED,
  [TOOL_SOURCES.MCP]: TRUST_LEVELS.UNTRUSTED,
  [TOOL_SOURCES.OPENAI_TOOLS]: TRUST_LEVELS.UNTRUSTED,
  [TOOL_SOURCES.ANTHROPIC_TOOLS]: TRUST_LEVELS.UNTRUSTED
})

export const MINIMAL_MANIFEST_TOOL_FIELD_MAP = Object.freeze([
  Object.freeze({ manifestField: 'pageKey', toolField: 'pageId', required: true }),
  Object.freeze({ manifestField: 'pageKey', toolField: 'pageKey', required: true }),
  Object.freeze({ manifestField: 'pageKey', toolField: 'capabilityId', required: true }),
  Object.freeze({ manifestField: 'route', toolField: 'route', required: true }),
  Object.freeze({ manifestField: 'description', toolField: 'description', required: true }),
  Object.freeze({ manifestField: 'inputSchema', toolField: 'inputSchema', required: false }),
  Object.freeze({ manifestField: 'outputSchema', toolField: 'outputSchema', required: false }),
  Object.freeze({ manifestField: 'riskLevel', toolField: 'riskLevel', required: false }),
  Object.freeze({ manifestField: 'requiresConfirm', toolField: 'permissionLevel', required: false })
])

export const AUDIT_EVENT_REQUIRED_FIELDS = Object.freeze([
  'auditId',
  'toolName',
  'protocol',
  'source',
  'trustLevel',
  'permissionLevel',
  'resultStatus',
  'riskLevel',
  'timestamp',
  'durationMs'
])

export const DANGEROUS_ACTION_KEYWORDS = Object.freeze([
  'delete',
  'publish',
  'payment',
  'pay',
  'external_send',
  'send',
  'post',
  'trade',
  'submit',
  'upload'
])

export const SENSITIVE_AUDIT_FIELDS = Object.freeze([
  'password',
  'token',
  'secret',
  'authorization',
  'phone',
  'email',
  'file',
  'files',
  'blob',
  'content',
  'prompt'
])

function enumValues(enumObject) {
  return Object.values(enumObject)
}

function normalizeEnumValue(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

export function isTrustLevel(value) {
  return enumValues(TRUST_LEVELS).includes(normalizeEnumValue(value))
}

export function normalizeTrustLevel(value, fallback = TRUST_LEVELS.UNTRUSTED) {
  const normalized = normalizeEnumValue(value)
  return isTrustLevel(normalized) ? normalized : fallback
}

export function assertKnownTrustLevel(value) {
  const normalized = normalizeEnumValue(value)
  if (!isTrustLevel(normalized)) {
    throw new Error(`[ProtocolBridge] 未知 trust level: ${String(value)}`)
  }
  return normalized
}

export function resolveToolTrustLevel({ source, trustLevel } = {}) {
  if (trustLevel !== undefined && trustLevel !== null && String(trustLevel).trim()) {
    return normalizeTrustLevel(trustLevel)
  }
  return DEFAULT_TRUST_LEVEL_BY_SOURCE[source] || TRUST_LEVELS.UNTRUSTED
}

export function buildAuditEventSkeleton({
  auditId,
  toolName,
  protocol = TOOL_PROTOCOLS.INTERNAL,
  source = TOOL_SOURCES.MANIFEST,
  trustLevel,
  permissionLevel = PERMISSION_LEVELS.SAFE,
  resultStatus = TOOL_RESULT_STATUSES.OK,
  riskLevel = RISK_LEVELS.LOW,
  timestamp = Date.now(),
  durationMs = 0
} = {}) {
  return {
    auditId: String(auditId || ''),
    toolName: String(toolName || ''),
    protocol,
    source,
    trustLevel: resolveToolTrustLevel({ source, trustLevel }),
    permissionLevel,
    resultStatus,
    riskLevel,
    timestamp,
    durationMs
  }
}

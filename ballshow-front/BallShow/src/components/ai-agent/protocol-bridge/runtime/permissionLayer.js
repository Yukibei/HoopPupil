import {
  DANGEROUS_ACTION_KEYWORDS,
  PERMISSION_LEVELS,
  RISK_LEVELS,
  TOOL_ACTION_TYPES,
  TOOL_FAILURE_TYPES,
  TOOL_PROTOCOLS,
  TOOL_RESULT_STATUSES,
  TOOL_SOURCES,
  TRUST_LEVELS,
  buildAuditEventSkeleton
} from '../schemas/protocolConstants.js'

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function enumHas(enumObject, value) {
  return Object.values(enumObject).includes(text(value).toLowerCase())
}

function hasConfirmation(confirmation) {
  return Boolean(confirmation && confirmation.confirmed === true)
}

function containsDangerKeyword(...values) {
  const content = values
    .map((value) => text(value).toLowerCase())
    .filter(Boolean)
    .join(' ')
  return DANGEROUS_ACTION_KEYWORDS.some((keyword) => content.includes(keyword))
}

function extractFileNames(args = {}) {
  const values = [args.fileName, args.filename, args.file, args.files]
  return values.flatMap((value) => {
    if (Array.isArray(value)) return value.map((item) => text(item?.name || item))
    return [text(value?.name || value)]
  }).filter(Boolean)
}

function createPermissionError({ path, reason, message, toolName = '' }) {
  return { path, reason, message, toolName }
}

function createConfirmationContext(tool, args = {}) {
  return {
    toolName: text(tool?.name),
    actionType: text(tool?.actionType),
    targetPage: text(tool?.pageKey || tool?.pageId),
    capabilityId: text(tool?.capabilityId),
    fileNames: extractFileNames(args)
  }
}

function recordPermissionReject({ tool, reason, auditBuffer, timestamp }) {
  const event = {
    ...buildAuditEventSkeleton({
      auditId: `permission-dry-${timestamp}-${auditBuffer.length + 1}`,
      toolName: text(tool?.name),
      protocol: TOOL_PROTOCOLS.INTERNAL,
      source: tool?.source || TOOL_SOURCES.MANIFEST,
      trustLevel: tool?.trustLevel || TRUST_LEVELS.UNTRUSTED,
      permissionLevel: enumHas(PERMISSION_LEVELS, tool?.permissionLevel)
        ? text(tool.permissionLevel).toLowerCase()
        : PERMISSION_LEVELS.CONFIRM,
      resultStatus: TOOL_RESULT_STATUSES.BLOCKED,
      riskLevel: enumHas(RISK_LEVELS, tool?.riskLevel)
        ? text(tool.riskLevel).toLowerCase()
        : RISK_LEVELS.HIGH,
      timestamp,
      durationMs: 0
    }),
    failureType: TOOL_FAILURE_TYPES.PERMISSION,
    reason,
    message: 'permission decision rejected request'
  }
  auditBuffer.push(event)
  return event
}

function rejectPermission({ tool, error, auditBuffer, timestamp, context = null }) {
  const auditEvent = recordPermissionReject({
    tool,
    reason: error.reason,
    auditBuffer,
    timestamp
  })
  return {
    ok: false,
    decision: 'reject',
    status: TOOL_RESULT_STATUSES.BLOCKED,
    errors: [error],
    confirmationContext: context,
    auditEvent
  }
}

export function resolvePermissionDecision(tool = {}, args = {}) {
  const actionType = text(tool.actionType)
  const riskLevel = text(tool.riskLevel).toLowerCase()
  const explicitPermission = text(tool.permissionLevel).toLowerCase()
  const externalMcp = tool.source === TOOL_SOURCES.MCP
  const danger = riskLevel === RISK_LEVELS.HIGH ||
    explicitPermission === PERMISSION_LEVELS.DANGEROUS ||
    containsDangerKeyword(tool.name, tool.description, actionType)

  if (danger) return PERMISSION_LEVELS.DANGEROUS
  if (
    externalMcp ||
    explicitPermission === PERMISSION_LEVELS.CONFIRM ||
    riskLevel === RISK_LEVELS.MEDIUM ||
    actionType === TOOL_ACTION_TYPES.UPLOAD ||
    extractFileNames(args).length > 0
  ) {
    return PERMISSION_LEVELS.CONFIRM
  }
  return PERMISSION_LEVELS.SAFE
}

export function evaluatePermissionDecision({
  tool,
  arguments: args = {},
  confirmation = null,
  auditBuffer = [],
  timestamp = Date.now()
} = {}) {
  const toolName = text(tool?.name)
  if (!toolName) {
    return rejectPermission({
      tool,
      error: createPermissionError({ path: '$.name', reason: 'unknown_tool', message: '缺少工具名' }),
      auditBuffer,
      timestamp
    })
  }
  if (!enumHas(TRUST_LEVELS, tool.trustLevel)) {
    return rejectPermission({
      tool,
      error: createPermissionError({ path: '$.trustLevel', reason: 'trust_missing', message: '缺少合法 trustLevel', toolName }),
      auditBuffer,
      timestamp
    })
  }
  if (!enumHas(PERMISSION_LEVELS, tool.permissionLevel)) {
    return rejectPermission({
      tool,
      error: createPermissionError({ path: '$.permissionLevel', reason: 'permission_missing', message: '缺少合法 permissionLevel', toolName }),
      auditBuffer,
      timestamp
    })
  }

  const requiredPermission = resolvePermissionDecision(tool, args)
  const needsConfirmation = requiredPermission !== PERMISSION_LEVELS.SAFE
  if (needsConfirmation && !hasConfirmation(confirmation)) {
    return rejectPermission({
      tool,
      error: createPermissionError({ path: '$.confirmation', reason: 'confirmation_required', message: '高风险或外部工具需要确认', toolName }),
      auditBuffer,
      timestamp,
      context: createConfirmationContext(tool, args)
    })
  }

  return {
    ok: true,
    decision: 'allow_dry_only',
    status: TOOL_RESULT_STATUSES.OK,
    requiredPermission,
    confirmationContext: needsConfirmation ? createConfirmationContext(tool, args) : null,
    errors: []
  }
}

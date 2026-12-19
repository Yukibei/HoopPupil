import {
  PERMISSION_LEVELS,
  TOOL_FAILURE_TYPES,
  TOOL_PROTOCOLS,
  TOOL_RESULT_STATUSES,
  TOOL_SOURCES,
  TRUST_LEVELS,
  buildAuditEventSkeleton
} from '../schemas/protocolConstants.js'
import {
  createImportError,
  findAllowlistEntry,
  mapMcpToolToCapability,
  validateExternalMcpTool
} from './toolToCapabilityMapper.js'

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function recordImportReject({ error, auditBuffer, timestamp }) {
  const event = {
    ...buildAuditEventSkeleton({
      auditId: `mcp-import-dry-run-${timestamp}-${auditBuffer.length + 1}`,
      toolName: error.toolName,
      protocol: TOOL_PROTOCOLS.MCP,
      source: TOOL_SOURCES.MCP,
      trustLevel: TRUST_LEVELS.UNTRUSTED,
      permissionLevel: PERMISSION_LEVELS.CONFIRM,
      resultStatus: TOOL_RESULT_STATUSES.BLOCKED,
      timestamp,
      durationMs: 0
    }),
    failureType: TOOL_FAILURE_TYPES.IMPORT,
    reason: error.reason,
    message: error.message,
    serverId: error.serverId
  }
  auditBuffer.push(event)
  return event
}

export function importExternalMcpTools({
  serverId,
  tools = [],
  allowlist = [],
  registry = null,
  auditBuffer = [],
  timestamp = Date.now()
} = {}) {
  const importedTools = []
  const errors = []

  if (!Array.isArray(tools)) {
    const error = createImportError({
      path: '$.tools',
      reason: 'invalid_tools',
      message: 'tools 必须是数组',
      serverId: text(serverId)
    })
    errors.push(error)
    recordImportReject({ error, auditBuffer, timestamp })
    return { tools: importedTools, errors, auditBuffer }
  }

  for (const [index, tool] of tools.entries()) {
    const validationError = validateExternalMcpTool({ serverId, tool, allowlist, index })
    if (validationError) {
      errors.push(validationError)
      recordImportReject({ error: validationError, auditBuffer, timestamp })
      continue
    }

    const allowlistEntry = findAllowlistEntry({
      serverId,
      toolName: tool.name,
      allowlist
    })
    importedTools.push(mapMcpToolToCapability({ serverId, tool, allowlistEntry }))
  }

  if (registry && importedTools.length > 0) {
    const result = registry.registerTools(importedTools)
    for (const error of result.errors) {
      errors.push(error)
      recordImportReject({ error, auditBuffer, timestamp })
    }
  }

  return { tools: importedTools, errors, auditBuffer }
}

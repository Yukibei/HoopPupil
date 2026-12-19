import { validateJsonSchemaPayload } from '../schemas/schemaValidator.js'
import {
  PERMISSION_LEVELS,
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

function createRegistryError({ path, reason, message, toolName = '' }) {
  return { path, reason, message, toolName }
}

function createRejectAudit({ tool, toolName, reason, failureType, auditBuffer, timestamp }) {
  const name = text(tool?.name || toolName)
  const event = {
    ...buildAuditEventSkeleton({
      auditId: `registry-decision-${timestamp}-${auditBuffer.length + 1}`,
      toolName: name,
      protocol: TOOL_PROTOCOLS.INTERNAL,
      source: tool?.source || TOOL_SOURCES.MCP,
      trustLevel: tool?.trustLevel || TRUST_LEVELS.UNTRUSTED,
      permissionLevel: enumHas(PERMISSION_LEVELS, tool?.permissionLevel)
        ? text(tool.permissionLevel).toLowerCase()
        : PERMISSION_LEVELS.CONFIRM,
      resultStatus: TOOL_RESULT_STATUSES.BLOCKED,
      riskLevel: tool?.riskLevel,
      timestamp,
      durationMs: 0
    }),
    failureType,
    reason,
    message: 'decision guard rejected protocol bridge request'
  }
  auditBuffer.push(event)
  return event
}

function rejectDecision({ tool, toolName, error, failureType, auditBuffer, timestamp }) {
  const auditEvent = createRejectAudit({
    tool,
    toolName,
    reason: error.reason,
    failureType,
    auditBuffer,
    timestamp
  })

  return {
    ok: false,
    decision: 'reject',
    status: TOOL_RESULT_STATUSES.BLOCKED,
    errors: [error],
    auditEvent
  }
}

function validateRegisteredTool(tool, index) {
  const name = text(tool?.name)
  if (!name) {
    return createRegistryError({ path: `$[${index}].name`, reason: 'required', message: '工具缺少 name' })
  }
  if (!enumHas(PERMISSION_LEVELS, tool.permissionLevel)) {
    return createRegistryError({ path: `$[${index}].permissionLevel`, reason: 'permission_missing', message: '工具缺少合法 permissionLevel', toolName: name })
  }
  if (!enumHas(TRUST_LEVELS, tool.trustLevel)) {
    return createRegistryError({ path: `$[${index}].trustLevel`, reason: 'trust_missing', message: '工具缺少合法 trustLevel', toolName: name })
  }
  return null
}

export function createProtocolBridgeRegistry(initialTools = []) {
  const registry = new Map()

  function registerTools(tools = []) {
    const errors = []
    for (const [index, tool] of tools.entries()) {
      const error = validateRegisteredTool(tool, index)
      if (error) {
        errors.push(error)
        continue
      }
      registry.set(tool.name, Object.freeze({ ...tool }))
    }
    return { registered: registry.size, errors }
  }

  function getToolByName(name) {
    return registry.get(text(name)) || null
  }

  function listTools(filter = {}) {
    const source = text(filter.source)
    return [...registry.values()].filter((tool) => !source || tool.source === source)
  }

  function clearSource(source) {
    const targetSource = text(source)
    for (const [name, tool] of registry.entries()) {
      if (!targetSource || tool.source === targetSource) registry.delete(name)
    }
  }

  registerTools(initialTools)
  return { registerTools, getToolByName, listTools, clearSource }
}

export function evaluateRegistryRequestDryRun({
  registry,
  toolName,
  arguments: args = {},
  auditBuffer = [],
  timestamp = Date.now()
} = {}) {
  const name = text(toolName)
  const tool = registry?.getToolByName?.(name) || null

  if (!tool) {
    return rejectDecision({
      toolName: name,
      error: createRegistryError({ path: '$.name', reason: 'unknown_tool', message: '未知工具名', toolName: name }),
      failureType: TOOL_FAILURE_TYPES.PERMISSION,
      auditBuffer,
      timestamp
    })
  }
  if (!enumHas(TRUST_LEVELS, tool.trustLevel)) {
    return rejectDecision({
      tool,
      error: createRegistryError({ path: '$.trustLevel', reason: 'trust_missing', message: '工具缺少合法 trustLevel', toolName: name }),
      failureType: TOOL_FAILURE_TYPES.PERMISSION,
      auditBuffer,
      timestamp
    })
  }
  if (!enumHas(PERMISSION_LEVELS, tool.permissionLevel)) {
    return rejectDecision({
      tool,
      error: createRegistryError({ path: '$.permissionLevel', reason: 'permission_missing', message: '工具缺少合法 permissionLevel', toolName: name }),
      failureType: TOOL_FAILURE_TYPES.PERMISSION,
      auditBuffer,
      timestamp
    })
  }

  const schemaResult = validateJsonSchemaPayload(args, tool.inputSchema)
  if (!schemaResult.ok) {
    return rejectDecision({
      tool,
      error: createRegistryError({ path: '$.arguments', reason: 'schema_rejected', message: '参数未通过 schema 校验', toolName: name }),
      failureType: TOOL_FAILURE_TYPES.SCHEMA,
      auditBuffer,
      timestamp
    })
  }

  return {
    ok: true,
    decision: 'allow_dry_run',
    status: TOOL_RESULT_STATUSES.OK,
    tool,
    errors: []
  }
}

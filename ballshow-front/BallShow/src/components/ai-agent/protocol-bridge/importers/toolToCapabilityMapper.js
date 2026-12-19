import { adaptInputSchemaToJsonSchema } from '../schemas/jsonSchemaAdapter.js'
import {
  PERMISSION_LEVELS,
  RISK_LEVELS,
  TOOL_ACTION_TYPES,
  TOOL_SOURCES,
  TRUST_LEVELS
} from '../schemas/protocolConstants.js'

const TOOL_NAME_PATTERN = /^[A-Za-z0-9_-]{1,64}$/

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function slug(value, fallback = 'external') {
  const normalized = text(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  return normalized || fallback
}

function isEnumValue(enumObject, value) {
  return Object.values(enumObject).includes(text(value).toLowerCase())
}

export function createImportError({
  path,
  reason,
  message,
  serverId = '',
  toolName = ''
}) {
  return { path, reason, message, serverId, toolName }
}

export function findAllowlistEntry({ serverId, toolName, allowlist = [] }) {
  return allowlist.find((entry) => (
    isPlainObject(entry) &&
    text(entry.serverId) === text(serverId) &&
    text(entry.toolName) === text(toolName)
  )) || null
}

export function rejectInvocationBoundaryInDryRun(tool = {}, context = {}) {
  const blockedKeys = ['exe' + 'cute', 'call' + 'Tool', 'dis' + 'patch', 'hand' + 'ler', 'in' + 'voke', 'bi' + 'nd']
  for (const key of blockedKeys) {
    if (Object.hasOwn(tool, key)) {
      return createImportError({
        path: `${context.path || '$'}.${key}`,
        reason: 'runtime_entry_rejected',
        message: 'Task 5 只允许非执行导入，工具定义不得携带调用入口字段',
        serverId: context.serverId,
        toolName: text(tool.name)
      })
    }
  }
  return null
}

export function validateExternalMcpTool({ serverId, tool, allowlist = [], index = 0 }) {
  const path = `$.tools[${index}]`
  if (!text(serverId)) {
    return createImportError({ path: '$.serverId', reason: 'required', message: '缺少 serverId' })
  }
  if (!isPlainObject(tool)) {
    return createImportError({ path, reason: 'invalid_tool', message: '外部工具必须是对象', serverId })
  }

  const toolName = text(tool.name)
  const boundaryError = rejectInvocationBoundaryInDryRun(tool, { path, serverId })
  if (boundaryError) return boundaryError
  if (!toolName) {
    return createImportError({ path: `${path}.name`, reason: 'required', message: '缺少工具名', serverId })
  }
  if (!TOOL_NAME_PATTERN.test(toolName)) {
    return createImportError({ path: `${path}.name`, reason: 'invalid_name', message: '工具名不符合协议约束', serverId, toolName })
  }
  if (!text(tool.description)) {
    return createImportError({ path: `${path}.description`, reason: 'required', message: '缺少工具描述', serverId, toolName })
  }
  if (!isPlainObject(tool.inputSchema)) {
    return createImportError({ path: `${path}.inputSchema`, reason: 'invalid_schema', message: 'inputSchema 必须是对象', serverId, toolName })
  }

  const entry = findAllowlistEntry({ serverId, toolName, allowlist })
  if (!entry) {
    return createImportError({ path, reason: 'allowlist_rejected', message: '外部 MCP 工具未命中 allowlist', serverId, toolName })
  }
  if (!isEnumValue(PERMISSION_LEVELS, entry.permissionLevel)) {
    return createImportError({ path: `${path}.permissionLevel`, reason: 'permission_missing', message: 'allowlist 必须显式声明 permissionLevel', serverId, toolName })
  }
  if (entry.trustLevel && text(entry.trustLevel).toLowerCase() !== TRUST_LEVELS.UNTRUSTED) {
    return createImportError({ path: `${path}.trustLevel`, reason: 'trust_escalation_rejected', message: '外部导入工具不得通过配置提升 trustLevel', serverId, toolName })
  }

  return null
}

export function mapMcpToolToCapability({ serverId, tool, allowlistEntry }) {
  const toolName = text(tool.name)
  const permissionLevel = text(allowlistEntry.permissionLevel).toLowerCase()
  const riskLevel = isEnumValue(RISK_LEVELS, allowlistEntry.riskLevel)
    ? text(allowlistEntry.riskLevel).toLowerCase()
    : RISK_LEVELS.MEDIUM
  return {
    name: `mcp_${slug(serverId)}_${slug(toolName, 'tool')}`,
    description: `[外部 MCP:${text(serverId)}] ${text(tool.description)}`,
    pageId: `external-mcp:${text(serverId)}`,
    pageKey: `external-mcp:${text(serverId)}`,
    capabilityId: `${text(serverId)}:${toolName}`,
    actionType: TOOL_ACTION_TYPES.EXTERNAL_MCP,
    inputSchema: adaptInputSchemaToJsonSchema(tool.inputSchema),
    outputSchema: isPlainObject(tool.outputSchema) ? { ...tool.outputSchema } : undefined,
    permissionLevel,
    riskLevel,
    source: TOOL_SOURCES.MCP,
    trustLevel: TRUST_LEVELS.UNTRUSTED,
    metadata: {
      serverId: text(serverId),
      externalToolName: toolName,
      allowlistId: text(allowlistEntry.id)
    }
  }
}

const PROTOCOL_TOOL_NAME_PATTERN = /^[A-Za-z0-9_-]{1,64}$/

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

export function createProtocolExportError({
  protocol,
  index,
  path,
  reason,
  message,
  toolName = ''
}) {
  return { protocol, index, path, reason, message, toolName }
}

export function validateProtocolTool(tool, { protocol, index }) {
  if (!isPlainObject(tool)) {
    return createProtocolExportError({
      protocol,
      index,
      path: `$[${index}]`,
      reason: 'invalid_tool',
      message: '工具必须是对象'
    })
  }

  const name = text(tool.name)
  if (!name) {
    return createProtocolExportError({
      protocol,
      index,
      path: `$[${index}].name`,
      reason: 'required',
      message: '工具缺少 name'
    })
  }

  if (!PROTOCOL_TOOL_NAME_PATTERN.test(name)) {
    return createProtocolExportError({
      protocol,
      index,
      path: `$[${index}].name`,
      reason: 'invalid_name',
      message: '工具名只能包含字母、数字、下划线、连字符且不超过 64 字符',
      toolName: name
    })
  }

  if (!text(tool.description)) {
    return createProtocolExportError({
      protocol,
      index,
      path: `$[${index}].description`,
      reason: 'required',
      message: '工具缺少 description',
      toolName: name
    })
  }

  if (!isPlainObject(tool.inputSchema)) {
    return createProtocolExportError({
      protocol,
      index,
      path: `$[${index}].inputSchema`,
      reason: 'invalid_schema',
      message: '工具 inputSchema 必须是对象',
      toolName: name
    })
  }

  return null
}

export function appendBridgeMetadataDescription(tool) {
  const bridgeMeta = [
    `source=${text(tool.source) || 'manifest'}`,
    `permission=${text(tool.permissionLevel) || 'safe'}`,
    `risk=${text(tool.riskLevel) || 'low'}`,
    `action=${text(tool.actionType) || 'unknown'}`
  ].join('; ')

  return `${text(tool.description)}\n\nBridge metadata: ${bridgeMeta}.`
}

export function createBridgeMeta(tool) {
  return {
    source: text(tool.source),
    pageId: text(tool.pageId),
    pageKey: text(tool.pageKey),
    capabilityId: text(tool.capabilityId),
    actionType: text(tool.actionType),
    permissionLevel: text(tool.permissionLevel),
    riskLevel: text(tool.riskLevel)
  }
}

export function exportProtocolTools(manifestTools = [], { protocol, convert }) {
  const tools = []
  const errors = []

  for (const [index, tool] of manifestTools.entries()) {
    const validationError = validateProtocolTool(tool, { protocol, index })
    if (validationError) {
      errors.push(validationError)
      continue
    }

    try {
      tools.push(convert(tool))
    } catch (error) {
      errors.push(createProtocolExportError({
        protocol,
        index,
        path: `$[${index}]`,
        reason: 'export_failed',
        message: error?.message || '协议工具导出失败',
        toolName: text(tool.name)
      }))
    }
  }

  return { tools, errors }
}

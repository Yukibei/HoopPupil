import { adaptInputSchemaToJsonSchema } from '../schemas/jsonSchemaAdapter.js'
import {
  PERMISSION_LEVELS,
  TOOL_ACTION_TYPES,
  TOOL_PROTOCOLS
} from '../schemas/protocolConstants.js'
import {
  appendBridgeMetadataDescription,
  createBridgeMeta,
  exportProtocolTools
} from './protocolToolExportSupport.js'

const MCP_PROTOCOL = TOOL_PROTOCOLS.MCP
const READ_ONLY_ACTIONS = new Set([
  TOOL_ACTION_TYPES.HIGHLIGHT,
  TOOL_ACTION_TYPES.SCROLL,
  TOOL_ACTION_TYPES.READ_SUMMARY,
  TOOL_ACTION_TYPES.NAVIGATE
])

function createMcpAnnotations(tool) {
  const readOnly = READ_ONLY_ACTIONS.has(tool.actionType)
  const destructive = tool.permissionLevel === PERMISSION_LEVELS.DANGEROUS

  return {
    readOnlyHint: readOnly,
    destructiveHint: destructive,
    idempotentHint: readOnly,
    openWorldHint: tool.source !== 'manifest'
  }
}

function createMcpMeta(tool) {
  const bridgeMeta = createBridgeMeta(tool)
  return {
    'manifest-protocol-bridge/source': bridgeMeta.source,
    'manifest-protocol-bridge/pageId': bridgeMeta.pageId,
    'manifest-protocol-bridge/pageKey': bridgeMeta.pageKey,
    'manifest-protocol-bridge/capabilityId': bridgeMeta.capabilityId,
    'manifest-protocol-bridge/actionType': bridgeMeta.actionType,
    'manifest-protocol-bridge/permissionLevel': bridgeMeta.permissionLevel,
    'manifest-protocol-bridge/riskLevel': bridgeMeta.riskLevel
  }
}

export function toMcpTool(tool) {
  const mcpTool = {
    name: tool.name,
    description: appendBridgeMetadataDescription(tool),
    inputSchema: adaptInputSchemaToJsonSchema(tool.inputSchema),
    annotations: createMcpAnnotations(tool),
    _meta: createMcpMeta(tool)
  }

  if (tool.outputSchema && typeof tool.outputSchema === 'object') {
    mcpTool.outputSchema = tool.outputSchema
  }

  return mcpTool
}

export function exportMcpTools(manifestTools = []) {
  return exportProtocolTools(manifestTools, {
    protocol: MCP_PROTOCOL,
    convert: toMcpTool
  })
}

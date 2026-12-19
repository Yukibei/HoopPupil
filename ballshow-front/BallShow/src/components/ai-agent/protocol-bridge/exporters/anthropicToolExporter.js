import { adaptInputSchemaToJsonSchema } from '../schemas/jsonSchemaAdapter.js'
import { TOOL_PROTOCOLS } from '../schemas/protocolConstants.js'
import {
  appendBridgeMetadataDescription,
  exportProtocolTools
} from './protocolToolExportSupport.js'

const ANTHROPIC_PROTOCOL = TOOL_PROTOCOLS.ANTHROPIC_TOOLS

export function toAnthropicTool(tool) {
  return {
    name: tool.name,
    description: appendBridgeMetadataDescription(tool),
    input_schema: adaptInputSchemaToJsonSchema(tool.inputSchema)
  }
}

export function exportAnthropicTools(manifestTools = []) {
  return exportProtocolTools(manifestTools, {
    protocol: ANTHROPIC_PROTOCOL,
    convert: toAnthropicTool
  })
}

import {
  adaptInputSchemaToJsonSchema,
  createOpenAIStrictJsonSchema
} from '../schemas/jsonSchemaAdapter.js'
import { TOOL_PROTOCOLS } from '../schemas/protocolConstants.js'
import {
  appendBridgeMetadataDescription,
  exportProtocolTools
} from './protocolToolExportSupport.js'

const OPENAI_PROTOCOL = TOOL_PROTOCOLS.OPENAI_TOOLS

export function toOpenAITool(tool, options = {}) {
  const strict = options.strict !== false
  const parameters = strict
    ? createOpenAIStrictJsonSchema(tool.inputSchema)
    : adaptInputSchemaToJsonSchema(tool.inputSchema)

  return {
    type: 'function',
    function: {
      name: tool.name,
      description: appendBridgeMetadataDescription(tool),
      parameters,
      strict
    }
  }
}

export function exportOpenAITools(manifestTools = [], options = {}) {
  return exportProtocolTools(manifestTools, {
    protocol: OPENAI_PROTOCOL,
    convert: (tool) => toOpenAITool(tool, options)
  })
}

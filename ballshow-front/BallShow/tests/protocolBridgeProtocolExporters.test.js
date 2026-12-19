import test from 'node:test'
import assert from 'node:assert/strict'

import aiVideoManifest from '../src/components/ai-agent/manifests/aiVideoManifest.js'
import { exportManifestTools } from '../src/components/ai-agent/protocol-bridge/exporters/manifestToolExporter.js'
import { exportAnthropicTools } from '../src/components/ai-agent/protocol-bridge/exporters/anthropicToolExporter.js'
import { exportMcpTools } from '../src/components/ai-agent/protocol-bridge/exporters/mcpToolExporter.js'
import { exportOpenAITools } from '../src/components/ai-agent/protocol-bridge/exporters/openAIToolExporter.js'
import {
  PERMISSION_LEVELS,
  TOOL_ACTION_TYPES
} from '../src/components/ai-agent/protocol-bridge/schemas/protocolConstants.js'

function getFixtureTools() {
  const { tools, errors } = exportManifestTools({ manifests: [aiVideoManifest] })
  assert.deepEqual(errors, [])
  return tools
}

test('OpenAI exporter outputs function tools with strict JSON Schema', () => {
  const [tool] = getFixtureTools()
  const result = exportOpenAITools([tool])

  assert.deepEqual(result.errors, [])
  assert.equal(result.tools[0].type, 'function')
  assert.equal(result.tools[0].function.name, tool.name)
  assert.equal(result.tools[0].function.strict, true)
  assert.equal(result.tools[0].function.parameters.type, 'object')
  assert.equal(result.tools[0].function.parameters.additionalProperties, false)
  assert.ok(result.tools[0].function.parameters.required.includes('prompt'))
  assert.deepEqual(result.tools[0].function.parameters.properties.prompt.type, [
    'string',
    'null'
  ])
  assert.ok(result.tools[0].function.description.includes('permission='))
})

test('Anthropic exporter preserves name, description and input_schema', () => {
  const [tool] = getFixtureTools()
  const result = exportAnthropicTools([tool])

  assert.deepEqual(result.errors, [])
  assert.equal(result.tools[0].name, tool.name)
  assert.equal(result.tools[0].input_schema.type, 'object')
  assert.ok(result.tools[0].description.includes('source=manifest'))
})

test('MCP exporter keeps bridge metadata without callable runtime fields', () => {
  const triggerTool = getFixtureTools().find(
    (tool) => tool.actionType === TOOL_ACTION_TYPES.TRIGGER
  )
  const result = exportMcpTools([triggerTool])

  assert.deepEqual(result.errors, [])
  assert.equal(result.tools[0].name, triggerTool.name)
  assert.equal(result.tools[0].inputSchema.type, 'object')
  assert.equal(
    result.tools[0]._meta['manifest-protocol-bridge/capabilityId'],
    triggerTool.capabilityId
  )
  assert.equal(
    result.tools[0]._meta['manifest-protocol-bridge/permissionLevel'],
    triggerTool.permissionLevel
  )
  assert.equal(result.tools[0].annotations.readOnlyHint, false)
  assert.equal(Object.hasOwn(result.tools[0], 'call' + 'Tool'), false)
  assert.equal(Object.hasOwn(result.tools[0], 'hand' + 'ler'), false)
  assert.equal(Object.hasOwn(result.tools[0], 'exe' + 'cute'), false)
})

test('protocol exporters isolate invalid tools with structured errors', () => {
  const [validTool] = getFixtureTools()
  const invalidTool = {
    name: 'bad name with spaces',
    description: '非法工具名',
    inputSchema: {}
  }
  const result = exportOpenAITools([validTool, invalidTool])

  assert.equal(result.tools.length, 1)
  assert.equal(result.errors.length, 1)
  assert.equal(result.errors[0].path, '$[1].name')
  assert.equal(result.errors[0].reason, 'invalid_name')
  assert.equal(result.errors[0].toolName, invalidTool.name)
})

test('MCP exporter marks dangerous tools as destructive schema metadata only', () => {
  const result = exportMcpTools([{
    name: 'manifest_demo_delete',
    description: '删除演示',
    pageId: 'demo',
    pageKey: 'demo',
    capabilityId: 'demo-delete',
    actionType: TOOL_ACTION_TYPES.TRIGGER,
    inputSchema: { type: 'object', properties: {}, required: [] },
    permissionLevel: PERMISSION_LEVELS.DANGEROUS,
    riskLevel: 'high',
    source: 'manifest'
  }])

  assert.deepEqual(result.errors, [])
  assert.equal(result.tools[0].annotations.destructiveHint, true)
  assert.equal(Object.hasOwn(result.tools[0], 'run'), false)
})

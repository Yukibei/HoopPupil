import test from 'node:test'
import assert from 'node:assert/strict'

import aiVideoManifest from '../src/components/ai-agent/manifests/aiVideoManifest.js'
import newsManifest from '../src/components/ai-agent/manifests/newsManifest.js'
import {
  exportManifestTools
} from '../src/components/ai-agent/protocol-bridge/exporters/manifestToolExporter.js'
import {
  exportAnthropicTools
} from '../src/components/ai-agent/protocol-bridge/exporters/anthropicToolExporter.js'
import {
  exportMcpTools
} from '../src/components/ai-agent/protocol-bridge/exporters/mcpToolExporter.js'
import {
  exportOpenAITools
} from '../src/components/ai-agent/protocol-bridge/exporters/openAIToolExporter.js'
import {
  PERMISSION_LEVELS,
  TOOL_ACTION_TYPES,
  TOOL_PROTOCOLS,
  TOOL_SOURCES
} from '../src/components/ai-agent/protocol-bridge/schemas/protocolConstants.js'

function createMockManifest() {
  return {
    pageKey: 'mock-playbook',
    route: '/mock/playbook',
    title: '战术板',
    description: '查看战术板摘要',
    inputSchema: {
      required: [{ name: 'teamId', type: 'string' }],
      optional: [{ name: 'period', type: 'integer' }]
    },
    outputSchema: { fields: ['summary'] },
    elements: {
      summary: { role: 'result', label: '战术摘要' }
    }
  }
}

function createInvalidTool() {
  return {
    name: 'bad name',
    description: '非法名称',
    inputSchema: {}
  }
}

test('real manifest samples export unique stable manifest tools', () => {
  const result = exportManifestTools({ manifests: [aiVideoManifest, newsManifest] })
  const names = result.tools.map((tool) => tool.name)

  assert.deepEqual(result.errors, [])
  assert.ok(names.includes('manifest_ai_video_navigate'))
  assert.ok(names.includes('manifest_news_read_summary_article_list'))
  assert.equal(new Set(names).size, names.length)
  assert.ok(result.tools.every((tool) => tool.source === TOOL_SOURCES.MANIFEST))
})

test('minimal mock manifest maps result element into read summary tool', () => {
  const result = exportManifestTools({ manifests: [createMockManifest()] })
  const summaryTool = result.tools.find((tool) => tool.capabilityId === 'mock-playbook:summary')

  assert.deepEqual(result.errors, [])
  assert.equal(summaryTool.name, 'manifest_mock_playbook_read_summary_summary')
  assert.equal(summaryTool.actionType, TOOL_ACTION_TYPES.READ_SUMMARY)
  assert.equal(summaryTool.permissionLevel, PERMISSION_LEVELS.SAFE)
  assert.equal(summaryTool.inputSchema.properties.teamId.type, 'string')
})

test('same manifest tool exports stable OpenAI Anthropic and MCP schema shapes', () => {
  const { tools } = exportManifestTools({ manifests: [createMockManifest()] })
  const tool = tools.find((item) => item.name === 'manifest_mock_playbook_navigate')
  const openAI = exportOpenAITools([tool])
  const anthropic = exportAnthropicTools([tool])
  const mcp = exportMcpTools([tool])

  assert.deepEqual(openAI.errors, [])
  assert.deepEqual(anthropic.errors, [])
  assert.deepEqual(mcp.errors, [])
  assert.equal(openAI.tools[0].type, 'function')
  assert.equal(openAI.tools[0].function.name, tool.name)
  assert.equal(anthropic.tools[0].name, tool.name)
  assert.equal(mcp.tools[0].name, tool.name)
  assert.equal(mcp.tools[0]._meta['manifest-protocol-bridge/source'], TOOL_SOURCES.MANIFEST)
})

test('protocol exporters isolate invalid tool without blocking valid exports', () => {
  const { tools } = exportManifestTools({ manifests: [createMockManifest()] })
  const validTool = tools[0]
  const exporters = [
    [TOOL_PROTOCOLS.OPENAI_TOOLS, exportOpenAITools],
    [TOOL_PROTOCOLS.ANTHROPIC_TOOLS, exportAnthropicTools],
    [TOOL_PROTOCOLS.MCP, exportMcpTools]
  ]

  for (const [protocol, exporter] of exporters) {
    const result = exporter([validTool, createInvalidTool()])
    assert.equal(result.tools.length, 1)
    assert.equal(result.errors.length, 1)
    assert.equal(result.errors[0].protocol, protocol)
    assert.equal(result.errors[0].reason, 'invalid_name')
  }
})

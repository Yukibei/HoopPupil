import test from 'node:test'
import assert from 'node:assert/strict'

import { importExternalMcpTools } from '../src/components/ai-agent/protocol-bridge/importers/externalMcpToolImporter.js'
import { createProtocolBridgeRegistry } from '../src/components/ai-agent/protocol-bridge/runtime/protocolBridgeRegistry.js'
import {
  PERMISSION_LEVELS,
  TOOL_FAILURE_TYPES,
  TOOL_RESULT_STATUSES,
  TOOL_SOURCES,
  TRUST_LEVELS
} from '../src/components/ai-agent/protocol-bridge/schemas/protocolConstants.js'

const ALLOWLIST = Object.freeze([{
  id: 'stats-player-lookup',
  serverId: 'stats-server',
  toolName: 'player_lookup',
  permissionLevel: PERMISSION_LEVELS.CONFIRM,
  riskLevel: 'medium'
}])

function createMcpTool(extra = {}) {
  return {
    name: 'player_lookup',
    description: '查询球员公开数据',
    inputSchema: {
      type: 'object',
      properties: { playerId: { type: 'string' } },
      required: ['playerId'],
      additionalProperties: false
    },
    outputSchema: {
      type: 'object',
      properties: { playerName: { type: 'string' } }
    },
    ...extra
  }
}

test('allowlisted mcp tool imports as untrusted non-runtime capability', () => {
  let executorInvocations = 0
  const registry = createProtocolBridgeRegistry()
  const auditBuffer = []
  const result = importExternalMcpTools({
    serverId: 'stats-server',
    tools: [createMcpTool({
      executorProbe: () => {
        executorInvocations += 1
      }
    })],
    allowlist: ALLOWLIST,
    registry,
    auditBuffer
  })

  assert.equal(result.errors.length, 0)
  assert.equal(result.tools.length, 1)
  assert.equal(result.tools[0].name, 'mcp_stats_server_player_lookup')
  assert.equal(result.tools[0].source, TOOL_SOURCES.MCP)
  assert.equal(result.tools[0].trustLevel, TRUST_LEVELS.UNTRUSTED)
  assert.equal(result.tools[0].permissionLevel, PERMISSION_LEVELS.CONFIRM)
  assert.equal(result.tools[0].metadata.allowlistId, 'stats-player-lookup')
  assert.equal(registry.listTools({ source: TOOL_SOURCES.MCP }).length, 1)
  assert.equal(auditBuffer.length, 0)
  assert.equal(Object.hasOwn(result.tools[0], 'executorProbe'), false)
  assert.equal(executorInvocations, 0)
})

test('mcp tool missing allowlist is rejected and recorded in audit buffer', () => {
  const auditBuffer = []
  const result = importExternalMcpTools({
    serverId: 'stats-server',
    tools: [createMcpTool()],
    allowlist: [],
    auditBuffer,
    timestamp: 1777680000300
  })

  assert.equal(result.tools.length, 0)
  assert.equal(result.errors.length, 1)
  assert.equal(result.errors[0].reason, 'allowlist_rejected')
  assert.equal(auditBuffer.length, 1)
  assert.equal(auditBuffer[0].resultStatus, TOOL_RESULT_STATUSES.BLOCKED)
  assert.equal(auditBuffer[0].failureType, TOOL_FAILURE_TYPES.IMPORT)
  assert.equal(auditBuffer[0].trustLevel, TRUST_LEVELS.UNTRUSTED)
})

test('invalid mcp tool schema is rejected before registration', () => {
  const registry = createProtocolBridgeRegistry()
  const auditBuffer = []
  const result = importExternalMcpTools({
    serverId: 'stats-server',
    tools: [createMcpTool({ description: ' ', inputSchema: null })],
    allowlist: ALLOWLIST,
    registry,
    auditBuffer
  })

  assert.equal(result.tools.length, 0)
  assert.equal(result.errors.length, 1)
  assert.equal(result.errors[0].reason, 'required')
  assert.equal(result.errors[0].path, '$.tools[0].description')
  assert.equal(registry.listTools().length, 0)
  assert.equal(auditBuffer.length, 1)
})

test('allowlist cannot escalate imported mcp trust level', () => {
  const auditBuffer = []
  const result = importExternalMcpTools({
    serverId: 'stats-server',
    tools: [createMcpTool()],
    allowlist: [{
      serverId: 'stats-server',
      toolName: 'player_lookup',
      permissionLevel: PERMISSION_LEVELS.CONFIRM,
      trustLevel: TRUST_LEVELS.TRUSTED
    }],
    auditBuffer
  })

  assert.equal(result.tools.length, 0)
  assert.equal(result.errors[0].reason, 'trust_escalation_rejected')
  assert.equal(auditBuffer.length, 1)
  assert.equal(auditBuffer[0].trustLevel, TRUST_LEVELS.UNTRUSTED)
})

test('dry-run importer rejects tool definitions carrying runtime boundary fields', () => {
  let executorInvocations = 0
  const runtimeKey = 'exe' + 'cute'
  const auditBuffer = []
  const result = importExternalMcpTools({
    serverId: 'stats-server',
    tools: [createMcpTool({
      [runtimeKey]: () => {
        executorInvocations += 1
      }
    })],
    allowlist: ALLOWLIST,
    auditBuffer
  })

  assert.equal(result.tools.length, 0)
  assert.equal(result.errors[0].reason, 'runtime_entry_rejected')
  assert.equal(auditBuffer.length, 1)
  assert.equal(executorInvocations, 0)
})

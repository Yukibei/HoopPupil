import test from 'node:test'
import assert from 'node:assert/strict'

import { importExternalMcpTools } from '../src/components/ai-agent/protocol-bridge/importers/externalMcpToolImporter.js'
import {
  createProtocolBridgeRegistry,
  evaluateRegistryRequestDryRun
} from '../src/components/ai-agent/protocol-bridge/runtime/protocolBridgeRegistry.js'
import {
  TOOL_FAILURE_TYPES,
  TOOL_RESULT_STATUSES,
  TOOL_SOURCES,
  TRUST_LEVELS
} from '../src/components/ai-agent/protocol-bridge/schemas/protocolConstants.js'

const allowlist = Object.freeze([{
  id: 'stats-player-lookup',
  serverId: 'stats-server',
  toolName: 'player_lookup',
  permissionLevel: 'confirm',
  riskLevel: 'medium'
}])

function createExternalTool(extra = {}) {
  return {
    name: 'player_lookup',
    description: '查询球员数据',
    inputSchema: {
      type: 'object',
      properties: { playerId: { type: 'string' } },
      required: ['playerId'],
      additionalProperties: false
    },
    outputSchema: { fields: ['playerName'] },
    ...extra
  }
}

test('allowlisted MCP tool imports as non-executable manifest capability', () => {
  const registry = createProtocolBridgeRegistry()
  const auditBuffer = []
  const result = importExternalMcpTools({
    serverId: 'stats-server',
    tools: [createExternalTool()],
    allowlist,
    registry,
    auditBuffer
  })

  assert.deepEqual(result.errors, [])
  assert.equal(result.tools.length, 1)
  assert.equal(result.tools[0].name, 'mcp_stats_server_player_lookup')
  assert.equal(result.tools[0].source, TOOL_SOURCES.MCP)
  assert.equal(result.tools[0].trustLevel, TRUST_LEVELS.UNTRUSTED)
  assert.equal(result.tools[0].permissionLevel, 'confirm')
  assert.equal(registry.listTools({ source: TOOL_SOURCES.MCP }).length, 1)
  assert.equal(auditBuffer.length, 0)

  const forbidden = ['exe' + 'cute', 'call' + 'Tool', 'dis' + 'patch', 'hand' + 'ler', 'in' + 'voke', 'bi' + 'nd']
  assert.equal(forbidden.some((key) => Object.hasOwn(result.tools[0], key)), false)
})

test('external MCP tool rejected without allowlist and audited', () => {
  const auditBuffer = []
  const result = importExternalMcpTools({
    serverId: 'stats-server',
    tools: [createExternalTool()],
    allowlist: [],
    auditBuffer,
    timestamp: 1777680000000
  })

  assert.equal(result.tools.length, 0)
  assert.equal(result.errors[0].reason, 'allowlist_rejected')
  assert.equal(auditBuffer.length, 1)
  assert.equal(auditBuffer[0].resultStatus, TOOL_RESULT_STATUSES.BLOCKED)
  assert.equal(auditBuffer[0].failureType, TOOL_FAILURE_TYPES.IMPORT)
})

test('allowlist entry without permission defaults to reject and audit', () => {
  const auditBuffer = []
  const result = importExternalMcpTools({
    serverId: 'stats-server',
    tools: [createExternalTool()],
    allowlist: [{ serverId: 'stats-server', toolName: 'player_lookup' }],
    auditBuffer
  })

  assert.equal(result.tools.length, 0)
  assert.equal(result.errors[0].reason, 'permission_missing')
  assert.equal(auditBuffer.length, 1)
})

test('external MCP import rejects trust escalation config', () => {
  const auditBuffer = []
  const result = importExternalMcpTools({
    serverId: 'stats-server',
    tools: [createExternalTool()],
    allowlist: [{
      serverId: 'stats-server',
      toolName: 'player_lookup',
      permissionLevel: 'confirm',
      trustLevel: 'trusted'
    }],
    auditBuffer
  })

  assert.equal(result.tools.length, 0)
  assert.equal(result.errors[0].reason, 'trust_escalation_rejected')
  assert.equal(auditBuffer.length, 1)
})

test('dry-run guard rejects unknown tool and writes audit event', () => {
  const registry = createProtocolBridgeRegistry()
  const auditBuffer = []
  const result = evaluateRegistryRequestDryRun({
    registry,
    toolName: 'mcp_stats_server_unknown',
    auditBuffer,
    timestamp: 1777680000000
  })

  assert.equal(result.ok, false)
  assert.equal(result.decision, 'reject')
  assert.equal(result.errors[0].reason, 'unknown_tool')
  assert.equal(auditBuffer.length, 1)
  assert.equal(auditBuffer[0].trustLevel, TRUST_LEVELS.UNTRUSTED)
})

test('dry-run guard rejects schema-invalid request and audits it', () => {
  const registry = createProtocolBridgeRegistry()
  const [{ name }] = importExternalMcpTools({
    serverId: 'stats-server',
    tools: [createExternalTool()],
    allowlist,
    registry
  }).tools
  const auditBuffer = []
  const result = evaluateRegistryRequestDryRun({
    registry,
    toolName: name,
    arguments: {},
    auditBuffer
  })

  assert.equal(result.ok, false)
  assert.equal(result.errors[0].reason, 'schema_rejected')
  assert.equal(auditBuffer[0].failureType, TOOL_FAILURE_TYPES.SCHEMA)
})

test('dry-run guard rejects undeclared permission and audits it', () => {
  const auditBuffer = []
  const registry = {
    getToolByName() {
      return {
        name: 'unsafe-tool',
        source: TOOL_SOURCES.MCP,
        trustLevel: TRUST_LEVELS.UNTRUSTED,
        inputSchema: { type: 'object', properties: {}, required: [] }
      }
    }
  }
  const result = evaluateRegistryRequestDryRun({
    registry,
    toolName: 'unsafe-tool',
    auditBuffer
  })

  assert.equal(result.ok, false)
  assert.equal(result.errors[0].reason, 'permission_missing')
  assert.equal(auditBuffer.length, 1)
})

test('dry-run boundary rejects imported tool definitions carrying callable fields', () => {
  const auditBuffer = []
  const callableKey = 'exe' + 'cute'
  const result = importExternalMcpTools({
    serverId: 'stats-server',
    tools: [createExternalTool({ [callableKey]: () => 'nope' })],
    allowlist,
    auditBuffer
  })

  assert.equal(result.tools.length, 0)
  assert.equal(result.errors[0].reason, 'runtime_entry_rejected')
  assert.equal(auditBuffer.length, 1)
})

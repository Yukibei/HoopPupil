import test from 'node:test'
import assert from 'node:assert/strict'

import {
  createMemoryAuditSink,
  createProtocolBridgeRegistry,
  createToolCallRouterDryRun,
  evaluateToolBridgeRequestDryRun
} from '../src/components/ai-agent/protocol-bridge/index.js'
import {
  PERMISSION_LEVELS,
  TOOL_ACTION_TYPES,
  TOOL_FAILURE_TYPES,
  TOOL_PROTOCOLS,
  TOOL_RESULT_STATUSES,
  TOOL_SOURCES,
  TRUST_LEVELS
} from '../src/components/ai-agent/protocol-bridge/schemas/protocolConstants.js'

function createManifestTool(extra = {}) {
  return {
    name: 'manifest_news_read_summary',
    description: '读取新闻摘要',
    pageId: 'news',
    pageKey: 'news',
    capabilityId: 'news:summary',
    actionType: TOOL_ACTION_TYPES.READ_SUMMARY,
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string' } },
      required: ['query']
    },
    permissionLevel: PERMISSION_LEVELS.SAFE,
    riskLevel: 'low',
    source: TOOL_SOURCES.MANIFEST,
    trustLevel: TRUST_LEVELS.TRUSTED,
    ...extra
  }
}

function createMcpTool(extra = {}) {
  return {
    name: 'mcp_stats_server_player_lookup',
    description: '外部球员数据查询',
    pageId: 'external-mcp:stats-server',
    pageKey: 'external-mcp:stats-server',
    capabilityId: 'stats-server:player_lookup',
    actionType: TOOL_ACTION_TYPES.EXTERNAL_MCP,
    inputSchema: {
      type: 'object',
      properties: { playerId: { type: 'string' } },
      required: ['playerId']
    },
    permissionLevel: PERMISSION_LEVELS.CONFIRM,
    riskLevel: 'medium',
    source: TOOL_SOURCES.MCP,
    trustLevel: TRUST_LEVELS.UNTRUSTED,
    ...extra
  }
}

test('manifest source dry-run returns ok result and audit without side effects', () => {
  let executorInvocations = 0
  const registry = createProtocolBridgeRegistry([createManifestTool()])
  const auditSink = createMemoryAuditSink()
  const result = evaluateToolBridgeRequestDryRun({
    registry,
    auditSink,
    protocol: TOOL_PROTOCOLS.OPENAI_TOOLS,
    request: {
      name: 'manifest_news_read_summary',
      arguments: {
        query: '球员状态',
        executorProbe: () => {
          executorInvocations += 1
        }
      }
    },
    timestamp: 1777680000100
  })

  assert.equal(result.ok, true)
  assert.equal(result.status, TOOL_RESULT_STATUSES.OK)
  assert.equal(result.decision, 'allow_dry_run')
  assert.equal(result.result.data.dryRun, true)
  assert.equal(result.result.data.source, TOOL_SOURCES.MANIFEST)
  assert.equal(auditSink.list().length, 1)
  assert.equal(auditSink.list()[0].resultStatus, TOOL_RESULT_STATUSES.OK)
  assert.equal(auditSink.list()[0].parameterSnapshot.executorProbe, '[UNSUPPORTED]')
  assert.equal(executorInvocations, 0)
})

test('unknown tool is rejected before permission evaluation and audited', () => {
  let executorInvocations = 0
  const auditSink = createMemoryAuditSink()
  const auditBuffer = []
  const result = evaluateToolBridgeRequestDryRun({
    registry: createProtocolBridgeRegistry(),
    auditSink,
    auditBuffer,
    request: {
      name: 'mcp_stats_server_missing',
      arguments: {
        playerId: 'p-404',
        executorProbe: () => {
          executorInvocations += 1
        }
      }
    },
    timestamp: 1777680000200
  })

  assert.equal(result.ok, false)
  assert.equal(result.status, TOOL_RESULT_STATUSES.BLOCKED)
  assert.equal(result.errors[0].reason, 'unknown_tool')
  assert.equal(result.auditEvent.failureType, TOOL_FAILURE_TYPES.PERMISSION)
  assert.equal(auditBuffer.length, 1)
  assert.equal(auditBuffer[0].reason, 'unknown_tool')
  assert.equal(auditSink.list().length, 1)
  assert.equal(executorInvocations, 0)
})

test('schema failure returns structured failed result and audit entries', () => {
  let executorInvocations = 0
  const registry = createProtocolBridgeRegistry([createManifestTool()])
  const auditSink = createMemoryAuditSink()
  const auditBuffer = []
  const result = createToolCallRouterDryRun({ registry, auditSink, auditBuffer }).evaluate({
    name: 'manifest_news_read_summary',
    arguments: {
      executorProbe: () => {
        executorInvocations += 1
      }
    }
  })

  assert.equal(result.ok, false)
  assert.equal(result.status, TOOL_RESULT_STATUSES.FAILED)
  assert.equal(result.errors[0].reason, 'schema_rejected')
  assert.equal(result.result.errorCode, TOOL_FAILURE_TYPES.SCHEMA)
  assert.equal(result.auditEvent.failureType, TOOL_FAILURE_TYPES.SCHEMA)
  assert.equal(auditBuffer.length, 1)
  assert.equal(auditSink.list()[0].resultStatus, TOOL_RESULT_STATUSES.FAILED)
  assert.equal(executorInvocations, 0)
})

test('mcp source dry-run is blocked without confirmation and never crosses boundary', () => {
  let executorInvocations = 0
  const registry = createProtocolBridgeRegistry([createMcpTool()])
  const auditSink = createMemoryAuditSink()
  const result = createToolCallRouterDryRun({ registry, auditSink }).evaluate({
    name: 'mcp_stats_server_player_lookup',
    arguments: {
      playerId: 'p-7',
      executorProbe: () => {
        executorInvocations += 1
      }
    }
  })

  assert.equal(result.ok, false)
  assert.equal(result.status, TOOL_RESULT_STATUSES.BLOCKED)
  assert.equal(result.errors[0].reason, 'confirmation_required')
  assert.equal(result.confirmationContext.targetPage, 'external-mcp:stats-server')
  assert.equal(result.auditEvent.source, TOOL_SOURCES.MCP)
  assert.equal(result.auditEvent.trustLevel, TRUST_LEVELS.UNTRUSTED)
  assert.equal(auditSink.list()[0].resultStatus, TOOL_RESULT_STATUSES.BLOCKED)
  assert.equal(executorInvocations, 0)
})

test('confirmed mcp source still returns dry-run ok result only', () => {
  let executorInvocations = 0
  const registry = createProtocolBridgeRegistry([createMcpTool()])
  const auditSink = createMemoryAuditSink()
  const result = createToolCallRouterDryRun({ registry, auditSink }).evaluate(
    {
      name: 'mcp_stats_server_player_lookup',
      arguments: {
        playerId: 'p-8',
        executorProbe: () => {
          executorInvocations += 1
        }
      }
    },
    { confirmation: { confirmed: true } }
  )

  assert.equal(result.ok, true)
  assert.equal(result.status, TOOL_RESULT_STATUSES.OK)
  assert.equal(result.result.data.dryRun, true)
  assert.equal(result.result.data.source, TOOL_SOURCES.MCP)
  assert.equal(result.auditEvent.trustLevel, TRUST_LEVELS.UNTRUSTED)
  assert.equal(auditSink.list()[0].resultStatus, TOOL_RESULT_STATUSES.OK)
  assert.equal(executorInvocations, 0)
})

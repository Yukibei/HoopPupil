import test from 'node:test'
import assert from 'node:assert/strict'

import {
  createMemoryAuditSink,
  createSessionStorageAuditSink,
  createAuditSinkChain,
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

function createTool(extra = {}) {
  return {
    name: 'manifest_news_read_summary',
    description: '读取新闻摘要',
    pageId: 'news',
    pageKey: 'news',
    capabilityId: 'news:summary',
    actionType: TOOL_ACTION_TYPES.READ_SUMMARY,
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        token: { type: 'string' },
        authorization: { type: 'string' }
      },
      required: ['query'],
      additionalProperties: false
    },
    permissionLevel: PERMISSION_LEVELS.SAFE,
    riskLevel: 'low',
    source: TOOL_SOURCES.MANIFEST,
    trustLevel: TRUST_LEVELS.TRUSTED,
    ...extra
  }
}

test('dry only request evaluates schema permission and audit without executor use', () => {
  let executorInvocations = 0
  const registry = createProtocolBridgeRegistry([createTool()])
  const auditSink = createMemoryAuditSink()
  const result = evaluateToolBridgeRequestDryRun({
    registry,
    auditSink,
    protocol: TOOL_PROTOCOLS.OPENAI_TOOLS,
    request: {
      function: {
        name: 'manifest_news_read_summary',
        arguments: JSON.stringify({
          query: '球员状态',
          token: 'secret',
          executor: () => {
            executorInvocations += 1
          }
        })
      }
    },
    timestamp: 1777680000020,
    startedAt: 1777680000000
  })

  assert.equal(result.ok, true)
  assert.equal(result.decision, 'allow_dry_run')
  assert.equal(result.result.data.dryRun, true)
  assert.equal(auditSink.list().length, 1)
  assert.equal(auditSink.list()[0].parameterSnapshot.token, '[REDACTED]')
  assert.equal(executorInvocations, 0)
})

test('schema rejected request returns structured failure and audit event', () => {
  let executorInvocations = 0
  const registry = createProtocolBridgeRegistry([createTool()])
  const auditSink = createMemoryAuditSink()
  const auditBuffer = []
  const result = evaluateToolBridgeRequestDryRun({
    registry,
    auditSink,
    auditBuffer,
    request: {
      name: 'manifest_news_read_summary',
      arguments: { unexpected: 'x' },
      executor: () => {
        executorInvocations += 1
      }
    }
  })

  assert.equal(result.ok, false)
  assert.equal(result.errors[0].reason, 'schema_rejected')
  assert.equal(result.result.status, TOOL_RESULT_STATUSES.FAILED)
  assert.equal(result.auditEvent.failureType, TOOL_FAILURE_TYPES.SCHEMA)
  assert.equal(auditBuffer.length, 1)
  assert.equal(auditSink.list().length, 1)
  assert.equal(executorInvocations, 0)
})

test('unconfirmed dangerous request is blocked before integration boundary', () => {
  let executorInvocations = 0
  const registry = createProtocolBridgeRegistry([
    createTool({
      name: 'manifest_post_publish',
      description: 'publish post',
      actionType: TOOL_ACTION_TYPES.TRIGGER,
      permissionLevel: PERMISSION_LEVELS.DANGEROUS,
      riskLevel: 'high'
    })
  ])
  const auditSink = createMemoryAuditSink()
  const result = createToolCallRouterDryRun({ registry, auditSink }).evaluate({
    name: 'manifest_post_publish',
    arguments: { query: 'publish' }
  })

  assert.equal(result.ok, false)
  assert.equal(result.status, TOOL_RESULT_STATUSES.BLOCKED)
  assert.equal(result.errors[0].reason, 'confirmation_required')
  assert.equal(result.confirmationContext.toolName, 'manifest_post_publish')
  assert.equal(auditSink.list()[0].resultStatus, TOOL_RESULT_STATUSES.BLOCKED)
  assert.equal(executorInvocations, 0)
})

test('invalid JSON arguments fail with structured error and audit event', () => {
  const registry = createProtocolBridgeRegistry([createTool()])
  const auditSink = createMemoryAuditSink()
  const result = evaluateToolBridgeRequestDryRun({
    registry,
    auditSink,
    request: {
      function: {
        name: 'manifest_news_read_summary',
        arguments: '{'
      }
    }
  })

  assert.equal(result.ok, false)
  assert.equal(result.errors[0].reason, 'invalid_json')
  assert.equal(result.result.status, TOOL_RESULT_STATUSES.FAILED)
  assert.equal(auditSink.list()[0].failureType, TOOL_FAILURE_TYPES.SCHEMA)
})

test('audit chain persists to memory before optional session mirror', () => {
  const memorySink = createMemoryAuditSink()
  const sessionSink = createSessionStorageAuditSink({ sessionId: 'task-8-router-test', maxEntries: 5 })
  sessionSink.clear()
  const chain = createAuditSinkChain({ primarySink: memorySink, secondarySink: sessionSink })
  const registry = createProtocolBridgeRegistry([createTool()])
  const result = evaluateToolBridgeRequestDryRun({
    registry,
    auditSink: chain,
    request: {
      name: 'manifest_news_read_summary',
      arguments: { query: '审计镜像', authorization: 'Bearer hidden' }
    }
  })

  assert.equal(result.ok, true)
  assert.equal(memorySink.list().length, 1)
  assert.equal(sessionSink.list().length, 1)
  assert.equal(sessionSink.list()[0].parameterSnapshot.authorization, '[REDACTED]')
  assert.equal(result.result.auditWarning, undefined)
  sessionSink.clear()
})

test('secondary audit sink failure is warning only after memory persists', () => {
  const memorySink = createMemoryAuditSink()
  const chain = createAuditSinkChain({
    primarySink: memorySink,
    secondarySink: {
      write() {
        throw new Error('session denied')
      }
    }
  })
  const registry = createProtocolBridgeRegistry([createTool()])
  const result = evaluateToolBridgeRequestDryRun({
    registry,
    auditSink: chain,
    request: {
      name: 'manifest_news_read_summary',
      arguments: { query: '保留内存主审计' }
    }
  })

  assert.equal(result.ok, true)
  assert.equal(memorySink.list().length, 1)
  assert.equal(result.result.auditWarning.reason, 'audit_secondary_sink_failed')
})

import test from 'node:test'
import assert from 'node:assert/strict'

import {
  createMemoryAuditSink,
  createSessionStorageAuditSink,
  recordToolAuditEvent
} from '../src/components/ai-agent/protocol-bridge/runtime/toolAuditLogger.js'
import {
  PERMISSION_LEVELS,
  TOOL_FAILURE_TYPES,
  TOOL_PROTOCOLS,
  TOOL_RESULT_STATUSES,
  TOOL_SOURCES,
  TRUST_LEVELS
} from '../src/components/ai-agent/protocol-bridge/schemas/protocolConstants.js'

function createTool(extra = {}) {
  return {
    name: 'manifest_news_read_summary',
    source: TOOL_SOURCES.MANIFEST,
    trustLevel: TRUST_LEVELS.TRUSTED,
    permissionLevel: PERMISSION_LEVELS.SAFE,
    riskLevel: 'low',
    ...extra
  }
}

test('memory audit sink records ok failed and blocked events', () => {
  const sink = createMemoryAuditSink()
  const ok = recordToolAuditEvent({
    sink,
    tool: createTool(),
    protocol: TOOL_PROTOCOLS.OPENAI_TOOLS,
    arguments: { query: 'player stats', password: 'secret-value' },
    result: { status: TOOL_RESULT_STATUSES.OK, message: 'done', data: { count: 1 } },
    startedAt: 1777680000000,
    timestamp: 1777680000017
  })
  const failed = recordToolAuditEvent({
    sink,
    tool: createTool(),
    result: { status: TOOL_RESULT_STATUSES.FAILED, errorCode: TOOL_FAILURE_TYPES.SCHEMA },
    failureType: TOOL_FAILURE_TYPES.SCHEMA
  })
  const blocked = recordToolAuditEvent({
    sink,
    tool: createTool({ permissionLevel: PERMISSION_LEVELS.DANGEROUS, riskLevel: 'high' }),
    result: { status: TOOL_RESULT_STATUSES.BLOCKED, errorCode: TOOL_FAILURE_TYPES.PERMISSION }
  })

  assert.equal(ok.warning, null)
  assert.equal(failed.event.failureCategory, TOOL_FAILURE_TYPES.SCHEMA)
  assert.equal(blocked.event.resultStatus, TOOL_RESULT_STATUSES.BLOCKED)
  assert.equal(sink.list().length, 3)
  assert.equal(sink.list()[0].durationMs, 17)
  assert.equal(sink.list()[0].parameterSnapshot.password, '[REDACTED]')
})

test('audit parameter snapshot redacts sensitive fields without executor use', () => {
  let executorInvocations = 0
  const sink = createMemoryAuditSink()
  const result = recordToolAuditEvent({
    sink,
    tool: createTool(),
    arguments: {
      prompt: 'do not keep prompt text',
      authorization: 'Bearer token',
      fileName: 'upload.mp4',
      nested: { token: 'abc', visible: 'kept' },
      executor: () => {
        executorInvocations += 1
      }
    },
    result: { status: TOOL_RESULT_STATUSES.OK }
  })

  assert.equal(executorInvocations, 0)
  assert.equal(result.event.parameterSnapshot.prompt, '[REDACTED]')
  assert.equal(result.event.parameterSnapshot.authorization, '[REDACTED]')
  assert.equal(result.event.parameterSnapshot.fileName, '[REDACTED]')
  assert.equal(result.event.parameterSnapshot.nested.token, '[REDACTED]')
  assert.equal(result.event.parameterSnapshot.nested.visible, 'kept')
  assert.equal(result.event.parameterSnapshot.executor, '[UNSUPPORTED]')
})

test('external source audit remains untrusted even if input claims trusted', () => {
  const sink = createMemoryAuditSink()
  const result = recordToolAuditEvent({
    sink,
    tool: createTool({
      name: 'mcp_stats_server_player_lookup',
      source: TOOL_SOURCES.MCP,
      trustLevel: TRUST_LEVELS.TRUSTED,
      permissionLevel: PERMISSION_LEVELS.CONFIRM,
      riskLevel: 'medium'
    }),
    result: { status: TOOL_RESULT_STATUSES.BLOCKED, errorCode: TOOL_FAILURE_TYPES.PERMISSION }
  })

  assert.equal(result.event.source, TOOL_SOURCES.MCP)
  assert.equal(result.event.trustLevel, TRUST_LEVELS.UNTRUSTED)
  assert.equal(sink.list()[0].trustLevel, TRUST_LEVELS.UNTRUSTED)
})

test('session storage sink falls back to local memory store', () => {
  const sink = createSessionStorageAuditSink({ sessionId: 'task-7-audit-test', maxEntries: 2 })
  sink.clear()

  recordToolAuditEvent({ sink, tool: createTool({ name: 'tool_one' }), result: { status: TOOL_RESULT_STATUSES.OK } })
  recordToolAuditEvent({ sink, tool: createTool({ name: 'tool_two' }), result: { status: TOOL_RESULT_STATUSES.OK } })
  recordToolAuditEvent({ sink, tool: createTool({ name: 'tool_three' }), result: { status: TOOL_RESULT_STATUSES.OK } })

  assert.deepEqual(sink.list().map((entry) => entry.toolName), ['tool_two', 'tool_three'])
  sink.clear()
  assert.deepEqual(sink.list(), [])
})

test('audit sink failure returns warning and keeps event shape', () => {
  const result = recordToolAuditEvent({
    sink: {
      write() {
        throw new Error('storage denied')
      }
    },
    tool: createTool(),
    result: { status: TOOL_RESULT_STATUSES.FAILED, errorCode: TOOL_FAILURE_TYPES.UNKNOWN }
  })

  assert.equal(result.ok, true)
  assert.equal(result.warning.reason, 'audit_sink_failed')
  assert.equal(result.event.resultStatus, TOOL_RESULT_STATUSES.FAILED)
  assert.equal(result.event.failureType, TOOL_FAILURE_TYPES.UNKNOWN)
})

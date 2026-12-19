import test from 'node:test'
import assert from 'node:assert/strict'

import {
  createAuditSinkChain,
  createMemoryAuditSink,
  createSessionStorageAuditSink,
  recordToolAuditEvent
} from '../src/components/ai-agent/protocol-bridge/runtime/toolAuditLogger.js'
import {
  AUDIT_EVENT_REQUIRED_FIELDS,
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

test('audit event includes required fields and redacts sensitive payload', () => {
  let executorInvocations = 0
  const sink = createMemoryAuditSink()
  const result = recordToolAuditEvent({
    sink,
    tool: createTool(),
    protocol: TOOL_PROTOCOLS.ANTHROPIC_TOOLS,
    arguments: {
      query: '公开查询',
      token: 'raw-token-value',
      authorization: 'Bearer raw-secret',
      prompt: 'raw prompt text',
      nested: {
        password: 'raw-password',
        visible: 'kept'
      },
      executorProbe: () => {
        executorInvocations += 1
      }
    },
    result: { status: TOOL_RESULT_STATUSES.OK, message: 'dry only' },
    startedAt: 1777680000400,
    timestamp: 1777680000421
  })

  for (const field of AUDIT_EVENT_REQUIRED_FIELDS) {
    assert.equal(Object.hasOwn(result.event, field), true)
  }
  assert.equal(result.persisted, true)
  assert.equal(result.event.durationMs, 21)
  assert.equal(result.event.parameterSnapshot.token, '[REDACTED]')
  assert.equal(result.event.parameterSnapshot.authorization, '[REDACTED]')
  assert.equal(result.event.parameterSnapshot.prompt, '[REDACTED]')
  assert.equal(result.event.parameterSnapshot.nested.password, '[REDACTED]')
  assert.equal(result.event.parameterSnapshot.nested.visible, 'kept')
  assert.equal(result.event.parameterSnapshot.executorProbe, '[UNSUPPORTED]')
  assert.equal(JSON.stringify(result.event).includes('raw-secret'), false)
  assert.equal(JSON.stringify(result.event).includes('raw-password'), false)
  assert.equal(executorInvocations, 0)
})

test('external audit source remains untrusted even if input claims trusted', () => {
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
    result: {
      status: TOOL_RESULT_STATUSES.BLOCKED,
      errorCode: TOOL_FAILURE_TYPES.PERMISSION
    }
  })

  assert.equal(result.event.source, TOOL_SOURCES.MCP)
  assert.equal(result.event.trustLevel, TRUST_LEVELS.UNTRUSTED)
  assert.equal(sink.list()[0].trustLevel, TRUST_LEVELS.UNTRUSTED)
})

test('audit chain writes primary memory before optional session mirror', () => {
  const memorySink = createMemoryAuditSink()
  const sessionSink = createSessionStorageAuditSink({
    sessionId: 'task-11-audit-isolation',
    maxEntries: 3
  })
  sessionSink.clear()

  const chain = createAuditSinkChain({ primarySink: memorySink, secondarySink: sessionSink })
  const result = recordToolAuditEvent({
    sink: chain,
    tool: createTool(),
    arguments: { query: '镜像审计', token: 'mirror-token' },
    result: { status: TOOL_RESULT_STATUSES.OK }
  })

  assert.equal(result.warning, null)
  assert.equal(memorySink.list().length, 1)
  assert.equal(sessionSink.list().length, 1)
  assert.equal(sessionSink.list()[0].parameterSnapshot.token, '[REDACTED]')
  sessionSink.clear()
})

test('secondary sink failure is warning only after primary memory persisted', () => {
  const memorySink = createMemoryAuditSink()
  const chain = createAuditSinkChain({
    primarySink: memorySink,
    secondarySink: {
      write() {
        throw new Error('session denied')
      }
    }
  })
  const result = recordToolAuditEvent({
    sink: chain,
    tool: createTool(),
    result: { status: TOOL_RESULT_STATUSES.OK }
  })

  assert.equal(result.persisted, true)
  assert.equal(result.warning.reason, 'audit_secondary_sink_failed')
  assert.equal(memorySink.list().length, 1)
})

test('primary sink failure returns structured warning without hiding event shape', () => {
  const result = recordToolAuditEvent({
    sink: {
      write() {
        throw new Error('memory denied')
      }
    },
    tool: createTool(),
    result: {
      status: TOOL_RESULT_STATUSES.FAILED,
      errorCode: TOOL_FAILURE_TYPES.UNKNOWN
    },
    failureType: TOOL_FAILURE_TYPES.UNKNOWN
  })

  assert.equal(result.ok, true)
  assert.equal(result.persisted, false)
  assert.equal(result.warning.reason, 'audit_sink_failed')
  assert.equal(result.event.resultStatus, TOOL_RESULT_STATUSES.FAILED)
  assert.equal(result.event.failureType, TOOL_FAILURE_TYPES.UNKNOWN)
  for (const field of AUDIT_EVENT_REQUIRED_FIELDS) {
    assert.equal(Object.hasOwn(result.event, field), true)
  }
})

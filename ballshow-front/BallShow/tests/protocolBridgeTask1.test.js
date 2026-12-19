import test from 'node:test'
import assert from 'node:assert/strict'

import {
  AUDIT_EVENT_REQUIRED_FIELDS,
  MINIMAL_MANIFEST_TOOL_FIELD_MAP,
  PERMISSION_LEVELS,
  RISK_LEVELS,
  TOOL_PROTOCOLS,
  TOOL_RESULT_STATUSES,
  TOOL_SOURCES,
  TRUST_LEVELS,
  assertKnownTrustLevel,
  buildAuditEventSkeleton,
  normalizeTrustLevel,
  resolveToolTrustLevel
} from '../src/components/ai-agent/protocol-bridge/schemas/protocolConstants.js'

test('external tool sources default to untrusted', () => {
  assert.equal(
    resolveToolTrustLevel({ source: TOOL_SOURCES.MCP }),
    TRUST_LEVELS.UNTRUSTED
  )
  assert.equal(
    resolveToolTrustLevel({ source: TOOL_SOURCES.OPENAI_TOOLS }),
    TRUST_LEVELS.UNTRUSTED
  )
  assert.equal(
    resolveToolTrustLevel({ source: TOOL_SOURCES.ANTHROPIC_TOOLS }),
    TRUST_LEVELS.UNTRUSTED
  )
})

test('unknown trust level can be normalized or rejected', () => {
  assert.equal(normalizeTrustLevel('root'), TRUST_LEVELS.UNTRUSTED)
  assert.equal(normalizeTrustLevel('SANDBOXED'), TRUST_LEVELS.SANDBOXED)
  assert.throws(
    () => assertKnownTrustLevel('root'),
    /未知 trust level/
  )
})

test('audit event skeleton contains required base fields', () => {
  const event = buildAuditEventSkeleton({
    auditId: 'audit-1',
    toolName: 'manifest_highlight_demo',
    protocol: TOOL_PROTOCOLS.INTERNAL,
    source: TOOL_SOURCES.MANIFEST,
    permissionLevel: PERMISSION_LEVELS.SAFE,
    resultStatus: TOOL_RESULT_STATUSES.OK,
    riskLevel: RISK_LEVELS.LOW,
    timestamp: 1777680000000,
    durationMs: 12
  })

  for (const field of AUDIT_EVENT_REQUIRED_FIELDS) {
    assert.ok(Object.hasOwn(event, field), `missing audit field: ${field}`)
  }
  assert.equal(event.trustLevel, TRUST_LEVELS.TRUSTED)
})

test('minimal manifest to tool field map covers required identity fields', () => {
  const requiredMappings = MINIMAL_MANIFEST_TOOL_FIELD_MAP
    .filter((item) => item.required)
    .map((item) => item.toolField)

  assert.deepEqual(requiredMappings, [
    'pageId',
    'pageKey',
    'capabilityId',
    'route',
    'description'
  ])
})

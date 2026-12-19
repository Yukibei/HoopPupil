import test from 'node:test'
import assert from 'node:assert/strict'

import {
  evaluatePermissionDecision,
  resolvePermissionDecision
} from '../src/components/ai-agent/protocol-bridge/runtime/permissionLayer.js'
import {
  makeBlockedBridgeResult,
  makeFailedBridgeResult,
  makeOkBridgeResult
} from '../src/components/ai-agent/protocol-bridge/runtime/toolResultFactory.js'
import {
  PERMISSION_LEVELS,
  TOOL_ACTION_TYPES,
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
    capabilityId: 'news',
    actionType: TOOL_ACTION_TYPES.READ_SUMMARY,
    inputSchema: { type: 'object', properties: {}, required: [] },
    permissionLevel: PERMISSION_LEVELS.SAFE,
    riskLevel: 'low',
    source: TOOL_SOURCES.MANIFEST,
    trustLevel: TRUST_LEVELS.TRUSTED,
    ...extra
  }
}

test('safe manifest tool remains dry-only allowed without audit event', () => {
  let executorInvocations = 0
  const auditBuffer = []
  const result = evaluatePermissionDecision({
    tool: createTool(),
    arguments: {},
    auditBuffer
  })

  assert.equal(result.ok, true)
  assert.equal(result.decision, 'allow_dry_only')
  assert.equal(result.requiredPermission, PERMISSION_LEVELS.SAFE)
  assert.equal(auditBuffer.length, 0)
  assert.equal(executorInvocations, 0)
})

test('dangerous action without confirmation is blocked and audited', () => {
  const auditBuffer = []
  const tool = createTool({
    name: 'manifest_post_publish',
    description: 'publish community post',
    actionType: TOOL_ACTION_TYPES.TRIGGER,
    permissionLevel: PERMISSION_LEVELS.DANGEROUS,
    riskLevel: 'high'
  })
  const result = evaluatePermissionDecision({
    tool,
    arguments: { content: 'hello' },
    auditBuffer,
    timestamp: 1777680000000
  })

  assert.equal(resolvePermissionDecision(tool), PERMISSION_LEVELS.DANGEROUS)
  assert.equal(result.ok, false)
  assert.equal(result.status, TOOL_RESULT_STATUSES.BLOCKED)
  assert.equal(result.errors[0].reason, 'confirmation_required')
  assert.equal(auditBuffer.length, 1)
  assert.equal(auditBuffer[0].resultStatus, TOOL_RESULT_STATUSES.BLOCKED)
})

test('upload confirmation context contains file names and target page', () => {
  const auditBuffer = []
  const tool = createTool({
    name: 'manifest_pose_upload',
    actionType: TOOL_ACTION_TYPES.UPLOAD,
    permissionLevel: PERMISSION_LEVELS.CONFIRM,
    riskLevel: 'medium',
    pageKey: 'pose-analyze',
    capabilityId: 'pose-analyze:upload-panel'
  })
  const result = evaluatePermissionDecision({
    tool,
    arguments: { files: [{ name: 'shot.mp4' }, { name: 'stance.png' }] },
    auditBuffer
  })

  assert.equal(result.ok, false)
  assert.deepEqual(result.confirmationContext.fileNames, ['shot.mp4', 'stance.png'])
  assert.equal(result.confirmationContext.targetPage, 'pose-analyze')
  assert.equal(result.confirmationContext.capabilityId, 'pose-analyze:upload-panel')
})

test('external MCP tool stays untrusted and requires confirmation', () => {
  const auditBuffer = []
  const tool = createTool({
    name: 'mcp_stats_server_player_lookup',
    source: TOOL_SOURCES.MCP,
    trustLevel: TRUST_LEVELS.UNTRUSTED,
    permissionLevel: PERMISSION_LEVELS.CONFIRM,
    riskLevel: 'medium'
  })

  const blocked = evaluatePermissionDecision({ tool, auditBuffer })
  const allowed = evaluatePermissionDecision({
    tool,
    confirmation: { confirmed: true },
    auditBuffer
  })

  assert.equal(blocked.ok, false)
  assert.equal(blocked.errors[0].reason, 'confirmation_required')
  assert.equal(allowed.ok, true)
  assert.equal(allowed.decision, 'allow_dry_only')
})

test('missing permission or trust defaults to reject and audit', () => {
  const auditBuffer = []
  const noPermission = evaluatePermissionDecision({
    tool: createTool({ permissionLevel: undefined }),
    auditBuffer
  })
  const noTrust = evaluatePermissionDecision({
    tool: createTool({ trustLevel: undefined }),
    auditBuffer
  })

  assert.equal(noPermission.ok, false)
  assert.equal(noPermission.errors[0].reason, 'permission_missing')
  assert.equal(noTrust.ok, false)
  assert.equal(noTrust.errors[0].reason, 'trust_missing')
  assert.equal(auditBuffer.length, 2)
})

test('bridge result factory returns stable ok failed blocked shapes', () => {
  const tool = createTool({ riskLevel: 'medium' })
  const ok = makeOkBridgeResult({ tool, message: 'ok', data: { ready: true } })
  const failed = makeFailedBridgeResult({ tool, message: 'bad', errorCode: 'schema' })
  const blocked = makeBlockedBridgeResult({ tool, message: 'blocked', auditId: 'audit-1' })

  assert.equal(ok.status, TOOL_RESULT_STATUSES.OK)
  assert.equal(ok.data.ready, true)
  assert.equal(failed.status, TOOL_RESULT_STATUSES.FAILED)
  assert.equal(failed.errorCode, 'schema')
  assert.equal(blocked.status, TOOL_RESULT_STATUSES.BLOCKED)
  assert.equal(blocked.auditId, 'audit-1')
  assert.equal(blocked.riskLevel, 'medium')
})

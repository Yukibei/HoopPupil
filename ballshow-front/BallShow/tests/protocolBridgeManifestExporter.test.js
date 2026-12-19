import test from 'node:test'
import assert from 'node:assert/strict'

import aiVideoManifest from '../src/components/ai-agent/manifests/aiVideoManifest.js'
import newsManifest from '../src/components/ai-agent/manifests/newsManifest.js'
import {
  exportManifestTools,
  validateExportedManifestToolCall
} from '../src/components/ai-agent/protocol-bridge/exporters/manifestToolExporter.js'
import {
  PERMISSION_LEVELS,
  TOOL_ACTION_TYPES,
  TOOL_FAILURE_TYPES,
  TOOL_RESULT_STATUSES,
  TOOL_SOURCES
} from '../src/components/ai-agent/protocol-bridge/schemas/protocolConstants.js'

test('manifest exporter creates stable tools from manifest elements', () => {
  const result = exportManifestTools({
    manifests: [aiVideoManifest, newsManifest]
  })

  assert.deepEqual(result.errors, [])
  assert.ok(result.tools.length >= 8)

  const pageTool = result.tools.find(
    (tool) => tool.name === 'manifest_ai_video_navigate'
  )
  assert.equal(pageTool.pageKey, 'ai-video')
  assert.equal(pageTool.capabilityId, 'ai-video')
  assert.equal(pageTool.actionType, TOOL_ACTION_TYPES.NAVIGATE)
  assert.equal(pageTool.source, TOOL_SOURCES.MANIFEST)
  assert.equal(pageTool.inputSchema.type, 'object')

  const buttonTool = result.tools.find(
    (tool) => tool.name === 'manifest_ai_video_trigger_generate_btn'
  )
  assert.equal(buttonTool.actionType, TOOL_ACTION_TYPES.TRIGGER)
  assert.equal(buttonTool.targetKey, 'generate-btn')
  assert.equal(buttonTool.elementRole, 'button')
})

test('static capability exports as manifest tool without touching manifest files', () => {
  const result = exportManifestTools({
    capabilities: [{
      capabilityKey: 'community-post-publish',
      pageKey: 'community-post-edit',
      route: '/community/post/edit',
      description: '发布社区帖子',
      inputSchema: { required: ['content'], optional: ['postType'] },
      outputSchema: { fields: ['hasContent'] },
      riskLevel: 'medium',
      requiresConfirm: true
    }]
  })

  assert.equal(result.errors.length, 0)
  assert.equal(result.tools.length, 1)
  assert.equal(result.tools[0].actionType, TOOL_ACTION_TYPES.TRIGGER)
  assert.equal(result.tools[0].permissionLevel, PERMISSION_LEVELS.CONFIRM)
  assert.equal(result.tools[0].capabilityId, 'community-post-publish')
})

test('single broken manifest returns structured error and does not stop export', () => {
  const result = exportManifestTools({
    manifests: [
      { route: '/broken', description: '缺少 pageKey' },
      newsManifest
    ]
  })

  assert.ok(result.tools.some((tool) => tool.pageKey === 'news'))
  assert.equal(result.errors.length, 1)
  assert.equal(result.errors[0].path, '$.pageKey')
  assert.equal(result.errors[0].reason, 'required')
})

test('unauthorized dry-run tool call is blocked and audited to buffer', () => {
  const { tools } = exportManifestTools({ manifests: [newsManifest] })
  const auditBuffer = []
  const result = validateExportedManifestToolCall({
    toolName: 'manifest_news_delete_all',
    tools,
    auditBuffer,
    timestamp: 1777680000000
  })

  assert.equal(result.ok, false)
  assert.equal(result.status, TOOL_RESULT_STATUSES.BLOCKED)
  assert.equal(result.errors[0].path, '$.name')
  assert.equal(result.errors[0].reason, 'unauthorized_tool')
  assert.equal(auditBuffer.length, 1)
  assert.equal(auditBuffer[0].toolName, 'manifest_news_delete_all')
  assert.equal(auditBuffer[0].resultStatus, TOOL_RESULT_STATUSES.BLOCKED)
  assert.equal(auditBuffer[0].failureType, TOOL_FAILURE_TYPES.PERMISSION)
})

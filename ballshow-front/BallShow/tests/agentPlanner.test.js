import test from 'node:test'
import assert from 'node:assert/strict'

import { buildAgentContext } from '../src/components/ai-agent/planner/agentPlanner.js'

function createImageAttachment() {
  return {
    attachmentId: 'player-image-1',
    name: 'player.png',
    kind: 'image',
    mimeType: 'image/png',
    size: 1024
  }
}

test('buildAgentContext should prefer image search when user already attached a player image', () => {
  const context = buildAgentContext('帮我搜索这个球员', {
    attachments: [createImageAttachment()]
  })

  assert.equal(context.suggestedScript?.scriptKey, 'image-search-user')
  assert.deepEqual(context.matchedCapabilities, ['reid-image-search'])
  assert.equal(context.attachmentIntent?.mode, 'image-player-search')
  assert.match(context.attachmentIntent?.guidance || '', /不要要求用户继续上传比赛视频/)
})

test('buildAgentContext should not force image search when the user explicitly asks for video retrieval', () => {
  const context = buildAgentContext('用这张图在比赛视频里找这个球员', {
    attachments: [createImageAttachment()]
  })

  assert.equal(context.attachmentIntent, undefined)
  assert.notEqual(context.suggestedScript?.scriptKey, 'image-search-user')
  assert.notDeepEqual(context.matchedCapabilities, ['reid-image-search'])
})

function getCommunityPostContentStep(context) {
  return context.suggestedScript?.steps.find((step) =>
    step.action === 'set_form_value' && step.payload?.fieldKey === 'content'
  )
}

test('buildAgentContext should strip direct post command prefixes from auto-share content', () => {
  const context = buildAgentContext('帮我发帖今天打球真开心')

  assert.equal(context.suggestedScript?.scriptKey, 'community-publish')
  assert.equal(getCommunityPostContentStep(context)?.payload?.value, '今天打球真开心')
})

test('buildAgentContext should extract post content after share command leaders', () => {
  const context = buildAgentContext('帮我发个帖子说今天打球真开心')

  assert.equal(context.suggestedScript?.scriptKey, 'community-publish')
  assert.equal(getCommunityPostContentStep(context)?.payload?.value, '今天打球真开心')
})

test('buildAgentContext should ignore appended attachment notices in share content', () => {
  const context = buildAgentContext('帮我发帖“今天的新球鞋到了”\n\n我已附上3张图片。')

  assert.equal(context.suggestedScript?.scriptKey, 'community-publish')
  assert.equal(getCommunityPostContentStep(context)?.payload?.value, '今天的新球鞋到了')
})

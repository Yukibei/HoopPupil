import test from 'node:test'
import assert from 'node:assert/strict'

import {
  AI_STARTER_PROMPTS,
  shouldShowStarterPrompts
} from '../src/components/ai-chat/panel/starterPrompts.js'

test('starter prompts should expose ten visible entries and direct demo shortcuts', () => {
  assert.equal(AI_STARTER_PROMPTS.length, 10)
  assert.deepEqual(
    AI_STARTER_PROMPTS.slice(3, 7).map((item) => item.id),
    ['video-search-demo', 'multi-agent-d1-demo', 'pose-match-demo', 'ai-report-demo']
  )
  assert.deepEqual(
    AI_STARTER_PROMPTS.slice(3, 7).map((item) => item.content),
    ['帮我演示视频检索', 'D1 多 Agent Demo：识别这个球员并生成 AI 报告', '帮我演示姿态匹配', '帮我演示球探报告']
  )
})

test('starter prompts should only show for empty ready conversations', () => {
  assert.equal(shouldShowStarterPrompts({ loading: false, errorMessage: '', messages: [] }), true)
  assert.equal(shouldShowStarterPrompts({ loading: true, errorMessage: '', messages: [] }), false)
  assert.equal(shouldShowStarterPrompts({ loading: false, errorMessage: 'boom', messages: [] }), false)
  assert.equal(shouldShowStarterPrompts({ loading: false, errorMessage: '', messages: [{ id: 1 }] }), false)
})

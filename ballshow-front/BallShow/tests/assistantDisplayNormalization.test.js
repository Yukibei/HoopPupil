import test from 'node:test'
import assert from 'node:assert/strict'

import {
  isLegacyProjectIntroPlan,
  normalizeAssistantChatContent,
  normalizeFollowUpPrompts
} from '../src/components/ai-chat/support/assistantDisplayNormalization.js'

test('normalizeAssistantChatContent should upgrade legacy project intro copy', () => {
  const content = 'BallShow 是一个篮球 AI 分析平台，当前可以展示首页导览、个人中心导览，以及视频检索、姿态匹配、AI 球探报告三条核心教学链路。你也可以继续让我直接带你进入任一功能页。'
  const normalized = normalizeAssistantChatContent(content)

  assert.match(normalized, /智瞳篮途现在能演示什么/)
  assert.match(normalized, /虚拟光标/)
  assert.match(normalized, /兜底回放/)
})

test('normalizeFollowUpPrompts should rename and dedupe legacy prompts', () => {
  const prompts = normalizeFollowUpPrompts([
    '试试视频检索演示',
    '试试姿态匹配演示',
    '试试视频检索演示'
  ])

  assert.deepEqual(prompts, ['演示视频检索', '演示姿态匹配'])
})

test('isLegacyProjectIntroPlan should detect old intro summary', () => {
  assert.equal(isLegacyProjectIntroPlan('我会先概括 BallShow 的产品能力和可演示链路。'), true)
  assert.equal(isLegacyProjectIntroPlan('我会先打开首页'), false)
})

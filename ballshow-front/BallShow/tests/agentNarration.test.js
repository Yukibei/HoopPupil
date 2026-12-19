import test from 'node:test'
import assert from 'node:assert/strict'

import { generateActionNarration } from '../src/components/ai-agent/narration/generateActionNarration.js'

test('generateActionNarration should describe known navigate actions with page name', () => {
  const message = generateActionNarration({
    kind: 'navigate',
    payload: { route: '/basketball/ai-report' }
  })

  assert.match(message, /球探报告/)
})

test('generateActionNarration should fallback to raw route for unknown navigate target', () => {
  const message = generateActionNarration({
    kind: 'navigate',
    payload: { route: '/unknown/page' }
  })

  assert.match(message, /\/unknown\/page/)
})

test('generateActionNarration should describe builtin asset loading', () => {
  const message = generateActionNarration({
    kind: 'load_builtin_asset',
    summary: '姿态匹配演示视频'
  })

  assert.match(message, /姿态匹配演示视频/)
})

test('generateActionNarration should describe form value changes', () => {
  const message = generateActionNarration({
    kind: 'set_form_value',
    summary: '抽帧间隔'
  })

  assert.match(message, /抽帧间隔/)
})

test('generateActionNarration should describe trigger button actions', () => {
  const message = generateActionNarration({
    kind: 'trigger_button',
    summary: '开始匹配'
  })

  assert.match(message, /开始匹配/)
})

test('generateActionNarration should return fixed message for scroll action', () => {
  const message = generateActionNarration({
    kind: 'scroll_into_view'
  })

  assert.equal(message, '让我滚动到结果区域。')
})

test('generateActionNarration should describe highlight actions', () => {
  const message = generateActionNarration({
    kind: 'highlight',
    summary: '结果卡片'
  })

  assert.match(message, /结果卡片/)
})

test('generateActionNarration should return empty string for unsupported action kind', () => {
  assert.equal(generateActionNarration({ kind: 'unknown-kind' }), '')
})

test('generateActionNarration should return empty string for empty action', () => {
  assert.equal(generateActionNarration(null), '')
  assert.equal(generateActionNarration(undefined), '')
})

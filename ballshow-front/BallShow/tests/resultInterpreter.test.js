import test from 'node:test'
import assert from 'node:assert/strict'

import { interpretResult } from '../src/components/ai-agent/narration/resultInterpreter.js'

test('interpretResult should summarize reid segments data', () => {
  const message = interpretResult('reid', {
    segments: [
      { timeRange: '00:02-00:05', confidence: 94.2 },
      { timeRange: '00:11-00:14', confidence: 87.6 }
    ]
  })

  assert.match(message, /2 个时间段/)
  assert.match(message, /94\.2/)
})

test('interpretResult should summarize pose result data', () => {
  const message = interpretResult('pose', {
    actionType: '投篮',
    topMatchName: 'Stephen Curry',
    similarity: 92.1
  })

  assert.match(message, /投篮/)
  assert.match(message, /Stephen Curry/)
})

test('interpretResult should summarize report result data', () => {
  const message = interpretResult('report', {
    overallScore: 8.2,
    strengths: '三分能力强'
  })

  assert.match(message, /8\.2/)
})

test('interpretResult should fallback when result data is null', () => {
  assert.equal(interpretResult('reid', null), '操作已完成，但未能读取到页面结果数据。')
})

test('interpretResult should fallback for unknown scene', () => {
  assert.equal(interpretResult('unknown', { value: true }), '演示完成。')
})

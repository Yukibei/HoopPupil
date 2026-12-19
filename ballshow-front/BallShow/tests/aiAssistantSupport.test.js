import test from 'node:test'
import assert from 'node:assert/strict'

import {
  buildAssistantPreview,
  flushAssistantStreamBuffer,
  formatAssistantSessionTime,
  mapAssistantMessage,
  parseAssistantStreamBuffer
} from '../src/api/ai/assistantSupport.js'

test('parseAssistantStreamBuffer should parse complete ndjson lines and keep rest', () => {
  const parsed = parseAssistantStreamBuffer(
    '{"type":"session","sessionId":1}\n{"type":"delta","content":"你好"}\n{"type":"del'
  )

  assert.deepEqual(parsed.events, [
    { type: 'session', sessionId: 1 },
    { type: 'delta', content: '你好' }
  ])
  assert.equal(parsed.rest, '{"type":"del')
})

test('flushAssistantStreamBuffer should parse final complete line', () => {
  assert.deepEqual(flushAssistantStreamBuffer('{"type":"done","messageId":9}'), [
    { type: 'done', messageId: 9 }
  ])
})

test('formatAssistantSessionTime should format today and yesterday correctly', () => {
  const now = new Date('2026-03-26T20:10:00')

  assert.equal(formatAssistantSessionTime('2026-03-26 08:05:00', now), '08:05')
  assert.equal(formatAssistantSessionTime('2026-03-25 18:30:00', now), '昨天 18:30')
})

test('buildAssistantPreview should trim whitespace and clamp length', () => {
  assert.equal(buildAssistantPreview('   BallShow   AI   Assistant   '), 'BallShow AI Assistant')
  assert.equal(buildAssistantPreview('12345678901234567890', 10), '1234567890...')
})

test('mapAssistantMessage should normalize missing fields', () => {
  const mapped = mapAssistantMessage({ messageId: 1, role: 'assistant', content: 'hello' })

  assert.equal(mapped.id, 1)
  assert.equal(mapped.streamStatus, 'done')
  assert.equal(mapped.modelName, '')
})

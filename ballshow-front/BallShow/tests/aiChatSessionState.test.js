import test from 'node:test'
import assert from 'node:assert/strict'

import {
  createLocalAssistantMessage,
  mapAssistantSession
} from '../src/components/ai-chat/support/sessionState.js'

test('createLocalAssistantMessage should create streaming placeholder for assistant', () => {
  const message = createLocalAssistantMessage('assistant')

  assert.equal(message.role, 'assistant')
  assert.equal(message.content, '')
  assert.equal(message.streamStatus, 'streaming')
  assert.equal(message.errorMessage, '')
  assert.match(String(message.id), /^assistant-/)
})

test('createLocalAssistantMessage should create done user message with content', () => {
  const message = createLocalAssistantMessage('user', '你好，小龙虾')

  assert.equal(message.role, 'user')
  assert.equal(message.content, '你好，小龙虾')
  assert.equal(message.streamStatus, 'done')
})

test('mapAssistantSession should return normalized defaults', () => {
  const session = mapAssistantSession({
    sessionId: 12,
    title: '',
    lastMessagePreview: null,
    updateTime: '2026-03-26 10:00:00'
  })

  assert.deepEqual(session, {
    sessionId: 12,
    assistantCode: 'lobster-ai',
    title: '新对话',
    lastMessagePreview: '',
    lastMessageTime: '2026-03-26 10:00:00',
    status: 'active'
  })
})

test('mapAssistantSession should keep null session untouched', () => {
  assert.equal(mapAssistantSession(null), null)
})

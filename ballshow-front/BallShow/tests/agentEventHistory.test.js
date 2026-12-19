import test from 'node:test'
import assert from 'node:assert/strict'

import {
  appendAgentEventMessages,
  clearAgentEventMessages,
  loadAgentEventMessages
} from '../src/components/ai-chat/support/agentEventHistory.js'

function createMemorySessionStorage() {
  const store = new Map()
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null
    },
    setItem(key, value) {
      store.set(key, String(value))
    },
    removeItem(key) {
      store.delete(key)
    }
  }
}

test('agentEventHistory should preserve follow-up prompts for reload', () => {
  globalThis.sessionStorage = createMemorySessionStorage()

  appendAgentEventMessages(91, {
    id: 'follow-up-1',
    role: 'assistant',
    content: '',
    messageType: 'followUp',
    followUpPrompts: ['demo-reid', 'visit-home']
  })

  const messages = loadAgentEventMessages(91)
  assert.equal(messages.length, 1)
  assert.deepEqual(messages[0].followUpPrompts, ['demo-reid', 'visit-home'])

  clearAgentEventMessages(91)
  delete globalThis.sessionStorage
})

test('agentEventHistory should drop malformed follow-up messages without prompts', () => {
  globalThis.sessionStorage = createMemorySessionStorage()
  globalThis.sessionStorage.setItem(
    'ballshow.ai-chat.agent-events:77',
    JSON.stringify([
      {
        id: 'follow-up-broken',
        role: 'assistant',
        content: '',
        messageType: 'followUp'
      }
    ])
  )

  const messages = loadAgentEventMessages(77)
  assert.deepEqual(messages, [])

  clearAgentEventMessages(77)
  delete globalThis.sessionStorage
})

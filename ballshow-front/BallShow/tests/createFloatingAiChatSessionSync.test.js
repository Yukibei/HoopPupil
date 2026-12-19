import test from 'node:test'
import assert from 'node:assert/strict'

import { createFloatingAiChat } from '../src/components/ai-chat/createFloatingAiChat.js'

test('createFloatingAiChat should keep auto-created latest session in history after init', async () => {
  const chat = createFloatingAiChat({
    createAssistantSession: async () => ({ data: null }),
    deleteAssistantSession: async () => {},
    getAssistantHistory: async () => ({ data: [] }),
    getAssistantMessages: async () => ({ data: [] }),
    getLatestAssistantSession: async () => ({
      data: { sessionId: 19, title: '新对话', assistantCode: 'lobster-ai' }
    }),
    mapAssistantMessage: (message) => message,
    createStream: () => ({
      streaming: { value: false },
      startStream: async () => {},
      stopStream: () => {}
    }),
    applyAssistantDoneEvent: (session) => session,
    createLocalAssistantMessage: (role, content = '') => ({
      id: `${role}-1`,
      role,
      content,
      streamStatus: role === 'assistant' ? 'streaming' : 'done',
      errorMessage: '',
      messageType: 'chat'
    }),
    LOBSTER_ASSISTANT_CODE: 'lobster-ai',
    mapAssistantSession: (session) => session
  })

  await chat.openPanel()

  assert.deepEqual(chat.activeSession.value, {
    sessionId: 19,
    title: '新对话',
    assistantCode: 'lobster-ai'
  })
  assert.deepEqual(chat.sessions.value, [
    { sessionId: 19, title: '新对话', assistantCode: 'lobster-ai' }
  ])
})

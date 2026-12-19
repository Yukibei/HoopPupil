import test from 'node:test'
import assert from 'node:assert/strict'

import { createAiStream } from '../src/components/ai-chat/createAiStream.js'
import { createFloatingAiChat } from '../src/components/ai-chat/createFloatingAiChat.js'
import { D1_MULTI_AGENT_DEMO_PROMPT } from '../src/components/ai-agent/multi-agent/demo/d1MultiAgentDemoPlan.js'

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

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
    },
    clear() {
      store.clear()
    }
  }
}

test('createFloatingAiChat should expose init failure as panel error state', async () => {
  const chat = createFloatingAiChat({
    createAssistantSession: async () => ({ data: null }),
    getAssistantHistory: async () => {
      throw new Error('history unavailable')
    },
    getAssistantMessages: async () => ({ data: [] }),
    getLatestAssistantSession: async () => ({ data: null }),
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
      errorMessage: ''
    }),
    LOBSTER_ASSISTANT_CODE: 'lobster-ai',
    mapAssistantSession: (session) => session
  })

  await chat.openPanel()

  assert.equal(chat.open.value, true)
  assert.equal(chat.loading.value, false)
  assert.equal(chat.errorMessage.value, 'history unavailable')
  assert.deepEqual(chat.messages.value, [])
})

test('createFloatingAiChat should append plan and action messages for agent stream', async () => {
  const dispatchedActions = []
  const releasedRuns = []
  const chat = createFloatingAiChat({
    createAssistantSession: async () => ({ data: null }),
    getAssistantHistory: async () => ({ data: [] }),
    getAssistantMessages: async () => ({ data: [] }),
    getLatestAssistantSession: async () => ({
      data: { sessionId: 9, title: '新对话', assistantCode: 'lobster-ai' }
    }),
    mapAssistantMessage: (message) => message,
    createStream: () => ({
      streaming: { value: false },
      async startStream(_payload, handlers) {
        await handlers.onEvent?.({ type: 'plan', summary: '我将打开视频检索页面' })
        await handlers.onEvent?.({
          type: 'action',
          actionId: 'a1',
          kind: 'navigate',
          payload: { route: '/reid/video-search', pageKey: 'reid-video-search' },
          summary: '正在打开视频检索页面'
        })
        await handlers.onEvent?.({ type: 'delta', content: '页面已打开。' })
        await handlers.onEvent?.({
          type: 'done',
          sessionId: 9,
          sessionTitle: '视频检索演示',
          messageId: 22,
          preview: '页面已打开。'
        })
        await handlers.onFinally?.()
      },
      stopStream: () => {}
    }),
    applyAssistantDoneEvent: (session, event, content) => ({
      ...session,
      title: event.sessionTitle,
      lastMessagePreview: content
    }),
    createLocalAssistantMessage: (role, content = '') => ({
      id: `${role}-${Math.random()}`,
      role,
      content,
      streamStatus: role === 'assistant' ? 'streaming' : 'done',
      errorMessage: '',
      messageType: 'chat'
    }),
    createAgentEventMessage: (eventType, content, extra = {}) => ({
      id: `${eventType}-${Math.random()}`,
      role: 'assistant',
      content,
      streamStatus: 'done',
      errorMessage: '',
      messageType: eventType,
      ...extra
    }),
    dispatchAgentAction: async (action, context) => {
      dispatchedActions.push({ action, context })
      return { status: 'ok', message: '动作已执行' }
    },
    finishAgentActionRun(runId) {
      releasedRuns.push(runId)
    },
    LOBSTER_ASSISTANT_CODE: 'lobster-ai',
    mapAssistantSession: (session) => session
  })

  chat.inputText.value = '带我体验视频检索'
  await chat.sendMessage()

  assert.equal(dispatchedActions.length, 1)
  assert.equal(typeof dispatchedActions[0].context?.runId, 'string')
  assert.equal(releasedRuns.length, 1)
  assert.equal(releasedRuns[0], dispatchedActions[0].context.runId)
  assert.equal(chat.messages.value.some((item) => item.messageType === 'plan'), true)
  assert.equal(chat.messages.value.some((item) => item.messageType === 'action'), true)
  assert.equal(chat.messages.value.some((item) => item.messageType === 'action_result'), true)
})

test('createFloatingAiChat should run D1 through multi-agent demo without assistant stream', async () => {
  let streamStartCalls = 0
  const dispatchedActions = []
  const releasedRuns = []
  const sidecarTelemetries = []
  const chat = createFloatingAiChat({
    createAssistantSession: async () => ({ data: null }),
    getAssistantHistory: async () => ({ data: [] }),
    getAssistantMessages: async () => ({ data: [] }),
    getLatestAssistantSession: async () => ({
      data: { sessionId: 29, title: 'D1 demo', assistantCode: 'lobster-ai' }
    }),
    mapAssistantMessage: (message) => message,
    createStream: () => ({
      streaming: { value: false },
      async startStream() {
        streamStartCalls += 1
      },
      stopStream: () => {}
    }),
    applyAssistantDoneEvent: (session) => session,
    createLocalAssistantMessage: (role, content = '', extra = {}) => ({
      id: `${role}-${Math.random()}`,
      role,
      content,
      streamStatus: role === 'assistant' ? 'streaming' : 'done',
      errorMessage: '',
      messageType: 'chat',
      ...extra
    }),
    createAgentEventMessage: (eventType, content, extra = {}) => ({
      id: `${eventType}-${Math.random()}`,
      role: 'assistant',
      content,
      streamStatus: 'done',
      errorMessage: '',
      messageType: eventType,
      ...extra
    }),
    dispatchAgentAction: async (action, context) => {
      dispatchedActions.push({ action, context })
      return { status: 'ok', message: `${action.actionId} ok` }
    },
    recordD1SidecarTelemetry: (telemetry) => {
      sidecarTelemetries.push(telemetry)
    },
    finishAgentActionRun(runId) {
      releasedRuns.push(runId)
    },
    LOBSTER_ASSISTANT_CODE: 'lobster-ai',
    mapAssistantSession: (session) => session
  })

  chat.inputText.value = D1_MULTI_AGENT_DEMO_PROMPT
  await chat.sendMessage()

  assert.equal(streamStartCalls, 0)
  assert.equal(dispatchedActions.length, 9)
  assert.equal(dispatchedActions.every((item) => item.context.multiAgentDemo === 'D1'), true)
  assert.equal(dispatchedActions[0].action.payload.route, '/reid/smart-search')
  assert.equal(dispatchedActions.some((item) => item.action.payload.route === '/basketball/ai-report'), true)
  assert.equal(sidecarTelemetries.length, 1)
  assert.equal(sidecarTelemetries[0].rawEventWrite, 'disabled')
  assert.equal(sidecarTelemetries[0].trialSummary.pilotOrFormal, 'pilot')
  assert.equal(sidecarTelemetries[0].trialSummary.success, true)
  assert.equal(sidecarTelemetries[0].trialSummary.domTrials, 9)
  assert.equal(sidecarTelemetries[0].trialSummary.confirmationRequiredCount, 0)
  assert.equal(JSON.stringify(sidecarTelemetries[0]).includes('reid-demo-image'), false)
  assert.equal(JSON.stringify(sidecarTelemetries[0]).includes('/basketball/ai-report'), false)
  assert.equal(releasedRuns.length, 1)
  assert.equal(chat.messages.value.some((item) => item.messageType === 'plan' && item.content.includes('D1 多 Agent')), true)
  assert.equal(chat.messages.value.some((item) => item.content.includes('D1 多 Agent Demo 已完成')), true)
})

test('createFloatingAiChat should open floating panel after navigation-style agent actions', async () => {
  const chat = createFloatingAiChat({
    createAssistantSession: async () => ({ data: null }),
    getAssistantHistory: async () => ({ data: [] }),
    getAssistantMessages: async () => ({ data: [] }),
    getLatestAssistantSession: async () => ({
      data: { sessionId: 19, title: 'demo', assistantCode: 'lobster-ai' }
    }),
    mapAssistantMessage: (message) => message,
    createStream: () => ({
      streaming: { value: false },
      async startStream(_payload, handlers) {
        await handlers.onEvent?.({
          type: 'action',
          actionId: 'nav-1',
          kind: 'navigate',
          payload: { route: '/reid/video-search', pageKey: 'reid-video-search' },
          summary: 'open target page'
        })
        await handlers.onFinally?.()
      },
      stopStream: () => {}
    }),
    applyAssistantDoneEvent: (session) => session,
    createLocalAssistantMessage: (role, content = '') => ({
      id: `${role}-${Math.random()}`,
      role,
      content,
      streamStatus: role === 'assistant' ? 'streaming' : 'done',
      errorMessage: '',
      messageType: 'chat'
    }),
    createAgentEventMessage: (eventType, content, extra = {}) => ({
      id: `${eventType}-${Math.random()}`,
      role: 'assistant',
      content,
      streamStatus: 'done',
      errorMessage: '',
      messageType: eventType,
      ...extra
    }),
    dispatchAgentAction: async () => ({ status: 'ok', message: 'ok' }),
    LOBSTER_ASSISTANT_CODE: 'lobster-ai',
    mapAssistantSession: (session) => session
  })

  assert.equal(chat.open.value, false)
  chat.inputText.value = '带我演示'
  await chat.sendMessage()

  assert.equal(chat.open.value, true)
})

test('createFloatingAiChat should pass abort signal to agent actions and stop waiting promptly', async () => {
  let observedSignal = null
  const releasedRuns = []
  const chat = createFloatingAiChat({
    createAssistantSession: async () => ({ data: null }),
    getAssistantHistory: async () => ({ data: [] }),
    getAssistantMessages: async () => ({ data: [] }),
    getLatestAssistantSession: async () => ({
      data: { sessionId: 12, title: 'demo', assistantCode: 'lobster-ai' }
    }),
    mapAssistantMessage: (message) => message,
    createStream: () => createAiStream(async (_payload, handlers) => {
      await handlers.onEvent?.({
        type: 'action',
        actionId: 'abort-1',
        kind: 'trigger_button',
        payload: { pageKey: 'reid-video-search', buttonKey: 'submit-button' },
        summary: 'running'
      })
      if (handlers.signal?.aborted) {
        return
      }
    }),
    applyAssistantDoneEvent: (session) => session,
    createLocalAssistantMessage: (role, content = '') => ({
      id: `${role}-${Math.random()}`,
      role,
      content,
      streamStatus: role === 'assistant' ? 'streaming' : 'done',
      errorMessage: '',
      messageType: 'chat'
    }),
    createAgentEventMessage: (eventType, content, extra = {}) => ({
      id: `${eventType}-${Math.random()}`,
      role: 'assistant',
      content,
      streamStatus: 'done',
      errorMessage: '',
      messageType: eventType,
      ...extra
    }),
    dispatchAgentAction: async (_action, context) => {
      observedSignal = context?.signal || null
      return new Promise((resolve) => {
        if (context?.signal?.aborted) {
          resolve({ status: 'failed', message: 'aborted' })
          return
        }
        context?.signal?.addEventListener('abort', () => {
          resolve({ status: 'failed', message: 'aborted' })
        }, { once: true })
      })
    },
    finishAgentActionRun(runId) {
      releasedRuns.push(runId)
    },
    LOBSTER_ASSISTANT_CODE: 'lobster-ai',
    mapAssistantSession: (session) => session
  })

  chat.inputText.value = 'stop demo'
  const sending = chat.sendMessage()
  await wait(10)
  chat.stopGenerating()
  await sending

  assert.equal(observedSignal?.aborted, true)
  assert.equal(releasedRuns.length, 1)
})

test('createFloatingAiChat should not reuse aborted stream signal for agent actions', async () => {
  const abortedController = new AbortController()
  abortedController.abort()
  let observedSignal = null

  const chat = createFloatingAiChat({
    createAssistantSession: async () => ({ data: null }),
    getAssistantHistory: async () => ({ data: [] }),
    getAssistantMessages: async () => ({ data: [] }),
    getLatestAssistantSession: async () => ({
      data: { sessionId: 33, title: 'demo', assistantCode: 'lobster-ai' }
    }),
    mapAssistantMessage: (message) => message,
    createStream: () => ({
      streaming: { value: false },
      signal: { value: abortedController.signal },
      async startStream(_payload, handlers) {
        await handlers.onEvent?.({
          type: 'action',
          actionId: 'action-1',
          kind: 'highlight',
          payload: { pageKey: 'reid-video-search', targetKey: 'upload-dropzone' },
          summary: 'highlight target'
        })
        await handlers.onFinally?.()
      },
      stopStream: () => {}
    }),
    applyAssistantDoneEvent: (session) => session,
    createLocalAssistantMessage: (role, content = '') => ({
      id: `${role}-${Math.random()}`,
      role,
      content,
      streamStatus: role === 'assistant' ? 'streaming' : 'done',
      errorMessage: '',
      messageType: 'chat'
    }),
    createAgentEventMessage: (eventType, content, extra = {}) => ({
      id: `${eventType}-${Math.random()}`,
      role: 'assistant',
      content,
      streamStatus: 'done',
      errorMessage: '',
      messageType: eventType,
      ...extra
    }),
    dispatchAgentAction: async (_action, context) => {
      observedSignal = context?.signal || null
      return { status: 'ok', message: 'ok' }
    },
    LOBSTER_ASSISTANT_CODE: 'lobster-ai',
    mapAssistantSession: (session) => session
  })

  chat.inputText.value = 'run demo'
  await chat.sendMessage()

  assert.equal(observedSignal?.aborted, false)
})

test('createFloatingAiChat should restore local agent events after reload for demo sessions', async () => {
  globalThis.sessionStorage = createMemorySessionStorage()

  const backendMessages = [
    { id: 'user-91', role: 'user', content: '帮我演示视频检索', streamStatus: 'done' },
    { id: 'assistant-91', role: 'assistant', content: '页面已打开。', streamStatus: 'done' }
  ]

  const createChat = () => createFloatingAiChat({
    createAssistantSession: async () => ({ data: null }),
    getAssistantHistory: async () => ({ data: [{ sessionId: 91, title: '视频检索演示', assistantCode: 'lobster-ai' }] }),
    getAssistantMessages: async () => ({ data: backendMessages }),
    getLatestAssistantSession: async () => ({
      data: { sessionId: 91, title: '视频检索演示', assistantCode: 'lobster-ai' }
    }),
    mapAssistantMessage: (message) => message,
    createStream: () => ({
      streaming: { value: false },
      async startStream(_payload, handlers) {
        await handlers.onEvent?.({ type: 'plan', summary: '先打开视频检索页' })
        await handlers.onEvent?.({
          type: 'action_result',
          actionId: 'a1',
          kind: 'navigate',
          message: '动作执行完成',
          status: 'ok'
        })
        await handlers.onEvent?.({
          type: 'done',
          sessionId: 91,
          sessionTitle: '视频检索演示',
          messageId: 'assistant-91',
          preview: '页面已打开。'
        })
        await handlers.onFinally?.()
      },
      stopStream: () => {}
    }),
    applyAssistantDoneEvent: (session, event, content) => ({
      ...session,
      title: event.sessionTitle,
      lastMessagePreview: content
    }),
    createLocalAssistantMessage: (role, content = '') => ({
      id: `${role}-${Math.random()}`,
      role,
      content,
      streamStatus: role === 'assistant' ? 'streaming' : 'done',
      errorMessage: '',
      messageType: 'chat'
    }),
    createAgentEventMessage: (eventType, content, extra = {}) => ({
      id: `${eventType}-${Math.random()}`,
      role: 'assistant',
      content,
      streamStatus: 'done',
      errorMessage: '',
      messageType: eventType,
      ...extra
    }),
    dispatchAgentAction: async () => ({ status: 'ok', message: '动作执行完成' }),
    LOBSTER_ASSISTANT_CODE: 'lobster-ai',
    mapAssistantSession: (session) => session
  })

  const firstChat = createChat()
  firstChat.inputText.value = '帮我演示视频检索'
  await firstChat.sendMessage()

  const reloadedChat = createChat()
  await reloadedChat.openPanel()

  assert.equal(reloadedChat.messages.value.some((item) => item.messageType === 'plan'), true)
  assert.equal(reloadedChat.messages.value.some((item) => item.messageType === 'action_result'), true)

  delete globalThis.sessionStorage
})

test('createFloatingAiChat should toggle starter prompts by session state and send prompt directly', async () => {
  const streamPayloads = []
  const chat = createFloatingAiChat({
    createAssistantSession: async () => ({
      data: { sessionId: 3, title: '新对话', assistantCode: 'lobster-ai' }
    }),
    getAssistantHistory: async () => ({
      data: [
        { sessionId: 1, title: '空会话', assistantCode: 'lobster-ai' },
        { sessionId: 2, title: '历史会话', assistantCode: 'lobster-ai' }
      ]
    }),
    getAssistantMessages: async (sessionId) => ({
      data: sessionId === 2
        ? [{ id: 'assistant-2', role: 'assistant', content: '已有消息', streamStatus: 'done' }]
        : []
    }),
    getLatestAssistantSession: async () => ({
      data: { sessionId: 1, title: '空会话', assistantCode: 'lobster-ai' }
    }),
    mapAssistantMessage: (message) => message,
    createStream: () => ({
      streaming: { value: false },
      async startStream(payload, handlers) {
        streamPayloads.push(payload)
        await handlers.onFinally?.()
      },
      stopStream: () => {}
    }),
    applyAssistantDoneEvent: (session) => session,
    createLocalAssistantMessage: (role, content = '') => ({
      id: `${role}-${Math.random()}`,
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
  assert.equal(chat.showStarterPrompts.value, true)

  await chat.selectSession({ sessionId: 2, title: '历史会话', assistantCode: 'lobster-ai' })
  assert.equal(chat.showStarterPrompts.value, false)

  await chat.createNewConversation()
  assert.equal(chat.showStarterPrompts.value, true)

  await chat.sendStarterPrompt({ content: '**带我逛逛首页**' })

  assert.equal(streamPayloads.length, 1)
  assert.equal(streamPayloads[0].content, '带我逛逛首页')
  assert.equal(chat.inputText.value, '')
})

test('createFloatingAiChat should include pending attachments in payload and hydrate upload actions', async () => {
  const streamPayloads = []
  const dispatchedActions = []
  const chat = createFloatingAiChat({
    createAssistantSession: async () => ({ data: null }),
    getAssistantHistory: async () => ({ data: [] }),
    getAssistantMessages: async () => ({ data: [] }),
    getLatestAssistantSession: async () => ({
      data: { sessionId: 52, title: 'demo', assistantCode: 'lobster-ai' }
    }),
    mapAssistantMessage: (message) => message,
    createStream: () => ({
      streaming: { value: false },
      async startStream(payload, handlers) {
        streamPayloads.push(payload)
        await handlers.onEvent?.({
          type: 'action',
          actionId: 'upload-1',
          kind: 'upload_user_asset',
          payload: { pageKey: 'reid-image-search' },
          summary: ''
        })
        await handlers.onFinally?.()
      },
      stopStream: () => {}
    }),
    applyAssistantDoneEvent: (session) => session,
    createLocalAssistantMessage: (role, content = '', extra = {}) => ({
      id: `${role}-${Math.random()}`,
      role,
      content,
      streamStatus: role === 'assistant' ? 'streaming' : 'done',
      errorMessage: '',
      messageType: 'chat',
      ...extra
    }),
    createAgentEventMessage: (eventType, content, extra = {}) => ({
      id: `${eventType}-${Math.random()}`,
      role: 'assistant',
      content,
      streamStatus: 'done',
      errorMessage: '',
      messageType: eventType,
      ...extra
    }),
    dispatchAgentAction: async (action) => {
      dispatchedActions.push(action)
      return { status: 'ok', message: 'ok' }
    },
    LOBSTER_ASSISTANT_CODE: 'lobster-ai',
    mapAssistantSession: (session) => session
  })

  chat.setPendingAttachments([
    new File(['image'], 'player.png', { type: 'image/png' })
  ])
  chat.inputText.value = '帮我搜这个球员'

  await chat.sendMessage()

  assert.equal(streamPayloads.length, 1)
  assert.equal(streamPayloads[0].content, '帮我搜这个球员\n\n我已附上1张图片。')
  assert.equal(streamPayloads[0].agentContext.userAttachments.length, 1)
  assert.equal(streamPayloads[0].agentContext.userAttachments[0].name, 'player.png')
  assert.equal(dispatchedActions.length, 1)
  assert.equal(dispatchedActions[0].payload.file.name, 'player.png')
  assert.equal(chat.pendingAttachments.value.length, 0)
})

test('createFloatingAiChat should ignore starter prompt clicks while streaming', async () => {
  let startCalls = 0
  const chat = createFloatingAiChat({
    createAssistantSession: async () => ({ data: null }),
    getAssistantHistory: async () => ({ data: [] }),
    getAssistantMessages: async () => ({ data: [] }),
    getLatestAssistantSession: async () => ({
      data: { sessionId: 8, title: '空会话', assistantCode: 'lobster-ai' }
    }),
    mapAssistantMessage: (message) => message,
    createStream: () => ({
      streaming: { value: true },
      async startStream() {
        startCalls += 1
      },
      stopStream: () => {}
    }),
    applyAssistantDoneEvent: (session) => session,
    createLocalAssistantMessage: (role, content = '') => ({
      id: `${role}-${Math.random()}`,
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
  await chat.sendStarterPrompt({ content: '这个调用不该发出' })

  assert.equal(startCalls, 0)
})

test('createFloatingAiChat should reopen panel after streaming when collapsed from launcher', async () => {
  const chat = createFloatingAiChat({
    createAssistantSession: async () => ({ data: null }),
    getAssistantHistory: async () => ({ data: [] }),
    getAssistantMessages: async () => ({ data: [] }),
    getLatestAssistantSession: async () => ({
      data: { sessionId: 15, title: '演示会话', assistantCode: 'lobster-ai' }
    }),
    mapAssistantMessage: (message) => message,
    createStream: () => createAiStream(async (_payload, handlers) => {
      await wait(20)
      await handlers.onEvent?.({
        type: 'done',
        sessionId: 15,
        sessionTitle: '演示会话',
        messageId: 'assistant-15',
        preview: '演示完成'
      })
    }),
    applyAssistantDoneEvent: (session, event, content) => ({
      ...session,
      title: event.sessionTitle,
      lastMessagePreview: content
    }),
    createLocalAssistantMessage: (role, content = '') => ({
      id: `${role}-${Math.random()}`,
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
  chat.inputText.value = '带我演示视频检索'

  const sending = chat.sendMessage()
  await wait(5)
  await chat.togglePanel()

  assert.equal(chat.open.value, false)

  await sending

  assert.equal(chat.open.value, true)
})

test('createAiStream should fail and release busy state after timeout', async () => {
  const errors = []
  const stream = createAiStream(async (_payload, handlers) => {
    await new Promise((resolve, reject) => {
      handlers.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
    })
  }, { timeoutMs: 10 })

  await stream.startStream({}, {
    onError(error) {
      errors.push(error.message)
    }
  })

  assert.equal(stream.streaming.value, false)
  assert.equal(errors[0], 'AI 回复超时，请停止后重试')
})

test('createFloatingAiChat should block duplicate sends while a history response is still streaming', async () => {
  let startCalls = 0
  const chat = createFloatingAiChat({
    createAssistantSession: async () => ({ data: null }),
    getAssistantHistory: async () => ({ data: [] }),
    getAssistantMessages: async () => ({
      data: [
        { id: 'u1', role: 'user', content: '上一条问题', streamStatus: 'done', messageType: 'chat' },
        { id: 'a1', role: 'assistant', content: '', streamStatus: 'streaming', messageType: 'chat' }
      ]
    }),
    getLatestAssistantSession: async () => ({
      data: { sessionId: 31, title: '未完成会话', assistantCode: 'lobster-ai' }
    }),
    mapAssistantMessage: (message) => message,
    createStream: () => ({
      streaming: { value: false },
      async startStream() {
        startCalls += 1
      },
      stopStream: () => {}
    }),
    applyAssistantDoneEvent: (session) => session,
    createLocalAssistantMessage: (role, content = '') => ({
      id: `${role}-${Math.random()}`,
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
  chat.inputText.value = '不应叠加发送'

  assert.equal(chat.streaming.value, true)
  assert.equal(chat.canSend.value, false)
  await chat.sendMessage()
  assert.equal(startCalls, 0)

  chat.stopGenerating()
  assert.equal(chat.streaming.value, false)
  assert.equal(chat.canSend.value, true)
})

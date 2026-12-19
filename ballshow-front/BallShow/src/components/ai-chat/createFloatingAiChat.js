import { computed, nextTick, ref } from 'vue'
import { isTrainingPlan, requestsPlanSave, savePlan } from '@/views/ai-pose/training/plans/assistantPlans'
import {
  appendAgentEventMessages,
  clearAgentEventMessages,
  loadAgentEventMessages
} from './support/agentEventHistory.js'
import {
  createAgentRunId,
  getFloatingAiChatFallbackMessages,
  resolveFloatingAiChatErrorMessage
} from './support/floatingAiChatSupport.js'
import { createFloatingAiChatStreamHandlers } from './support/createFloatingAiChatStreamHandlers.js'
import { isPersistedAssistantSessionId } from './support/sessionState.js'
import { finishAgentActionRun as completeAgentActionRun } from '../ai-agent/support/agentActionBus.js'
import { startTaskRun } from '../ai-agent/support/agentTaskMemory.js'
import { buildAgentContext, isAgentRelevantMessage } from '../ai-agent/planner/agentPlanner.js'
import { cancelAssistantRun } from './workspace/assistantWorkspace'
import {
  AI_STARTER_PROMPTS,
  shouldShowStarterPrompts
} from './panel/starterPrompts.js'
import {
  normalizeAssistantChatContent,
  normalizeFollowUpPrompts
} from './support/assistantDisplayNormalization.js'
import { stripMarkdownSyntax } from './support/markdownSupport.js'
import { createPageActionConfirmationController } from './support/pageActionConfirmation.js'
import {
  buildAgentContextAttachments,
  buildAttachmentAwarePrompt,
  hydrateUploadUserAssetAction,
  normalizeSelectedFiles,
  toMessageAttachments
} from './support/userAttachmentSupport.js'
const FALLBACK_MESSAGES = getFloatingAiChatFallbackMessages()

/**
 * 单条 streaming 消息的最长存活时间。
 *
 * 超过该时长仍未收到结束事件（done / error / abort）时，强制把对应消息的
 * streamStatus 标记为 failed，并 abort 当前 stream / action。
 *
 * 设计动机：assistantStreamRequest.consumeStream 内部 `await onEvent?.(event)`
 * 是不可中断的 —— 一旦 onEvent 中某个 await（如 dispatchAgentAction → handler
 * 内部）永不结算，整个 SSE reader 就卡在 await onEvent 出不来，fetch 超时
 * abort 也无法解救（abort 只能在 reader.read() 处生效，而此时主流程已离开
 * read 阶段）。该 watchdog 是兜底防线，无论 root cause 是什么，UI 都能在
 * 这个时间内强制解锁。
 */
const RESPONSE_WATCHDOG_MS = 185000
const MAX_AUTOMATIC_PAGE_HOPS = 8

function normalizeOutgoingPrompt(content) {
  return String(content || '').trim()
}

function isSameMessage(a, b) {
  if (!a || !b) return false
  const samePrompts = JSON.stringify(a.followUpPrompts || []) === JSON.stringify(b.followUpPrompts || [])
  return (
    a.role === b.role &&
    a.messageType === b.messageType &&
    (a.content || '') === (b.content || '') &&
    (a.actionId || '') === (b.actionId || '') &&
    (a.actionStatus || '') === (b.actionStatus || '') &&
    samePrompts
  )
}

function normalizeDisplayMessage(message) {
  if (!message) return null


  const nextMessage = { ...message }

  if (
    nextMessage.role === 'assistant' &&
    nextMessage.messageType === 'chat' &&
    !String(nextMessage.content || '').trim() &&
    nextMessage.streamStatus !== 'streaming' &&
    !String(nextMessage.errorMessage || '').trim()
  ) {
    return null
  }

  if (nextMessage.role === 'assistant' && nextMessage.messageType === 'chat') {
    nextMessage.content = normalizeAssistantChatContent(nextMessage.content)
  }

  if (nextMessage.messageType === 'followUp') {
    nextMessage.followUpPrompts = normalizeFollowUpPrompts(nextMessage.followUpPrompts)
    if (!nextMessage.followUpPrompts.length) {
      return null
    }
  }

  return nextMessage
}

function dedupeMessages(items) {
  const result = []
  for (const item of items) {
    const normalized = normalizeDisplayMessage(item)
    if (!normalized) continue
    const prev = result[result.length - 1]
    if (isSameMessage(prev, normalized)) {
      continue
    }
    result.push(normalized)
  }
  return result
}

function isPendingAssistantResponse(message) {
  return message?.role === 'assistant' &&
    (message.messageType || 'chat') === 'chat' &&
    message.streamStatus === 'streaming'
}

export function createFloatingAiChat({
  createAssistantSession,
  deleteAssistantSession,
  getAssistantHistory,
  getAssistantMessages,
  getLatestAssistantSession,
  mapAssistantMessage,
  createStream,
  applyAssistantDoneEvent,
  createLocalAssistantMessage,
  createAgentEventMessage = (messageType, content, extra = {}) => ({
    ...createLocalAssistantMessage('assistant', content),
    messageType,
    streamStatus: 'done',
    ...extra
  }),
  dispatchAgentAction = async () => ({ status: 'failed', message: FALLBACK_MESSAGES.agentUnavailable }),
  finishAgentActionRun = completeAgentActionRun,
  router,
  LOBSTER_ASSISTANT_CODE,
  mapAssistantSession
}) {
  const open = ref(false)
  const loading = ref(false)
  const initialized = ref(false)
  const sessions = ref([])
  const activeSession = ref(null)
  const messages = ref([])
  const inputText = ref('')
  const pendingAttachments = ref([])
  const historyOpen = ref(false)
  const errorMessage = ref('')
  const streamState = createStream()
  let currentActionController = null
  let reopenAfterStreaming = false
  let activePageTask = null

  const responseBusy = computed(() => (
    streamState.streaming.value || messages.value.some(isPendingAssistantResponse)
  ))
  const canSend = computed(() => (
    (inputText.value.trim().length > 0 || pendingAttachments.value.length > 0) &&
    !responseBusy.value
  ))
  const showStarterPrompts = computed(() => shouldShowStarterPrompts({
    loading: loading.value,
    errorMessage: errorMessage.value,
    messages: messages.value
  }))

  function appendMessages(...items) {
    messages.value = dedupeMessages([...messages.value, ...items])
  }

  function updateMessageById(messageId, updater) {
    messages.value = messages.value.map((item) => {
      if (item.id !== messageId) return item
      const patch = typeof updater === 'function' ? updater(item) : updater
      return { ...item, ...patch }
    })
  }

  const pageActionConfirmation = createPageActionConfirmationController({
    router,
    updateMessageById
  })

  function getMessageById(messageId) {
    return messages.value.find((item) => item.id === messageId)
  }

  function clearError() {
    errorMessage.value = ''
  }

  function setError(error, fallback) {
    errorMessage.value = resolveFloatingAiChatErrorMessage(error, fallback)
  }

  function createActionController() {
    currentActionController?.abort()
    const controller = new AbortController()
    currentActionController = controller
    return controller
  }

  function clearActionController(controller) {
    if (currentActionController === controller) {
      currentActionController = null
    }
  }

  function abortCurrentActionRun() {
    currentActionController?.abort()
  }

  function mergeWithStoredAgentEvents(sessionId, nextMessages) {
    const storedMessages = loadAgentEventMessages(sessionId)
    if (!storedMessages.length) {
      return dedupeMessages(nextMessages)
    }
    const existingIds = new Set(nextMessages.map((item) => item.id))
    return dedupeMessages([
      ...nextMessages,
      ...storedMessages.filter((item) => !existingIds.has(item.id))
    ])
  }

  function persistAgentEventMessages(sessionId, ...items) {
    appendAgentEventMessages(sessionId, ...items)
  }

  async function loadSessions() {
    const res = await getAssistantHistory()
    sessions.value = Array.isArray(res?.data) ? res.data.map(mapAssistantSession) : []
  }

  function syncActiveSessionIntoHistory() {
    const currentSession = activeSession.value
    if (!isPersistedAssistantSessionId(currentSession?.sessionId)) {
      return
    }

    const existingIndex = sessions.value.findIndex((item) => item.sessionId === currentSession.sessionId)
    if (existingIndex >= 0) {
      sessions.value = sessions.value.map((item, index) => (
        index === existingIndex ? { ...item, ...currentSession } : item
      ))
      return
    }

    sessions.value = [currentSession, ...sessions.value]
  }

  async function loadMessages(sessionId) {
    if (!isPersistedAssistantSessionId(sessionId)) {
      if (!activeSession.value?._pending) {
        messages.value = []
      }
      return
    }

    const res = await getAssistantMessages(sessionId)
    const nextMessages = Array.isArray(res?.data) ? res.data.map(mapAssistantMessage) : []
    messages.value = mergeWithStoredAgentEvents(sessionId, nextMessages)
    await nextTick()
  }

  async function ensureActiveSession() {
    if (activeSession.value?._pending) {
      return
    }

    if (activeSession.value?.sessionId) {
      await loadMessages(activeSession.value.sessionId)
      return
    }

    const res = await getLatestAssistantSession()
    activeSession.value = mapAssistantSession(res?.data)
    if (activeSession.value?.sessionId) {
      await loadMessages(activeSession.value.sessionId)
      return
    }

    messages.value = []
  }

  async function ensureReady() {
    if (initialized.value) return true
    loading.value = true
    clearError()
    try {
      await Promise.all([loadSessions(), ensureActiveSession()])
      syncActiveSessionIntoHistory()
      initialized.value = true
      return true
    } catch (error) {
      initialized.value = false
      setError(error, FALLBACK_MESSAGES.init)
      return false
    } finally {
      loading.value = false
    }
  }

  async function openPanel() {
    reopenAfterStreaming = false
    open.value = true
    await ensureReady()
  }

  function requestRouteHandoff() {
    historyOpen.value = false
    open.value = true
  }

  function closePanel() {
    open.value = false
    historyOpen.value = false
  }

  async function togglePanel() {
    if (open.value) {
      if (streamState.streaming.value) {
        reopenAfterStreaming = true
      }
      closePanel()
      return
    }
    await openPanel()
  }

  async function createNewConversation() {
    if (streamState.streaming.value) return

    clearError()
    activePageTask = null
    // 延迟创建: 先本地生成临时 session，不调后端，不写入历史
    // 只有用户发送第一条消息时才真正创建后端 session
    const tempSessionId = `_pending_${Date.now()}`
    activeSession.value = {
      sessionId: tempSessionId,
      assistantCode: LOBSTER_ASSISTANT_CODE,
      title: '新对话',
      lastMessagePreview: '',
      lastMessageTime: new Date().toISOString(),
      status: 'active',
      _pending: true
    }
    messages.value = []
    historyOpen.value = false
  }

  async function deleteConversation(session) {
    if (streamState.streaming.value) return

    const targetSession = mapAssistantSession(session)
    const sessionId = targetSession?.sessionId
    if (!isPersistedAssistantSessionId(sessionId)) {
      if (activeSession.value?._pending && activeSession.value.sessionId === sessionId) {
        activeSession.value = null
        messages.value = []
        historyOpen.value = false
      }
      return
    }

    clearError()
    try {
      await deleteAssistantSession(sessionId)
      clearAgentEventMessages(sessionId)

      const deletingActive = activeSession.value?.sessionId === sessionId
      sessions.value = sessions.value.filter((item) => item.sessionId !== sessionId)

      if (deletingActive) {
        activeSession.value = null
        messages.value = []
        await ensureActiveSession()
      }

      await loadSessions()
      historyOpen.value = false
    } catch (error) {
      setError(error, FALLBACK_MESSAGES.delete)
    }
  }

  async function selectSession(session) {
    if (streamState.streaming.value) return

    clearError()
    activePageTask = null
    activeSession.value = mapAssistantSession(session)
    historyOpen.value = false
    try {
      await loadMessages(activeSession.value?.sessionId)
    } catch (error) {
      setError(error, FALLBACK_MESSAGES.messages)
    }
  }

  function setHistoryOpen(value) {
    historyOpen.value = Boolean(value)
  }

  function setPendingAttachments(files) {
    pendingAttachments.value = normalizeSelectedFiles(files)
  }

  function resolvePromptContent(prompt) {
    if (typeof prompt === 'string') {
      return stripMarkdownSyntax(prompt).trim()
    }
    if (typeof prompt?.content === 'string') {
      return stripMarkdownSyntax(prompt.content).trim()
    }
    return ''
  }

  async function sendContent(content, { resumeMessageId = null, automaticPageTask = null } = {}) {
    const outgoingAttachments = automaticPageTask?.attachments || pendingAttachments.value.slice()
    const normalizedContent = normalizeOutgoingPrompt(content)
    const outgoingPrompt = buildAttachmentAwarePrompt(normalizedContent, outgoingAttachments)
    if (!outgoingPrompt || responseBusy.value) {
      return
    }

    clearError()
    if (!automaticPageTask && !resumeMessageId && !outgoingAttachments.length && requestsPlanSave(normalizedContent)) {
      const plan = messages.value.slice().reverse().find(isTrainingPlan)
      if (!plan) {
        errorMessage.value = '当前对话中没有找到完整训练计划，请先生成计划，再点击回复下方的保存按钮。'
        return
      }
      if (await savePlan(plan.content, router)) {
        inputText.value = ''
        closePanel()
      }
      return
    }
    // 延迟创建: 如果当前是 pending 临时 session，先调后端创建真正的 session
    if (activeSession.value?._pending) {
      try {
        const res = await createAssistantSession()
        const createdSession = mapAssistantSession(res?.data)
        if (!isPersistedAssistantSessionId(createdSession?.sessionId)) {
          throw new Error('会话创建响应缺少有效的会话 ID')
        }
        activeSession.value = createdSession
        await loadSessions()
      } catch (error) {
        setError(error, FALLBACK_MESSAGES.create)
        return
      }
    }
    if (!activeSession.value?.sessionId) {
      try {
        await ensureActiveSession()
      } catch (error) {
        setError(error, FALLBACK_MESSAGES.init)
        return
      }
    }

    if (!isPersistedAssistantSessionId(activeSession.value?.sessionId)) {
      setError(new Error('当前会话尚未成功创建，请重试'), FALLBACK_MESSAGES.create)
      return
    }

    const userMessage = createLocalAssistantMessage('user', outgoingPrompt, {
      attachments: toMessageAttachments(outgoingAttachments)
    })
    const assistantMessage = createLocalAssistantMessage('assistant', '')
    let assistantMessageId = assistantMessage.id
    appendMessages(userMessage, assistantMessage)
    inputText.value = ''
    pendingAttachments.value = []
    historyOpen.value = false

    const targetSessionId = activeSession.value?.sessionId
    if (automaticPageTask) activePageTask = automaticPageTask
    else if (resumeMessageId === null) activePageTask = null
    const resolveSessionId = () => activeSession.value?.sessionId || targetSessionId
    const agentRunId = createAgentRunId(resolveSessionId())
    // 重置任务记忆，清除上一轮的 lastResultSummary 等陈旧状态
    startTaskRun(agentRunId)
    // 清除本地旧 agent event 缓存，防止 onFinally 的 loadMessages 合并旧数据
    if (targetSessionId && !automaticPageTask) {
      clearAgentEventMessages(targetSessionId)
    }
    const actionController = createActionController()
    let pageNavigationCompleted = false
    const handlers = createFloatingAiChatStreamHandlers({
      targetSessionId,
      agentRunId,
      activeSession,
      LOBSTER_ASSISTANT_CODE,
      mapAssistantSession,
      applyAssistantDoneEvent,
      createAgentEventMessage,
      dispatchAgentAction,
      finishAgentActionRun,
      fallbackMessages: FALLBACK_MESSAGES,
      resolveSessionId,
      getActionSignal: () => actionController.signal,
      getStreamSignal: () => streamState.signal?.value || null,
      getAssistantMessageId: () => assistantMessageId,
      requestPageActionConfirmation: pageActionConfirmation.request,
      onPageNavigationComplete: () => {
        pageNavigationCompleted = true
      },
      setAssistantMessageId: (nextId) => {
        assistantMessageId = nextId
      },
      appendMessages,
      updateMessageById,
      getMessageById,
      persistAgentEventMessages,
      loadMessages,
      loadSessions,
      setError,
      requestRouteHandoff,
      prepareAction: (action) => hydrateUploadUserAssetAction(action, outgoingAttachments)
    })

    // ─────────────────────────────────────────────────────────────
    // 未收到结束事件时请求服务端停止，并解除本地等待。
    // 只有当目标消息当前仍是 streaming 时才动手，避免误伤已正常结束的消息。
    // ─────────────────────────────────────────────────────────────
    const watchdogTimer = setTimeout(() => {
      const stuck = getMessageById(assistantMessageId)
      if (stuck?.streamStatus !== 'streaming') {
        return
      }
      const fallbackMsg = 'AI 回复等待超时，已请求停止任务，请稍后查看执行记录。'
      const stoppingSessionId = targetSessionId || activeSession.value?.sessionId
      if (isPersistedAssistantSessionId(stoppingSessionId)) {
        void cancelAssistantRun(stoppingSessionId)
          .then(() => loadMessages(stoppingSessionId))
          .catch(error => setError(error, '停止请求未送达，请稍后检查任务记录'))
      }
      updateMessageById(assistantMessageId, {
        streamStatus: 'failed',
        errorMessage: fallbackMsg
      })
      setError(new Error(fallbackMsg), fallbackMsg)
      try {
        streamState.stopStream()
      } catch (_) {
        // noop
      }
      try {
        abortCurrentActionRun()
      } catch (_) {
        // noop
      }
      try {
        finishAgentActionRun(agentRunId)
      } catch (_) {
        // noop
      }
    }, RESPONSE_WATCHDOG_MS)

    const originalOnError = handlers.onError
    handlers.onError = async (error) => {
      originalOnError?.(error)
      const sessionId = targetSessionId || activeSession.value?.sessionId
      if (isPersistedAssistantSessionId(sessionId)) {
        try {
          await cancelAssistantRun(sessionId)
          await loadMessages(sessionId)
        } catch (stopError) {
          setError(stopError, '连接已中断，停止请求未送达，请稍后检查任务记录')
        }
      }
    }

    const originalOnFinally = handlers.onFinally
    handlers.onFinally = async () => {
      clearTimeout(watchdogTimer)
      let nextPageTask = null
      try {
        await originalOnFinally?.()
        const shouldReopen = reopenAfterStreaming
        reopenAfterStreaming = false
        if (shouldReopen && !open.value) {
          await openPanel()
        }
        if (activePageTask?.sessionId === targetSessionId) {
          const currentAssistant = getMessageById(assistantMessageId)
          if (pageNavigationCompleted && currentAssistant?.streamStatus === 'done'
            && !actionController.signal.aborted && !streamState.signal.value?.aborted) {
            const destination = router.currentRoute.value.fullPath
            if (activePageTask.visited.has(destination)) {
              activePageTask = null
            } else if (activePageTask.hops < MAX_AUTOMATIC_PAGE_HOPS) {
              activePageTask.visited.add(destination)
              nextPageTask = { ...activePageTask, hops: activePageTask.hops + 1 }
              activePageTask = nextPageTask
            } else {
              const limitNotice = createAgentEventMessage('narration',
                `已自动完成 ${MAX_AUTOMATIC_PAGE_HOPS} 次页面跳转，任务暂停在当前页面。你可以检查当前进度后继续。`)
              appendMessages(limitNotice)
              persistAgentEventMessages(targetSessionId, limitNotice)
              activePageTask = null
            }
          } else {
            activePageTask = null
          }
        }
      } finally {
        clearActionController(actionController)
      }
      if (nextPageTask) {
        void sendContent(
          `继续完成刚才的任务。用户原始请求：${nextPageTask.prompt}。已经完成的页面操作不要重复。`,
          { automaticPageTask: nextPageTask }
        )
      }
    }

    // agentContext 构建过程会调用 isAgentRelevantMessage / buildAgentContext，
    // 内部依赖 manifest 数据；任意脏数据触发异常都可能让此处同步抛错，
    // 进而让 startStream 根本未启动 + assistantMessage 永远卡在 streaming。
    // 用 try/catch 兜底：失败时降级为不带 agentContext 的普通对话。
    let agentContext
    try {
      agentContext = resumeMessageId === null && (isAgentRelevantMessage(outgoingPrompt, router) || outgoingAttachments.length > 0)
        ? buildAgentContext(outgoingPrompt, {
          attachments: buildAgentContextAttachments(outgoingAttachments),
          router
        })
        : undefined
    } catch (error) {
      console.warn('[sendContent] agentContext 构建失败，降级为普通对话:', error)
      agentContext = undefined
    }
    if (resumeMessageId === null && !automaticPageTask && agentContext?.pages?.length) {
      activePageTask = {
        prompt: normalizedContent,
        sessionId: targetSessionId,
        attachments: outgoingAttachments,
        hops: 1,
        visited: new Set([router.currentRoute.value.fullPath])
      }
    }

    await streamState.startStream({
      sessionId: targetSessionId,
      assistantCode: activeSession.value?.assistantCode || LOBSTER_ASSISTANT_CODE,
      content: outgoingPrompt,
      resumeMessageId,
      agentContext
    }, handlers)
  }

  async function resumeMessage(messageId) {
    const resumeMessageId = Number(messageId)
    if (!Number.isSafeInteger(resumeMessageId) || resumeMessageId <= 0) return
    if (pendingAttachments.value.length > 0) {
      setError(new Error('请先发送或移除已选附件，再继续任务'))
      return
    }
    await sendContent('继续执行此任务', { resumeMessageId })
  }

  async function stopStaleRun(messageId) {
    const targetMessage = messages.value.find(item => Number(item.serverMessageId) === Number(messageId))
    const sessionId = activeSession.value?.sessionId
    if (!targetMessage || targetMessage.streamStatus !== 'streaming' || !isPersistedAssistantSessionId(sessionId) || streamState.streaming.value) return
    try {
      await cancelAssistantRun(sessionId)
      await loadMessages(sessionId)
    } catch (error) {
      setError(error, '停止请求未送达，请稍后检查任务记录')
    }
  }

  async function sendMessage() {
    await sendContent(inputText.value.trim())
  }

  async function sendStarterPrompt(prompt) {
    await sendContent(resolvePromptContent(prompt))
  }

  async function stopGenerating() {
    activePageTask = null
    const sessionId = activeSession.value?.sessionId
    if (isPersistedAssistantSessionId(sessionId)) {
      try {
        await cancelAssistantRun(sessionId)
        await loadMessages(sessionId)
      } catch (error) {
        setError(error, '停止请求未送达，请稍后重试')
      }
    }
    abortCurrentActionRun()
    streamState.stopStream()
    messages.value = messages.value.map((item) => (
      isPendingAssistantResponse(item)
        ? { ...item, streamStatus: 'stopped', errorMessage: item.errorMessage || '已停止当前回复' }
        : item
    ))
  }

  return {
    open,
    loading,
    sessions,
    activeSession,
    messages,
    inputText,
    pendingAttachments,
    historyOpen,
    errorMessage,
    streaming: responseBusy,
    starterPrompts: AI_STARTER_PROMPTS,
    showStarterPrompts,
    canSend,
    ensureReady,
    togglePanel,
    openPanel,
    closePanel,
    createNewConversation,
    deleteConversation,
    selectSession,
    setHistoryOpen,
    setPendingAttachments,
    sendMessage,
    resumeMessage,
    stopStaleRun,
    sendStarterPrompt,
    stopGenerating,
    decidePageActionConfirmation: pageActionConfirmation.decide
  }
}

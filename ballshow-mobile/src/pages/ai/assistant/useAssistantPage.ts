import { computed, ref } from 'vue'
import {
  LOBSTER_ASSISTANT_CODE,
  createAssistantSession,
  deleteAssistantSession,
  getLatestAssistantSession,
  listAssistantMessages,
  listAssistantSessions,
  streamAssistantChat,
  type AssistantAgentContext,
  type AssistantActionStep,
  type AssistantSession
} from '../../../api/ai/assistant/index.js'
import { useAuthStore } from '../../../store/auth'
import { resolveErrorMessage } from '../../../utils/format.js'
import { createAssistantStreamEventHandler } from './assistantStreamRound.js'
import { assistantQuickLinks, assistantStarterPrompts, createAssistantAgentContext } from './content.js'
import {
  createLocalAssistantMessage,
  mapAssistantMessage,
  mapAssistantSession,
  type AssistantViewMessage
} from './model.js'
const sameSession = (left?: number | string, right?: number | string) => String(left || '') === String(right || '')
const cloneSessions = (sessions: AssistantSession[]) => sessions.map((item) => mapAssistantSession(item)!).filter(Boolean)
export const useAssistantPage = () => {
  const authStore = useAuthStore()
  const loading = ref(false)
  const sending = ref(false)
  const errorMessage = ref('')
  const inputText = ref('')
  const sessions = ref<AssistantSession[]>([])
  const activeSession = ref<AssistantSession | null>(null)
  const messages = ref<AssistantViewMessage[]>([])
  const latestPlan = ref('')
  const actionSteps = ref<AssistantActionStep[]>([])
  const followUpPrompts = ref<string[]>([])
  const streamController = ref<AbortController | null>(null)
  const lastAssistantMessageId = ref('')
  const isLoggedIn = computed(() => authStore.isLoggedIn)
  const hasConversation = computed(() => messages.value.length > 0)
  const canSend = computed(() => isLoggedIn.value && inputText.value.trim().length > 0 && !sending.value)
  const replaceMessage = (
    messageId: string,
    updater: Partial<AssistantViewMessage> | ((message: AssistantViewMessage) => Partial<AssistantViewMessage>)
  ) => {
    messages.value = messages.value.map((item) => {
      if (item.id !== messageId) {
        return item
      }
      const nextPatch = typeof updater === 'function' ? updater(item) : updater
      return { ...item, ...nextPatch }
    })
  }
  const resetRoundMeta = () => {
    errorMessage.value = ''
    latestPlan.value = ''
    actionSteps.value = []
    followUpPrompts.value = []
  }
  const syncSessionList = async () => {
    const response = await listAssistantSessions()
    sessions.value = cloneSessions(response.data || [])
  }
  const loadSessionMessages = async (session: AssistantSession | null) => {
    activeSession.value = mapAssistantSession(session)
    messages.value = []
    if (!session?.sessionId) {
      return
    }
    const response = await listAssistantMessages(session.sessionId)
    messages.value = (response.data || []).map((item) => mapAssistantMessage(item))
  }
  const refreshPage = async () => {
    authStore.bootstrap()
    authStore.setActiveTab('training')
    if (!authStore.isLoggedIn) {
      sessions.value = []
      activeSession.value = null
      messages.value = []
      resetRoundMeta()
      return
    }
    loading.value = true
    errorMessage.value = ''
    try {
      const [historyResponse, latestResponse] = await Promise.all([
        listAssistantSessions(),
        getLatestAssistantSession()
      ])
      sessions.value = cloneSessions(historyResponse.data || [])
      const latest = mapAssistantSession(latestResponse.data) || sessions.value[0] || null
      await loadSessionMessages(latest)
    } catch (error) {
      sessions.value = []
      activeSession.value = null
      messages.value = []
      errorMessage.value = resolveErrorMessage(error, '训练管家加载失败')
    } finally {
      loading.value = false
    }
  }
  const createNewConversation = async () => {
    if (!authStore.isLoggedIn || sending.value) {
      return
    }
    loading.value = true
    errorMessage.value = ''
    try {
      const response = await createAssistantSession()
      const nextSession = mapAssistantSession(response.data)
      await syncSessionList()
      await loadSessionMessages(nextSession)
      resetRoundMeta()
    } catch (error) {
      errorMessage.value = resolveErrorMessage(error, '新建会话失败')
      uni.showToast({ title: errorMessage.value, icon: 'none' })
    } finally {
      loading.value = false
    }
  }
  const selectSession = async (session: AssistantSession) => {
    if (!authStore.isLoggedIn || sending.value) {
      return
    }
    loading.value = true
    errorMessage.value = ''
    try {
      await loadSessionMessages(session)
      resetRoundMeta()
    } catch (error) {
      errorMessage.value = resolveErrorMessage(error, '会话切换失败')
      uni.showToast({ title: errorMessage.value, icon: 'none' })
    } finally {
      loading.value = false
    }
  }
  const removeSession = async (session: AssistantSession) => {
    if (!session.sessionId || sending.value) {
      return
    }
    try {
      await deleteAssistantSession(session.sessionId)
      await syncSessionList()
      if (sameSession(activeSession.value?.sessionId, session.sessionId)) {
        await loadSessionMessages(sessions.value[0] || null)
        resetRoundMeta()
      }
      uni.showToast({ title: '会话已删除', icon: 'success' })
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '删除会话失败'),
        icon: 'none'
      })
    }
  }
  const applySessionSnapshot = (patch: Partial<AssistantSession>) => {
    const baseSession = mapAssistantSession(activeSession.value) || {
      assistantCode: LOBSTER_ASSISTANT_CODE,
      title: '新对话',
      lastMessagePreview: '',
      lastMessageTime: ''
    }
    const nextSession = mapAssistantSession({ ...baseSession, ...patch })
    if (!nextSession) {
      return
    }
    activeSession.value = nextSession
    const currentIndex = sessions.value.findIndex((item) => sameSession(item.sessionId, nextSession.sessionId))
    if (currentIndex >= 0) {
      const nextList = [...sessions.value]
      nextList.splice(currentIndex, 1)
      sessions.value = [nextSession, ...nextList]
      return
    }
    sessions.value = [nextSession, ...sessions.value.filter((item) => !sameSession(item.sessionId, nextSession.sessionId))]
  }
  const appendActionStep = (event: AssistantActionStep) => {
    actionSteps.value = [
      ...actionSteps.value,
      {
        actionId: event.actionId,
        kind: event.kind,
        summary: event.summary,
        payload: event.payload
      }
    ]
  }
  const handleStreamEvent = createAssistantStreamEventHandler({
    getActiveSession: () => activeSession.value,
    getMessages: () => messages.value,
    getLastAssistantMessageId: () => lastAssistantMessageId.value,
    setLastAssistantMessageId: (value) => {
      lastAssistantMessageId.value = value
    },
    replaceMessage,
    applySessionSnapshot,
    setLatestPlan: (value) => {
      latestPlan.value = value
    },
    appendActionStep,
    setFollowUpPrompts: (prompts) => {
      followUpPrompts.value = prompts
    },
    setErrorMessage: (message) => {
      errorMessage.value = message
    }
  })
  const finalizeStreaming = async () => {
    await syncSessionList()
    const current = activeSession.value
    if (!current?.sessionId) {
      return
    }
    const nextActive = sessions.value.find((item) => sameSession(item.sessionId, current.sessionId)) || current
    await loadSessionMessages(nextActive)
  }
  const sendMessage = async (preset?: string, agentContext?: AssistantAgentContext) => {
    if (!authStore.isLoggedIn || sending.value) {
      return
    }
    const content = String(preset ?? inputText.value).trim()
    if (!content) {
      uni.showToast({ title: '请输入问题', icon: 'none' })
      return
    }
    resetRoundMeta()
    const userMessage = createLocalAssistantMessage('user', content)
    const assistantMessage = createLocalAssistantMessage('assistant')
    messages.value = [...messages.value, userMessage, assistantMessage]
    lastAssistantMessageId.value = assistantMessage.id
    inputText.value = ''
    sending.value = true
    streamController.value = typeof AbortController !== 'undefined' ? new AbortController() : null
    try {
      await streamAssistantChat(
        {
          sessionId: activeSession.value?.sessionId,
          assistantCode: activeSession.value?.assistantCode || LOBSTER_ASSISTANT_CODE,
          content,
          agentContext: agentContext || createAssistantAgentContext()
        },
        {
          signal: streamController.value?.signal,
          onEvent: handleStreamEvent
        }
      )
    } catch (error) {
      const aborted = streamController.value?.signal.aborted
      replaceMessage(lastAssistantMessageId.value, {
        streamStatus: aborted ? 'stopped' : 'failed',
        errorMessage: aborted ? '已停止本轮回复' : resolveErrorMessage(error, 'AI 回复失败')
      })
      errorMessage.value = aborted ? '' : resolveErrorMessage(error, 'AI 回复失败')
      if (!aborted) {
        uni.showToast({ title: errorMessage.value, icon: 'none' })
      }
    } finally {
      sending.value = false
      streamController.value = null
      await finalizeStreaming().catch(() => undefined)
    }
  }
  const stopGenerating = () => {
    streamController.value?.abort()
  }
  return {
    loading,
    sending,
    errorMessage,
    inputText,
    sessions,
    activeSession,
    messages,
    latestPlan,
    actionSteps,
    followUpPrompts,
    isLoggedIn,
    hasConversation,
    canSend,
    starterPrompts: assistantStarterPrompts,
    quickLinks: assistantQuickLinks,
    refreshPage,
    createNewConversation,
    selectSession,
    removeSession,
    sendMessage,
    stopGenerating
  }
}

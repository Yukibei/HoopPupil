import { computed, ref } from 'vue'
import { useAuthStore } from '../../../store/auth'
import { buildPageUrl, getCurrentPageUrl, openLoginPage } from '../../../utils/auth'
import { AI_PAGE_ROUTES } from '../../../utils/pageRoutes'
import {
  classifyMobileAgentIntent,
  executeMobileAgentAction,
  extractExplicitMobileRouteCommand,
  matchMobileRouteCapability,
  navigateByMobileAgent,
  resolveCatalogRiskLevel,
  runMobileAgentTask,
  type MobileAgentAction,
  type MobileAgentConfirmRequest,
  type MobileAgentStatus
} from '../../../utils/ai/mobile-agent'
import { buildLobsterFloatingAgentContext } from './lobsterFloatingAgentContext'
import { continueLobsterActionQueue } from './lobsterActionQueue'
import { runLobsterChatAnswer } from './lobsterChatAnswer'
import { applyLobsterHighRiskBlock } from './lobsterRiskGuard'
import {
  createLobsterAssistantHandoff,
  getMobileAgentResultText,
  saveLobsterAssistantHandoff,
  type LobsterAssistantHandoff
} from './lobsterAssistantHandoff'
import { buildLobsterActionReceipt, buildLobsterTraceReceipt, isLobsterTraceBlocked } from './lobsterActionPresentation'
import { useLobsterAutomationTimeline } from './useLobsterAutomationTimeline'
import { useLobsterImageAttachments } from './useLobsterImageAttachments'
const CHAT_RESET_DELAY_MS = 5200
export const useLobsterFloatingAgent = () => {
  const authStore = useAuthStore()
  const inputVisible = ref(false)
  const inputText = ref('')
  const latestQuestion = ref('')
  const answerText = ref('')
  const status = ref<MobileAgentStatus>('idle')
  const statusText = ref('小龙虾待命')
  const sending = ref(false)
  const confirmRequest = ref<MobileAgentConfirmRequest | null>(null)
  const pendingAction = ref<MobileAgentAction | null>(null)
  const pendingContinuationActions = ref<MobileAgentAction[]>([])
  const streamController = ref<AbortController | null>(null)
  const handoffContext = ref<LobsterAssistantHandoff | null>(null)
  const automationTimeline = useLobsterAutomationTimeline()
  const {
    imageAttachments,
    attachmentCount,
    pickImages,
    removeImageAttachment,
    clearImageAttachments,
    saveImageAttachmentBundle
  } = useLobsterImageAttachments()
  let resetTimer: ReturnType<typeof setTimeout> | null = null
  const canSend = computed(() => inputText.value.trim().length > 0 && !sending.value)
  const sheetVisible = computed(() => inputVisible.value && !confirmRequest.value)
  const clearResetTimer = () => {
    if (!resetTimer) return
    clearTimeout(resetTimer)
    resetTimer = null
  }
  const resetChatSoon = () => {
    clearResetTimer()
    resetTimer = setTimeout(() => {
      status.value = 'idle'
      statusText.value = '小龙虾待命'
      resetTimer = null
    }, CHAT_RESET_DELAY_MS)
  }
  const open = () => {
    clearResetTimer()
    authStore.bootstrap()
    if (!authStore.isLoggedIn) {
      openLoginPage({ redirect: getCurrentPageUrl() })
      return
    }
    inputVisible.value = true
    status.value = 'input'
    statusText.value = '一句话告诉小龙虾你要做什么'
    automationTimeline.clear()
    pendingContinuationActions.value = []
  }
  const close = () => {
    if (sending.value || confirmRequest.value) return
    inputVisible.value = false
    status.value = 'idle'
    statusText.value = '小龙虾待命'
    answerText.value = ''
    automationTimeline.clear()
    clearImageAttachments()
  }
  const updateHandoff = (patch: Partial<LobsterAssistantHandoff>) => {
    const prompt = patch.prompt || handoffContext.value?.prompt || latestQuestion.value || inputText.value
    handoffContext.value = createLobsterAssistantHandoff({
      prompt,
      intentKind: patch.intentKind || handoffContext.value?.intentKind || 'chat',
      capabilityKey: patch.capabilityKey ?? handoffContext.value?.capabilityKey,
      capabilityTitle: patch.capabilityTitle ?? handoffContext.value?.capabilityTitle,
      answerPreview: patch.answerPreview ?? handoffContext.value?.answerPreview,
      lastResult: patch.lastResult ?? handoffContext.value?.lastResult,
      sourceRoute: patch.sourceRoute ?? handoffContext.value?.sourceRoute
    })
  }
  const expandAssistant = () => {
    const content = latestQuestion.value || inputText.value
    const handoffId = saveLobsterAssistantHandoff(
      handoffContext.value || createLobsterAssistantHandoff({
        prompt: content,
        intentKind: 'chat',
        answerPreview: answerText.value,
        sourceRoute: getCurrentPageUrl()
      })
    )
    inputVisible.value = false
    uni.navigateTo({
      url: buildPageUrl(AI_PAGE_ROUTES.assistant, {
        handoffId
      })
    })
  }
  const send = async () => {
    const content = inputText.value.trim()
    if (!content || sending.value) return
    authStore.bootstrap()
    if (!authStore.isLoggedIn) {
      openLoginPage({ redirect: getCurrentPageUrl() })
      return
    }
    clearResetTimer()
    const explicitRoute = extractExplicitMobileRouteCommand(content)
    if (explicitRoute) {
      latestQuestion.value = content
      sending.value = true
      status.value = 'acting'
      statusText.value = '正在打开指定页面'
      answerText.value = ''
      inputVisible.value = false
      automationTimeline.clear()
      try {
        await navigateByMobileAgent(explicitRoute)
        uni.$emit('lobster-floating:refresh')
        inputText.value = ''
        clearImageAttachments()
        status.value = 'done'
        statusText.value = '已打开指定页面'
        resetChatSoon()
      } catch (error) {
        status.value = 'failed'
        statusText.value = error instanceof Error ? error.message : '页面跳转失败'
        inputVisible.value = true
      } finally {
        sending.value = false
      }
      return
    }
    latestQuestion.value = content
    automationTimeline.start(content)
    sending.value = true
    status.value = 'thinking'
    statusText.value = '小龙虾正在理解'
    streamController.value = typeof AbortController !== 'undefined' ? new AbortController() : null

    try {
      const intent = classifyMobileAgentIntent(content)
      const capability = matchMobileRouteCapability(content)
      automationTimeline.resolveCapability(capability?.title)
      handoffContext.value = createLobsterAssistantHandoff({
        prompt: content,
        intentKind: intent.kind,
        capabilityKey: capability?.key,
        capabilityTitle: capability?.title,
        sourceRoute: getCurrentPageUrl()
      })
      if (resolveCatalogRiskLevel(content) === 'high') {
        applyLobsterHighRiskBlock({
          answerText,
          status,
          statusText,
          inputVisible,
          automationTimeline,
          updateHandoff,
          resetChatSoon
        })
        return
      }
      if (intent.kind === 'chat') {
        automationTimeline.markPlan('切换为训练管家短答')
        const chatResult = await runLobsterChatAnswer({
          content,
          answerText,
          status,
          statusText,
          streamController,
          updateHandoff,
          resetChatSoon
        })
        if (chatResult.errorOccurred) {
          automationTimeline.block('回复失败', chatResult.errorMessage || chatResult.preview)
          inputVisible.value = true
          return
        }

        automationTimeline.complete('短答已生成，可展开继续问')
        return
      }
      const attachmentBundleId = saveImageAttachmentBundle(content)
      const selectedAttachmentCount = attachmentCount.value
      const result = await runMobileAgentTask({
          content,
          agentContext: buildLobsterFloatingAgentContext(),
          attachmentBundleId,
          attachmentCount: selectedAttachmentCount,
          signal: streamController.value?.signal,
          onPlan: (summary) => {
            status.value = 'thinking'
            statusText.value = summary
            automationTimeline.markPlan(summary)
          },
          onDelta: () => undefined,
          onActionStart: (action) => {
            status.value = 'acting'
            statusText.value = action.summary || '小龙虾正在执行'
            inputVisible.value = true
            automationTimeline.startAction(action)
          },
          onActionResult: (action, actionResult) => {
            const receiptText = buildLobsterActionReceipt(action, actionResult)
            const resultText = getMobileAgentResultText(actionResult)
            automationTimeline.finishAction(action, actionResult)
            if (resultText) {
              updateHandoff({ lastResult: resultText })
            }
            if (actionResult.status === 'ok' || actionResult.status === 'done') {
              statusText.value = receiptText
              return
            }

            status.value = 'failed'
            statusText.value = receiptText
            inputVisible.value = true
          },
          onConfirming: (action, actionResult, remainingActions) => {
            if (!actionResult.confirmRequest) return
            updateHandoff({ lastResult: getMobileAgentResultText(actionResult) })
            pendingAction.value = action
            pendingContinuationActions.value = remainingActions
            confirmRequest.value = actionResult.confirmRequest
            status.value = 'confirming'
            statusText.value = actionResult.message
            automationTimeline.waitConfirm(action)
          },
          onError: (message) => {
            status.value = 'failed'
            statusText.value = message
            automationTimeline.block('执行异常', message)
            inputVisible.value = true
          }
        })
      if (!confirmRequest.value) {
        const resultText = buildLobsterTraceReceipt(result.trace) || result.preview
        const traceBlocked = isLobsterTraceBlocked(result.trace) || !result.executed
        answerText.value = resultText
        updateHandoff({
          answerPreview: result.preview,
          lastResult: resultText
        })
        status.value = traceBlocked ? 'failed' : 'done'
        statusText.value = resultText || (traceBlocked ? '本次操作未完成' : '小龙虾已完成')
        if (traceBlocked) {
          automationTimeline.block('未执行', statusText.value)
          inputVisible.value = true
        } else {
          clearImageAttachments()
          automationTimeline.complete(resultText)
          resetChatSoon()
        }
      }
    } catch (error) {
      const aborted = streamController.value?.signal.aborted
      status.value = aborted ? 'input' : 'failed'
      statusText.value = aborted ? '已停止本轮操作' : error instanceof Error ? error.message : '小龙虾处理失败'
      automationTimeline.block(aborted ? '已停止' : '执行异常', statusText.value)
      inputVisible.value = true
    } finally {
      sending.value = false
      streamController.value = null
    }
  }
  const stop = () => streamController.value?.abort()
  const confirm = async () => {
    if (!pendingAction.value) return
    const action = pendingAction.value
    const continuationActions = pendingContinuationActions.value
    confirmRequest.value = null
    pendingAction.value = null
    pendingContinuationActions.value = []
    inputVisible.value = true
    status.value = 'acting'
    statusText.value = action.summary || '小龙虾正在继续'
    automationTimeline.confirmAccepted()
    automationTimeline.startAction(action)
    const result = await executeMobileAgentAction(action, { confirmed: true })
    const receiptText = buildLobsterActionReceipt(action, result)
    automationTimeline.finishAction(action, result)
    const success = result.status === 'ok' || result.status === 'done'
    status.value = success ? 'done' : 'failed'
    statusText.value = receiptText
    answerText.value = receiptText
    updateHandoff({
      answerPreview: receiptText,
      lastResult: getMobileAgentResultText(result) || receiptText
    })
    if (success && continuationActions.length > 0) {
      clearImageAttachments()
      await continueLobsterActionQueue({
        actions: continuationActions,
        status,
        statusText,
        answerText,
        inputVisible,
        pendingAction,
        pendingContinuationActions,
        confirmRequest,
        automationTimeline,
        updateHandoff,
        resetChatSoon
      })
    } else if (success) {
      clearImageAttachments()
      automationTimeline.complete(receiptText)
      resetChatSoon()
    } else {
      inputVisible.value = true
    }
  }
  const cancelConfirm = () => {
    confirmRequest.value = null
    pendingAction.value = null
    pendingContinuationActions.value = []
    status.value = 'input'
    statusText.value = '已取消，换个说法也可以'
    updateHandoff({ lastResult: '用户已取消确认动作' })
    automationTimeline.block('已取消', '你取消了本次自动动作')
    inputVisible.value = true
  }
  return {
    canSend, confirmRequest, automationSteps: automationTimeline.steps, answerText, imageAttachments, inputText, latestQuestion, sending,
    sheetVisible, status, statusText, cancelConfirm, close, confirm, expandAssistant,
    open, pickImages, removeImageAttachment, send, stop
  }
}

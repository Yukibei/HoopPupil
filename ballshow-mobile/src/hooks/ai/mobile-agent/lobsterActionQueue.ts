import type { Ref } from 'vue'
import {
  executeMobileAgentAction,
  type MobileAgentAction,
  type MobileAgentConfirmRequest,
  type MobileAgentExecutionResult,
  type MobileAgentStatus
} from '../../../utils/ai/mobile-agent'
import {
  executeMobileAgentActionQueue,
  type MobileAgentActionExecutor
} from '../../../utils/ai/mobile-agent'
import {
  getMobileAgentResultText,
  type LobsterAssistantHandoff
} from './lobsterAssistantHandoff'
import { buildLobsterActionReceipt } from './lobsterActionPresentation'

export type LobsterActionQueueStatus = 'done' | 'failed' | 'confirming'

export interface LobsterActionQueueCallbacks {
  onActionStart: (action: MobileAgentAction) => void
  onActionResult: (
    action: MobileAgentAction,
    result: MobileAgentExecutionResult,
    receiptText: string
  ) => void
  onConfirming: (
    action: MobileAgentAction,
    result: MobileAgentExecutionResult,
    remainingActions: MobileAgentAction[],
    confirmRequest: MobileAgentConfirmRequest
  ) => void
}

export interface LobsterActionQueueResult {
  status: LobsterActionQueueStatus
  message: string
}

export interface ExecuteLobsterActionQueueOptions {
  executor?: MobileAgentActionExecutor
  confirmed?: boolean
}

interface LobsterTimelineLike {
  startAction: (action: MobileAgentAction) => void
  finishAction: (action: MobileAgentAction, result: MobileAgentExecutionResult) => void
  waitConfirm: (action: MobileAgentAction) => void
  complete: (message: string) => void
}

export interface ContinueLobsterActionQueueOptions {
  actions: MobileAgentAction[]
  status: Ref<MobileAgentStatus>
  statusText: Ref<string>
  answerText: Ref<string>
  inputVisible: Ref<boolean>
  pendingAction: Ref<MobileAgentAction | null>
  pendingContinuationActions: Ref<MobileAgentAction[]>
  confirmRequest: Ref<MobileAgentConfirmRequest | null>
  automationTimeline: LobsterTimelineLike
  updateHandoff: (patch: Partial<LobsterAssistantHandoff>) => void
  resetChatSoon: () => void
}

export const executeLobsterActionQueue = async (
  actions: MobileAgentAction[],
  callbacks: LobsterActionQueueCallbacks,
  options: ExecuteLobsterActionQueueOptions = {}
): Promise<LobsterActionQueueResult> => {
  let latestReceipt = ''
  const queueResult = await executeMobileAgentActionQueue({
    actions,
    executor: options.executor || executeMobileAgentAction,
    confirmed: options.confirmed,
    callbacks: {
      onActionStart: callbacks.onActionStart,
      onActionResult: (action, result) => {
        const receiptText = buildLobsterActionReceipt(action, result)
        callbacks.onActionResult(action, result, receiptText)
        latestReceipt = receiptText
      },
      onConfirming: callbacks.onConfirming
    }
  })

  if (queueResult.status === 'done') {
    return { status: 'done', message: latestReceipt || queueResult.message }
  }

  return { status: queueResult.status, message: latestReceipt || queueResult.message }
}

export const continueLobsterActionQueue = async (options: ContinueLobsterActionQueueOptions) => {
  const queueResult = await executeLobsterActionQueue(
    options.actions,
    {
      onActionStart: (action) => {
        options.status.value = 'acting'
        options.statusText.value = action.summary || '小龙虾正在继续'
        options.automationTimeline.startAction(action)
      },
      onActionResult: (action, result, receiptText) => {
        const resultText = getMobileAgentResultText(result)
        options.automationTimeline.finishAction(action, result)
        if (resultText) options.updateHandoff({ lastResult: resultText })
        options.statusText.value = receiptText
        options.answerText.value = receiptText
      },
      onConfirming: (action, result, remainingActions, confirmRequest) => {
        options.updateHandoff({ lastResult: getMobileAgentResultText(result) })
        options.pendingAction.value = action
        options.pendingContinuationActions.value = remainingActions
        options.confirmRequest.value = confirmRequest
        options.status.value = 'confirming'
        options.statusText.value = result.message
        options.automationTimeline.waitConfirm(action)
      }
    }
  )

  if (queueResult.status === 'done') {
    options.status.value = 'done'
    options.statusText.value = queueResult.message
    options.answerText.value = queueResult.message
    options.automationTimeline.complete(queueResult.message)
    options.resetChatSoon()
  } else if (queueResult.status === 'failed') {
    options.status.value = 'failed'
    options.statusText.value = queueResult.message
    options.answerText.value = queueResult.message
    options.inputVisible.value = true
  }
}

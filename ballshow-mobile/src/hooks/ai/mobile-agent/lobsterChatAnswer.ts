import type { Ref } from 'vue'
import {
  runMobileAgentChatAnswer,
  type MobileAgentStatus
} from '../../../utils/ai/mobile-agent'
import { buildLobsterFloatingAgentContext } from './lobsterFloatingAgentContext'
import type { LobsterAssistantHandoff } from './lobsterAssistantHandoff'

export interface RunLobsterChatAnswerOptions {
  content: string
  answerText: Ref<string>
  status: Ref<MobileAgentStatus>
  statusText: Ref<string>
  streamController: Ref<AbortController | null>
  updateHandoff: (patch: Partial<LobsterAssistantHandoff>) => void
  resetChatSoon: () => void
}

export const runLobsterChatAnswer = async ({
  content,
  answerText,
  status,
  statusText,
  streamController,
  updateHandoff,
  resetChatSoon
}: RunLobsterChatAnswerOptions) => {
  answerText.value = ''
  const result = await runMobileAgentChatAnswer({
    content,
    agentContext: buildLobsterFloatingAgentContext(),
    signal: streamController.value?.signal,
    onPlan: (summary) => {
      status.value = 'thinking'
      statusText.value = summary
    },
    onDelta: (answer) => {
      answerText.value = answer
    },
    onError: (message) => {
      status.value = 'failed'
      statusText.value = message
    }
  })
  answerText.value = result.answer
  updateHandoff({ answerPreview: result.answer })
  if (result.errorOccurred) {
    status.value = 'failed'
    statusText.value = result.errorMessage || result.preview || '小龙虾回复失败'
    return result
  }

  status.value = 'done'
  statusText.value = result.preview || '小龙虾已回复'
  resetChatSoon()
  return result
}

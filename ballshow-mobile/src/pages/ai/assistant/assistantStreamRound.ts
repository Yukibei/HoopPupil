import {
  LOBSTER_ASSISTANT_CODE,
  type AssistantActionEvent,
  type AssistantSession,
  type AssistantStreamEvent
} from '../../../api/ai/assistant/index.js'
import { buildAssistantPreview, type AssistantViewMessage } from './model.js'

interface AssistantRoundContext {
  getActiveSession: () => AssistantSession | null
  getMessages: () => AssistantViewMessage[]
  getLastAssistantMessageId: () => string
  setLastAssistantMessageId: (value: string) => void
  replaceMessage: (
    messageId: string,
    updater: Partial<AssistantViewMessage> | ((message: AssistantViewMessage) => Partial<AssistantViewMessage>)
  ) => void
  applySessionSnapshot: (patch: Partial<AssistantSession>) => void
  setLatestPlan: (value: string) => void
  appendActionStep: (event: AssistantActionEvent) => void
  setFollowUpPrompts: (prompts: string[]) => void
  setErrorMessage: (message: string) => void
}

const normalizePromptList = (prompts?: string[]) => Array.isArray(prompts) ? prompts.filter(Boolean) : []

const resolveNowText = () => new Date().toISOString().slice(0, 19).replace('T', ' ')

export const createAssistantStreamEventHandler = (context: AssistantRoundContext) =>
  async (event: AssistantStreamEvent) => {
    const activeSession = context.getActiveSession()
    const assistantMessageId = context.getLastAssistantMessageId()

    if (event.type === 'session') {
      context.applySessionSnapshot({
        sessionId: event.sessionId,
        assistantCode: activeSession?.assistantCode || LOBSTER_ASSISTANT_CODE,
        title: event.title || activeSession?.title || '新对话'
      })
      return
    }

    if (event.type === 'delta') {
      context.replaceMessage(assistantMessageId, (item) => ({
        content: `${item.content}${event.content || ''}`
      }))
      return
    }

    if (event.type === 'plan') {
      context.setLatestPlan(event.summary || '')
      return
    }

    if (event.type === 'action') {
      context.appendActionStep(event)
      return
    }

    if (event.type === 'done') {
      context.replaceMessage(assistantMessageId, {
        id: String(event.messageId || assistantMessageId),
        streamStatus: 'done',
        modelName: event.modelName || ''
      })
      context.setLastAssistantMessageId(String(event.messageId || assistantMessageId))

      const nextId = context.getLastAssistantMessageId()
      const assistantMessage = context.getMessages().find((item) => item.id === nextId)
      context.applySessionSnapshot({
        sessionId: event.sessionId || activeSession?.sessionId,
        assistantCode: activeSession?.assistantCode || LOBSTER_ASSISTANT_CODE,
        title: event.sessionTitle || activeSession?.title || '新对话',
        lastMessagePreview: event.preview || buildAssistantPreview(assistantMessage?.content || ''),
        lastMessageTime: resolveNowText()
      })
      context.setFollowUpPrompts(normalizePromptList(event.followUpPrompts))
      return
    }

    if (event.type === 'error') {
      context.replaceMessage(assistantMessageId, {
        streamStatus: 'failed',
        errorMessage: event.message || 'AI 回复失败'
      })
      context.setErrorMessage(event.message || 'AI 回复失败')
    }
  }

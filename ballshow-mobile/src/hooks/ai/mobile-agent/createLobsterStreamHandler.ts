import type {
  AssistantActionEvent,
  AssistantStreamEvent
} from '../../../api/ai/assistant/index.js'

interface LobsterStreamHandlerOptions {
  onPlan: (summary: string) => void
  onDelta: (content: string) => void
  onAction: (event: AssistantActionEvent) => Promise<void>
  onDone: (preview: string) => void
  onError: (message: string) => void
}

export const createLobsterStreamHandler = (options: LobsterStreamHandlerOptions) =>
  async (event: AssistantStreamEvent) => {
    if (event.type === 'plan') {
      options.onPlan(event.summary || '小龙虾正在处理')
      return
    }

    if (event.type === 'delta') {
      options.onDelta(event.content || '')
      return
    }

    if (event.type === 'action') {
      await options.onAction(event)
      return
    }

    if (event.type === 'done') {
      options.onDone(event.preview || '已完成')
      return
    }

    if (event.type === 'error') {
      options.onError(event.message || '小龙虾处理失败')
    }
  }

import {
  LOBSTER_ASSISTANT_CODE,
  type AssistantAgentContext,
  type AssistantStreamEvent
} from '../../../../api/ai/assistant/types.js'
import { streamAssistantChat } from '../../../../api/ai/assistant/stream.js'

export interface RunMobileAgentChatAnswerOptions {
  content: string
  agentContext: AssistantAgentContext
  signal?: AbortSignal
  streamChat?: typeof streamAssistantChat
  onPlan: (summary: string) => void
  onDelta: (content: string) => void
  onError: (message: string) => void
}

export interface RunMobileAgentChatAnswerResult {
  answer: string
  preview: string
  errorOccurred: boolean
  errorMessage?: string
}

const compactAnswer = (content: string) =>
  String(content || '')
    .replace(/\s+/g, ' ')
    .trim()

export const runMobileAgentChatAnswer = async (
  options: RunMobileAgentChatAnswerOptions
): Promise<RunMobileAgentChatAnswerResult> => {
  let answer = ''
  let preview = ''
  let errorMessage = ''
  const handleEvent = (event: AssistantStreamEvent) => {
    if (errorMessage) {
      return
    }

    if (event.type === 'plan') {
      options.onPlan(event.summary || '小龙虾正在整理回答')
      return
    }

    if (event.type === 'delta') {
      answer += event.content || ''
      options.onDelta(answer)
      return
    }

    if (event.type === 'done') {
      preview = event.preview || compactAnswer(answer)
      return
    }

    if (event.type === 'error') {
      errorMessage = event.message || '网络异常，小龙虾回复失败，请稍后重试'
      options.onError(errorMessage)
    }
  }

  try {
    await (options.streamChat || streamAssistantChat)(
      {
        assistantCode: LOBSTER_ASSISTANT_CODE,
        content: options.content,
        agentContext: {
          ...options.agentContext,
          taskTarget: [
            options.agentContext.taskTarget,
            '当前输入判断为咨询型问题。请直接给出简短回答，不要触发 App 页面跳转或自动操作。'
          ]
            .filter(Boolean)
            .join('\n\n')
        }
      },
      {
        signal: options.signal,
        onEvent: handleEvent
      }
    )
  } catch (error) {
    if (options.signal?.aborted) {
      throw error
    }

    errorMessage = error instanceof Error
      ? error.message
      : '网络异常，小龙虾回复失败，请稍后重试'
    options.onError(errorMessage)
  }

  if (errorMessage) {
    return {
      answer: errorMessage,
      preview: errorMessage,
      errorOccurred: true,
      errorMessage
    }
  }

  const nextAnswer = compactAnswer(answer || preview || '我在，可以直接问我训练、姿态、ReID 或社区相关问题。')
  return {
    answer: nextAnswer,
    preview: preview || nextAnswer,
    errorOccurred: false
  }
}

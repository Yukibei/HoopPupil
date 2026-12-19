import type {
  AssistantChatRequest,
  AssistantStreamHandlers
} from '../../src/api/ai/assistant/types.js'
import { runMobileAgentChatAnswer } from '../../src/utils/ai/mobile-agent/runner/mobileAgentChatAnswer.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const createOptions = (
  streamChat: (payload: AssistantChatRequest, handlers: AssistantStreamHandlers) => Promise<void>,
  errors: string[]
) => ({
  content: '今天怎么练',
  agentContext: {
    currentPage: '测试页',
    taskTarget: '测试短答'
  },
  streamChat,
  onPlan: () => undefined,
  onDelta: () => undefined,
  onError: (message: string) => {
    errors.push(message)
  }
})

const expectStreamErrorReturnsFailedResult = async () => {
  const errors: string[] = []
  const result = await runMobileAgentChatAnswer(createOptions(async (_payload, handlers) => {
    await handlers.onEvent?.({ type: 'error', message: '后端 502' })
    await handlers.onEvent?.({ type: 'delta', content: '不应覆盖失败状态' })
    await handlers.onEvent?.({ type: 'done', preview: '不应完成' })
  }, errors))

  assertEqual(result.errorOccurred, true, 'error event should be marked')
  assertEqual(result.answer, '后端 502', 'error answer should keep failure message')
  assertEqual(result.preview, '后端 502', 'error preview should keep failure message')
  assertEqual(errors.join(','), '后端 502', 'onError should be called once')
}

const expectThrownStreamReturnsFailedResult = async () => {
  const errors: string[] = []
  const result = await runMobileAgentChatAnswer(createOptions(async () => {
    throw new Error('网络断开')
  }, errors))

  assertEqual(result.errorOccurred, true, 'thrown stream should be marked')
  assertEqual(result.errorMessage, '网络断开', 'thrown stream should expose message')
  assertEqual(errors.join(','), '网络断开', 'thrown stream should call onError')
}

const expectSuccessfulStreamStaysDone = async () => {
  const errors: string[] = []
  const result = await runMobileAgentChatAnswer(createOptions(async (_payload, handlers) => {
    await handlers.onEvent?.({ type: 'plan', summary: '整理训练建议' })
    await handlers.onEvent?.({ type: 'delta', content: '先热身' })
    await handlers.onEvent?.({ type: 'delta', content: '，再做投篮稳定性训练。' })
    await handlers.onEvent?.({ type: 'done', preview: '训练建议已生成' })
  }, errors))

  assertEqual(result.errorOccurred, false, 'successful stream should not be marked failed')
  assertEqual(result.answer, '先热身，再做投篮稳定性训练。', 'answer should compact deltas')
  assertEqual(result.preview, '训练建议已生成', 'done preview should win')
  assertEqual(errors.length, 0, 'success should not call onError')
}

await expectStreamErrorReturnsFailedResult()
await expectThrownStreamReturnsFailedResult()
await expectSuccessfulStreamStaysDone()
console.log('Lobster chat answer tests passed.')

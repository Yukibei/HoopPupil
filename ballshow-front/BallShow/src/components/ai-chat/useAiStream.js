import { streamAssistantChat } from '@/api/ai/assistant'
import { createAiStream } from './createAiStream'

export function useAiStream() {
  return createAiStream(streamAssistantChat)
}

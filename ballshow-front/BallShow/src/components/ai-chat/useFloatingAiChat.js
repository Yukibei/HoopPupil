import {
  createAssistantSession,
  deleteAssistantSession,
  getAssistantHistory,
  getAssistantMessages,
  getLatestAssistantSession
} from '@/api/ai/assistant'
import {
  mapAssistantMessage
} from '@/api/ai/assistantSupport'
import { dispatchAgentAction } from '@/components/ai-agent/support/agentActionBus'
import { useAiStream } from './useAiStream'
import {
  applyAssistantDoneEvent,
  createLocalAssistantEventMessage,
  createLocalAssistantMessage,
  LOBSTER_ASSISTANT_CODE,
  mapAssistantSession
} from './support/sessionState'
import { createFloatingAiChat } from './createFloatingAiChat'

let sharedFloatingAiChat = null

export function useFloatingAiChat(router) {
  if (!sharedFloatingAiChat) {
    sharedFloatingAiChat = createFloatingAiChat({
      createAssistantSession,
      deleteAssistantSession,
      getAssistantHistory,
      getAssistantMessages,
      getLatestAssistantSession,
      mapAssistantMessage,
      createStream: useAiStream,
      applyAssistantDoneEvent,
      createLocalAssistantMessage,
      createAgentEventMessage: createLocalAssistantEventMessage,
      dispatchAgentAction,
      router,
      LOBSTER_ASSISTANT_CODE,
      mapAssistantSession
    })
  }

  return sharedFloatingAiChat
}

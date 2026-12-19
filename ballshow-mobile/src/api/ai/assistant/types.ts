export const LOBSTER_ASSISTANT_CODE = 'lobster-ai'

export interface AssistantCapabilitySummary {
  key: string
  description: string
  tags?: string
  route?: string
  input?: string
  output?: string
}

export interface AssistantScriptSummary {
  scriptKey: string
  goal: string
  triggers?: string
  stepCount?: number
}

export interface AssistantAttachmentIntent {
  mode?: string
  reason?: string
  guidance?: string
}

export interface AssistantAgentContext {
  capabilities?: AssistantCapabilitySummary[]
  scripts?: AssistantScriptSummary[]
  currentPage?: string
  lastResult?: string
  taskTarget?: string
  matchedCapabilities?: string[]
  attachmentIntent?: AssistantAttachmentIntent
}

export interface AssistantSession {
  sessionId?: number | string
  assistantCode?: string
  title?: string
  lastMessagePreview?: string
  lastMessageTime?: string
  status?: string
  createTime?: string
  updateTime?: string
}

export interface AssistantMessage {
  messageId?: number | string
  sessionId?: number | string
  role?: 'user' | 'assistant'
  content?: string
  modelName?: string
  streamStatus?: string
  errorMessage?: string
  createTime?: string
}

export interface AssistantActionPayload {
  pageKey?: string
  route?: string
  targetKey?: string
  fieldKey?: string
  value?: string
  assetKey?: string
  buttonKey?: string
  attachmentId?: string
  attachmentBundleId?: string
  attachmentCount?: string
  fileName?: string
  autoRun?: string
  riskLevel?: 'low' | 'medium' | 'high'
  confirmTitle?: string
  confirmDescription?: string
  contextKey?: string
}

export interface AssistantActionStep {
  actionId?: string
  kind?: string
  summary?: string
  payload?: AssistantActionPayload
}

export interface AssistantChatRequest {
  sessionId?: number | string
  assistantCode?: string
  content: string
  agentContext?: AssistantAgentContext
}

export interface AssistantSessionEvent {
  type: 'session'
  sessionId?: number | string
  title?: string
}

export interface AssistantDeltaEvent {
  type: 'delta'
  content?: string
}

export interface AssistantPlanEvent {
  type: 'plan'
  summary?: string
}

export interface AssistantActionEvent extends AssistantActionStep {
  type: 'action'
}

export interface AssistantDoneEvent {
  type: 'done'
  sessionId?: number | string
  sessionTitle?: string
  messageId?: number | string
  modelName?: string
  preview?: string
  followUpPrompts?: string[]
}

export interface AssistantErrorEvent {
  type: 'error'
  message?: string
}

export type AssistantStreamEvent =
  | AssistantSessionEvent
  | AssistantDeltaEvent
  | AssistantPlanEvent
  | AssistantActionEvent
  | AssistantDoneEvent
  | AssistantErrorEvent

export interface AssistantStreamHandlers {
  onEvent?: (event: AssistantStreamEvent) => void | Promise<void>
  signal?: AbortSignal
}

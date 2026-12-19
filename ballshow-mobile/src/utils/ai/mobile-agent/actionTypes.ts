import type { AssistantActionStep } from '../../../api/ai/assistant/index.js'

export type MobileAgentActionKind =
  | 'observe_page'
  | 'navigate'
  | 'focus_section'
  | 'set_field'
  | 'trigger_button'
  | 'load_builtin_asset'
  | 'upload_user_asset'
  | 'wait_for_result'
  | 'read_result_summary'
  | 'handoff_context'
  | 'complete_task'

export type MobileAgentRiskLevel = 'low' | 'medium' | 'high'

export type MobileAgentExecutionStatus = 'ok' | 'blocked' | 'confirming' | 'failed' | 'done'

export interface MobileAgentActionPayload {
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
  riskLevel?: MobileAgentRiskLevel
  confirmTitle?: string
  confirmDescription?: string
  contextKey?: string
}

export interface MobileAgentAction {
  actionId: string
  kind: MobileAgentActionKind
  summary: string
  payload: MobileAgentActionPayload
}

export interface MobileAgentConfirmRequest {
  action: MobileAgentAction
  title: string
  description: string
  steps?: string[]
  confirmText: string
  cancelText: string
}

export interface MobileAgentExecutionResult {
  actionId: string
  status: MobileAgentExecutionStatus
  message: string
  resultSummary?: string
  snapshotSummary?: string
  confirmRequest?: MobileAgentConfirmRequest
}

export type MobileAgentStatus =
  | 'idle'
  | 'input'
  | 'thinking'
  | 'acting'
  | 'confirming'
  | 'done'
  | 'failed'

const ACTION_KIND_SET = new Set<string>([
  'observe_page',
  'navigate',
  'focus_section',
  'set_field',
  'trigger_button',
  'load_builtin_asset',
  'upload_user_asset',
  'wait_for_result',
  'read_result_summary',
  'handoff_context',
  'complete_task'
])

const isMobileAgentActionKind = (value: string): value is MobileAgentActionKind => ACTION_KIND_SET.has(value)

const WEB_ASSISTANT_ACTION_KIND_MAP: Record<string, MobileAgentActionKind> = {
  highlight: 'focus_section',
  scroll_into_view: 'focus_section',
  set_form_value: 'set_field',
  read_result_evidence: 'read_result_summary'
}

const resolveMobileAgentActionKind = (value: string): MobileAgentActionKind | null => {
  if (isMobileAgentActionKind(value)) {
    return value
  }

  return WEB_ASSISTANT_ACTION_KIND_MAP[value] || null
}

const normalizeText = (value?: string) => String(value || '').trim()

export const normalizeAssistantAction = (
  event: AssistantActionStep,
  fallbackIndex = 0
): MobileAgentAction | null => {
  const kind = resolveMobileAgentActionKind(normalizeText(event.kind))
  if (!kind) {
    return null
  }

  const payload = event.payload || {}
  return {
    actionId: normalizeText(event.actionId) || `mobile-action-${Date.now()}-${fallbackIndex}`,
    kind,
    summary: normalizeText(event.summary) || kind,
    payload: {
      pageKey: normalizeText(payload.pageKey),
      route: normalizeText(payload.route),
      targetKey: normalizeText(payload.targetKey),
      fieldKey: normalizeText(payload.fieldKey),
      value: normalizeText(payload.value),
      assetKey: normalizeText(payload.assetKey),
      buttonKey: normalizeText(payload.buttonKey),
      attachmentId: normalizeText(payload.attachmentId),
      attachmentBundleId: normalizeText(payload.attachmentBundleId),
      attachmentCount: normalizeText(payload.attachmentCount),
      fileName: normalizeText(payload.fileName),
      autoRun: normalizeText(payload.autoRun),
      riskLevel: payload.riskLevel,
      confirmTitle: normalizeText(payload.confirmTitle),
      confirmDescription: normalizeText(payload.confirmDescription),
      contextKey: normalizeText(payload.contextKey)
    }
  }
}

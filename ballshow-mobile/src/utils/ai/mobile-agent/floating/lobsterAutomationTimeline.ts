import type { MobileAgentAction, MobileAgentExecutionResult } from '../actionTypes.js'

export type LobsterAutomationStepStatus = 'pending' | 'active' | 'done' | 'blocked'

export interface LobsterAutomationStep {
  id: string
  label: string
  detail: string
  status: LobsterAutomationStepStatus
}

const SHORT_TEXT_LENGTH = 32

const compactText = (value?: string, maxLength = SHORT_TEXT_LENGTH) => {
  const normalized = String(value || '').trim().replace(/\s+/g, ' ')
  return normalized.length > maxLength ? `${normalized.slice(0, maxLength)}...` : normalized
}

const resolveActionDetail = (action: MobileAgentAction) => {
  if (action.kind === 'navigate') return '打开页面并保留安全边界'
  if (action.kind === 'read_result_summary') return '读取页面摘要'
  if (action.kind === 'set_field') return '写入可编辑表单'
  if (action.kind === 'trigger_button') return '触发页面控件'
  if (action.kind === 'complete_task') return '整理本轮回执'
  return action.kind
}

export const createLobsterAutomationStartSteps = (prompt: string): LobsterAutomationStep[] => [
  {
    id: 'understand',
    label: '理解口令',
    detail: compactText(prompt),
    status: 'active'
  },
  {
    id: 'capability',
    label: '匹配能力',
    detail: '检查已接入 App 能力',
    status: 'pending'
  },
  {
    id: 'plan',
    label: '生成动作计划',
    detail: '等待模型和目录确认',
    status: 'pending'
  }
]

export const updateLobsterAutomationStep = (
  steps: LobsterAutomationStep[],
  id: string,
  patch: Partial<Omit<LobsterAutomationStep, 'id'>>
) => steps.map((step) => (step.id === id ? { ...step, ...patch } : step))

export const upsertLobsterAutomationStep = (
  steps: LobsterAutomationStep[],
  nextStep: LobsterAutomationStep
) => {
  const exists = steps.some((step) => step.id === nextStep.id)
  return exists
    ? steps.map((step) => (step.id === nextStep.id ? { ...step, ...nextStep } : step))
    : [...steps, nextStep]
}

export const finishActiveLobsterAutomationSteps = (
  steps: LobsterAutomationStep[],
  status: LobsterAutomationStepStatus = 'done'
) => steps.map((step) => (step.status === 'active' ? { ...step, status } : step))

export const createActionAutomationStep = (action: MobileAgentAction): LobsterAutomationStep => ({
  id: `action:${action.actionId}`,
  label: compactText(action.summary || '执行动作', 18),
  detail: resolveActionDetail(action),
  status: 'active'
})

export const resolveResultStepStatus = (
  result: MobileAgentExecutionResult
): LobsterAutomationStepStatus => (
  result.status === 'ok' || result.status === 'done' ? 'done' : 'blocked'
)

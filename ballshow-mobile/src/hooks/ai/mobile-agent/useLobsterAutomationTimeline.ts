import { ref } from 'vue'
import {
  createActionAutomationStep,
  createLobsterAutomationStartSteps,
  finishActiveLobsterAutomationSteps,
  resolveResultStepStatus,
  updateLobsterAutomationStep,
  upsertLobsterAutomationStep,
  type LobsterAutomationStep,
  type MobileAgentAction,
  type MobileAgentExecutionResult
} from '../../../utils/ai/mobile-agent'

const compactDetail = (value?: string, maxLength = 34) => {
  const normalized = String(value || '').trim().replace(/\s+/g, ' ')
  return normalized.length > maxLength ? `${normalized.slice(0, maxLength)}...` : normalized
}

export const useLobsterAutomationTimeline = () => {
  const steps = ref<LobsterAutomationStep[]>([])

  const start = (prompt: string) => {
    steps.value = createLobsterAutomationStartSteps(prompt)
  }

  const resolveCapability = (capabilityTitle?: string) => {
    steps.value = updateLobsterAutomationStep(steps.value, 'understand', { status: 'done' })
    steps.value = updateLobsterAutomationStep(steps.value, 'capability', {
      detail: capabilityTitle ? `命中能力：${capabilityTitle}` : '进入普通对话',
      status: 'done'
    })
    steps.value = updateLobsterAutomationStep(steps.value, 'plan', {
      detail: '正在生成可控动作链',
      status: 'active'
    })
  }

  const markPlan = (detail: string) => {
    steps.value = updateLobsterAutomationStep(steps.value, 'plan', {
      detail: compactDetail(detail),
      status: 'active'
    })
  }

  const startAction = (action: MobileAgentAction) => {
    steps.value = finishActiveLobsterAutomationSteps(steps.value)
    steps.value = upsertLobsterAutomationStep(steps.value, createActionAutomationStep(action))
  }

  const finishAction = (action: MobileAgentAction, result: MobileAgentExecutionResult) => {
    steps.value = updateLobsterAutomationStep(steps.value, `action:${action.actionId}`, {
      detail: compactDetail(result.resultSummary || result.message),
      status: resolveResultStepStatus(result)
    })
  }

  const waitConfirm = (action: MobileAgentAction) => {
    finishAction(action, {
      actionId: action.actionId,
      status: 'confirming',
      message: '等待用户确认'
    })
    steps.value = upsertLobsterAutomationStep(steps.value, {
      id: 'confirm',
      label: '等待确认',
      detail: '确认后再继续执行',
      status: 'active'
    })
  }

  const confirmAccepted = () => {
    steps.value = updateLobsterAutomationStep(steps.value, 'confirm', {
      detail: '已获得用户确认',
      status: 'done'
    })
  }

  const block = (label: string, detail: string) => {
    steps.value = finishActiveLobsterAutomationSteps(steps.value, 'blocked')
    steps.value = upsertLobsterAutomationStep(steps.value, {
      id: 'blocked',
      label,
      detail: compactDetail(detail),
      status: 'blocked'
    })
  }

  const complete = (detail: string) => {
    steps.value = finishActiveLobsterAutomationSteps(steps.value)
    steps.value = upsertLobsterAutomationStep(steps.value, {
      id: 'receipt',
      label: '生成回执',
      detail: compactDetail(detail),
      status: 'done'
    })
  }

  const clear = () => {
    steps.value = []
  }

  return {
    steps,
    start,
    resolveCapability,
    markPlan,
    startAction,
    finishAction,
    waitConfirm,
    confirmAccepted,
    block,
    complete,
    clear
  }
}

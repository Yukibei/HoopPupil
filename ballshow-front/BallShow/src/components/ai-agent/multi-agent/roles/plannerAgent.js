import { AGENT_ROLE_KEYS, createAgentStep, normalizeRiskLevel } from '../agentRoleProtocol.js'

function normalizePlanResult(result = {}, fallbackTask) {
  const steps = Array.isArray(result.steps)
    ? result.steps.map(createAgentStep)
    : fallbackTask.steps

  return {
    steps,
    riskLevel: normalizeRiskLevel(result.riskLevel || fallbackTask.riskLevel),
    reasoning: typeof result.reasoning === 'string' ? result.reasoning : '',
    metrics: result.metrics || {}
  }
}

function defaultBuildPlan({ task }) {
  return {
    steps: task.steps,
    riskLevel: task.riskLevel,
    reasoning: task.steps.length > 0 ? '复用任务预置步骤' : '未提供预置步骤'
  }
}

export function createPlannerAgent({ buildPlan } = {}) {
  const buildPlanFn = typeof buildPlan === 'function' ? buildPlan : defaultBuildPlan

  return {
    role: AGENT_ROLE_KEYS.PLANNER,
    async plan(context) {
      const result = await buildPlanFn(context)
      return normalizePlanResult(result, context.task)
    }
  }
}

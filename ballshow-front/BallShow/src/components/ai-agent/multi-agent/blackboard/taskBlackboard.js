import {
  AGENT_STEP_STATUS,
  AGENT_TASK_STAGES,
  cloneAgentTask,
  createAgentStep,
  createAgentTask,
  normalizeRiskLevel
} from '../agentRoleProtocol.js'

function cloneObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {}
  }
  return { ...value }
}

function findStepIndex(task, stepId) {
  return task.steps.findIndex((step) => step.stepId === stepId)
}

function mutableTask(task) {
  return {
    ...task,
    steps: task.steps.map((step) => ({ ...step })),
    locks: [...task.locks],
    metrics: { ...task.metrics },
    result: cloneObject(task.result)
  }
}

export function createTaskBlackboard() {
  const tasks = new Map()

  function commit(task) {
    const frozen = createAgentTask({
      ...task,
      updatedAt: Date.now()
    })
    tasks.set(frozen.taskId, frozen)
    return cloneAgentTask(frozen)
  }

  function withTask(taskId, updater) {
    const current = tasks.get(taskId)
    if (!current) return null
    const next = mutableTask(current)
    updater(next)
    return commit(next)
  }

  function createTask(taskInput = {}) {
    const task = createAgentTask(taskInput)
    tasks.set(task.taskId, task)
    return cloneAgentTask(task)
  }

  function getTask(taskId) {
    const task = tasks.get(taskId)
    return task ? cloneAgentTask(task) : null
  }

  function listTasks() {
    return [...tasks.values()].map(cloneAgentTask)
  }

  function setStage(taskId, stage) {
    return withTask(taskId, (task) => {
      task.stage = stage || AGENT_TASK_STAGES.PLAN
    })
  }

  function setPlan(taskId, plan = {}) {
    return withTask(taskId, (task) => {
      task.stage = AGENT_TASK_STAGES.PLAN
      if (Array.isArray(plan.steps)) {
        task.steps = plan.steps.map(createAgentStep)
      }
      if (plan.riskLevel) {
        task.riskLevel = normalizeRiskLevel(plan.riskLevel)
      }
      if (plan.metrics?.tokenCost) {
        task.metrics.tokenCost += plan.metrics.tokenCost
      }
    })
  }

  function setUserConfirmed(taskId, userConfirmed) {
    return withTask(taskId, (task) => {
      task.userConfirmed = Boolean(userConfirmed)
    })
  }

  function applyRouteDecision(taskId, stepId, decision = {}) {
    return withTask(taskId, (task) => {
      const stepIndex = findStepIndex(task, stepId)
      if (stepIndex < 0) return
      const step = { ...task.steps[stepIndex] }
      step.pageId = decision.pageId || step.pageId
      step.manifestKey = decision.manifestKey || step.manifestKey
      step.status = AGENT_STEP_STATUS.ROUTED
      step.riskLevel = normalizeRiskLevel(decision.riskLevel || step.riskLevel)
      task.steps[stepIndex] = step
      task.currentPageId = step.pageId || task.currentPageId
      task.selectedManifest = step.manifestKey || task.selectedManifest
    })
  }

  function markStepExecuted(taskId, stepId, executionResult = {}) {
    return withTask(taskId, (task) => {
      const stepIndex = findStepIndex(task, stepId)
      if (stepIndex < 0) return
      task.steps[stepIndex] = createAgentStep({
        ...task.steps[stepIndex],
        status: executionResult.status === 'ok'
          ? AGENT_STEP_STATUS.EXECUTED
          : AGENT_STEP_STATUS.FAILED,
        executionResult,
        lastError: executionResult.status === 'ok' ? '' : executionResult.message || '执行失败'
      })
    })
  }

  function markStepVerified(taskId, stepId, verification = {}) {
    return withTask(taskId, (task) => {
      const stepIndex = findStepIndex(task, stepId)
      if (stepIndex < 0) return
      task.steps[stepIndex] = createAgentStep({
        ...task.steps[stepIndex],
        status: AGENT_STEP_STATUS.VERIFIED,
        verification,
        lastError: ''
      })
    })
  }

  function markStepFailed(taskId, stepId, message = '步骤失败') {
    return withTask(taskId, (task) => {
      const stepIndex = findStepIndex(task, stepId)
      if (stepIndex < 0) return
      task.steps[stepIndex] = createAgentStep({
        ...task.steps[stepIndex],
        status: AGENT_STEP_STATUS.FAILED,
        lastError: message
      })
    })
  }

  function requeueStep(taskId, stepId, message = '') {
    return withTask(taskId, (task) => {
      const stepIndex = findStepIndex(task, stepId)
      if (stepIndex < 0) return
      task.steps[stepIndex] = createAgentStep({
        ...task.steps[stepIndex],
        status: AGENT_STEP_STATUS.PENDING,
        lastError: message
      })
    })
  }

  function incrementRetry(taskId, stepId) {
    return withTask(taskId, (task) => {
      const stepIndex = findStepIndex(task, stepId)
      if (stepIndex < 0) return
      const step = task.steps[stepIndex]
      task.steps[stepIndex] = createAgentStep({
        ...step,
        attempts: (step.attempts || 0) + 1
      })
      task.metrics.retryCount += 1
    })
  }

  function addLock(taskId, pageId) {
    return withTask(taskId, (task) => {
      if (!pageId || task.locks.includes(pageId)) return
      task.locks.push(pageId)
    })
  }

  function removeLock(taskId, pageId) {
    return withTask(taskId, (task) => {
      task.locks = task.locks.filter((item) => item !== pageId)
    })
  }

  function recordMetrics(taskId, metrics = {}) {
    return withTask(taskId, (task) => {
      if (Number.isFinite(metrics.latencyMs)) {
        task.metrics.latencyMs = metrics.latencyMs
      }
      if (Number.isFinite(metrics.tokenCost)) {
        task.metrics.tokenCost += metrics.tokenCost
      }
      if (Number.isFinite(metrics.retryCount)) {
        task.metrics.retryCount += metrics.retryCount
      }
    })
  }

  function completeTask(taskId, result = {}) {
    return withTask(taskId, (task) => {
      task.stage = AGENT_TASK_STAGES.DONE
      task.result = cloneObject(result)
      task.lastError = ''
    })
  }

  function failTask(taskId, errorMessage = '任务失败') {
    return withTask(taskId, (task) => {
      task.stage = AGENT_TASK_STAGES.FAILED
      task.lastError = errorMessage
    })
  }

  function clearTask(taskId) {
    tasks.delete(taskId)
  }

  function clearAll() {
    tasks.clear()
  }

  return {
    createTask,
    getTask,
    listTasks,
    setStage,
    setPlan,
    setUserConfirmed,
    applyRouteDecision,
    markStepExecuted,
    markStepVerified,
    markStepFailed,
    requeueStep,
    incrementRetry,
    addLock,
    removeLock,
    recordMetrics,
    completeTask,
    failTask,
    clearTask,
    clearAll
  }
}

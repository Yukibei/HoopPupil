const TASK_STAGE_VALUES = ['plan', 'route', 'execute', 'verify', 'done', 'failed']
const STEP_STATUS_VALUES = ['pending', 'routed', 'executed', 'verified', 'failed']
const RISK_LEVEL_VALUES = ['low', 'medium', 'high']

export const AGENT_ROLE_KEYS = Object.freeze({
  PLANNER: 'planner',
  ROUTER: 'router',
  EXECUTOR: 'executor',
  VERIFIER: 'verifier',
  CRITIC: 'critic',
  ORCHESTRATOR: 'orchestrator'
})

export const AGENT_TASK_STAGES = Object.freeze({
  PLAN: 'plan',
  ROUTE: 'route',
  EXECUTE: 'execute',
  VERIFY: 'verify',
  DONE: 'done',
  FAILED: 'failed'
})

export const AGENT_STEP_STATUS = Object.freeze({
  PENDING: 'pending',
  ROUTED: 'routed',
  EXECUTED: 'executed',
  VERIFIED: 'verified',
  FAILED: 'failed'
})

export const AGENT_RISK_LEVELS = Object.freeze({
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high'
})

const RISK_RANK = Object.freeze({
  low: 0,
  medium: 1,
  high: 2
})

function normalizeString(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function clonePlainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {}
  }
  return { ...value }
}

function generateId(prefix) {
  const random = Math.random().toString(36).slice(2, 8)
  return `${prefix}-${Date.now()}-${random}`
}

function normalizeNumber(value, fallback = 0) {
  return Number.isFinite(value) ? value : fallback
}

function normalizeMetrics(metrics = {}) {
  return Object.freeze({
    latencyMs: normalizeNumber(metrics.latencyMs, 0),
    tokenCost: normalizeNumber(metrics.tokenCost, 0),
    retryCount: normalizeNumber(metrics.retryCount, 0)
  })
}

function normalizeTaskStage(stage) {
  const normalized = normalizeString(stage, AGENT_TASK_STAGES.PLAN)
  return TASK_STAGE_VALUES.includes(normalized)
    ? normalized
    : AGENT_TASK_STAGES.PLAN
}

function normalizeStepStatus(status) {
  const normalized = normalizeString(status, AGENT_STEP_STATUS.PENDING)
  return STEP_STATUS_VALUES.includes(normalized)
    ? normalized
    : AGENT_STEP_STATUS.PENDING
}

function normalizeBoolean(value, fallback = false) {
  return typeof value === 'boolean' ? value : fallback
}

function normalizeAction(raw = {}) {
  if (!raw || typeof raw !== 'object') {
    return Object.freeze({ kind: '', payload: {} })
  }
  return Object.freeze({
    kind: normalizeString(raw.kind),
    payload: clonePlainObject(raw.payload)
  })
}

export function normalizeRiskLevel(value) {
  const normalized = normalizeString(value, AGENT_RISK_LEVELS.LOW)
  return RISK_LEVEL_VALUES.includes(normalized)
    ? normalized
    : AGENT_RISK_LEVELS.LOW
}

export function compareRiskLevel(left, right) {
  return RISK_RANK[normalizeRiskLevel(left)] - RISK_RANK[normalizeRiskLevel(right)]
}

export function maxRiskLevel(...levels) {
  return levels
    .map(normalizeRiskLevel)
    .sort((left, right) => compareRiskLevel(right, left))[0] || AGENT_RISK_LEVELS.LOW
}

export function isTerminalTaskStage(stage) {
  const normalized = normalizeTaskStage(stage)
  return normalized === AGENT_TASK_STAGES.DONE || normalized === AGENT_TASK_STAGES.FAILED
}

export function createAgentStep(raw = {}, index = 0) {
  const action = normalizeAction(raw.action || raw)
  const pageId = normalizeString(raw.pageId, normalizeString(action.payload.pageKey))
  const manifestKey = normalizeString(raw.manifestKey, normalizeString(action.payload.manifestKey))
  const stepId = normalizeString(raw.stepId, `step-${index + 1}`)
  const maxRetries = Math.max(0, normalizeNumber(raw.maxRetries, 1))

  return Object.freeze({
    stepId,
    title: normalizeString(raw.title, normalizeString(raw.description, stepId)),
    description: normalizeString(raw.description),
    pageId,
    manifestKey,
    action,
    expectedResult: normalizeString(raw.expectedResult),
    riskLevel: normalizeRiskLevel(raw.riskLevel),
    requiresConfirmation: normalizeBoolean(raw.requiresConfirmation, false),
    status: normalizeStepStatus(raw.status),
    attempts: Math.max(0, normalizeNumber(raw.attempts, 0)),
    maxRetries,
    metadata: clonePlainObject(raw.metadata),
    executionResult: clonePlainObject(raw.executionResult),
    verification: clonePlainObject(raw.verification),
    lastError: normalizeString(raw.lastError)
  })
}

export function cloneAgentStep(step) {
  return createAgentStep(step, 0)
}

export function createAgentTask(raw = {}) {
  const taskId = normalizeString(raw.taskId, generateId('task'))
  const steps = Array.isArray(raw.steps) ? raw.steps.map(createAgentStep) : []

  return Object.freeze({
    taskId,
    userGoal: normalizeString(raw.userGoal),
    stage: normalizeTaskStage(raw.stage),
    currentPageId: normalizeString(raw.currentPageId),
    selectedManifest: normalizeString(raw.selectedManifest),
    steps,
    locks: Object.freeze(
      Array.isArray(raw.locks)
        ? raw.locks.map((value) => normalizeString(value)).filter(Boolean)
        : []
    ),
    riskLevel: normalizeRiskLevel(raw.riskLevel),
    userConfirmed: normalizeBoolean(raw.userConfirmed, false),
    metrics: normalizeMetrics(raw.metrics),
    result: clonePlainObject(raw.result),
    lastError: normalizeString(raw.lastError),
    createdAt: normalizeNumber(raw.createdAt, Date.now()),
    updatedAt: normalizeNumber(raw.updatedAt, Date.now())
  })
}

export function cloneAgentTask(task) {
  return createAgentTask(task || {})
}

export function createDecisionCandidate(raw = {}, index = 0) {
  return Object.freeze({
    candidateId: normalizeString(raw.candidateId, `candidate-${index + 1}`),
    source: normalizeString(raw.source, AGENT_ROLE_KEYS.ROUTER),
    pageId: normalizeString(raw.pageId),
    manifestKey: normalizeString(raw.manifestKey),
    route: normalizeString(raw.route),
    riskLevel: normalizeRiskLevel(raw.riskLevel),
    requiresConfirmation: normalizeBoolean(raw.requiresConfirmation, false),
    confidence: Math.min(1, Math.max(0, normalizeNumber(raw.confidence, 0.5))),
    priority: normalizeNumber(raw.priority, 0),
    reasoning: normalizeString(raw.reasoning),
    action: normalizeAction(raw.action),
    metadata: clonePlainObject(raw.metadata),
    metrics: normalizeMetrics(raw.metrics)
  })
}

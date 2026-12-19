/**
 * 工作流计划协议 v0
 *
 * LLM 生成的结构化任务计划，描述 Agent 为完成用户目标需要执行的步骤序列。
 * 本模块提供 createWorkflowPlan 工厂函数，用于创建不可变的工作流计划对象。
 * 执行引擎按 steps 顺序逐步执行，每个 step 对应一个原子动作。
 */

/**
 * @typedef {Object} WorkflowStep
 * @property {string} stepId            - 步骤唯一标识
 * @property {string} action            - 动作类型，对应 AGENT_ACTION_TYPES 中的值
 * @property {string} pageKey           - 目标页面标识
 * @property {Object} payload           - 动作参数，由具体 action 类型决定结构
 * @property {string} description       - 步骤的自然语言说明
 * @property {string} successCondition  - 判定步骤成功的条件描述
 * @property {string} fallback          - 步骤失败时的回退策略描述
 */

/**
 * @typedef {Object} WorkflowPlan
 * @property {string} planId            - 计划唯一标识
 * @property {string} goal              - 用户目标的自然语言描述
 * @property {string} sceneKey          - 场景标识，用于归类和统计
 * @property {ReadonlyArray<Readonly<WorkflowStep>>} steps - 执行步骤序列
 * @property {string} expectedResult    - 预期结果的自然语言描述
 * @property {string} fallbackPlan      - 整体失败时的备用方案描述
 */

/**
 * 规范化单个工作流步骤，确保所有字段都有合理默认值。
 *
 * @param {Object} raw - 原始步骤数据
 * @param {number} index - 步骤在数组中的位置，用于生成默认 stepId
 * @returns {Readonly<WorkflowStep>} 冻结的步骤对象
 */
function normalizeStep(raw, index) {
  if (!raw || typeof raw !== 'object') {
    throw new Error(`[WorkflowPlan] steps[${index}] 必须是对象`)
  }
  if (!raw.action || typeof raw.action !== 'string') {
    throw new Error(`[WorkflowPlan] steps[${index}].action 为必填且必须是非空字符串`)
  }

  return Object.freeze({
    stepId: typeof raw.stepId === 'string' && raw.stepId ? raw.stepId : `step-${index}`,
    action: raw.action,
    pageKey: typeof raw.pageKey === 'string' ? raw.pageKey : '',
    payload: raw.payload != null && typeof raw.payload === 'object' ? raw.payload : {},
    description: typeof raw.description === 'string' ? raw.description : '',
    successCondition: typeof raw.successCondition === 'string' ? raw.successCondition : '',
    fallback: typeof raw.fallback === 'string' ? raw.fallback : ''
  })
}

/**
 * 创建不可变的工作流计划对象。
 *
 * @param {Object} options - 工作流计划参数
 * @param {string} options.planId          - 计划唯一标识（必填）
 * @param {string} options.goal            - 用户目标描述（必填）
 * @param {string} [options.sceneKey='']   - 场景标识
 * @param {Object[]} options.steps         - 执行步骤数组（必填，不能为空）
 * @param {string} [options.expectedResult=''] - 预期结果描述
 * @param {string} [options.fallbackPlan='']   - 备用方案描述
 * @returns {Readonly<WorkflowPlan>} 冻结的工作流计划对象
 * @throws {Error} planId、goal 缺失或 steps 为空时抛出
 */
export function createWorkflowPlan({
  planId,
  goal,
  sceneKey = '',
  steps = [],
  expectedResult = '',
  fallbackPlan = ''
}) {
  if (!planId || typeof planId !== 'string') {
    throw new Error('[WorkflowPlan] planId 为必填且必须是非空字符串')
  }
  if (!goal || typeof goal !== 'string') {
    throw new Error('[WorkflowPlan] goal 为必填且必须是非空字符串')
  }
  if (!Array.isArray(steps) || steps.length === 0) {
    throw new Error('[WorkflowPlan] steps 为必填且不能为空数组')
  }

  return Object.freeze({
    planId,
    goal,
    sceneKey: typeof sceneKey === 'string' ? sceneKey : '',
    steps: Object.freeze(steps.map(normalizeStep)),
    expectedResult: typeof expectedResult === 'string' ? expectedResult : '',
    fallbackPlan: typeof fallbackPlan === 'string' ? fallbackPlan : ''
  })
}

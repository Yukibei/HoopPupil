/**
 * 能力描述协议 v0
 *
 * 每个已注册页面都应声明自己支持的能力集合。
 * 本模块提供 createCapability 工厂函数，用于创建不可变的能力描述对象。
 * 能力描述将作为 LLM 意图路由的核心依据——Agent 根据 intentTags 匹配用户意图，
 * 再根据 inputSchema / outputSchema 编排工作流步骤。
 */

/**
 * @typedef {Object} CapabilityInputSchema
 * @property {string[]} required - 必需输入字段列表
 * @property {string[]} optional - 可选输入字段列表
 */

/**
 * @typedef {Object} CapabilityOutputSchema
 * @property {string[]} fields - 输出字段列表
 */

/**
 * @typedef {'low' | 'medium' | 'high'} RiskLevel
 */

/**
 * @typedef {Object} AgentCapability
 * @property {string} capabilityKey    - 能力唯一标识，如 'reid-image-search'
 * @property {string} pageKey          - 所属页面标识，如 'reid-video-search'
 * @property {string} route            - 页面路由路径，如 '/reid/smart-search'
 * @property {string[]} intentTags     - 意图标签，用于 LLM 匹配，如 ['图搜', '球员检索']
 * @property {string} description      - 能力的自然语言描述
 * @property {CapabilityInputSchema} inputSchema  - 输入描述
 * @property {CapabilityOutputSchema} outputSchema - 输出描述
 * @property {RiskLevel} riskLevel     - 风险等级，决定是否需要额外确认
 * @property {boolean} requiresConfirm - 执行前是否需要用户确认
 */

/** 允许的风险等级枚举值 */
const VALID_RISK_LEVELS = ['low', 'medium', 'high']

/**
 * 创建不可变的能力描述对象。
 *
 * @param {Object} options - 能力描述参数
 * @param {string} options.capabilityKey  - 能力唯一标识（必填）
 * @param {string} options.pageKey        - 所属页面标识（必填）
 * @param {string} [options.route='']     - 页面路由路径
 * @param {string[]} [options.intentTags=[]] - 意图标签数组
 * @param {string} [options.description=''] - 能力描述文本
 * @param {CapabilityInputSchema} [options.inputSchema] - 输入结构描述
 * @param {CapabilityOutputSchema} [options.outputSchema] - 输出结构描述
 * @param {RiskLevel} [options.riskLevel='low'] - 风险等级
 * @param {boolean} [options.requiresConfirm=false] - 是否需要用户确认
 * @returns {Readonly<AgentCapability>} 冻结的能力描述对象
 * @throws {Error} capabilityKey 或 pageKey 缺失时抛出
 */
export function createCapability({
  capabilityKey,
  pageKey,
  route = '',
  intentTags = [],
  description = '',
  inputSchema = { required: [], optional: [] },
  outputSchema = { fields: [] },
  riskLevel = 'low',
  requiresConfirm = false
}) {
  if (!capabilityKey || typeof capabilityKey !== 'string') {
    throw new Error('[AgentCapability] capabilityKey 为必填且必须是非空字符串')
  }
  if (!pageKey || typeof pageKey !== 'string') {
    throw new Error('[AgentCapability] pageKey 为必填且必须是非空字符串')
  }
  if (!VALID_RISK_LEVELS.includes(riskLevel)) {
    throw new Error(
      `[AgentCapability] riskLevel 必须是 ${VALID_RISK_LEVELS.join(' / ')} 之一，收到: '${riskLevel}'`
    )
  }

  return Object.freeze({
    capabilityKey,
    pageKey,
    route: typeof route === 'string' ? route : '',
    intentTags: Object.freeze(
      Array.isArray(intentTags) ? [...intentTags] : []
    ),
    description: typeof description === 'string' ? description : '',
    inputSchema: Object.freeze({
      required: Object.freeze(
        Array.isArray(inputSchema?.required) ? [...inputSchema.required] : []
      ),
      optional: Object.freeze(
        Array.isArray(inputSchema?.optional) ? [...inputSchema.optional] : []
      )
    }),
    outputSchema: Object.freeze({
      fields: Object.freeze(
        Array.isArray(outputSchema?.fields) ? [...outputSchema.fields] : []
      )
    }),
    riskLevel,
    requiresConfirm: Boolean(requiresConfirm)
  })
}

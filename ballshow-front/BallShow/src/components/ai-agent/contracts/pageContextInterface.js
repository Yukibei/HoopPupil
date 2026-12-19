/**
 * 页面上下文标准接口 v0
 *
 * 定义所有 page context 应当实现的标准方法集合。
 * getElement 为唯一必需方法，其余为推荐或可选。
 * 通过 validatePageContext 在注册时校验，确保 context 满足最低合约。
 */

/**
 * @typedef {Object} PageContextInterface
 * @property {function(string): Element|null} getElement
 *   根据 elementKey 返回对应 DOM 元素（必须实现）
 * @property {function(Object, string): Element|null} [resolveActionElement]
 *   根据 action 对象和 role 返回目标元素（推荐实现）
 * @property {function(): Object|null} [getResultSummary]
 *   返回当前页面的结果摘要数据（推荐实现）
 * @property {function(): Object|null} [getResultEvidence]
 *   返回当前页面的结果证据，用于详细数据展示（可选）
 * @property {function(File, string): Promise<void>} [loadBuiltinAsset]
 *   加载内置演示素材到页面（可选）
 * @property {function(File): Promise<void>} [uploadUserAsset]
 *   上传用户自选素材到页面（可选）
 * @property {function(string, *): Promise<void>} [setField]
 *   设置页面表单字段的值（可选）
 * @property {function(string, Object): Promise<void>} [triggerButton]
 *   触发页面上的按钮操作（可选）
 * @property {function(): Promise<void>} [resetTask]
 *   重置当前页面的任务状态（可选）
 */

/**
 * 页面上下文标准方法名列表。
 * 索引 0 (getElement) 为必须实现的方法，其余为推荐或可选。
 *
 * @type {ReadonlyArray<string>}
 */
export const PAGE_CONTEXT_METHODS = Object.freeze([
  'getElement',           // 必须 — 根据 elementKey 返回 DOM 元素
  'resolveActionElement', // 推荐 — 根据 action 和 role 解析目标元素
  'getResultSummary',     // 推荐 — 返回页面结果摘要
  'getResultEvidence',    // 可选 — 返回页面结果证据
  'loadBuiltinAsset',     // 可选 — 加载内置素材
  'uploadUserAsset',      // 可选 — 上传用户素材
  'setField',             // 可选 — 设置表单字段
  'triggerButton',        // 可选 — 触发按钮
  'resetTask'             // 可选 — 重置任务状态
])

/** 必须实现的方法集合（用于校验） */
const REQUIRED_METHODS = ['getElement']

/**
 * 校验 page context 是否满足标准接口的最低要求。
 *
 * 当前仅强制要求 getElement 方法。校验通过返回 true，
 * 校验失败抛出包含具体缺失信息的 Error。
 *
 * @param {Object} context - 待校验的页面上下文对象
 * @param {string} pageKey - 页面标识，用于错误提示定位
 * @returns {true} 校验通过始终返回 true
 * @throws {Error} context 为空或缺少必需方法时抛出
 */
export function validatePageContext(context, pageKey) {
  if (!context || typeof context !== 'object') {
    throw new Error(`[PageContext] 页面上下文不存在或类型错误: ${pageKey}`)
  }

  const missing = REQUIRED_METHODS.filter(
    (method) => typeof context[method] !== 'function'
  )

  if (missing.length > 0) {
    throw new Error(
      `[PageContext] 页面上下文 '${pageKey}' 缺少必需方法: ${missing.join(', ')}`
    )
  }

  return true
}

/**
 * 获取页面上下文已实现的标准方法列表。
 * 用于能力发现——了解某个页面支持哪些操作。
 *
 * @param {Object} context - 页面上下文对象
 * @returns {string[]} 已实现的标准方法名数组
 */
export function getImplementedMethods(context) {
  if (!context || typeof context !== 'object') {
    return []
  }
  return PAGE_CONTEXT_METHODS.filter(
    (method) => typeof context[method] === 'function'
  )
}

/**
 * Agent 页面上下文注册表
 *
 * 管理所有已注册页面的上下文对象。
 * Phase 0 增强: 注册时校验接口合规性，支持能力元数据查询。
 */

import { validatePageContext, getImplementedMethods } from '../contracts/pageContextInterface.js'

const pageContexts = new Map()

/**
 * 注册页面上下文
 * @param {string} pageKey - 页面唯一标识
 * @param {Object} context - 页面上下文对象（必须实现 getElement）
 */
export function registerAgentPageContext(pageKey, context) {
  if (typeof pageKey !== 'string' || !pageKey.trim()) {
    throw new Error('页面上下文必须提供有效的 pageKey')
  }
  validatePageContext(context, pageKey)
  pageContexts.set(pageKey, context)
}

/**
 * 注销页面上下文
 * @param {string} pageKey - 页面唯一标识
 */
export function unregisterAgentPageContext(pageKey) {
  pageContexts.delete(pageKey)
}

/**
 * 获取页面上下文
 * @param {string} pageKey - 页面唯一标识
 * @returns {Object|null} 页面上下文对象
 */
export function getAgentPageContext(pageKey) {
  return pageContexts.get(pageKey) || null
}

/**
 * 获取所有已注册的页面 key 列表
 * @returns {string[]}
 */
export function getRegisteredPageKeys() {
  return Array.from(pageContexts.keys())
}

/**
 * 查询指定页面已实现的标准方法
 * 用于能力发现——了解某个页面支持哪些操作
 * @param {string} pageKey - 页面唯一标识
 * @returns {string[]} 已实现的方法名数组，页面未注册则返回空数组
 */
export function getPageCapabilities(pageKey) {
  const context = pageContexts.get(pageKey)
  if (!context) {
    return []
  }
  return getImplementedMethods(context)
}

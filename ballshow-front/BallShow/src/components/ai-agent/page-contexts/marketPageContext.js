/**
 * 球鞋市场页面上下文 (market)
 *
 * 为 market/index.vue 提供 Agent 操作接口。
 * 支持: Tab 切换、打开发布弹窗、读取当前状态
 */

import { findAgentElement } from '../support/agentDomUtils.js'
import { resolveActionLookupKey } from '../support/resolveActionTarget.js'

/**
 * 创建球鞋市场页面上下文
 *
 * @param {Object} deps - 页面暴露的响应式引用
 * @param {import('vue').Ref} deps.rootRef - 页面根元素引用
 * @param {import('vue').Ref<string>} deps.activeTab - 当前激活的 Tab
 * @param {function} deps.switchTab - 切换 Tab 方法
 * @param {import('vue').Ref} deps.shopTabRef - 商城 Tab 组件引用
 * @param {import('vue').Ref} deps.publishTabRef - 发布 Tab 组件引用
 * @param {import('vue').Ref} deps.tradeTabRef - 交易 Tab 组件引用
 * @param {function} deps.openPublish - 打开发布弹窗
 * @param {import('vue').Ref<boolean>} deps.detailVisible - 详情弹窗可见性
 * @param {import('vue').Ref<boolean>} deps.publishVisible - 发布弹窗可见性
 */
export function createMarketPageContext({
  rootRef,
  activeTab,
  switchTab,
  shopTabRef,
  publishTabRef,
  tradeTabRef,
  openPublish,
  detailVisible,
  publishVisible
}) {
  return {
    getElement(elementKey) {
      return findAgentElement(rootRef, elementKey)
    },

    resolveActionElement(action) {
      const targetKey = resolveActionLookupKey(action)
      if (!targetKey) return null
      return findAgentElement(rootRef, targetKey)
    },

    /**
     * 返回当前市场页面状态摘要
     */
    getResultSummary() {
      return {
        activeTab: activeTab?.value || 'shop',
        detailVisible: !!detailVisible?.value,
        publishVisible: !!publishVisible?.value
      }
    },

    /**
     * 设置页面字段值
     */
    async setField(fieldKey, value) {
      if (fieldKey !== 'active-tab' && fieldKey !== 'activeTab') {
        throw new Error(`不支持的球鞋市场字段: ${fieldKey}`)
      }
      const validTabs = ['shop', 'publish', 'trades', 'verify', 'lookbook']
      if (!validTabs.includes(value)) {
        throw new Error(`不支持的球鞋市场页签: ${value}`)
      }
      switchTab?.(value)
    },

    /**
     * 触发按钮操作
     */
    async triggerButton(buttonKey) {
      if (buttonKey === 'publish-button' || buttonKey === 'publish') {
        openPublish?.()
      } else if (buttonKey === 'refresh-shop') {
        shopTabRef?.value?.fetchShoes?.()
      } else if (buttonKey === 'refresh-trades') {
        tradeTabRef?.value?.fetchTrades?.()
      } else if (buttonKey === 'refresh-publish') {
        publishTabRef?.value?.fetchMyShoes?.()
      } else if (buttonKey?.startsWith('switch-tab-')) {
        const tab = buttonKey.replace('switch-tab-', '')
        await this.setField('active-tab', tab)
      } else {
        throw new Error(`不支持的球鞋市场操作: ${buttonKey}`)
      }
    },

    /**
     * 重置任务状态
     */
    async resetTask() {
      switchTab?.('shop')
    }
  }
}

import { findAgentElement } from '../support/agentDomUtils.js'
import { resolveActionLookupKey } from '../support/resolveActionTarget.js'

export function createHomePageContext({ rootRef }) {
  return {
    getElement(elementKey) {
      return findAgentElement(rootRef, elementKey)
    },

    resolveActionElement(action) {
      const elementKey = resolveActionLookupKey(action)
      return elementKey ? this.getElement(elementKey) : null
    },

    async triggerButton(buttonKey) {
      const triggerElement = this.getElement(buttonKey || 'workspace-start-highlight')
      if (!triggerElement || typeof triggerElement.click !== 'function') {
        throw new Error('未找到工作台操作入口')
      }
      triggerElement.click()
    }
  }
}

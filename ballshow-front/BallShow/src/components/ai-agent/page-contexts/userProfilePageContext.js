import { findAgentElement } from '../support/agentDomUtils.js'

export function createUserProfilePageContext({ rootRef }) {
  return {
    getElement(elementKey) {
      return findAgentElement(rootRef, elementKey)
    }
  }
}

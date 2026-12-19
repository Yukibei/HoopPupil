import { findAgentElement } from '../../support/agentDomUtils.js'

function toList(values) {
  if (Array.isArray(values)) {
    return values.filter(Boolean)
  }
  return values ? [values] : []
}

export function resolveScopedAgentElement(
  rootRef,
  {
    scopeKey = '',
    roleNames = [],
    nestedSelectors = [],
    fallbackToScope = true
  } = {}
) {
  const scopeElement = scopeKey ? findAgentElement(rootRef, scopeKey) : null
  if (!scopeElement) {
    return null
  }

  for (const roleName of toList(roleNames)) {
    const roleElement = scopeElement.querySelector?.(`[data-agent-role="${roleName}"]`)
    if (roleElement) {
      return roleElement
    }
  }

  for (const selector of toList(nestedSelectors)) {
    const nestedElement = scopeElement.querySelector?.(selector)
    if (nestedElement) {
      return nestedElement
    }
  }

  return fallbackToScope ? scopeElement : null
}

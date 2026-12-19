export function getRootElement(rootRef) {
  return rootRef?.value || null
}

export function findAgentElement(rootRef, elementKey) {
  const root = getRootElement(rootRef)
  if (!root || !elementKey) return null
  return root.querySelector(`[data-agent-key="${elementKey}"]`)
}

function toSelectorList(selectors) {
  if (Array.isArray(selectors)) {
    return selectors.filter(Boolean)
  }
  return selectors ? [selectors] : []
}

export function findAgentElementWithin(rootRef, elementKey, selectors = []) {
  const baseElement = findAgentElement(rootRef, elementKey)
  if (!baseElement) {
    return null
  }

  for (const selector of toSelectorList(selectors)) {
    const nestedElement = baseElement.querySelector?.(selector)
    if (nestedElement) {
      return nestedElement
    }
  }

  return baseElement
}

export function findRootElementBySelector(rootRef, selectors = []) {
  const root = getRootElement(rootRef)
  if (!root) {
    return null
  }

  for (const selector of toSelectorList(selectors)) {
    const matchedElement = root.querySelector?.(selector)
    if (matchedElement) {
      return matchedElement
    }
  }

  return null
}

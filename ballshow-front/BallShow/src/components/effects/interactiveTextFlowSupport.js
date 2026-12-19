function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export function estimateTextFlowHeight(paragraphs, width) {
  const safeWidth = Math.max(320, Number(width) || 700)
  const text = Array.isArray(paragraphs) ? paragraphs.join(' ') : ''
  const totalChars = text.replace(/\s+/g, '').length
  const paragraphCount = Array.isArray(paragraphs) && paragraphs.length ? paragraphs.length : 1
  const lineHeight = safeWidth < 720 ? 23 : 25
  const usableWidth = Math.max(248, safeWidth - (safeWidth < 720 ? 32 : 64))
  const averageCharWidth = safeWidth < 720 ? 12.8 : 14.2
  const charsPerLine = Math.max(16, Math.floor(usableWidth / averageCharWidth))
  const estimatedLines = Math.max(
    3,
    Math.ceil(totalChars / charsPerLine) + Math.max(0, paragraphCount - 1)
  )
  const chromeHeight = safeWidth < 720 ? 96 : 104

  return clamp(estimatedLines * lineHeight + chromeHeight, 240, 1600)
}

export function resolveTextFlowHeight(options = {}) {
  const {
    baseHeight = 240,
    currentHeight = 0,
    contentBottom = 0,
    hasObstruction = false,
    lineHeight = 24,
    voidRatio = 0,
    width = 700,
  } = options
  const safeBase = Math.max(240, Number(baseHeight) || 240)
  const safeCurrent = Math.max(0, Number(currentHeight) || 0)
  const safeContentBottom = Math.max(0, Number(contentBottom) || 0)

  if (!safeContentBottom) {
    return safeBase
  }

  const bottomPadding = width < 720 ? 52 : 68
  const edgeThreshold = Math.max((Number(lineHeight) || 24) * 1.2, 28)
  const obstructionBoost = hasObstruction ? Math.max(96, Math.round((Number(voidRatio) || 0) * 6)) : 0
  const desiredHeight = safeContentBottom + bottomPadding + obstructionBoost

  if (safeCurrent && safeContentBottom < safeCurrent - edgeThreshold) {
    return clamp(Math.max(safeBase, desiredHeight), 240, 2800)
  }

  return clamp(Math.max(safeBase, safeCurrent, desiredHeight), 240, 2800)
}

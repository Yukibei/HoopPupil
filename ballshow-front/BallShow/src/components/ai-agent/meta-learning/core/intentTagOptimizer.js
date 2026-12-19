function normalizeString(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : ''
}

function unique(values) {
  return [...new Set(values.filter(Boolean))]
}

function extractIntentCandidates(text) {
  const cleaned = normalizeString(text)
    .replace(/^(帮我|请|麻烦|我想|我想要|我要|帮忙|帮我把)/, '')
    .replace(/[，。！？,.!?:：]/g, ' ')
    .trim()

  if (!cleaned) {
    return []
  }

  const fragments = cleaned
    .split(/\s+/)
    .map((item) => item.trim())
    .filter((item) => item.length >= 2 && item.length <= 16)

  if (cleaned.length >= 2 && cleaned.length <= 12) {
    fragments.unshift(cleaned)
  }

  return unique(fragments)
}

function buildManifestIndex(manifests) {
  const index = new Map()
  for (const manifest of Array.isArray(manifests) ? manifests : []) {
    if (!manifest?.pageKey) {
      continue
    }
    index.set(manifest.pageKey, {
      pageKey: manifest.pageKey,
      title: manifest.title || manifest.pageKey,
      intentTags: Array.isArray(manifest.intentTags) ? manifest.intentTags : []
    })
  }
  return index
}

function clampConfidence(value) {
  return Math.max(0.1, Math.min(0.99, Number(value.toFixed(2))))
}

function buildAdditionRecommendations(pageId, pageInfo, stats, options) {
  const currentTags = new Set(pageInfo.intentTags.map((tag) => tag.toLowerCase()))
  const recommendations = []

  for (const [tag, tagStats] of stats.entries()) {
    if (currentTags.has(tag.toLowerCase())) {
      continue
    }
    if (tagStats.support < options.minSupport || tagStats.successRate < options.minSuccessRate) {
      continue
    }
    recommendations.push({
      pageId,
      pageTitle: pageInfo.title,
      tag,
      action: 'add',
      support: tagStats.support,
      currentWeight: 0,
      suggestedWeight: Number((0.4 + (tagStats.successRate * 0.6)).toFixed(2)),
      confidence: clampConfidence((tagStats.successRate * 0.7) + Math.min(tagStats.support / 10, 0.25)),
      successRate: tagStats.successRate,
      examples: [...tagStats.examples].slice(0, 3)
    })
  }

  return recommendations
}

function buildExistingTagRecommendations(pageId, pageInfo, replayDataset, options) {
  const recommendations = []
  for (const tag of pageInfo.intentTags) {
    const related = replayDataset.filter((item) => {
      const text = normalizeString(item.finalPrompt || item.sourcePrompt).toLowerCase()
      return item.chosenPageId === pageId && text.includes(tag.toLowerCase())
    })
    if (related.length < options.minSupport) {
      continue
    }

    const successCount = related.filter((item) => item.positiveOutcome).length
    const failureCount = related.length - successCount
    const successRate = successCount / related.length
    const examples = related.map((item) => item.finalPrompt).filter(Boolean).slice(0, 3)

    if (failureCount >= successCount + 2 && successRate < 0.4) {
      recommendations.push({
        pageId,
        pageTitle: pageInfo.title,
        tag,
        action: 'remove',
        support: related.length,
        currentWeight: 1,
        suggestedWeight: 0,
        confidence: clampConfidence(0.45 + (failureCount / related.length) * 0.4),
        successRate,
        examples
      })
      continue
    }

    if (successRate < 0.7) {
      recommendations.push({
        pageId,
        pageTitle: pageInfo.title,
        tag,
        action: 'reweight',
        support: related.length,
        currentWeight: 1,
        suggestedWeight: Number((0.45 + successRate * 0.4).toFixed(2)),
        confidence: clampConfidence(0.35 + (1 - successRate) * 0.4),
        successRate,
        examples
      })
    }
  }
  return recommendations
}

export function recommendIntentTagAdjustments(replayDataset, manifests, rawOptions = {}) {
  const options = {
    minSupport: Number.isFinite(rawOptions?.minSupport) ? rawOptions.minSupport : 3,
    minSuccessRate: Number.isFinite(rawOptions?.minSuccessRate) ? rawOptions.minSuccessRate : 0.7
  }
  const manifestIndex = buildManifestIndex(manifests)
  const recommendations = []

  for (const [pageId, pageInfo] of manifestIndex.entries()) {
    const positiveSamples = (Array.isArray(replayDataset) ? replayDataset : []).filter(
      (item) => item.finalPageId === pageId && item.positiveOutcome
    )

    const tagStats = new Map()
    for (const sample of positiveSamples) {
      const candidates = extractIntentCandidates(sample.finalPrompt || sample.sourcePrompt)
      for (const tag of candidates) {
        if (!tagStats.has(tag)) {
          tagStats.set(tag, {
            support: 0,
            success: 0,
            successRate: 0,
            examples: new Set()
          })
        }
        const current = tagStats.get(tag)
        current.support += 1
        current.success += sample.positiveOutcome ? 1 : 0
        current.successRate = current.success / current.support
        current.examples.add(sample.finalPrompt || sample.sourcePrompt)
      }
    }

    recommendations.push(
      ...buildAdditionRecommendations(pageId, pageInfo, tagStats, options),
      ...buildExistingTagRecommendations(pageId, pageInfo, replayDataset, options)
    )
  }

  return recommendations.sort((left, right) => {
    if (right.confidence !== left.confidence) {
      return right.confidence - left.confidence
    }
    return right.support - left.support
  })
}

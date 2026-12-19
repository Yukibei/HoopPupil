function normalizeString(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function createPatchId(pageId, target, operation, suffix) {
  return [
    'patch',
    normalizeString(pageId, 'unknown'),
    target,
    operation,
    suffix
  ].join('-')
}

function clampConfidence(value) {
  return Math.max(0.1, Math.min(0.99, Number(value.toFixed(2))))
}

function buildIntentTagPatch(recommendation, manifestByPage) {
  const manifest = manifestByPage.get(recommendation.pageId)
  const beforeTags = Array.isArray(manifest?.intentTags) ? manifest.intentTags : []
  const afterTags = recommendation.action === 'add'
    ? [...new Set([...beforeTags, recommendation.tag])]
    : beforeTags.filter((tag) => tag !== recommendation.tag)

  return {
    patchId: createPatchId(recommendation.pageId, 'intentTags', recommendation.action, recommendation.tag),
    pageId: recommendation.pageId,
    target: 'intentTags',
    operation: recommendation.action,
    before: recommendation.action === 'reweight'
      ? { tag: recommendation.tag, weight: recommendation.currentWeight }
      : beforeTags,
    after: recommendation.action === 'reweight'
      ? { tag: recommendation.tag, weight: recommendation.suggestedWeight }
      : afterTags,
    confidence: clampConfidence(recommendation.confidence),
    evidence: {
      traceCount: recommendation.support,
      successRateBefore: Number(recommendation.successRate.toFixed(3)),
      successRateAfter: Number(Math.min(0.99, recommendation.successRate + 0.08).toFixed(3)),
      examples: recommendation.examples.slice(0, 3)
    },
    status: 'pending',
    rollback: recommendation.action === 'reweight'
      ? { tag: recommendation.tag, weight: recommendation.currentWeight }
      : beforeTags
  }
}

function buildScriptPatch(report) {
  const hotspot = report.failureHotspots[0]
  if (!hotspot || report.runCount < 3 || hotspot.failureCount < 2) {
    return null
  }

  return {
    patchId: createPatchId(report.pageId || report.scriptId, 'scenarios', 'rewrite', report.scriptId),
    pageId: report.pageId || report.scriptId,
    target: 'scenarios',
    operation: 'rewrite',
    before: {
      scriptId: report.scriptId,
      hotspotStepId: hotspot.stepId,
      successRate: Number(report.successRate.toFixed(3))
    },
    after: {
      scriptId: report.scriptId,
      hotspotStepId: hotspot.stepId,
      recommendedChange: hotspot.failureRate >= 0.5 ? 'split-step-and-add-guard' : 'add-retry-and-better-selector',
      retryBudget: hotspot.failureRate >= 0.5 ? 2 : 1
    },
    confidence: clampConfidence((1 - report.successRate) * 0.6 + hotspot.failureRate * 0.3),
    evidence: {
      traceCount: report.runCount,
      successRateBefore: Number(report.successRate.toFixed(3)),
      successRateAfter: Number(Math.min(0.99, report.successRate + 0.12).toFixed(3)),
      examples: hotspot.examples.slice(0, 3)
    },
    status: 'pending',
    rollback: {
      scriptId: report.scriptId,
      hotspotStepId: hotspot.stepId
    }
  }
}

function buildCapabilityRankingPatches(replayDataset) {
  const pageStats = new Map()
  for (const sample of Array.isArray(replayDataset) ? replayDataset : []) {
    if (!sample.finalPageId) {
      continue
    }
    if (!pageStats.has(sample.finalPageId)) {
      pageStats.set(sample.finalPageId, {
        pageId: sample.finalPageId,
        support: 0,
        successCount: 0,
        latencyMs: 0,
        examples: []
      })
    }
    const current = pageStats.get(sample.finalPageId)
    current.support += 1
    current.successCount += sample.positiveOutcome ? 1 : 0
    current.latencyMs += sample.totalLatencyMs
    if (current.examples.length < 3 && sample.finalPrompt) {
      current.examples.push(sample.finalPrompt)
    }
  }

  return [...pageStats.values()]
    .filter((item) => item.support >= 3)
    .map((item) => {
      const successRate = item.successCount / item.support
      const routingWeight = Number((0.35 + successRate * 0.65).toFixed(2))
      return {
        patchId: createPatchId(item.pageId, 'capabilities', 'reweight', 'routing'),
        pageId: item.pageId,
        target: 'capabilities',
        operation: 'reweight',
        before: {
          routingWeight: 1
        },
        after: {
          routingWeight
        },
        confidence: clampConfidence(successRate * 0.65 + Math.min(item.support / 10, 0.25)),
        evidence: {
          traceCount: item.support,
          successRateBefore: Number(successRate.toFixed(3)),
          successRateAfter: Number(Math.min(0.99, successRate + 0.05).toFixed(3)),
          examples: item.examples
        },
        status: 'pending',
        rollback: {
          routingWeight: 1
        }
      }
    })
}

export function generateManifestPatches({
  manifests = [],
  replayDataset = [],
  intentTagRecommendations = [],
  scriptReports = []
}) {
  const manifestByPage = new Map(
    (Array.isArray(manifests) ? manifests : []).map((manifest) => [manifest.pageKey, manifest])
  )

  const patches = [
    ...intentTagRecommendations
      .filter((recommendation) => recommendation.support >= 3)
      .map((recommendation) => buildIntentTagPatch(recommendation, manifestByPage)),
    ...scriptReports
      .map((report) => buildScriptPatch(report))
      .filter(Boolean),
    ...buildCapabilityRankingPatches(replayDataset)
  ]

  return patches.sort((left, right) => {
    if (right.confidence !== left.confidence) {
      return right.confidence - left.confidence
    }
    return right.evidence.traceCount - left.evidence.traceCount
  })
}

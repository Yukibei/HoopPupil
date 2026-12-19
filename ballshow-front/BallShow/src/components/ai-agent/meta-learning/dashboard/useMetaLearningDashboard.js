import { computed, unref } from 'vue'

import { buildReplayBaselineStats, buildReplayDataset } from '../core/replayDatasetBuilder.js'

function toArray(value) {
  return Array.isArray(value) ? value : []
}

function sortBySupport(left, right) {
  if (right.successCount !== left.successCount) {
    return right.successCount - left.successCount
  }
  return right.total - left.total
}

function buildPageLeaderboard(replayDataset) {
  const stats = new Map()
  for (const sample of replayDataset) {
    const pageId = sample.finalPageId || sample.chosenPageId
    if (!pageId) {
      continue
    }
    if (!stats.has(pageId)) {
      stats.set(pageId, {
        pageId,
        total: 0,
        successCount: 0,
        averageLatencyMs: 0
      })
    }
    const current = stats.get(pageId)
    current.total += 1
    current.successCount += sample.positiveOutcome ? 1 : 0
    current.averageLatencyMs += sample.totalLatencyMs
  }
  return [...stats.values()]
    .map((item) => ({
      ...item,
      successRate: item.total > 0 ? item.successCount / item.total : 0,
      averageLatencyMs: item.total > 0 ? item.averageLatencyMs / item.total : 0
    }))
    .sort(sortBySupport)
}

function buildPatchSummary(patches) {
  const summary = {
    pending: 0,
    approved: 0,
    rejected: 0,
    applied: 0
  }
  for (const patch of patches) {
    if (summary[patch.status] !== undefined) {
      summary[patch.status] += 1
    }
  }
  return summary
}

export function buildMetaLearningDashboardModel(source) {
  const manifests = toArray(source?.manifests)
  const patches = toArray(source?.patches)
  const scriptReports = toArray(source?.scriptReports)
  const replayDataset = toArray(source?.replayDataset).length > 0
    ? toArray(source?.replayDataset)
    : buildReplayDataset(toArray(source?.events), manifests)

  const baseline = buildReplayBaselineStats(replayDataset)
  const pageLeaderboard = buildPageLeaderboard(replayDataset)

  return {
    overview: [
      {
        key: 'top1Accuracy',
        label: 'Top-1 命中率',
        value: `${(baseline.top1Accuracy * 100).toFixed(1)}%`
      },
      {
        key: 'lowFrequencyCoverage',
        label: '低频说法覆盖率',
        value: `${(baseline.lowFrequencyCoverage * 100).toFixed(1)}%`
      },
      {
        key: 'correctionRate',
        label: '用户纠正率',
        value: `${(baseline.correctionRate * 100).toFixed(1)}%`
      },
      {
        key: 'averageLatencyMs',
        label: '平均耗时',
        value: `${baseline.averageLatencyMs.toFixed(0)} ms`
      }
    ],
    patchSummary: buildPatchSummary(patches),
    pageLeaderboard,
    scriptWarnings: [...scriptReports]
      .filter((item) => item.runCount >= 3)
      .sort((left, right) => left.successRate - right.successRate)
      .slice(0, 5),
    pendingPatches: patches
      .filter((patch) => patch.status === 'pending')
      .sort((left, right) => right.confidence - left.confidence)
      .slice(0, 5)
  }
}

export function useMetaLearningDashboard(source) {
  return computed(() => buildMetaLearningDashboardModel(unref(source)))
}

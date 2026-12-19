import { normalizeMetaLearningEventBatch } from './eventSchema.js'

function normalizeString(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : ''
}

function sortByTimestamp(left, right) {
  return new Date(left.timestamp).getTime() - new Date(right.timestamp).getTime()
}

function buildRunKey(event) {
  return `${normalizeString(event.traceId)}::${normalizeString(event.scriptId)}`
}

function ensureStep(run, stepId) {
  if (!run.steps.has(stepId)) {
    run.steps.set(stepId, {
      stepId,
      attempts: 0,
      successCount: 0,
      failureCount: 0,
      totalLatencyMs: 0,
      examples: new Set()
    })
  }
  return run.steps.get(stepId)
}

export function analyzeScriptSuccess(events) {
  const normalizedEvents = normalizeMetaLearningEventBatch(events).sort(sortByTimestamp)
  const runs = new Map()

  for (const event of normalizedEvents) {
    if (!event.scriptId) {
      continue
    }
    const runKey = buildRunKey(event)
    if (!runs.has(runKey)) {
      runs.set(runKey, {
        scriptId: event.scriptId,
        pageId: event.pageId || event.chosenPageId || null,
        traceId: event.traceId,
        prompt: event.correctedPrompt || event.userPrompt || '',
        success: null,
        startedAt: event.timestamp,
        endedAt: event.timestamp,
        steps: new Map()
      })
    }
    const run = runs.get(runKey)
    run.endedAt = event.timestamp
    run.pageId = run.pageId || event.pageId || event.chosenPageId || null
    run.prompt = run.prompt || event.correctedPrompt || event.userPrompt || ''

    if (event.eventType === 'script.completed') {
      run.success = Boolean(event.success)
    }

    const stepId = normalizeString(event.scriptStepId)
    if (!stepId) {
      continue
    }

    const step = ensureStep(run, stepId)
    step.attempts += 1
    step.totalLatencyMs += event.latencyMs || 0
    if (event.success) {
      step.successCount += 1
    } else {
      step.failureCount += 1
    }
    if (run.prompt) {
      step.examples.add(run.prompt)
    }
  }

  const reportByScript = new Map()
  for (const run of runs.values()) {
    if (!reportByScript.has(run.scriptId)) {
      reportByScript.set(run.scriptId, {
        scriptId: run.scriptId,
        pageId: run.pageId,
        runCount: 0,
        successCount: 0,
        averageLatencyMs: 0,
        failureHotspots: [],
        slowestStepId: null
      })
    }

    const report = reportByScript.get(run.scriptId)
    const durationMs = new Date(run.endedAt).getTime() - new Date(run.startedAt).getTime()
    report.runCount += 1
    report.successCount += run.success ? 1 : 0
    report.averageLatencyMs += Math.max(durationMs, 0)

    for (const step of run.steps.values()) {
      report.failureHotspots.push({
        stepId: step.stepId,
        attempts: step.attempts,
        successCount: step.successCount,
        failureCount: step.failureCount,
        failureRate: step.attempts > 0 ? step.failureCount / step.attempts : 0,
        averageLatencyMs: step.attempts > 0 ? step.totalLatencyMs / step.attempts : 0,
        examples: [...step.examples].slice(0, 3)
      })
    }
  }

  return [...reportByScript.values()].map((report) => {
    const mergedHotspots = new Map()
    for (const hotspot of report.failureHotspots) {
      if (!mergedHotspots.has(hotspot.stepId)) {
        mergedHotspots.set(hotspot.stepId, {
          ...hotspot,
          examples: [...hotspot.examples]
        })
        continue
      }

      const current = mergedHotspots.get(hotspot.stepId)
      current.attempts += hotspot.attempts
      current.successCount += hotspot.successCount
      current.failureCount += hotspot.failureCount
      current.averageLatencyMs += hotspot.averageLatencyMs * hotspot.attempts
      current.examples = [...new Set([...current.examples, ...hotspot.examples])].slice(0, 3)
    }

    const failureHotspots = [...mergedHotspots.values()].map((item) => ({
      ...item,
      failureRate: item.attempts > 0 ? item.failureCount / item.attempts : 0,
      averageLatencyMs: item.attempts > 0 ? item.averageLatencyMs / item.attempts : 0
    })).sort((left, right) => {
      if (right.failureRate !== left.failureRate) {
        return right.failureRate - left.failureRate
      }
      return right.failureCount - left.failureCount
    })

    const slowestStep = [...failureHotspots].sort(
      (left, right) => right.averageLatencyMs - left.averageLatencyMs
    )[0]

    return {
      scriptId: report.scriptId,
      pageId: report.pageId,
      runCount: report.runCount,
      successRate: report.runCount > 0 ? report.successCount / report.runCount : 0,
      averageLatencyMs: report.runCount > 0 ? report.averageLatencyMs / report.runCount : 0,
      failureHotspots,
      slowestStepId: slowestStep?.stepId || null
    }
  })
}

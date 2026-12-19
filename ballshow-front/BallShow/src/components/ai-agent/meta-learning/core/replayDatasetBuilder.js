import {
  normalizeMetaLearningEventBatch
} from './eventSchema.js'

function sortByTimestamp(left, right) {
  return new Date(left.timestamp).getTime() - new Date(right.timestamp).getTime()
}

function normalizeString(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : ''
}

function unique(values) {
  return [...new Set(values.filter(Boolean))]
}

function buildManifestIndex(manifests) {
  const index = new Map()
  for (const manifest of Array.isArray(manifests) ? manifests : []) {
    if (!manifest?.pageKey) {
      continue
    }
    index.set(manifest.pageKey, {
      pageKey: manifest.pageKey,
      route: manifest.route || '',
      title: manifest.title || manifest.pageKey,
      intentTags: Array.isArray(manifest.intentTags) ? manifest.intentTags : []
    })
  }
  return index
}

function buildTraceKey(event) {
  return normalizeString(event.traceId) || normalizeString(event.sessionId) || normalizeString(event.eventId)
}

function buildPromptFrequency(dataset) {
  const frequency = new Map()
  for (const item of dataset) {
    const key = normalizeString(item.finalPrompt).toLowerCase()
    if (!key) {
      continue
    }
    frequency.set(key, (frequency.get(key) || 0) + 1)
  }
  return frequency
}

function buildReplaySample(traceEvents, manifestIndex) {
  const orderedEvents = [...traceEvents].sort(sortByTimestamp)
  const firstIntentEvent = orderedEvents.find((event) => event.userPrompt)
  if (!firstIntentEvent) {
    return null
  }

  const correctionEvents = orderedEvents.filter((event) => event.eventType === 'intent.corrected')
  const finalRoutingEvent = [...orderedEvents].reverse().find((event) => event.pageId || event.chosenPageId)
  const completionEvent = [...orderedEvents].reverse().find((event) => event.eventType === 'script.completed')
  const actionEvents = orderedEvents.filter(
    (event) => event.eventType.startsWith('action.') || event.eventType === 'script.step'
  )

  const successCount = actionEvents.filter((event) => event.success).length
  const failureCount = actionEvents.filter((event) => !event.success).length
  const totalLatencyMs = orderedEvents.reduce((sum, event) => sum + (event.latencyMs || 0), 0)
  const matchedPageIds = unique(orderedEvents.flatMap((event) => [
    ...(event.matchedPageIds || []),
    event.chosenPageId,
    event.pageId
  ]))
  const finalPageId = normalizeString(finalRoutingEvent?.pageId || finalRoutingEvent?.chosenPageId)
  const finalPrompt = normalizeString(correctionEvents.at(-1)?.correctedPrompt || firstIntentEvent.userPrompt)

  const positiveOutcome = completionEvent
    ? Boolean(completionEvent.success)
    : successCount > 0 && failureCount === 0

  return {
    sampleId: `replay-${buildTraceKey(firstIntentEvent)}`,
    sessionId: firstIntentEvent.sessionId,
    traceId: firstIntentEvent.traceId,
    sourcePrompt: firstIntentEvent.userPrompt,
    finalPrompt,
    correctedPrompt: normalizeString(correctionEvents.at(-1)?.correctedPrompt) || null,
    chosenPageId: normalizeString(firstIntentEvent.chosenPageId || firstIntentEvent.pageId) || null,
    finalPageId: finalPageId || null,
    matchedPageIds,
    candidatePages: matchedPageIds.map((pageId) => manifestIndex.get(pageId)).filter(Boolean),
    positiveOutcome,
    correctionCount: correctionEvents.length,
    successCount,
    failureCount,
    actionSuccessRate: successCount + failureCount > 0 ? successCount / (successCount + failureCount) : 0,
    totalLatencyMs,
    finalIntentTags: unique(orderedEvents.flatMap((event) => event.intentTags || [])),
    eventCount: orderedEvents.length
  }
}

export function buildReplayDataset(events, manifests = []) {
  const manifestIndex = buildManifestIndex(manifests)
  const normalizedEvents = normalizeMetaLearningEventBatch(events).sort(sortByTimestamp)
  const traceGroups = new Map()

  for (const event of normalizedEvents) {
    const traceKey = buildTraceKey(event)
    if (!traceGroups.has(traceKey)) {
      traceGroups.set(traceKey, [])
    }
    traceGroups.get(traceKey).push(event)
  }

  return [...traceGroups.values()]
    .map((traceEvents) => buildReplaySample(traceEvents, manifestIndex))
    .filter(Boolean)
}

export function buildReplayBaselineStats(dataset) {
  const replayDataset = Array.isArray(dataset) ? dataset : []
  if (replayDataset.length === 0) {
    return {
      totalSamples: 0,
      top1Accuracy: 0,
      correctionRate: 0,
      correctedRecoveryRate: 0,
      lowFrequencyCoverage: 0
    }
  }

  const successfulSamples = replayDataset.filter((item) => item.positiveOutcome)
  const top1Hits = replayDataset.filter((item) => item.positiveOutcome && item.correctionCount === 0)
  const correctedSamples = replayDataset.filter((item) => item.correctionCount > 0)
  const correctedSuccesses = correctedSamples.filter((item) => item.positiveOutcome)
  const promptFrequency = buildPromptFrequency(replayDataset)
  const lowFrequencySamples = replayDataset.filter(
    (item) => promptFrequency.get(normalizeString(item.finalPrompt).toLowerCase()) === 1
  )
  const lowFrequencySuccesses = lowFrequencySamples.filter((item) => item.positiveOutcome)

  return {
    totalSamples: replayDataset.length,
    top1Accuracy: top1Hits.length / replayDataset.length,
    correctionRate: correctedSamples.length / replayDataset.length,
    correctedRecoveryRate: correctedSamples.length > 0
      ? correctedSuccesses.length / correctedSamples.length
      : 0,
    lowFrequencyCoverage: lowFrequencySamples.length > 0
      ? lowFrequencySuccesses.length / lowFrequencySamples.length
      : 0,
    averageLatencyMs: successfulSamples.length > 0
      ? successfulSamples.reduce((sum, item) => sum + item.totalLatencyMs, 0) / successfulSamples.length
      : 0
  }
}

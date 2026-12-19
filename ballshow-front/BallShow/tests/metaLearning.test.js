import test from 'node:test'
import assert from 'node:assert/strict'

import { createPageManifest } from '../src/components/ai-agent/manifest/createPageManifest.js'
import {
  analyzeScriptSuccess,
  createPatchReviewStore,
  createTraceCollector,
  generateManifestPatches,
  normalizeMetaLearningEvent,
  recommendIntentTagAdjustments,
  buildReplayDataset
} from '../src/components/ai-agent/meta-learning/index.js'

function createManifests() {
  return [
    createPageManifest({
      pageKey: 'shot-chart',
      route: '/basketball/shot-chart',
      title: '投篮热图',
      description: '查看投篮热图',
      intentTags: ['热图', '投篮热图']
    }),
    createPageManifest({
      pageKey: 'scout',
      route: '/ai-pose/scout',
      title: '球探对标',
      description: '球员对标分析',
      intentTags: ['球探', '对标']
    })
  ]
}

function createSuccessfulScoutTrace(traceId, prompt, correctedPrompt = '') {
  const collector = createTraceCollector({
    sessionId: `session-${traceId}`,
    traceId
  })
  collector.recordIntentMatch({
    userPrompt: prompt,
    matchedPageIds: ['shot-chart', 'scout'],
    chosenPageId: 'scout',
    intentTags: ['球探'],
    success: true,
    latencyMs: 15
  })
  if (correctedPrompt) {
    collector.recordCorrection({
      userPrompt: prompt,
      correctedPrompt,
      previousPageId: 'shot-chart',
      nextPageId: 'scout',
      matchedPageIds: ['shot-chart', 'scout'],
      success: true,
      latencyMs: 6,
      reason: '用户纠正到球探对标'
    })
  }
  collector.recordScriptProgress({
    eventType: 'script.started',
    pageId: 'scout',
    scriptId: 'scout-analysis',
    userPrompt: correctedPrompt || prompt,
    success: true
  })
  collector.recordScriptProgress({
    eventType: 'script.step',
    pageId: 'scout',
    scriptId: 'scout-analysis',
    scriptStepId: 'upload-image',
    userPrompt: correctedPrompt || prompt,
    success: true,
    latencyMs: 320
  })
  collector.recordActionExecution({
    pageId: 'scout',
    actionId: `action-${traceId}`,
    actionType: 'trigger_button',
    scriptId: 'scout-analysis',
    scriptStepId: 'submit-btn',
    userPrompt: correctedPrompt || prompt,
    success: true,
    latencyMs: 540
  })
  collector.recordScriptProgress({
    eventType: 'script.completed',
    pageId: 'scout',
    scriptId: 'scout-analysis',
    userPrompt: correctedPrompt || prompt,
    success: true,
    latencyMs: 980
  })
  return collector.getEvents()
}

function createFailingShotChartTrace(traceId, prompt) {
  const collector = createTraceCollector({
    sessionId: `session-${traceId}`,
    traceId
  })
  collector.recordIntentMatch({
    userPrompt: prompt,
    matchedPageIds: ['shot-chart'],
    chosenPageId: 'shot-chart',
    intentTags: ['热图'],
    success: true,
    latencyMs: 10
  })
  collector.recordScriptProgress({
    eventType: 'script.started',
    pageId: 'shot-chart',
    scriptId: 'shot-chart-view',
    userPrompt: prompt,
    success: true
  })
  collector.recordScriptProgress({
    eventType: 'script.step',
    pageId: 'shot-chart',
    scriptId: 'shot-chart-view',
    scriptStepId: 'load-heatmap',
    userPrompt: prompt,
    success: false,
    latencyMs: 860
  })
  collector.recordActionExecution({
    pageId: 'shot-chart',
    actionId: `load-${traceId}`,
    actionType: 'trigger_button',
    scriptId: 'shot-chart-view',
    scriptStepId: 'load-heatmap',
    userPrompt: prompt,
    success: false,
    latencyMs: 880,
    message: '热图接口超时'
  })
  collector.recordScriptProgress({
    eventType: 'script.completed',
    pageId: 'shot-chart',
    scriptId: 'shot-chart-view',
    userPrompt: prompt,
    success: false,
    latencyMs: 1200
  })
  return collector.getEvents()
}

test('normalizeMetaLearningEvent should supply defaults and keep corrected prompt', () => {
  const event = normalizeMetaLearningEvent({
    eventType: 'intent.corrected',
    sessionId: 'session-1',
    traceId: 'trace-1',
    userPrompt: '帮我分析一下',
    correctedPrompt: '帮我做球探对标',
    corrected: true
  })

  assert.equal(event.eventType, 'intent.corrected')
  assert.equal(event.corrected, true)
  assert.equal(event.correctedPrompt, '帮我做球探对标')
  assert.equal(event.metadata.source, 'frontend-ai-agent')
})

test('buildReplayDataset should preserve corrected route and positive outcome', () => {
  const manifests = createManifests()
  const events = createSuccessfulScoutTrace('trace-a', '帮我分析一下这个球员', '帮我做球探对标')
  const dataset = buildReplayDataset(events, manifests)

  assert.equal(dataset.length, 1)
  assert.equal(dataset[0].finalPageId, 'scout')
  assert.equal(dataset[0].correctionCount, 1)
  assert.equal(dataset[0].positiveOutcome, true)
  assert.equal(dataset[0].candidatePages.length, 2)
})

test('recommendIntentTagAdjustments should suggest adding high-support new phrases', () => {
  const manifests = createManifests()
  const events = [
    ...createSuccessfulScoutTrace('trace-b1', '像谁'),
    ...createSuccessfulScoutTrace('trace-b2', '像谁'),
    ...createSuccessfulScoutTrace('trace-b3', '像谁')
  ]
  const dataset = buildReplayDataset(events, manifests)
  const recommendations = recommendIntentTagAdjustments(dataset, manifests)

  assert.ok(recommendations.some((item) =>
    item.pageId === 'scout' && item.tag === '像谁' && item.action === 'add'
  ))
})

test('analyzeScriptSuccess should locate the hottest failing step', () => {
  const events = [
    ...createFailingShotChartTrace('trace-c1', '看热图'),
    ...createFailingShotChartTrace('trace-c2', '查看热图'),
    ...createFailingShotChartTrace('trace-c3', '投篮热图')
  ]
  const reports = analyzeScriptSuccess(events)

  assert.equal(reports.length, 1)
  assert.equal(reports[0].scriptId, 'shot-chart-view')
  assert.equal(reports[0].failureHotspots[0].stepId, 'load-heatmap')
  assert.equal(reports[0].successRate, 0)
})

test('generateManifestPatches should emit pending patches with evidence', () => {
  const manifests = createManifests()
  const replayEvents = [
    ...createSuccessfulScoutTrace('trace-d1', '像谁'),
    ...createSuccessfulScoutTrace('trace-d2', '像谁'),
    ...createSuccessfulScoutTrace('trace-d3', '像谁'),
    ...createFailingShotChartTrace('trace-d4', '看热图'),
    ...createFailingShotChartTrace('trace-d5', '查看热图'),
    ...createFailingShotChartTrace('trace-d6', '投篮热图')
  ]
  const dataset = buildReplayDataset(replayEvents, manifests)
  const recommendations = recommendIntentTagAdjustments(dataset, manifests)
  const scriptReports = analyzeScriptSuccess(replayEvents)
  const patches = generateManifestPatches({
    manifests,
    replayDataset: dataset,
    intentTagRecommendations: recommendations,
    scriptReports
  })

  assert.ok(patches.length >= 2)
  assert.ok(patches.every((patch) => patch.status === 'pending'))
  assert.ok(patches.every((patch) => patch.evidence.traceCount >= 3))
})

test('createPatchReviewStore should update patch status and summary', () => {
  const store = createPatchReviewStore([
    {
      patchId: 'patch-scout-intentTags-add-像谁',
      pageId: 'scout',
      status: 'pending'
    }
  ])

  store.updateStatus('patch-scout-intentTags-add-像谁', 'approved', {
    reviewer: 'codex',
    notes: '证据充分'
  })

  assert.equal(store.getById('patch-scout-intentTags-add-像谁')?.status, 'approved')
  assert.equal(store.getStatusSummary().approved, 1)
})

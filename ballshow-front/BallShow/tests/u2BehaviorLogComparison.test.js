import test from 'node:test'
import assert from 'node:assert/strict'

import { createPageManifest } from '../src/components/ai-agent/manifest/createPageManifest.js'
import { buildAgentContext } from '../src/components/ai-agent/planner/agentPlanner.js'
import { createAgentExecutor } from '../src/components/ai-agent/useAgentExecutor.js'
import { createAgentActionRegistry } from '../src/components/ai-agent/support/agentActionRegistry.js'
import {
  analyzeScriptSuccess,
  buildReplayDataset,
  clearMetaLearningEvents,
  configureMetaLearningRuntime,
  createTraceCollector,
  flushMetaLearningRuntimeTasks,
  generateManifestPatches,
  getMetaLearningEvents,
  recommendIntentTagAdjustments
} from '../src/components/ai-agent/meta-learning/index.js'

async function resetRuntime(enabled) {
  await flushMetaLearningRuntimeTasks()
  configureMetaLearningRuntime({
    enabled,
    maxEvents: 100,
    reset: true,
    sessionId: `u2-compare-${enabled ? 'on' : 'off'}`,
    traceId: `u2-trace-${enabled ? 'on' : 'off'}`
  })
  clearMetaLearningEvents()
}

function summarizePlannerContext(context) {
  return {
    matchedCapabilities: context.matchedCapabilities || [],
    suggestedScriptKey: context.suggestedScript?.scriptKey || '',
    forceScript: Boolean(context.forceScript),
    attachmentMode: context.attachmentIntent?.mode || '',
    stepActions: (context.suggestedScript?.steps || []).map((step) => step.action)
  }
}

async function runPlannerGroup(metaLearningEnabled) {
  await resetRuntime(metaLearningEnabled)
  const cases = [
    {
      id: 'planner-shot-chart',
      output: summarizePlannerContext(buildAgentContext('帮我看投篮热图', { metaLearningEnabled }))
    },
    {
      id: 'planner-community-post',
      output: summarizePlannerContext(buildAgentContext('帮我发帖今天训练手感不错', { metaLearningEnabled }))
    },
    {
      id: 'planner-image-search',
      output: summarizePlannerContext(buildAgentContext('帮我搜索这个球员', {
        metaLearningEnabled,
        attachments: [{
          attachmentId: 'u2-image-1',
          name: 'player.png',
          kind: 'image',
          mimeType: 'image/png',
          size: 1024
        }]
      }))
    }
  ]
  await flushMetaLearningRuntimeTasks()
  return {
    cases,
    events: getMetaLearningEvents()
  }
}

function createCompareExecutor() {
  const pushes = []
  const registry = createAgentActionRegistry()
  registry.registerAdapter({
    pageKey: 'pose-match',
    route: '/ai-pose/match',
    async execute(action) {
      return {
        actionId: action.actionId,
        status: 'ok',
        message: 'adapter executed'
      }
    }
  })

  return {
    pushes,
    executor: createAgentExecutor({
      router: {
        currentRoute: { value: { path: '/' } },
        async push(route) {
          pushes.push(route)
        }
      },
      registry,
      getPageContext(pageKey) {
        return { pageKey, getElement: () => ({}) }
      }
    })
  }
}

async function runExecutorGroup(metaLearningEnabled) {
  await resetRuntime(metaLearningEnabled)
  const { executor, pushes } = createCompareExecutor()
  const results = []

  results.push(await executor.executeAction({
    actionId: 'u2-nav-shot-chart',
    kind: 'navigate',
    payload: { pageKey: 'shot-chart', route: '/basketball/shot-chart' }
  }, { metaLearningEnabled, userPrompt: '打开投篮热图' }))

  results.push(await executor.executeAction({
    actionId: 'u2-trigger-pose-match',
    kind: 'trigger_button',
    payload: { pageKey: 'pose-match', buttonKey: 'submit-button' }
  }, { metaLearningEnabled, userPrompt: '执行动作匹配' }))

  results.push(await executor.executeAction({
    actionId: 'u2-missing-page-key',
    kind: 'highlight',
    payload: { targetKey: 'result-panel' }
  }, { metaLearningEnabled, userPrompt: '高亮结果区域' }))

  await flushMetaLearningRuntimeTasks()
  return {
    output: { results, pushes },
    events: getMetaLearningEvents()
  }
}

function createScoutManifest() {
  return createPageManifest({
    pageKey: 'scout',
    route: '/ai-pose/scout',
    title: '球探对标',
    description: '球员对标分析',
    intentTags: ['球探', '对标']
  })
}

function createSuccessfulScoutTrace(traceId, prompt) {
  const collector = createTraceCollector({
    sessionId: `session-${traceId}`,
    traceId
  })
  collector.recordIntentMatch({
    userPrompt: prompt,
    matchedPageIds: ['scout'],
    chosenPageId: 'scout',
    intentTags: ['球探'],
    success: true,
    latencyMs: 12
  })
  collector.recordActionExecution({
    pageId: 'scout',
    actionId: `submit-${traceId}`,
    actionType: 'trigger_button',
    scriptId: 'scout-analysis',
    scriptStepId: 'submit-btn',
    userPrompt: prompt,
    success: true,
    latencyMs: 420
  })
  collector.recordScriptProgress({
    eventType: 'script.completed',
    pageId: 'scout',
    scriptId: 'scout-analysis',
    userPrompt: prompt,
    success: true,
    latencyMs: 780
  })
  return collector.getEvents()
}

test('U2 behavior logging should keep agent output identical when enabled or disabled', async () => {
  const plannerOff = await runPlannerGroup(false)
  const plannerOn = await runPlannerGroup(true)
  const executorOff = await runExecutorGroup(false)
  const executorOn = await runExecutorGroup(true)

  assert.deepEqual(plannerOn.cases, plannerOff.cases)
  assert.deepEqual(executorOn.output, executorOff.output)
  assert.equal(plannerOff.events.length, 0)
  assert.equal(executorOff.events.length, 0)
  assert.equal(plannerOn.events.filter((event) => event.eventType === 'intent.match').length, 3)
  assert.equal(executorOn.events.filter((event) => event.eventType.startsWith('action.')).length, 3)
})

test('U2 patch recommendation flow should emit one pending intentTags case', () => {
  const manifests = [createScoutManifest()]
  const events = [
    ...createSuccessfulScoutTrace('u2-patch-1', '像谁'),
    ...createSuccessfulScoutTrace('u2-patch-2', '像谁'),
    ...createSuccessfulScoutTrace('u2-patch-3', '像谁')
  ]
  const replayDataset = buildReplayDataset(events, manifests)
  const recommendations = recommendIntentTagAdjustments(replayDataset, manifests)
  const scriptReports = analyzeScriptSuccess(events)
  const patches = generateManifestPatches({
    manifests,
    replayDataset,
    intentTagRecommendations: recommendations,
    scriptReports
  })
  const patch = patches.find((item) => item.patchId === 'patch-scout-intentTags-add-像谁')

  assert.equal(events.length, 9)
  assert.equal(replayDataset.length, 3)
  assert.ok(recommendations.some((item) => item.pageId === 'scout' && item.tag === '像谁'))
  assert.equal(patch?.status, 'pending')
  assert.equal(patch?.operation, 'add')
  assert.deepEqual(patch?.before, ['球探', '对标'])
  assert.deepEqual(patch?.after, ['球探', '对标', '像谁'])
  assert.equal(patch?.evidence.traceCount, 3)
  assert.deepEqual(patch?.evidence.examples, ['像谁'])
})

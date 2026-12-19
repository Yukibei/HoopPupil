import test from 'node:test'
import assert from 'node:assert/strict'

import { buildAgentContext } from '../src/components/ai-agent/planner/agentPlanner.js'
import { createAgentExecutor } from '../src/components/ai-agent/useAgentExecutor.js'
import { createAgentActionRegistry } from '../src/components/ai-agent/support/agentActionRegistry.js'
import {
  clearMetaLearningEvents,
  configureMetaLearningRuntime,
  flushMetaLearningRuntimeTasks,
  getMetaLearningEvents,
  safeRecordIntentMatch
} from '../src/components/ai-agent/meta-learning/index.js'

async function resetRuntime(options = {}) {
  await flushMetaLearningRuntimeTasks()
  configureMetaLearningRuntime({
    enabled: options.enabled ?? true,
    maxEvents: 100,
    onRecord: options.onRecord || null,
    reset: true,
    sessionId: options.sessionId || 'runtime-test-session',
    traceId: options.traceId || 'runtime-test-trace'
  })
  clearMetaLearningEvents()
}

test('metaLearningRuntime should ignore records when disabled', async () => {
  await resetRuntime({ enabled: false })

  safeRecordIntentMatch({
    userPrompt: '看投篮热图',
    matchedPageIds: ['shot-chart'],
    chosenPageId: 'shot-chart',
    success: true
  })

  await flushMetaLearningRuntimeTasks()
  assert.equal(getMetaLearningEvents().length, 0)
})

test('buildAgentContext should record intent match without changing planner output', async () => {
  await resetRuntime({
    onRecord() {
      throw new Error('observer should be isolated')
    }
  })

  const context = buildAgentContext('帮我看投篮热图')
  await flushMetaLearningRuntimeTasks()

  assert.deepEqual(context.matchedCapabilities, ['shot-chart-view'])
  const event = getMetaLearningEvents().find((item) => item.eventType === 'intent.match')
  assert.equal(event?.userPrompt, '帮我看投篮热图')
  assert.equal(event?.chosenPageId, 'shot-chart')
  assert.deepEqual(event?.matchedPageIds, ['shot-chart'])
  assert.equal(event?.success, true)
})

test('createAgentExecutor should record action success and failure', async () => {
  await resetRuntime()

  const pushes = []
  const executor = createAgentExecutor({
    router: {
      currentRoute: { value: { path: '/' } },
      async push(route) {
        pushes.push(route)
      }
    },
    registry: createAgentActionRegistry()
  })

  const success = await executor.executeAction({
    actionId: 'runtime-nav',
    kind: 'navigate',
    payload: { pageKey: 'runtime-page', route: '/runtime-page' }
  }, {
    userPrompt: '打开运行时页面'
  })
  const failure = await executor.executeAction({
    actionId: 'runtime-missing-page',
    kind: 'highlight',
    payload: { targetKey: 'result-panel' }
  }, {
    userPrompt: '高亮结果'
  })
  await flushMetaLearningRuntimeTasks()

  assert.equal(success.status, 'ok')
  assert.equal(failure.status, 'failed')
  assert.deepEqual(pushes, ['/runtime-page'])

  const events = getMetaLearningEvents()
  const successEvent = events.find((item) => item.actionId === 'runtime-nav')
  const failureEvent = events.find((item) => item.actionId === 'runtime-missing-page')
  assert.equal(successEvent?.eventType, 'action.executed')
  assert.equal(successEvent?.pageId, 'runtime-page')
  assert.equal(successEvent?.actionType, 'navigate')
  assert.equal(failureEvent?.eventType, 'action.failed')
  assert.equal(failureEvent?.actionType, 'highlight')
})

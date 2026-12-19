import test from 'node:test'
import assert from 'node:assert/strict'

import {
  clearAgentActionHandler,
  clearAgentRunLifecycleCallbacks,
  dispatchAgentAction,
  finishAgentActionRun,
  setAgentActionHandler,
  setAgentRunLifecycleCallbacks
} from '../src/components/ai-agent/support/agentActionBus.js'
import { MAX_ACTIONS_PER_RUN } from '../src/components/ai-agent/policy/agentExecutionPolicy.js'

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

test('agentActionBus should dispatch by pageKey without cross-page overwrite', async () => {
  const calls = []
  clearAgentActionHandler()
  setAgentActionHandler('reid-video-search', async (action) => {
    calls.push(`reid:${action.actionId}`)
    return { status: 'ok', message: 'reid ok' }
  })
  setAgentActionHandler('pose-match', async (action) => {
    calls.push(`pose:${action.actionId}`)
    return { status: 'ok', message: 'pose ok' }
  })

  const result = await dispatchAgentAction({
    actionId: 'a2',
    kind: 'navigate',
    payload: { pageKey: 'pose-match', route: '/ai-pose/match' }
  })

  assert.deepEqual(calls, ['pose:a2'])
  assert.equal(result.status, 'ok')
  clearAgentActionHandler()
})

test('agentActionBus should fall back to default handler when pageKey handler is missing', async () => {
  const calls = []
  clearAgentActionHandler()
  setAgentActionHandler('__default__', async (action) => {
    calls.push(action.actionId)
    return { status: 'ok', message: 'default ok' }
  })

  const result = await dispatchAgentAction({
    actionId: 'a3',
    kind: 'navigate',
    payload: { route: '/basketball/ai-report' }
  })

  assert.deepEqual(calls, ['a3'])
  assert.equal(result.status, 'ok')
  clearAgentActionHandler()
})

test('agentActionBus should reject a second run while another run is active', async () => {
  clearAgentActionHandler()
  setAgentActionHandler('__default__', async () => {
    await wait(25)
    return { status: 'ok', message: 'default ok' }
  })

  const firstDispatch = dispatchAgentAction({
    actionId: 'a4',
    kind: 'navigate',
    payload: { route: '/reid/video-search', pageKey: 'reid-video-search' }
  }, { runId: 'run-1' })

  await wait(5)

  const blockedResult = await dispatchAgentAction({
    actionId: 'a5',
    kind: 'navigate',
    payload: { route: '/ai-pose/match', pageKey: 'pose-match' }
  }, { runId: 'run-2' })

  assert.equal(blockedResult.status, 'failed')
  assert.match(blockedResult.message, /动作链/)

  await firstDispatch
  finishAgentActionRun('run-1')
  clearAgentActionHandler()
})

test('agentActionBus should reject runs that exceed action count limit', async () => {
  clearAgentActionHandler()
  setAgentActionHandler('__default__', async (action) => ({
    status: 'ok',
    message: `${action.actionId} ok`
  }))

  for (let index = 1; index <= MAX_ACTIONS_PER_RUN; index += 1) {
    const result = await dispatchAgentAction({
      actionId: `ok-${index}`,
      kind: 'navigate',
      payload: { route: `/demo/${index}`, pageKey: 'reid-video-search' }
    }, { runId: 'run-8' })
    assert.equal(result.status, 'ok')
  }

  const blockedResult = await dispatchAgentAction({
    actionId: 'overflow',
    kind: 'navigate',
    payload: { route: '/overflow', pageKey: 'reid-video-search' }
  }, { runId: 'run-8' })

  assert.equal(blockedResult.status, 'failed')
  assert.match(blockedResult.message, new RegExp(String(MAX_ACTIONS_PER_RUN)))

  finishAgentActionRun('run-8')
  clearAgentActionHandler()
})

test('agentActionBus should auto release stale active run', async () => {
  clearAgentActionHandler()
  setAgentActionHandler('__default__', async (action) => ({
    status: 'ok',
    message: `${action.actionId} ok`
  }))

  const firstResult = await dispatchAgentAction({
    actionId: 'stale-1',
    kind: 'navigate',
    payload: { route: '/demo/stale', pageKey: 'reid-video-search' }
  }, { runId: 'stale-run', staleTimeoutMs: 20 })

  await wait(35)

  const secondResult = await dispatchAgentAction({
    actionId: 'fresh-1',
    kind: 'navigate',
    payload: { route: '/demo/fresh', pageKey: 'pose-match' }
  }, { runId: 'fresh-run', staleTimeoutMs: 20 })

  assert.equal(firstResult.status, 'ok')
  assert.equal(secondResult.status, 'ok')

  finishAgentActionRun('fresh-run')
  clearAgentActionHandler()
})

test('agentActionBus should await run start lifecycle before first action dispatch', async () => {
  const order = []
  clearAgentActionHandler()
  clearAgentRunLifecycleCallbacks()

  setAgentRunLifecycleCallbacks({
    async onRunStart() {
      order.push('run-start')
      await wait(20)
      order.push('run-start-ready')
    }
  })

  setAgentActionHandler('__default__', async () => {
    order.push('handler')
    return { status: 'ok', message: 'default ok' }
  })

  const result = await dispatchAgentAction({
    actionId: 'a6',
    kind: 'navigate',
    payload: { route: '/demo/video', pageKey: 'reid-video-search' }
  }, { runId: 'run-show' })

  assert.equal(result.status, 'ok')
  assert.deepEqual(order, ['run-start', 'run-start-ready', 'handler'])

  finishAgentActionRun('run-show')
  clearAgentRunLifecycleCallbacks()
  clearAgentActionHandler()
})

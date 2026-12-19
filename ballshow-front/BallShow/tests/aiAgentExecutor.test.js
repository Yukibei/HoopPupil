import test from 'node:test'
import assert from 'node:assert/strict'

import homePageAdapter from '../src/components/ai-agent/page-adapters/homePageAdapter.js'
import reidVideoSearchAdapter from '../src/components/ai-agent/page-adapters/reidVideoSearchAdapter.js'
import { createAgentExecutor } from '../src/components/ai-agent/useAgentExecutor.js'
import { createAgentActionRegistry } from '../src/components/ai-agent/support/agentActionRegistry.js'

test('createAgentExecutor should navigate with router push', async () => {
  const pushes = []
  const registry = createAgentActionRegistry()
  registry.registerAdapter({ pageKey: 'reid-video-search', route: '/reid/smart-search' })
  const executor = createAgentExecutor({
    router: {
      currentRoute: { value: { path: '/' } },
      async push(route) {
        pushes.push(route)
      }
    },
    registry
  })

  const result = await executor.executeAction({
    actionId: 'a1',
    kind: 'navigate',
    payload: { pageKey: 'reid-video-search', route: '/reid/smart-search' }
  })

  assert.deepEqual(pushes, ['/reid/smart-search'])
  assert.equal(result.status, 'ok')
})

test('createAgentExecutor should reject unregistered routes', async () => {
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

  const result = await executor.executeAction({
    actionId: 'a2',
    kind: 'navigate',
    payload: { route: '/admin/users' }
  })

  assert.deepEqual(pushes, [])
  assert.equal(result.status, 'failed')
  assert.match(result.message, /已登记页面清单/)
})

test('createAgentExecutor should execute adapter action against page context', async () => {
  const calls = []
  const registry = createAgentActionRegistry()
  registry.registerAdapter({
    pageKey: 'pose-match',
    route: '/ai-pose/match',
    async execute(action, context) {
      calls.push({ action, context })
      return {
        status: 'ok',
        message: 'adapter executed'
      }
    }
  })

  const executor = createAgentExecutor({
    router: {
      currentRoute: { value: { path: '/ai-pose/match' } },
      async push() {}
    },
    registry,
    getPageContext(pageKey) {
      return { pageKey, getElement: () => ({}) }
    }
  })

  const result = await executor.executeAction({
    actionId: 'a2',
    kind: 'highlight',
    payload: { pageKey: 'pose-match', targetKey: 'result-panel' }
  })

  assert.equal(calls.length, 1)
  assert.equal(calls[0].context.pageContext.pageKey, 'pose-match')
  assert.equal(result.status, 'ok')
})

test('createAgentExecutor should wait for late page context registration after navigation', async () => {
  let registered = false
  setTimeout(() => {
    registered = true
  }, 30)

  const registry = createAgentActionRegistry()
  registry.registerAdapter({
    pageKey: 'reid-video-search',
    route: '/reid/video-search',
    async execute(_action, context) {
      return {
        status: context.pageContext ? 'ok' : 'failed',
        message: context.pageContext ? 'page context ready' : '视频检索页面尚未就绪'
      }
    }
  })

  const executor = createAgentExecutor({
    router: {
      currentRoute: { value: { path: '/reid/video-search' } },
      async push() {}
    },
    registry,
    getPageContext() {
      return registered ? { getElement: () => ({}) } : null
    }
  })

  const result = await executor.executeAction({
    actionId: 'a2-late-context',
    kind: 'trigger_button',
    payload: { pageKey: 'reid-video-search', buttonKey: 'submit-button' }
  })

  assert.equal(result.status, 'ok')
  assert.equal(result.message, 'page context ready')
})

test('createAgentExecutor should forward execution signal to adapter', async () => {
  const controller = new AbortController()
  let observedSignal = null
  const registry = createAgentActionRegistry()
  registry.registerAdapter({
    pageKey: 'reid-video-search',
    route: '/reid/video-search',
    async execute(_action, context) {
      observedSignal = context.signal
      return {
        status: 'ok',
        message: 'signal forwarded'
      }
    }
  })

  const executor = createAgentExecutor({
    router: {
      currentRoute: { value: { path: '/reid/video-search' } },
      async push() {}
    },
    registry,
    getPageContext(pageKey) {
      return { pageKey, getElement: () => ({}) }
    }
  })

  const result = await executor.executeAction({
    actionId: 'a2-signal',
    kind: 'trigger_button',
    payload: { pageKey: 'reid-video-search', buttonKey: 'submit-button' }
  }, {
    signal: controller.signal
  })

  assert.equal(observedSignal, controller.signal)
  assert.equal(result.status, 'ok')
})

test('createAgentExecutor should move cursor to field target before set form value', async () => {
  const cursorCalls = []
  const fieldElement = { getBoundingClientRect: () => ({ left: 20, top: 30, width: 40, height: 50 }) }
  const registry = createAgentActionRegistry()
  registry.registerAdapter({
    pageKey: 'reid-video-search',
    route: '/reid/video-search',
    async execute() {
      return { status: 'ok', message: 'field updated' }
    }
  })

  const executor = createAgentExecutor({
    router: { currentRoute: { value: { path: '/reid/video-search' } }, async push() {} },
    registry,
    cursor: {
      async moveTo(element) { cursorCalls.push(['moveTo', element]) },
      async click() { cursorCalls.push(['click']) }
    },
    getPageContext() {
      return {
        getElement(key) {
          return key === 'frame-interval-select' ? fieldElement : null
        }
      }
    }
  })

  const result = await executor.executeAction({
    actionId: 'a2-field',
    kind: 'set_form_value',
    payload: { pageKey: 'reid-video-search', fieldKey: 'frame-interval-select', value: '30' }
  })

  assert.equal(result.status, 'ok')
  assert.deepEqual(cursorCalls[0], ['moveTo', fieldElement])
  assert.deepEqual(cursorCalls[1], ['click'])
})

test('createAgentExecutor should move cursor to button target before trigger button', async () => {
  const cursorCalls = []
  const buttonElement = { getBoundingClientRect: () => ({ left: 60, top: 90, width: 80, height: 36 }) }
  const registry = createAgentActionRegistry()
  registry.registerAdapter({
    pageKey: 'reid-video-search',
    route: '/reid/video-search',
    async execute() {
      return { status: 'ok', message: 'button triggered' }
    }
  })

  const executor = createAgentExecutor({
    router: { currentRoute: { value: { path: '/reid/video-search' } }, async push() {} },
    registry,
    cursor: {
      async moveTo(element) { cursorCalls.push(['moveTo', element]) },
      async click() { cursorCalls.push(['click']) }
    },
    getPageContext() {
      return {
        getElement(key) {
          return key === 'submit-button' ? buttonElement : null
        }
      }
    }
  })

  const result = await executor.executeAction({
    actionId: 'a2-button',
    kind: 'trigger_button',
    payload: { pageKey: 'reid-video-search', buttonKey: 'submit-button' }
  })

  assert.equal(result.status, 'ok')
  assert.deepEqual(cursorCalls[0], ['moveTo', buttonElement])
  assert.deepEqual(cursorCalls[1], ['click'])
})

test('createAgentExecutor should prefer page context cursor hotspot over coarse target element', async () => {
  const cursorCalls = []
  const coarseElement = { id: 'coarse-button', getBoundingClientRect: () => ({ left: 60, top: 90, width: 80, height: 36 }) }
  const hotspotElement = { id: 'hotspot-button', getBoundingClientRect: () => ({ left: 68, top: 98, width: 44, height: 24 }) }
  const registry = createAgentActionRegistry()
  registry.registerAdapter({
    pageKey: 'reid-video-search',
    route: '/reid/video-search',
    async execute() {
      return { status: 'ok', message: 'button triggered' }
    }
  })

  const executor = createAgentExecutor({
    router: { currentRoute: { value: { path: '/reid/video-search' } }, async push() {} },
    registry,
    cursor: {
      async moveTo(element) { cursorCalls.push(['moveTo', element]) },
      async click() { cursorCalls.push(['click']) }
    },
    getPageContext() {
      return {
        getElement() {
          return coarseElement
        },
        resolveActionElement(_action, role) {
          return role === 'cursor' ? hotspotElement : coarseElement
        }
      }
    }
  })

  const result = await executor.executeAction({
    actionId: 'a2-button-hotspot',
    kind: 'trigger_button',
    payload: { pageKey: 'reid-video-search', buttonKey: 'submit-button' }
  })

  assert.equal(result.status, 'ok')
  assert.deepEqual(cursorCalls[0], ['moveTo', hotspotElement])
  assert.deepEqual(cursorCalls[1], ['click'])
})

test('createAgentExecutor should fail when page adapter is missing', async () => {
  const executor = createAgentExecutor({
    router: {
      currentRoute: { value: { path: '/unknown' } },
      async push() {}
    },
    registry: createAgentActionRegistry()
  })

  const result = await executor.executeAction({
    actionId: 'a3',
    kind: 'highlight',
    payload: { pageKey: 'missing-page', targetKey: 'submit-button' }
  })

  assert.equal(result.status, 'failed')
  assert.match(result.message, /pageKey/)
})

test('reidVideoSearchAdapter should resolve highlight target from payload targetKey', async () => {
  let requestedKey = ''
  const element = {}

  const result = await reidVideoSearchAdapter.execute(
    {
      actionId: 'a4',
      kind: 'highlight',
      payload: { targetKey: 'result-panel' }
    },
    {
      pageContext: {
        getElement(key) {
          requestedKey = key || ''
          return key === 'result-panel' ? element : null
        }
      },
      highlightElement(currentElement, action, message) {
        return {
          actionId: action.actionId,
          status: currentElement ? 'ok' : 'failed',
          message
        }
      },
      scrollElementIntoView() {
        throw new Error('should not scroll when highlighting')
      }
    }
  )

  assert.equal(requestedKey, 'result-panel')
  assert.equal(result.status, 'ok')
})

test('reidVideoSearchAdapter should use spotlight target when page context exposes refined element', async () => {
  const coarseElement = { id: 'timeline-panel' }
  const spotlightElement = { id: 'timeline-list' }
  let highlightedElement = null

  const result = await reidVideoSearchAdapter.execute(
    {
      actionId: 'a4-spotlight',
      kind: 'highlight',
      payload: { targetKey: 'timeline-panel' }
    },
    {
      pageContext: {
        getElement() {
          return coarseElement
        }
      },
      resolveActionElement(_action, role) {
        return role === 'spotlight' ? spotlightElement : coarseElement
      },
      highlightElement(currentElement, action, message) {
        highlightedElement = currentElement
        return {
          actionId: action.actionId,
          status: currentElement ? 'ok' : 'failed',
          message
        }
      },
      scrollElementIntoView() {
        throw new Error('should not scroll when highlighting')
      }
    }
  )

  assert.equal(highlightedElement, spotlightElement)
  assert.equal(result.status, 'ok')
})

test('createAgentExecutor should fail when non-navigate action is missing pageKey', async () => {
  const registry = createAgentActionRegistry()
  registry.registerAdapter({
    pageKey: 'pose-match',
    route: '/ai-pose/match',
    async execute() {
      return { status: 'ok', message: 'should not execute' }
    }
  })

  const executor = createAgentExecutor({
    router: {
      currentRoute: { value: { path: '/ai-pose/match' } },
      async push() {}
    },
    registry
  })

  const result = await executor.executeAction({
    actionId: 'a5',
    kind: 'highlight',
    payload: { targetKey: 'result-panel' }
  })

  assert.equal(result.status, 'failed')
  assert.match(result.message, /pageKey/)
})

test('createAgentExecutor should fail when target action is missing targetKey', async () => {
  const registry = createAgentActionRegistry()
  registry.registerAdapter({
    pageKey: 'pose-match',
    route: '/ai-pose/match',
    async execute() {
      return { status: 'ok', message: 'should not execute' }
    }
  })

  const executor = createAgentExecutor({
    router: {
      currentRoute: { value: { path: '/ai-pose/match' } },
      async push() {}
    },
    registry
  })

  const result = await executor.executeAction({
    actionId: 'a6',
    kind: 'scroll_into_view',
    payload: { pageKey: 'pose-match' }
  })

  assert.equal(result.status, 'failed')
  assert.match(result.message, /targetKey/)
})

test('createAgentExecutor should fail when adapter action times out', async () => {
  const registry = createAgentActionRegistry()
  registry.registerAdapter({
    pageKey: 'pose-match',
    route: '/ai-pose/match',
    async execute() {
      await new Promise((resolve) => {
        setTimeout(resolve, 30)
      })
      return { status: 'ok', message: 'late success' }
    }
  })

  const executor = createAgentExecutor({
    router: {
      currentRoute: { value: { path: '/ai-pose/match' } },
      async push() {}
    },
    registry,
    resolveActionTimeoutMs() {
      return 10
    },
    getPageContext() {
      return { getElement: () => ({}) }
    }
  })

  const result = await executor.executeAction({
    actionId: 'a7',
    kind: 'trigger_button',
    payload: { pageKey: 'pose-match', buttonKey: 'submit-button' }
  })

  assert.equal(result.status, 'failed')
  assert.match(result.message, /超时/)
})

test('createAgentExecutor should normalize action aliases before adapter execution', async () => {
  let observedAction = null
  const registry = createAgentActionRegistry()
  registry.registerAdapter({
    pageKey: 'pose-match',
    route: '/ai-pose/match',
    async execute(action) {
      observedAction = action
      return { status: 'ok', message: 'normalized' }
    }
  })

  const executor = createAgentExecutor({
    router: {
      currentRoute: { value: { path: '/ai-pose/match' } },
      async push() {}
    },
    registry,
    getPageContext() {
      return { getElement: () => ({}) }
    }
  })

  const result = await executor.executeAction({
    actionId: 'alias-button',
    kind: 'trigger_button',
    payload: { pageKey: 'pose-match', buttonKey: 'match-button' }
  })

  assert.equal(result.status, 'ok')
  assert.equal(observedAction.payload.buttonKey, 'submit-button')
})

test('createAgentExecutor should handle wait_for_result without adapter support', async () => {
  const registry = createAgentActionRegistry()
  registry.registerAdapter({
    pageKey: 'reid-image-search',
    route: '/reid/smart-search',
    async execute() {
      throw new Error('wait_for_result should be handled by executor')
    }
  })

  const executor = createAgentExecutor({
    router: {
      currentRoute: { value: { path: '/reid/smart-search' } },
      async push() {}
    },
    registry,
    getPageContext() {
      return {
        getElement() {
          return null
        },
        getResultSummary() {
          return { matchCount: 1, topPlayerName: 'Stephen Curry' }
        }
      }
    }
  })

  const result = await executor.executeAction({
    actionId: 'wait-summary',
    kind: 'wait_for_result',
    payload: { pageKey: 'reid-image-search' }
  })

  assert.equal(result.status, 'ok')
  assert.match(result.message, /结果/)
})

test('homePageAdapter should trigger home demo button when page context supports it', async () => {
  let observedButtonKey = ''

  const result = await homePageAdapter.execute(
    {
      actionId: 'home-demo-trigger',
      kind: 'trigger_button',
      payload: { pageKey: 'home-index', buttonKey: 'start-demo-button' }
    },
    {
      pageContext: {
        async triggerButton(buttonKey) {
          observedButtonKey = buttonKey
        }
      },
      signal: null
    }
  )

  assert.equal(result.status, 'ok')
  assert.equal(observedButtonKey, 'start-demo-button')
})

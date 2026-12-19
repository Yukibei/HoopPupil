import test from 'node:test'
import assert from 'node:assert/strict'

import {
  canAttemptDynamicImportRecovery,
  clearDynamicImportRecovery,
  installDynamicImportRecovery,
  markDynamicImportRecovery,
  shouldRecoverFromDynamicImportError
} from '../src/router/dynamicImportRecovery.js'

function createMockStorage() {
  const store = new Map()
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null
    },
    setItem(key, value) {
      store.set(key, value)
    },
    removeItem(key) {
      store.delete(key)
    }
  }
}

function createMockWindow(pathname = '/index', search = '', hash = '') {
  const listeners = new Map()
  const location = {
    origin: 'http://localhost',
    pathname,
    search,
    hash,
    assigned: [],
    assign(href) {
      this.assigned.push(href)
    }
  }

  return {
    location,
    sessionStorage: createMockStorage(),
    addEventListener(type, handler) {
      listeners.set(type, handler)
    },
    listeners
  }
}

function createMockRouter() {
  return {
    onErrorHandler: null,
    afterEachHandler: null,
    onError(handler) {
      this.onErrorHandler = handler
    },
    afterEach(handler) {
      this.afterEachHandler = handler
    }
  }
}

test('shouldRecoverFromDynamicImportError 能识别 Vite 动态导入失败', () => {
  assert.equal(
    shouldRecoverFromDynamicImportError(
      new TypeError('Failed to fetch dynamically imported module: http://localhost/src/views/ai-pose/pages/analyze/index.vue')
    ),
    true
  )
  assert.equal(
    shouldRecoverFromDynamicImportError(new Error('[vite] 504 Outdated Optimize Dep')),
    true
  )
  assert.equal(
    shouldRecoverFromDynamicImportError(new Error('Network Error')),
    false
  )
})

test('动态导入恢复记录会在窗口期内阻止同一路由重复重载', () => {
  const storage = createMockStorage()
  const targetPath = '/ai-pose/analyze'

  assert.equal(canAttemptDynamicImportRecovery(storage, targetPath, 1000), true)

  markDynamicImportRecovery(storage, targetPath, 1000)
  assert.equal(canAttemptDynamicImportRecovery(storage, targetPath, 5000), false)
  assert.equal(canAttemptDynamicImportRecovery(storage, '/ai-pose/match', 5000), true)
  assert.equal(canAttemptDynamicImportRecovery(storage, targetPath, 17001), true)

  clearDynamicImportRecovery(storage, targetPath)
  assert.equal(canAttemptDynamicImportRecovery(storage, targetPath, 5000), true)
})

test('installDynamicImportRecovery 会对路由动态导入失败执行一次性恢复', () => {
  const mockWindow = createMockWindow('/current')
  const mockRouter = createMockRouter()
  const dynamicImportError = new TypeError('Failed to fetch dynamically imported module: http://localhost/src/views/ai-pose/pages/analyze/index.vue')

  installDynamicImportRecovery(mockRouter, {
    window: mockWindow,
    location: mockWindow.location,
    storage: mockWindow.sessionStorage
  })

  mockRouter.onErrorHandler(dynamicImportError, { fullPath: '/ai-pose/analyze' })
  assert.deepEqual(mockWindow.location.assigned, ['http://localhost/ai-pose/analyze'])

  mockRouter.onErrorHandler(dynamicImportError, { fullPath: '/ai-pose/analyze' })
  assert.equal(mockWindow.location.assigned.length, 1)

  mockRouter.afterEachHandler({ fullPath: '/ai-pose/analyze' })
  mockRouter.onErrorHandler(dynamicImportError, { fullPath: '/ai-pose/analyze' })
  assert.equal(mockWindow.location.assigned.length, 2)
})

test('vite:preloadError 事件会阻止默认抛错并重载当前路由', () => {
  const mockWindow = createMockWindow('/ai-pose/analyze', '?mode=video', '#panel')
  const mockRouter = createMockRouter()
  let prevented = false

  installDynamicImportRecovery(mockRouter, {
    window: mockWindow,
    location: mockWindow.location,
    storage: mockWindow.sessionStorage
  })

  const preloadHandler = mockWindow.listeners.get('vite:preloadError')
  preloadHandler({
    payload: new Error('[vite] 504 Outdated Optimize Dep'),
    preventDefault() {
      prevented = true
    }
  })

  assert.equal(prevented, true)
  assert.deepEqual(mockWindow.location.assigned, ['http://localhost/ai-pose/analyze?mode=video#panel'])
})

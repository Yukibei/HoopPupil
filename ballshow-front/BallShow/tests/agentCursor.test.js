import test from 'node:test'
import assert from 'node:assert/strict'

import { useAgentCursor } from '../src/components/ai-agent/cursor/useAgentCursor.js'

function createLauncherRect(left = 120, top = 240, width = 48, height = 48) {
  return {
    left,
    top,
    width,
    height
  }
}

function mockBrowserEnv({ launcherRect = null } = {}) {
  const originalWindow = globalThis.window
  const originalDocument = globalThis.document

  globalThis.window = {
    innerWidth: 1440,
    innerHeight: 900
  }
  globalThis.document = {
    querySelector(selector) {
      if (selector !== '.ai-launcher' || !launcherRect) {
        return null
      }
      return {
        getBoundingClientRect() {
          return launcherRect
        }
      }
    }
  }

  return () => {
    globalThis.window = originalWindow
    globalThis.document = originalDocument
  }
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

test('useAgentCursor should expose idle hidden initial state', () => {
  const restore = mockBrowserEnv()
  const cursor = useAgentCursor()

  assert.equal(cursor.visible.value, false)
  assert.equal(cursor.state.value, 'idle')
  assert.deepEqual(cursor.position.value, { x: 0, y: 0 })

  restore()
})

test('useAgentCursor show should make cursor visible at launcher anchor', async () => {
  const restore = mockBrowserEnv({
    launcherRect: createLauncherRect(100, 200, 40, 60)
  })
  const cursor = useAgentCursor()

  await cursor.show()

  assert.equal(cursor.visible.value, true)
  assert.equal(cursor.position.value.x, 120)
  assert.equal(cursor.position.value.y, 230)

  restore()
})

test('useAgentCursor hide should make cursor invisible', async () => {
  const restore = mockBrowserEnv({
    launcherRect: createLauncherRect(80, 120, 40, 40)
  })
  const cursor = useAgentCursor()

  await cursor.show()
  await cursor.hide()

  assert.equal(cursor.visible.value, false)
  assert.equal(cursor.state.value, 'idle')

  restore()
})

test('useAgentCursor moveTo should move to element hotspot and recover to idle state', async () => {
  const restore = mockBrowserEnv()
  const cursor = useAgentCursor()
  const target = {
    getBoundingClientRect() {
      return createLauncherRect(200, 320, 80, 100)
    }
  }

  await cursor.show()
  const moving = cursor.moveTo(target)

  await wait(24)
  assert.equal(cursor.state.value, 'moving')
  assert.deepEqual(cursor.position.value, { x: 221, y: 342 })

  await moving

  assert.equal(cursor.state.value, 'idle')
  assert.deepEqual(cursor.position.value, { x: 221, y: 342 })

  await cursor.hide()
  restore()
})

test('useAgentCursor moveTo should clamp cursor position inside viewport', async () => {
  const restore = mockBrowserEnv()
  const cursor = useAgentCursor()
  const target = {
    getBoundingClientRect() {
      return {
        left: 1380,
        top: 860,
        width: 180,
        height: 120
      }
    }
  }

  await cursor.moveTo(target)

  assert.ok(cursor.position.value.x < 1440)
  assert.ok(cursor.position.value.y < 900)
  assert.ok(cursor.position.value.x >= 0)
  assert.ok(cursor.position.value.y >= 0)

  await cursor.hide()
  restore()
})

test('useAgentCursor should keep tracking target hotspot while element rect changes', async () => {
  const restore = mockBrowserEnv()
  const cursor = useAgentCursor()
  let rect = createLauncherRect(200, 320, 80, 100)
  const target = {
    getBoundingClientRect() {
      return rect
    }
  }

  await cursor.show()
  await cursor.moveTo(target)
  rect = createLauncherRect(420, 260, 120, 90)
  await new Promise((resolve) => setTimeout(resolve, 40))

  assert.deepEqual(cursor.position.value, { x: 446, y: 282 })

  await cursor.hide()
  restore()
})

test('useAgentCursor click should toggle ripple state', async () => {
  const restore = mockBrowserEnv()
  const cursor = useAgentCursor()

  await cursor.show()
  const clicking = cursor.click()
  await wait(0)
  assert.equal(cursor.showRipple.value, true)
  assert.equal(cursor.state.value, 'clicking')

  await clicking

  assert.equal(cursor.showRipple.value, false)
  assert.equal(cursor.state.value, 'idle')

  await cursor.hide()
  restore()
})

test('useAgentCursor place should toggle place state', async () => {
  const restore = mockBrowserEnv()
  const cursor = useAgentCursor()

  await cursor.show()
  const placing = cursor.place()
  await wait(0)
  assert.equal(cursor.showPlace.value, true)

  await placing

  assert.equal(cursor.showPlace.value, false)

  await cursor.hide()
  restore()
})

test('useAgentCursor circle should toggle circle state', async () => {
  const restore = mockBrowserEnv()
  const cursor = useAgentCursor()

  await cursor.show()
  const circling = cursor.circle()
  await wait(0)
  assert.equal(cursor.showCircle.value, true)

  await circling

  assert.equal(cursor.showCircle.value, false)

  await cursor.hide()
  restore()
})

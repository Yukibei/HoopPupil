import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import { createAgentExecutor } from '../src/components/ai-agent/useAgentExecutor.js'
import { createAgentActionRegistry } from '../src/components/ai-agent/support/agentActionRegistry.js'

test('createAgentExecutor should wait for smooth scroll before positioning spotlight overlay', async () => {
  const appended = []
  const originalDocument = globalThis.document
  const originalWindow = globalThis.window
  const originalRaf = globalThis.requestAnimationFrame
  let rect = { left: 24, top: 1180, width: 180, height: 90 }
  const element = {
    style: {},
    scrollIntoView() {
      setTimeout(() => {
        rect = { left: 40, top: 120, width: 180, height: 90 }
      }, 10)
    },
    getBoundingClientRect() {
      return rect
    }
  }

  try {
    globalThis.window = { innerWidth: 1440, innerHeight: 900 }
    globalThis.document = {
      body: { appendChild(node) { appended.push(node) } },
      createElement() { return { style: {}, remove() {} } }
    }
    globalThis.requestAnimationFrame = (callback) => setTimeout(callback, 0)

    const registry = createAgentActionRegistry()
    registry.registerAdapter({
      pageKey: 'pose-match',
      route: '/ai-pose/match',
      execute(action, context) {
        return context.highlightElement(element, action, 'highlighted')
      }
    })

    const executor = createAgentExecutor({
      router: {
        currentRoute: { value: { path: '/ai-pose/match' } },
        async push() {}
      },
      registry,
      getPageContext() {
        return { getElement: () => element }
      }
    })

    const result = await executor.executeAction({
      actionId: 'a8',
      kind: 'highlight',
      payload: { pageKey: 'pose-match', targetKey: 'result-panel' }
    })

    assert.equal(result.status, 'ok')
    assert.equal(appended.length, 1)
    assert.equal(appended[0].style.left, '34px')
    assert.equal(appended[0].style.top, '114px')
  } finally {
    globalThis.document = originalDocument
    globalThis.window = originalWindow
    globalThis.requestAnimationFrame = originalRaf
  }
})

test('createAgentExecutor should keep highlight focus long enough for guided tours', async () => {
  const originalDocument = globalThis.document
  const originalWindow = globalThis.window
  const originalRaf = globalThis.requestAnimationFrame
  const element = {
    style: {},
    scrollIntoView() {},
    getBoundingClientRect() {
      return { left: 48, top: 160, width: 180, height: 90 }
    }
  }

  try {
    globalThis.window = { innerWidth: 1440, innerHeight: 900 }
    globalThis.document = {
      body: { appendChild() {} },
      createElement() { return { style: {}, remove() {} } }
    }
    globalThis.requestAnimationFrame = (callback) => setTimeout(callback, 0)

    const registry = createAgentActionRegistry()
    registry.registerAdapter({
      pageKey: 'home-index',
      route: '/index',
      execute(action, context) {
        return context.highlightElement(element, action, 'highlighted')
      }
    })

    const executor = createAgentExecutor({
      router: { currentRoute: { value: { path: '/index' } }, async push() {} },
      registry,
      getPageContext() {
        return { getElement: () => element }
      }
    })

    const startedAt = Date.now()
    await executor.executeAction({
      actionId: 'guide-highlight-1',
      kind: 'highlight',
      payload: { pageKey: 'home-index', targetKey: 'home-quick-keys' }
    })

    assert.ok(Date.now() - startedAt >= 1200)
  } finally {
    globalThis.document = originalDocument
    globalThis.window = originalWindow
    globalThis.requestAnimationFrame = originalRaf
  }
})

test('createAgentExecutor should keep spotlight overlay aligned when element rect changes during highlight', async () => {
  const appended = []
  const originalDocument = globalThis.document
  const originalWindow = globalThis.window
  const originalRaf = globalThis.requestAnimationFrame
  let rect = { left: 48, top: 160, width: 180, height: 90 }
  const element = {
    style: {},
    scrollIntoView() {},
    getBoundingClientRect() {
      return rect
    }
  }

  try {
    globalThis.window = { innerWidth: 1440, innerHeight: 900 }
    globalThis.document = {
      body: { appendChild(node) { appended.push(node) } },
      createElement() { return { style: {}, remove() {} } }
    }
    globalThis.requestAnimationFrame = (callback) => setTimeout(callback, 0)

    const registry = createAgentActionRegistry()
    registry.registerAdapter({
      pageKey: 'home-index',
      route: '/index',
      execute(action, context) {
        setTimeout(() => {
          rect = { left: 96, top: 214, width: 220, height: 104 }
        }, 50)
        return context.highlightElement(element, action, 'highlighted')
      }
    })

    const executor = createAgentExecutor({
      router: { currentRoute: { value: { path: '/index' } }, async push() {} },
      registry,
      getPageContext() {
        return { getElement: () => element }
      }
    })

    const result = await executor.executeAction({
      actionId: 'guide-highlight-follow-1',
      kind: 'highlight',
      payload: { pageKey: 'home-index', targetKey: 'home-quick-keys' }
    })

    assert.equal(result.status, 'ok')
    assert.equal(appended.length, 1)
    assert.equal(appended[0].style.left, '90px')
    assert.equal(appended[0].style.top, '208px')
    assert.equal(appended[0].style.width, '232px')
    assert.equal(appended[0].style.height, '116px')
  } finally {
    globalThis.document = originalDocument
    globalThis.window = originalWindow
    globalThis.requestAnimationFrame = originalRaf
  }
})

test('agent cursor should render above floating chat root', () => {
  const chatRoot = readFileSync(
    new URL('../src/components/ai-chat/FloatingAiChatRoot.vue', import.meta.url),
    'utf8'
  )
  const cursor = readFileSync(
    new URL('../src/components/ai-agent/cursor/AgentCursor.vue', import.meta.url),
    'utf8'
  )

  const chatZIndex = Number(chatRoot.match(/z-index:\s*(\d+)/)?.[1] || 0)
  const cursorZIndex = Number(cursor.match(/z-index:\s*(\d+)/)?.[1] || 0)

  assert.ok(chatZIndex > 0)
  assert.ok(cursorZIndex > chatZIndex)
})

test('floating chat panel should reserve launcher height and clamp to dynamic viewport', () => {
  const chatRoot = readFileSync(
    new URL('../src/components/ai-chat/FloatingAiChatRoot.vue', import.meta.url),
    'utf8'
  )

  assert.match(chatRoot, /--floating-launcher-open-size:\s*124px;/)
  assert.match(chatRoot, /--floating-panel-max-width:\s*342px;/)
  assert.match(chatRoot, /--floating-panel-max-height:\s*596px;/)
  assert.match(chatRoot, /\.floating-ai-chat-panel\s*\{[^}]*height:\s*min\(var\(--floating-panel-max-height\),\s*calc\(100dvh\s*-[^}]*max-height:\s*calc\(100dvh\s*-/s)
  assert.match(chatRoot, /\.floating-ai-chat-panel :deep\(\.ai-message-content\),[\s\S]*font-size:\s*12px;/)
  assert.match(chatRoot, /\.floating-ai-chat-panel :deep\(\.ai-empty-title\),[\s\S]*font-size:\s*16px;/)
  assert.match(chatRoot, /\.floating-ai-chat-panel :deep\(\.ai-empty-start\)\s*\{[\s\S]*padding-top:\s*28px;/)
  assert.match(chatRoot, /\.floating-ai-chat-panel :deep\(\.ai-input\)\s*\{[\s\S]*font-size:\s*13px;[\s\S]*overflow:\s*hidden;[\s\S]*scrollbar-width:\s*none;/)
  assert.match(chatRoot, /\.floating-ai-chat-panel :deep\(\.ai-input::placeholder\)\s*\{[\s\S]*font-size:\s*12px;/)
  assert.match(chatRoot, /--floating-launcher-visual-bleed:\s*8px;/)
  assert.match(chatRoot, /--floating-panel-reserved-height:\s*calc\(\s*var\(--floating-offset\)\s*\+\s*var\(--floating-gap\)\s*\+\s*var\(--floating-launcher-open-size\)\s*\+\s*var\(--floating-launcher-visual-bleed\)\s*\)/s)
  assert.match(chatRoot, /'has-fixed-header':\s*settingsStore\.fixedHeader/)
  assert.match(chatRoot, /'has-tags-view':\s*settingsStore\.fixedHeader\s*&&\s*settingsStore\.tagsView/)
  assert.match(chatRoot, /\.floating-ai-chat-root\.has-fixed-header\s*\{[^}]*--floating-panel-top-safe:\s*calc\(\s*var\(--bs-navbar-height,\s*76px\)\s*\+\s*var\(--floating-header-clearance\)\s*\);/s)
  assert.match(chatRoot, /\.floating-ai-chat-root\.has-fixed-header\.has-tags-view\s*\{[^}]*--floating-panel-top-safe:\s*calc\(\s*var\(--bs-navbar-height,\s*76px\)\s*\+\s*var\(--bs-tagsview-height,\s*34px\)\s*\+\s*var\(--floating-header-clearance\)\s*\);/s)
})

test('floating chat empty state should center the sphere and fully reset the collapsible card button style', () => {
  const conversationView = readFileSync(
    new URL('../src/components/ai-chat/panel/AiConversationView.vue', import.meta.url),
    'utf8'
  )
  const chatWindow = readFileSync(
    new URL('../src/components/ai-chat/panel/AiChatWindow.vue', import.meta.url),
    'utf8'
  )

  assert.match(conversationView, /class="ai-empty-sphere"/)
  assert.match(conversationView, /ai-empty-sphere--landing/)
  assert.doesNotMatch(conversationView, /v-if="!\(immersiveEmpty && landingLayout === 'center-stage'\)"/)
  assert.match(conversationView, /\.ai-empty-sphere\s*\{[^}]*width:\s*100%[^}]*display:\s*flex[^}]*justify-content:\s*center/s)
  assert.match(conversationView, /\.ai-empty-hero--interactive\s*\{[^}]*margin:\s*0[^}]*font:\s*inherit[^}]*box-sizing:\s*border-box/s)
  assert.match(conversationView, /\.ai-empty-toggle\s*\{[^}]*width:\s*100%[^}]*justify-content:\s*space-between/s)
  assert.match(chatWindow, /\.ai-brand-avatar-shell\s*\{[^}]*background:\s*transparent[^}]*box-shadow:\s*none/s)
})

test('agent cursor should use curved triangular pointer styling in both themes', () => {
  const cursor = readFileSync(
    new URL('../src/components/ai-agent/cursor/AgentCursor.vue', import.meta.url),
    'utf8'
  )

  assert.match(cursor, /class="agent-pointer-shell"/)
  assert.match(cursor, /class="agent-pointer-svg"/)
  assert.match(cursor, /class="agent-pointer-focus"/)
  assert.match(cursor, /class="agent-pointer-shape"/)
  assert.match(cursor, /class="agent-pointer-rim"/)
  assert.match(cursor, /viewBox="0 0 32 32"/)
  assert.match(cursor, /--pointer-fill: #111111;/)
  assert.match(cursor, /:global\(html\.dark\) \.agent-target-cursor/)
  assert.match(cursor, /--pointer-fill: #ffffff;/)
  assert.match(cursor, /--pointer-ripple-strong: rgba\(248, 113, 113, 0\.62\);/)
  assert.doesNotMatch(cursor, /agent-target-frame/)
  assert.doesNotMatch(cursor, /agent-pointer-frame/)
})

test('agent cursor should expose reinforced click ripple visuals', () => {
  const cursor = readFileSync(
    new URL('../src/components/ai-agent/cursor/AgentCursor.vue', import.meta.url),
    'utf8'
  )

  assert.match(cursor, /class="agent-pointer-ripple-core"/)
  assert.match(cursor, /class="agent-pointer-ripple"/)
  assert.match(cursor, /class="agent-pointer-ripple ripple-echo"/)
  assert.match(cursor, /@keyframes pointer-ripple-core/)
  assert.match(cursor, /@keyframes pointer-ripple/)
})

test('agent executor should expose target area flash feedback for recorded demos', () => {
  const executor = readFileSync(
    new URL('../src/components/ai-agent/executor/executorActionFlash.js', import.meta.url),
    'utf8'
  )
  const executorConstants = readFileSync(
    new URL('../src/components/ai-agent/executor/executorConstants.js', import.meta.url),
    'utf8'
  )

  assert.match(executorConstants, /export const ACTION_TARGET_FLASH_MS = 320/)
  assert.match(executor, /import \{ ACTION_TARGET_FLASH_MS, ACTION_TARGET_FADE_MS \} from '\.\/executorConstants\.js'/)
  assert.match(executor, /flashActionTarget\(element, signal\)/)
  assert.match(executor, /agent-target-flash-overlay/)
  assert.match(executor, /await wait\(ACTION_TARGET_FLASH_MS, signal\)/)
})

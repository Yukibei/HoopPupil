import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { readRouterSource } from './helpers/routerSource.js'

const currentDir = dirname(fileURLToPath(import.meta.url))
const assistantPagePath = resolve(currentDir, '../src/views/ai-center/assistant.vue')

function readProjectFile(relativePath) {
  return readFileSync(resolve(currentDir, relativePath), 'utf8').replace(/\s+/g, ' ')
}

test('assistant route should exist and hide the floating chat entry', () => {
  const routerSource = readRouterSource()
  const layoutSource = readProjectFile('../src/layout/index.vue')

  assert.match(routerSource, /path:\s*'assistant'/)
  assert.match(routerSource, /assistant\.vue/)
  assert.match(routerSource, /AI 助手/)
  assert.match(routerSource, /hideFloatingAiChat:\s*true/)
  assert.match(layoutSource, /shouldHideFloatingAiChat/)
  assert.match(layoutSource, /FloatingAiChatRoot/)
})

test('assistant page should reuse the shared ai chat window state', () => {
  assert.ok(existsSync(assistantPagePath), 'assistant page should exist')

  const assistantPageSource = readFileSync(assistantPagePath, 'utf8').replace(/\s+/g, ' ')

  assert.match(assistantPageSource, /AiChatWindow/)
  assert.match(assistantPageSource, /useFloatingAiChat/)
  assert.match(assistantPageSource, /chat\.closePanel\(\)/)
  assert.match(assistantPageSource, /chat\.ensureReady\(\)/)
  assert.match(assistantPageSource, /@send="chat\.sendMessage"/)
  assert.match(assistantPageSource, /@stop="chat\.stopGenerating"/)
  assert.match(assistantPageSource, /@new-session="chat\.createNewConversation"/)
  assert.match(assistantPageSource, /@delete-session="chat\.deleteConversation"/)
  assert.match(assistantPageSource, /@select-session="chat\.selectSession"/)
  assert.match(assistantPageSource, /:streaming="chat\.streaming\.value"/)
  assert.doesNotMatch(assistantPageSource, /createAssistantSession|getAssistantHistory|streamAssistantChat/)
})

test('ai organic sphere should expose a dedicated dark-theme palette', () => {
  const sphereSource = readProjectFile('../src/components/ai-chat/AiOrganicSphere.vue')

  assert.match(sphereSource, /:class="\{ 'is-dark': isDark \}"/)
  assert.match(sphereSource, /@keyframes mesh-gradient-light/)
  assert.match(sphereSource, /@keyframes mesh-gradient-dark/)
  assert.match(sphereSource, /\.sphere-root\.is-dark \.blob-wrapper::before/)
  assert.match(sphereSource, /\.sphere-root\.is-dark \.blob\s*\{[^}]*mesh-gradient-dark/s)
})

test('assistant page should keep the standalone shell structure', () => {
  const assistantPageSource = readFileSync(assistantPagePath, 'utf8').replace(/\s+/g, ' ')

  assert.match(assistantPageSource, /assistant-page/)
  assert.match(assistantPageSource, /assistant-shell/)
  assert.match(assistantPageSource, /assistant-card-shell/)
  assert.match(assistantPageSource, /assistant-card-shell">\s*<div[^>]*assistant-menu/s)
  assert.match(assistantPageSource, /assistant-menu/)
  assert.match(assistantPageSource, /assistant-menu__history-list/)
})

test('assistant empty state should enable an immersive centered layout', () => {
  const assistantPageSource = readProjectFile('../src/views/ai-center/assistant.vue')
  const assistantWorkspaceStyle = readProjectFile('../src/views/ai-center/assistant.workspace.scss')
  const assistantChatStyle = readProjectFile('../src/views/ai-center/assistant.chat.scss')

  assert.match(assistantPageSource, /immersive-empty/)
  assert.match(assistantWorkspaceStyle, /\.assistant-stage \{ width: 100%;/)
  assert.match(assistantChatStyle, /ai-panel--immersive-empty/)
  assert.match(assistantChatStyle, /ai-footer-starter-prompts/)
})

test('assistant landing state should define a centered welcome transition layout', () => {
  const assistantPageSource = readProjectFile('../src/views/ai-center/assistant.vue')
  const chatWindowSource = readProjectFile('../src/components/ai-chat/panel/AiChatWindow.vue')
  const conversationViewSource = readProjectFile('../src/components/ai-chat/panel/AiConversationView.vue')
  const assistantChatStyle = readProjectFile('../src/views/ai-center/assistant.chat.scss')

  assert.match(assistantPageSource, /landing-layout="center-stage"/)
  assert.match(chatWindowSource, /ai-panel--landing/)
  assert.match(conversationViewSource, /ai-empty-title/)
  assert.match(assistantChatStyle, /ai-panel--landing/)
  assert.match(assistantChatStyle, /\.assistant-chat-window\.ai-panel--landing\s*\{[^}]*display:\s*grid/s)
  assert.match(assistantChatStyle, /ai-footer-starter-prompts-shell/)
  assert.match(assistantChatStyle, /grid-template-rows:\s*minmax\(0,\s*[\d.]+fr\)\s*auto\s*auto\s*minmax\(0,\s*[\d.]+fr\)/)
})

test('assistant landing input should use a centered horizontal composer before conversation starts', () => {
  const assistantChatStyle = readProjectFile('../src/views/ai-center/assistant.chat.scss')

  assert.match(
    assistantChatStyle,
    /\.assistant-chat-window\s*:deep\(\.ai-panel--landing \.ai-input-shell\)\s*,\s*\.assistant-chat-window\.ai-panel--landing\s*:deep\(\.ai-input-shell\)\s*\{[^}]*width:\s*min\(100%,\s*760px\)[^}]*min-height:\s*(?:112|128)px[^}]*position:\s*relative[^}]*display:\s*block/s
  )
  assert.match(
    assistantChatStyle,
    /\.assistant-chat-window\s*:deep\(\.ai-panel--landing \.ai-input\)\s*,\s*\.assistant-chat-window\.ai-panel--landing\s*:deep\(\.ai-input\)\s*\{[^}]*width:\s*100%[^}]*min-height:\s*(?:68|88)px/s
  )
  assert.match(
    assistantChatStyle,
    /\.assistant-chat-window\s*:deep\(\.ai-panel--landing \.ai-attach-btn\)\s*,\s*\.assistant-chat-window\.ai-panel--landing\s*:deep\(\.ai-attach-btn\)\s*\{[^}]*position:\s*absolute[^}]*left:\s*(?:16|18)px[^}]*top:\s*(?:12|14)px/s
  )
  assert.match(
    assistantChatStyle,
    /\.assistant-chat-window\s*:deep\(\.ai-panel--landing \.ai-voice-btn\)\s*,\s*\.assistant-chat-window\.ai-panel--landing\s*:deep\(\.ai-voice-btn\)\s*\{[^}]*position:\s*absolute[^}]*left:\s*(?:56|66)px[^}]*top:\s*(?:12|14)px/s
  )
  assert.match(
    assistantChatStyle,
    /\.assistant-chat-window\s*:deep\(\.ai-panel--landing \.ai-send-btn\)\s*,\s*\.assistant-chat-window\.ai-panel--landing\s*:deep\(\.ai-send-btn\)\s*\{[^}]*position:\s*absolute[^}]*right:\s*16px[^}]*bottom:\s*(?:12|14)px/s
  )
})

test('floating chat should reuse the centered empty-state composer instead of pinning input to the bottom edge', () => {
  const floatingChatSource = readProjectFile('../src/components/ai-chat/FloatingAiChatRoot.vue')

  assert.match(floatingChatSource, /immersive-empty/)
  assert.match(floatingChatSource, /landing-layout="center-stage"/)
  assert.match(floatingChatSource, /starter-layout="rail"/)
  assert.match(
    floatingChatSource,
    /\.floating-ai-chat-panel\.ai-panel--landing\s*\{[^}]*display:\s*grid[^}]*grid-template-rows:\s*auto\s+auto\s+minmax\(0,\s*1fr\)\s+auto;/s
  )
  assert.match(
    floatingChatSource,
    /\.floating-ai-chat-panel\s*:deep\(\.ai-panel--landing \.ai-input-shell\)[^}]*min-height:\s*(?:92|104)px/s
  )
  assert.match(
    floatingChatSource,
    /\.floating-ai-chat-panel\s*:deep\(\.ai-input\)\s*\{[^}]*font-size:\s*13px/s
  )
})

test('assistant page should keep scrolling inside the card instead of the page shell', () => {
  const assistantPageStyle = readProjectFile('../src/views/ai-center/assistant.page.scss')
  const assistantWorkspaceStyle = readProjectFile('../src/views/ai-center/assistant.workspace.scss')
  const assistantChatStyle = readProjectFile('../src/views/ai-center/assistant.chat.scss')

  assert.match(assistantPageStyle, /height:\s*calc\(100vh - 84px\)/)
  assert.match(assistantPageStyle, /overflow:\s*hidden/)
  assert.match(assistantWorkspaceStyle, /height:\s*(?:100%|calc\(100% - \d+px\))/)
  assert.match(assistantWorkspaceStyle, /overflow:\s*hidden/)
  assert.match(assistantChatStyle, /scrollbar-width:\s*none/)
  assert.match(assistantChatStyle, /ai-panel-messages::-webkit-scrollbar\)\s*\{\s*display:\s*none/)
})

test('assistant card should keep balanced vertical spacing and rounded menu chrome', () => {
  const assistantWorkspaceStyle = readProjectFile('../src/views/ai-center/assistant.workspace.scss')
  const assistantChatStyle = readProjectFile('../src/views/ai-center/assistant.chat.scss')
  const assistantSidebarStyle = readProjectFile('../src/views/ai-center/assistant.sidebar.scss')

  assert.match(assistantWorkspaceStyle, /assistant-stage\s*\{[^}]*justify-content:\s*center/s)
  assert.match(assistantWorkspaceStyle, /assistant-card-shell\s*\{[^}]*position:\s*relative/s)
  assert.match(assistantWorkspaceStyle, /assistant-card-shell\s*\{[^}]*height:\s*100%/s)
  assert.match(assistantChatStyle, /\.assistant-chat-window\s*\{[^}]*border-radius:\s*34px/s)
  assert.match(assistantChatStyle, /\.assistant-chat-window\s*\{[^}]*backdrop-filter:\s*none/s)
  assert.match(assistantWorkspaceStyle, /assistant-menu__trigger\s*\{[^}]*border-radius:\s*999px/s)
  assert.match(assistantSidebarStyle, /\.assistant-sidebar\s*\{[^}]*border-radius:\s*28px/s)
  assert.match(assistantSidebarStyle, /\.assistant-sidebar\s*\{[^}]*overflow:\s*hidden\s+auto/s)
  assert.match(assistantSidebarStyle, /\.assistant-sidebar\s*\{[^}]*clip-path:\s*inset\(0\s+round\s+28px\)/s)
})

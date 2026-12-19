import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { createCdpClient, dismissViteOverlay, evaluateJson, waitForDebuggerUrl, waitForState } from './lib/cdp-helpers.mjs'

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const DEBUG_PORT = 9346
const APP_URL = 'http://localhost:81/community/chat'
const LOGIN_URL = 'http://localhost:8080/login'
const OUTPUT_DIR = resolve('logs', 'community-chat-theme')
const SCREENSHOT_PATH = join(OUTPUT_DIR, 'community-chat-theme.png')
const REPORT_PATH = join(OUTPUT_DIR, 'community-chat-theme-report.json')
const VIEWPORT = { width: 1600, height: 1400 }

async function login() {
  const response = await fetch(LOGIN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'admin123', code: '', uuid: '' })
  })
  const data = await response.json()
  if (!data?.token) {
    throw new Error(`登录失败: ${JSON.stringify(data)}`)
  }
  return data
}

function parsePx(value) {
  return Number.parseFloat(`${value || '0'}`) || 0
}

function parseRgbChannel(value) {
  return Number.parseFloat(`${value || '0'}`) || 0
}

function parseColor(value) {
  const match = `${value || ''}`.trim().match(/^rgba?\(([^)]+)\)$/i)
  if (!match) return null
  const [r = 0, g = 0, b = 0] = match[1].split(',').map((item) => item.trim())
  return {
    r: parseRgbChannel(r),
    g: parseRgbChannel(g),
    b: parseRgbChannel(b)
  }
}

function relativeChannel(channel) {
  const value = channel / 255
  if (value <= 0.03928) return value / 12.92
  return ((value + 0.055) / 1.055) ** 2.4
}

function contrastRatio(foreground, background) {
  const fg = parseColor(foreground)
  const bg = parseColor(background)
  if (!fg || !bg) return 0
  const fgLuminance = 0.2126 * relativeChannel(fg.r) + 0.7152 * relativeChannel(fg.g) + 0.0722 * relativeChannel(fg.b)
  const bgLuminance = 0.2126 * relativeChannel(bg.r) + 0.7152 * relativeChannel(bg.g) + 0.0722 * relativeChannel(bg.b)
  const lighter = Math.max(fgLuminance, bgLuminance)
  const darker = Math.min(fgLuminance, bgLuminance)
  return (lighter + 0.05) / (darker + 0.05)
}

async function clickSelector(cdp, sessionId, selector, index = 0) {
  return evaluateJson(
    cdp,
    sessionId,
    `(() => {
      const target = document.querySelectorAll(${JSON.stringify(selector)})[${index}]
      if (!target) return { ok: false, reason: 'missing' }
      target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
      return { ok: true }
    })()`
  )
}

async function forceDarkTheme(cdp, sessionId) {
  return evaluateJson(
    cdp,
    sessionId,
    `(() => {
      document.documentElement.classList.remove('light', 'theme-light')
      document.documentElement.classList.add('dark', 'theme-dark')
      document.body.classList.add('theme-dark')
      return {
        htmlClass: document.documentElement.className,
        bodyClass: document.body.className
      }
    })()`
  )
}

function readPageState() {
  return `(() => ({
    hasPage: !!document.querySelector('.community-chat-page'),
    hasContacts: document.querySelectorAll('.contact-item').length,
    hasInputTools: document.querySelectorAll('.input-tools .tool-btn').length,
    hasHeaderActions: document.querySelectorAll('.header-actions .header-icon-btn').length,
    activeContactName: document.querySelector('.header-title')?.textContent?.trim() || '',
    htmlClass: document.documentElement.className,
    bodyClass: document.body.className
  }))()`
}

function readEmojiState() {
  return `(() => {
    const panel = document.querySelector('.emoji-picker')
    const activeTab = document.querySelector('.emoji-tab.active')
    const panelStyle = panel ? getComputedStyle(panel) : null
    const activeTabStyle = activeTab ? getComputedStyle(activeTab) : null
    return {
      visible: !!panel,
      backgroundColor: panelStyle?.backgroundColor || '',
      borderColor: panelStyle?.borderColor || '',
      tabBackgroundColor: activeTabStyle?.backgroundColor || '',
      tabColor: activeTabStyle?.color || '',
      fallbackTitles: [...document.querySelectorAll('.emoji-item-fail')].map((node) => node.getAttribute('title') || ''),
      entries: [...document.querySelectorAll('.emoji-list img.emoji-item')].map((node) => ({
        title: node.getAttribute('title') || '',
        alt: node.getAttribute('alt') || '',
        src: node.getAttribute('src') || ''
      }))
    }
  })()`
}

function readDetailState() {
  return `(() => {
    const panel = document.querySelector('.chat-detail-panel')
    const style = panel ? getComputedStyle(panel) : null
    const closeButton = document.querySelector('.detail-close-btn')
    const closeStyle = closeButton ? getComputedStyle(closeButton) : null
    return {
      visible: !!panel,
      backgroundColor: style?.backgroundColor || '',
      borderLeftColor: style?.borderLeftColor || '',
      boxShadow: style?.boxShadow || '',
      closeBorderRadius: closeStyle?.borderRadius || '',
      closeBorderWidth: closeStyle?.borderWidth || '',
      closeBackgroundColor: closeStyle?.backgroundColor || ''
    }
  })()`
}

function readHistoryState() {
  return `(() => {
    const search = document.querySelector('.chat-history-search')
    const searchStyle = search ? getComputedStyle(search) : null
    const closeButton = document.querySelector('.chat-history-dialog .el-dialog__headerbtn')
    const closeStyle = closeButton ? getComputedStyle(closeButton) : null
    const loadMoreButton = document.querySelector('.load-more-btn')
    const loadMoreStyle = loadMoreButton ? getComputedStyle(loadMoreButton) : null
    return {
      visible: !!document.querySelector('.chat-history-dialog'),
      searchBackgroundColor: searchStyle?.backgroundColor || '',
      closeBorderRadius: closeStyle?.borderRadius || '',
      closeBorderWidth: closeStyle?.borderWidth || '',
      closeBackgroundColor: closeStyle?.backgroundColor || '',
      loadMoreVisible: !!loadMoreButton,
      loadMoreBackgroundColor: loadMoreStyle?.backgroundColor || '',
      loadMoreFontSize: loadMoreStyle?.fontSize || '',
      loadMoreBorderRadius: loadMoreStyle?.borderRadius || ''
    }
  })()`
}

function readMenuState() {
  return `(() => {
    const panel = document.querySelector('.three-balls')
    const activeItem = document.querySelector('.ball-item.active')
    const activeIcon = activeItem?.querySelector('.ball-icon')
    const itemStyle = activeItem ? getComputedStyle(activeItem) : null
    const iconStyle = activeIcon ? getComputedStyle(activeIcon) : null
    return {
      visible: !!panel,
      activeBackgroundColor: itemStyle?.backgroundColor || '',
      activeTextColor: itemStyle?.color || '',
      activeBoxShadow: itemStyle?.boxShadow || '',
      activeIconBackgroundColor: iconStyle?.backgroundColor || '',
      activeIconColor: iconStyle?.color || ''
    }
  })()`
}

async function captureScreenshot(cdp, sessionId) {
  const screenshot = await cdp.send(
    'Page.captureScreenshot',
    { format: 'png', fromSurface: true, captureBeyondViewport: true },
    sessionId
  )
  writeFileSync(SCREENSHOT_PATH, Buffer.from(screenshot.data, 'base64'))
}

async function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true })
  const browserDir = mkdtempSync(join(tmpdir(), 'community-chat-theme-'))
  const chrome = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      `--remote-debugging-port=${DEBUG_PORT}`,
      `--window-size=${VIEWPORT.width},${VIEWPORT.height}`,
      `--user-data-dir=${browserDir}`,
      'about:blank'
    ],
    { stdio: 'ignore' }
  )

  const consoleLogs = []
  const exceptions = []

  try {
    const auth = await login()
    const wsUrl = await waitForDebuggerUrl(DEBUG_PORT)
    const cdp = createCdpClient(wsUrl)
    await cdp.open()

    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' })
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true })

    cdp.onMessage((message) => {
      if (message.sessionId !== sessionId) return
      if (message.method === 'Runtime.consoleAPICalled') {
        consoleLogs.push({
          level: message.params.type,
          text: message.params.args?.map((item) => item.value ?? item.description ?? '').join(' ')
        })
      }
      if (message.method === 'Runtime.exceptionThrown') {
        exceptions.push(message.params.exceptionDetails?.text || 'Unknown exception')
      }
    })

    await cdp.send('Page.enable', {}, sessionId)
    await cdp.send('Runtime.enable', {}, sessionId)
    await cdp.send('Network.enable', {}, sessionId)
    await cdp.send('Log.enable', {}, sessionId)

    await cdp.send('Network.setCookie', { name: 'Admin-Token', value: auth.token, url: 'http://localhost:81', path: '/' }, sessionId)
    if (auth.refreshToken) {
      await cdp.send('Network.setCookie', { name: 'Refresh-Token', value: auth.refreshToken, url: 'http://localhost:81', path: '/' }, sessionId)
    }

    await cdp.send('Page.navigate', { url: APP_URL }, sessionId)
    await waitForState(cdp, sessionId, readPageState(), (state) => state?.hasPage && state?.hasContacts > 0, 30, 1000)
    await dismissViteOverlay(cdp, sessionId)
    await forceDarkTheme(cdp, sessionId)

    await clickSelector(cdp, sessionId, '.contact-item', 0)
    await waitForState(cdp, sessionId, readPageState(), (state) => state?.hasInputTools > 0 && state?.hasHeaderActions >= 3 && state?.activeContactName, 24, 500)

    await clickSelector(cdp, sessionId, '.menu-trigger', 0)
    const menuState = await waitForState(cdp, sessionId, readMenuState(), (state) => state?.visible, 20, 300)

    await clickSelector(cdp, sessionId, '.input-tools .tool-btn', 0)
    await waitForState(cdp, sessionId, readEmojiState(), (state) => state?.visible, 20, 300)
    await delay(1200)
    const faceEmojiState = await evaluateJson(cdp, sessionId, readEmojiState())

    await clickSelector(cdp, sessionId, '.emoji-tab', 1)
    await delay(1200)
    const gestureEmojiState = await evaluateJson(cdp, sessionId, readEmojiState())

    await clickSelector(cdp, sessionId, '.header-actions .header-icon-btn', 2)
    const detailState = await waitForState(cdp, sessionId, readDetailState(), (state) => state?.visible, 20, 300)

    await clickSelector(cdp, sessionId, '.detail-panel-mask', 0)
    await delay(300)

    await clickSelector(cdp, sessionId, '.header-actions .header-icon-btn', 0)
    const historyState = await waitForState(cdp, sessionId, readHistoryState(), (state) => state?.visible, 20, 300)

    await delay(400)
    await captureScreenshot(cdp, sessionId)

    const failures = []
    if (faceEmojiState.backgroundColor === 'rgb(255, 255, 255)') {
      failures.push('暗色模式表情面板仍然是白底')
    }
    if (faceEmojiState.tabBackgroundColor === 'rgb(64, 158, 255)') {
      failures.push('表情分类激活态仍然使用默认蓝色高亮')
    }
    const faceKissSrc = faceEmojiState.entries?.[3]?.src || ''
    const gestureHandshakeSrc = gestureEmojiState.entries?.[3]?.src || ''
    const gestureHeartSrc = gestureEmojiState.entries?.[6]?.src || ''
    if (!faceKissSrc.includes('/3D/face_blowing_a_kiss_3d.png')) {
      failures.push('表情分类第 4 个表情仍未改写为可用的 fluent emoji URL')
    }
    if (!gestureHandshakeSrc.includes('/3D/handshake_3d.png')) {
      failures.push('手势分类第 4 个表情仍未改写为可用的 fluent emoji URL')
    }
    if (!gestureHeartSrc.includes('/3D/red_heart_3d.png')) {
      failures.push('手势分类第 7 个表情仍未改写为可用的 fluent emoji URL')
    }
    if (detailState.backgroundColor === 'rgb(255, 255, 255)') {
      failures.push('右上角详情侧栏仍然是白底')
    }
    if (parsePx(detailState.closeBorderRadius) < 16 || parsePx(detailState.closeBorderWidth) < 1) {
      failures.push('侧边聊天信息关闭按钮缺少圆形描边')
    }
    if (historyState.searchBackgroundColor === 'rgb(245, 245, 247)') {
      failures.push('聊天记录弹窗搜索区仍然使用浅色背景')
    }
    if (parsePx(historyState.closeBorderRadius) < 16 || parsePx(historyState.closeBorderWidth) < 1) {
      failures.push('聊天记录弹窗关闭按钮缺少圆形描边')
    }
    if (historyState.loadMoreVisible && (parsePx(historyState.loadMoreFontSize) < 13 || parsePx(historyState.loadMoreBorderRadius) < 16 || historyState.loadMoreBackgroundColor === 'rgba(0, 0, 0, 0)')) {
      failures.push('聊天记录弹窗加载更多按钮样式仍未收敛')
    }

    const report = {
      screenshot: SCREENSHOT_PATH,
      report: REPORT_PATH,
      pageState: await evaluateJson(cdp, sessionId, readPageState()),
      emoji: { face: faceEmojiState, gesture: gestureEmojiState },
      detail: detailState,
      history: historyState,
      failures,
      exceptions,
      consoleLogs
    }

    writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2))
    console.log(JSON.stringify(report, null, 2))
    cdp.close()

    if (failures.length) {
      throw new Error(failures.join('；'))
    }
  } finally {
    chrome.kill('SIGTERM')
    await delay(1200)
    try {
      rmSync(browserDir, { recursive: true, force: true })
    } catch {
      // ignore browser temp cleanup failures on Windows
    }
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})

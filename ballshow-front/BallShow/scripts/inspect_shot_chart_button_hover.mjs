import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { spawn } from 'node:child_process'

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const DEBUG_PORT = 9335
const APP_URL = 'http://localhost:81/basketball/shot-chart'
const LOGIN_URL = 'http://localhost:8080/login'
const OUTPUT_DIR = resolve('logs', 'shot-chart-button-hover')
const REPORT_PATH = join(OUTPUT_DIR, 'button-hover-report.json')
const SCREENSHOT_LIGHT = join(OUTPUT_DIR, 'button-hover-light.png')
const SCREENSHOT_DARK = join(OUTPUT_DIR, 'button-hover-dark.png')
const VIEWPORT = { width: 1600, height: 1200 }

function createCdpClient(wsUrl) {
  const socket = new WebSocket(wsUrl)
  let seq = 0
  const pending = new Map()

  socket.addEventListener('message', (event) => {
    const message = JSON.parse(String(event.data))
    if (!message.id || !pending.has(message.id)) return
    const { resolve, reject } = pending.get(message.id)
    pending.delete(message.id)
    if (message.error) reject(new Error(message.error.message))
    else resolve(message.result)
  })

  return {
    async open() {
      await new Promise((resolveOpen, rejectOpen) => {
        socket.addEventListener('open', resolveOpen, { once: true })
        socket.addEventListener('error', rejectOpen, { once: true })
      })
    },
    close() {
      socket.close()
    },
    send(method, params = {}, sessionId) {
      const id = ++seq
      socket.send(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params }))
      return new Promise((resolveSend, rejectSend) => pending.set(id, { resolve: resolveSend, reject: rejectSend }))
    }
  }
}

async function waitForDebuggerUrl() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`)
      const data = await response.json()
      if (data.webSocketDebuggerUrl) return data.webSocketDebuggerUrl
    } catch {}
    await delay(250)
  }
  throw new Error('Chrome 调试端口未启动')
}

async function login() {
  const response = await fetch(LOGIN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'admin123', code: '', uuid: '' })
  })
  const data = await response.json()
  if (!data?.token) throw new Error(`登录失败: ${JSON.stringify(data)}`)
  return data
}

async function evaluate(cdp, sessionId, expression) {
  const result = await cdp.send(
    'Runtime.evaluate',
    { expression, returnByValue: true, awaitPromise: true },
    sessionId
  )
  return result.result?.value
}

async function waitForPage(cdp, sessionId) {
  for (let i = 0; i < 30; i += 1) {
    const ready = await evaluate(
      cdp,
      sessionId,
      `(() => !!document.querySelector('.action-btn--spark') && document.readyState === 'complete')()`
    )
    if (ready) return
    await delay(500)
  }
  throw new Error('按钮未出现在页面中')
}

async function captureButtonState(cdp, sessionId, themeClass, screenshotPath) {
  await evaluate(
    cdp,
    sessionId,
    `(() => {
      document.documentElement.classList.remove('theme-dark','theme-light','dark','light')
      document.body.classList.remove('theme-dark','theme-light','dark','light')
      const modeClass = ${JSON.stringify(themeClass === 'theme-dark' ? 'dark' : 'light')}
      document.documentElement.classList.add(${JSON.stringify(themeClass)}, modeClass)
      document.body.classList.add(${JSON.stringify(themeClass)}, modeClass)
      return true
    })()`
  )

  await delay(300)

  const info = await evaluate(
    cdp,
    sessionId,
    `(() => {
      const button = document.querySelector('.action-btn--spark')
      const stars = [...document.querySelectorAll('.spark-star')]
      if (!button) return null
      const rect = button.getBoundingClientRect()
      const style = getComputedStyle(button)
      button.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }))
      button.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      button.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 }))
      const hoverStyle = getComputedStyle(button)
      const hoveredStars = stars.map((node) => {
        const nodeStyle = getComputedStyle(node)
        return {
          cls: node.className,
          top: nodeStyle.top,
          left: nodeStyle.left,
          opacity: nodeStyle.opacity
        }
      })
      return {
        themeClass: document.documentElement.className,
        background: style.backgroundImage,
        hoverBackground: hoverStyle.backgroundImage,
        borderColor: style.borderColor,
        hoverBorderColor: hoverStyle.borderColor,
        color: style.color,
        hoverColor: hoverStyle.color,
        stars: hoveredStars
      }
    })()`
  )

  const screenshot = await cdp.send(
    'Page.captureScreenshot',
    { format: 'png', fromSurface: true, captureBeyondViewport: false },
    sessionId
  )
  writeFileSync(screenshotPath, Buffer.from(screenshot.data, 'base64'))
  return info
}

async function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true })
  const browserDir = mkdtempSync(join(tmpdir(), 'shot-chart-hover-'))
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

  try {
    const auth = await login()
    const wsUrl = await waitForDebuggerUrl()
    const cdp = createCdpClient(wsUrl)
    await cdp.open()

    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' })
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true })

    await cdp.send('Page.enable', {}, sessionId)
    await cdp.send('Runtime.enable', {}, sessionId)
    await cdp.send('Network.enable', {}, sessionId)

    await cdp.send('Network.setCookie', { name: 'Admin-Token', value: auth.token, url: 'http://localhost:81', path: '/' }, sessionId)
    await cdp.send('Network.setCookie', { name: 'Refresh-Token', value: auth.refreshToken, url: 'http://localhost:81', path: '/' }, sessionId)

    await cdp.send('Page.navigate', { url: APP_URL }, sessionId)
    await waitForPage(cdp, sessionId)
    await delay(1200)

    const light = await captureButtonState(cdp, sessionId, 'theme-light', SCREENSHOT_LIGHT)
    const dark = await captureButtonState(cdp, sessionId, 'theme-dark', SCREENSHOT_DARK)

    writeFileSync(REPORT_PATH, JSON.stringify({ light, dark }, null, 2))
    console.log(JSON.stringify({ report: REPORT_PATH, lightScreenshot: SCREENSHOT_LIGHT, darkScreenshot: SCREENSHOT_DARK, light, dark }, null, 2))
    cdp.close()
  } finally {
    chrome.kill('SIGTERM')
    await delay(800)
    rmSync(browserDir, { recursive: true, force: true })
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})

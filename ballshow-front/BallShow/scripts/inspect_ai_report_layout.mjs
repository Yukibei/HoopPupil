import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { spawn } from 'node:child_process'

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const DEBUG_PORT = 9335
const APP_URL = 'http://localhost:81/basketball/ai-report'
const LOGIN_URL = 'http://localhost:8080/login'
const OUTPUT_DIR = resolve('logs', 'ai-report-layout')
const LIGHT_SCREENSHOT_PATH = join(OUTPUT_DIR, 'ai-report-light.png')
const DARK_SCREENSHOT_PATH = join(OUTPUT_DIR, 'ai-report-dark.png')
const LIGHT_ACTIVE_SCREENSHOT_PATH = join(OUTPUT_DIR, 'ai-report-light-active.png')
const REPORT_PATH = join(OUTPUT_DIR, 'ai-report-report.json')
const VIEWPORT = { width: 1600, height: 2600 }

function createCdpClient(wsUrl) {
  const socket = new WebSocket(wsUrl)
  let seq = 0
  const pending = new Map()
  const listeners = new Set()

  socket.addEventListener('message', (event) => {
    const message = JSON.parse(String(event.data))
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) {
        reject(new Error(message.error.message))
      } else {
        resolve(message.result)
      }
      return
    }
    listeners.forEach((listener) => listener(message))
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
    onMessage(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    send(method, params = {}, sessionId) {
      const id = ++seq
      const payload = sessionId ? { id, method, params, sessionId } : { id, method, params }
      socket.send(JSON.stringify(payload))
      return new Promise((resolveSend, rejectSend) => {
        pending.set(id, { resolve: resolveSend, reject: rejectSend })
      })
    }
  }
}

async function waitForDebuggerUrl() {
  for (let index = 0; index < 40; index += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`)
      if (response.ok) {
        const data = await response.json()
        if (data.webSocketDebuggerUrl) {
          return data.webSocketDebuggerUrl
        }
      }
    } catch {
      // wait for chrome bootstrap
    }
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
  if (!data?.token) {
    throw new Error(`登录失败: ${JSON.stringify(data)}`)
  }
  return data
}

async function evaluateJson(cdp, sessionId, expression) {
  const result = await cdp.send(
    'Runtime.evaluate',
    {
      expression,
      returnByValue: true,
      awaitPromise: true
    },
    sessionId
  )
  return result.result?.value
}

async function waitForAiReport(cdp, sessionId) {
  for (let index = 0; index < 24; index += 1) {
    const state = await evaluateJson(
      cdp,
      sessionId,
      `(() => ({
        href: location.href,
        title: document.title,
        readyState: document.readyState,
        hasAiReport: !!document.querySelector('.ai-report-page'),
        hasLogin: !!document.querySelector('input[placeholder="Username"]'),
        loaderVisible: !!document.querySelector('#loader-wrapper')
      }))()`
    )
    if (state?.hasAiReport || state?.hasLogin) {
      return state
    }
    await delay(1000)
  }
  return evaluateJson(
    cdp,
    sessionId,
    `(() => ({
      href: location.href,
      title: document.title,
      readyState: document.readyState,
      hasAiReport: !!document.querySelector('.ai-report-page'),
      hasLogin: !!document.querySelector('input[placeholder="Username"]'),
      loaderVisible: !!document.querySelector('#loader-wrapper')
    }))()`
  )
}

async function ensureAiReportReady(cdp, sessionId) {
  let state = await waitForAiReport(cdp, sessionId)
  if (state?.hasAiReport) {
    return state
  }

  await cdp.send('Page.navigate', { url: APP_URL }, sessionId)
  state = await waitForAiReport(cdp, sessionId)
  return state
}

async function applyTheme(cdp, sessionId, theme) {
  await evaluateJson(
    cdp,
    sessionId,
    `(() => {
      const storage = JSON.parse(localStorage.getItem('layout-setting') || '{}')
      storage.sideTheme = ${JSON.stringify(theme)} === 'dark' ? 'theme-dark' : 'theme-light'
      localStorage.setItem('layout-setting', JSON.stringify(storage))
      return storage.sideTheme
    })()`
  )
  await cdp.send('Page.reload', { ignoreCache: true }, sessionId)
  await ensureAiReportReady(cdp, sessionId)
  await evaluateJson(
    cdp,
    sessionId,
    `(() => {
      const html = document.documentElement
      const body = document.body
      return {
        html: [...html.classList],
        body: [...body.classList]
      }
    })()`
  )
  await delay(1500)
}

async function captureScreenshot(cdp, sessionId, filePath) {
  const screenshot = await cdp.send(
    'Page.captureScreenshot',
    { format: 'png', fromSurface: true, captureBeyondViewport: true },
    sessionId
  )
  writeFileSync(filePath, Buffer.from(screenshot.data, 'base64'))
}

async function openFirstHistoryCard(cdp, sessionId) {
  const result = await evaluateJson(
    cdp,
    sessionId,
    `(() => {
      const card = document.querySelector('.history-card')
      if (!card) {
        return false
      }
      card.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      return true
    })()`
  )

  if (result) {
    await delay(2200)
  }

  return result
}

async function collectMetrics(cdp, sessionId) {
  return evaluateJson(
    cdp,
    sessionId,
    `(() => {
      const box = (selector) => {
        const node = document.querySelector(selector)
        if (!node) return null
        const rect = node.getBoundingClientRect()
        return {
          selector,
          x: Math.round(rect.x),
          y: Math.round(rect.y),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          text: (node.innerText || '').trim().slice(0, 240)
        }
      }

      return {
        bodyText: (document.body.innerText || '').trim().slice(0, 1600),
        page: box('.ai-report-page'),
        studio: box('.ai-report-studio'),
        header: box('.report-header'),
        sidebar: box('.workspace-sidebar'),
        reader: box('.reader-shell'),
        history: box('.history-shell'),
        historyGrid: box('.history-grid'),
        readerHero: box('.reader-hero'),
        readerBrief: box('.reader-brief-grid')
      }
    })()`
  )
}

async function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true })
  const browserDir = mkdtempSync(join(tmpdir(), 'ai-report-cdp-'))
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
    const wsUrl = await waitForDebuggerUrl()
    const cdp = createCdpClient(wsUrl)
    await cdp.open()

    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' })
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true })

    cdp.onMessage((message) => {
      if (message.sessionId !== sessionId) {
        return
      }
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

    await cdp.send(
      'Network.setCookie',
      { name: 'Admin-Token', value: auth.token, url: 'http://localhost:81', path: '/' },
      sessionId
    )
    await cdp.send(
      'Network.setCookie',
      { name: 'Refresh-Token', value: auth.refreshToken, url: 'http://localhost:81', path: '/' },
      sessionId
    )

    await cdp.send('Page.navigate', { url: APP_URL }, sessionId)
    const state = await ensureAiReportReady(cdp, sessionId)
    await delay(3000)

    await applyTheme(cdp, sessionId, 'light')
    const lightMetrics = await collectMetrics(cdp, sessionId)
    await captureScreenshot(cdp, sessionId, LIGHT_SCREENSHOT_PATH)
    const hasHistoryCard = await openFirstHistoryCard(cdp, sessionId)
    const activeLightMetrics = hasHistoryCard ? await collectMetrics(cdp, sessionId) : null
    if (hasHistoryCard) {
      await captureScreenshot(cdp, sessionId, LIGHT_ACTIVE_SCREENSHOT_PATH)
    }

    await applyTheme(cdp, sessionId, 'dark')
    const darkMetrics = await collectMetrics(cdp, sessionId)
    await captureScreenshot(cdp, sessionId, DARK_SCREENSHOT_PATH)

    writeFileSync(
      REPORT_PATH,
      JSON.stringify(
        {
          state,
          metrics: { light: lightMetrics, lightActive: activeLightMetrics, dark: darkMetrics },
          consoleLogs,
          exceptions,
          screenshots: {
            light: LIGHT_SCREENSHOT_PATH,
            lightActive: LIGHT_ACTIVE_SCREENSHOT_PATH,
            dark: DARK_SCREENSHOT_PATH
          }
        },
        null,
        2
      )
    )

    cdp.close()
    console.log(
      JSON.stringify(
        {
          screenshots: {
            light: LIGHT_SCREENSHOT_PATH,
            lightActive: LIGHT_ACTIVE_SCREENSHOT_PATH,
            dark: DARK_SCREENSHOT_PATH
          },
          report: REPORT_PATH,
          state,
          exceptions,
          consoleLogs
        },
        null,
        2
      )
    )
  } finally {
    chrome.kill('SIGTERM')
    await delay(1200)
    try {
      rmSync(browserDir, { recursive: true, force: true })
    } catch {
      // Chrome 在 Windows 上可能短暂占用 Crashpad 文件，不影响截图结果
    }
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})

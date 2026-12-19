import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { spawn } from 'node:child_process'

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const DEBUG_PORT = 9334
const APP_URL = 'http://localhost:81/basketball/shot-chart'
const LOGIN_URL = 'http://localhost:8080/login'
const OUTPUT_DIR = resolve('logs', 'shot-chart-layout')
const SCREENSHOT_PATH = join(OUTPUT_DIR, 'shot-chart-authenticated.png')
const REPORT_PATH = join(OUTPUT_DIR, 'shot-chart-report.json')
const VIEWPORT = { width: 1600, height: 2400 }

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

async function waitForShotChart(cdp, sessionId) {
  for (let index = 0; index < 24; index += 1) {
    const state = await evaluateJson(
      cdp,
      sessionId,
      `(() => ({
        href: location.href,
        title: document.title,
        readyState: document.readyState,
        hasShotChart: !!document.querySelector('.shot-chart-page'),
        hasLogin: !!document.querySelector('input[placeholder="Username"]'),
        loaderVisible: !!document.querySelector('#loader-wrapper')
      }))()`
    )
    if (state?.hasShotChart || state?.hasLogin) {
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
      hasShotChart: !!document.querySelector('.shot-chart-page'),
      hasLogin: !!document.querySelector('input[placeholder="Username"]'),
      loaderVisible: !!document.querySelector('#loader-wrapper')
    }))()`
  )
}

async function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true })
  const browserDir = mkdtempSync(join(tmpdir(), 'shot-chart-cdp-'))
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
    const state = await waitForShotChart(cdp, sessionId)
    await delay(3000)

    const metrics = await evaluateJson(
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
          bodyText: (document.body.innerText || '').trim().slice(0, 1200),
          page: box('.shot-chart-page'),
          studio: box('.shot-chart-studio'),
          rail: box('.shot-chart-rail'),
          stage: box('.shot-chart-stage__surface'),
          notes: box('.shot-chart-explain'),
          statusBoard: box('.shot-chart-status-board')
        }
      })()`
    )

    const screenshot = await cdp.send(
      'Page.captureScreenshot',
      { format: 'png', fromSurface: true, captureBeyondViewport: true },
      sessionId
    )

    writeFileSync(SCREENSHOT_PATH, Buffer.from(screenshot.data, 'base64'))
    writeFileSync(
      REPORT_PATH,
      JSON.stringify(
        {
          state,
          metrics,
          consoleLogs,
          exceptions,
          screenshot: SCREENSHOT_PATH
        },
        null,
        2
      )
    )

    cdp.close()
    console.log(JSON.stringify({ screenshot: SCREENSHOT_PATH, report: REPORT_PATH, state, exceptions, consoleLogs }, null, 2))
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

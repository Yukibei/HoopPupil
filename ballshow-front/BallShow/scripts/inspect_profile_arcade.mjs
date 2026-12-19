import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { createCdpClient, dismissViteOverlay, evaluateJson, waitForDebuggerUrl, waitForState } from './lib/cdp-helpers.mjs'

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const DEBUG_PORT = 9336
const APP_URL = 'http://localhost:81/basketball/profile'
const LOGIN_URL = 'http://localhost:8080/login'
const OUTPUT_DIR = resolve('logs', 'profile-arcade')
const REPORT_PATH = join(OUTPUT_DIR, 'profile-arcade-report.json')
const SCREENSHOT_PATH = join(OUTPUT_DIR, 'profile-arcade-page.png')
const VIEWPORT = { width: 1680, height: 1500 }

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

function readArcadeStateExpression() {
  return `(() => {
    const toggle = document.querySelector('.profile-arcade-toggle')
    const panel = document.querySelector('.profile-arcade__panel')
    const frame = document.querySelector('.profile-arcade__frame')
    const shell = document.querySelector('.profile-arcade__frame-shell')
    const panelStyle = panel ? getComputedStyle(panel) : null
    const frameDoc = frame?.contentDocument
    const frameWindow = frame?.contentWindow
    const score = frameDoc?.querySelector('#score')?.textContent || ''
    const trials = frameDoc?.querySelector('#trials')?.textContent || ''
    return {
      href: location.href,
      readyState: document.readyState,
      hasProfilePage: !!document.querySelector('.profile-page'),
      hasArcade: !!document.querySelector('.profile-arcade'),
      hasToggle: !!toggle,
      toggleExpanded: toggle?.getAttribute('aria-expanded') || '',
      toggleText: (toggle?.innerText || '').replace(/\\s+/g, ' ').trim(),
      panelOpen: !!panel,
      frameSrc: frame?.getAttribute('src') || '',
      frameReady: Boolean(frameDoc && frameWindow && frameDoc.readyState === 'complete' && frameDoc.querySelector('#shootButton')),
      frameTitle: frameDoc?.title || '',
      score,
      trials,
      panelBorderColor: panelStyle?.borderColor || '',
      panelBackgroundImage: panelStyle?.backgroundImage || '',
      shellHeight: shell ? Math.round(shell.getBoundingClientRect().height) : 0
    }
  })()`
}

async function clickSelector(cdp, sessionId, selector) {
  return evaluateJson(
    cdp,
    sessionId,
    `(() => {
      const target = document.querySelector(${JSON.stringify(selector)})
      if (!target) return { ok: false, reason: 'missing' }
      target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
      return { ok: true }
    })()`
  )
}

async function simulateShot(cdp, sessionId) {
  return evaluateJson(
    cdp,
    sessionId,
    `(() => {
      const frame = document.querySelector('.profile-arcade__frame')
      const win = frame?.contentWindow
      const doc = frame?.contentDocument
      const button = doc?.querySelector('#shootButton')
      if (!win || !doc || !button) return { ok: false, reason: 'frame-not-ready' }
      const createEvent = (type, buttons) => new win.MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        button: 0,
        buttons
      })
      button.dispatchEvent(createEvent('mousedown', 1))
      return new Promise((resolve) => {
        win.setTimeout(() => {
          button.dispatchEvent(createEvent('mouseup', 0))
          win.setTimeout(() => {
            resolve({
              ok: true,
              score: doc.querySelector('#score')?.textContent || '',
              trials: doc.querySelector('#trials')?.textContent || ''
            })
          }, 320)
        }, 420)
      })
    })()`
  )
}

async function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true })
  const browserDir = mkdtempSync(join(tmpdir(), 'profile-arcade-cdp-'))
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

    await cdp.send(
      'Network.setCookie',
      { name: 'Admin-Token', value: auth.token, url: 'http://localhost:81', path: '/' },
      sessionId
    )
    if (auth.refreshToken) {
      await cdp.send(
        'Network.setCookie',
        { name: 'Refresh-Token', value: auth.refreshToken, url: 'http://localhost:81', path: '/' },
        sessionId
      )
    }

    await cdp.send('Page.navigate', { url: APP_URL }, sessionId)
    const beforeOpenState = await waitForState(
      cdp,
      sessionId,
      readArcadeStateExpression(),
      (state) => state?.hasProfilePage && state?.hasArcade && state?.hasToggle,
      24,
      1000
    )

    await dismissViteOverlay(cdp, sessionId)
    const openResult = await clickSelector(cdp, sessionId, '.profile-arcade-toggle')
    const afterOpenState = await waitForState(
      cdp,
      sessionId,
      readArcadeStateExpression(),
      (state) => state?.panelOpen && state?.frameReady,
      24,
      500
    )

    const shotResult = await simulateShot(cdp, sessionId)
    const afterShotState = await waitForState(
      cdp,
      sessionId,
      readArcadeStateExpression(),
      (state) => state?.trials === '1',
      10,
      250
    )

    await dismissViteOverlay(cdp, sessionId)
    const screenshot = await cdp.send(
      'Page.captureScreenshot',
      { format: 'png', fromSurface: true, captureBeyondViewport: true },
      sessionId
    )
    writeFileSync(SCREENSHOT_PATH, Buffer.from(screenshot.data, 'base64'))

    const report = {
      auth: { hasToken: Boolean(auth.token) },
      beforeOpenState,
      openResult,
      afterOpenState,
      shotResult,
      afterShotState,
      exceptions,
      consoleLogs,
      screenshot: SCREENSHOT_PATH
    }
    writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2))
    cdp.close()

    console.log(JSON.stringify({ report: REPORT_PATH, screenshot: SCREENSHOT_PATH, beforeOpenState, afterOpenState, shotResult, afterShotState, exceptions, consoleLogs }, null, 2))
  } finally {
    chrome.kill('SIGTERM')
    await delay(1200)
    try {
      rmSync(browserDir, { recursive: true, force: true })
    } catch {
      // ignore cleanup failure
    }
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})

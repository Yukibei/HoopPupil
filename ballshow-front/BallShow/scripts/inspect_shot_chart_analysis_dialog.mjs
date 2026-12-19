import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { createCdpClient, dismissViteOverlay, evaluateJson, waitForDebuggerUrl, waitForState } from './lib/cdp-helpers.mjs'

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const DEBUG_PORT = 9338
const APP_URL = 'http://localhost:81/basketball/shot-chart'
const LOGIN_URL = 'http://localhost:8080/login'
const OUTPUT_DIR = resolve('logs', 'shot-chart-analysis-dialog')
const SCREENSHOT_PATH = join(OUTPUT_DIR, 'shot-chart-analysis-dialog.png')
const REPORT_PATH = join(OUTPUT_DIR, 'shot-chart-analysis-dialog.json')
const VIEWPORT = { width: 1600, height: 1600 }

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

function readDialogState() {
  return `(() => {
    const dialog = document.querySelector('.shot-analysis-dialog')
    const title = dialog?.querySelector('.dialog-title')
    const pills = [...document.querySelectorAll('.shot-analysis-dialog .dialog-intro .stage-flip-label')]
    const buttons = [...document.querySelectorAll('.shot-analysis-dialog .el-button')]
    return {
      hasPage: !!document.querySelector('.shot-chart-page'),
      hasTrigger: !!document.querySelector('.action-btn--spark'),
      hasDialog: !!dialog,
      title: title?.innerText?.trim() || '',
      pillTexts: pills.map((node) => node.innerText.trim()),
      buttonTexts: buttons.map((node) => node.innerText.replace(/\\s+/g, ' ').trim()),
      buttonClasses: buttons.map((node) => node.className),
      buttonStyles: buttons.map((node) => {
        const style = getComputedStyle(node)
        return {
          backgroundImage: style.backgroundImage,
          borderColor: style.borderColor,
          boxShadow: style.boxShadow,
          color: style.color
        }
      })
    }
  })()`
}

async function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true })
  const browserDir = mkdtempSync(join(tmpdir(), 'shot-chart-analysis-dialog-'))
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
    await waitForState(
      cdp,
      sessionId,
      readDialogState(),
      (state) => state?.hasPage && state?.hasTrigger,
      24,
      1000
    )

    await dismissViteOverlay(cdp, sessionId)
    await clickSelector(cdp, sessionId, '.action-btn--spark')

    const state = await waitForState(
      cdp,
      sessionId,
      readDialogState(),
      (current) => current?.hasDialog && current?.pillTexts?.length === 4,
      24,
      300
    )

    await delay(400)
    const screenshot = await cdp.send(
      'Page.captureScreenshot',
      { format: 'png', fromSurface: true, captureBeyondViewport: true },
      sessionId
    )
    writeFileSync(SCREENSHOT_PATH, Buffer.from(screenshot.data, 'base64'))
    writeFileSync(REPORT_PATH, JSON.stringify({ state, exceptions, consoleLogs }, null, 2))

    console.log(JSON.stringify({ screenshot: SCREENSHOT_PATH, report: REPORT_PATH, state, exceptions, consoleLogs }, null, 2))
    cdp.close()
  } finally {
    chrome.kill('SIGTERM')
    await delay(1200)
    rmSync(browserDir, { recursive: true, force: true })
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})

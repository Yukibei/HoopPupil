import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtempSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { createCdpClient, dismissViteOverlay, evaluateJson, waitForDebuggerUrl, waitForState } from './lib/cdp-helpers.mjs'

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const DEBUG_PORT = 9337
const APP_URL = 'http://localhost:81/basketball/profile'
const LOGIN_URL = 'http://localhost:8080/login'
const OUTPUT_DIR = resolve('logs', 'profile-arcade-stuck')
const REPORT_PATH = join(OUTPUT_DIR, 'diagnose-profile-arcade-stuck.json')
const HOLD_DURATIONS = [260, 340, 420, 500, 580, 660]
const VIEWPORT = { width: 1680, height: 1400 }
const BALL = { originX: 62.1, originY: 447.6 }
const RIM_ZONE = { minX: 650, maxX: 770, minY: 160, maxY: 260 }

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

function readFrameStateExpression() {
  return `(() => {
    const frame = document.querySelector('.profile-arcade__frame')
    const doc = frame?.contentDocument
    const win = frame?.contentWindow
    const button = doc?.querySelector('#shootButton')
    const ball = doc?.querySelector('#ball')
    const transform = ball?._gsTransform || { x: 0, y: 0, rotation: 0 }
    const x = Number(transform.x) || 0
    const y = Number(transform.y) || 0
    const worldX = ${BALL.originX} + x
    const worldY = ${BALL.originY} + y
    return {
      pageReady: !!document.querySelector('.profile-page'),
      arcadeReady: !!document.querySelector('.profile-arcade'),
      panelOpen: !!document.querySelector('.profile-arcade__panel'),
      frameReady: Boolean(frame && doc && win && doc.readyState === 'complete' && button),
      trials: doc?.querySelector('#trials')?.textContent || '',
      score: doc?.querySelector('#score')?.textContent || '',
      ball: {
        x,
        y,
        worldX,
        worldY,
        rotation: Number(transform.rotation) || 0
      },
      nearRim: worldX >= ${RIM_ZONE.minX} && worldX <= ${RIM_ZONE.maxX} && worldY >= ${RIM_ZONE.minY} && worldY <= ${RIM_ZONE.maxY}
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

async function takeShot(cdp, sessionId, holdMs) {
  return evaluateJson(
    cdp,
    sessionId,
    `(() => {
      const frame = document.querySelector('.profile-arcade__frame')
      const doc = frame?.contentDocument
      const win = frame?.contentWindow
      const button = doc?.querySelector('#shootButton')
      if (!doc || !win || !button) return { ok: false, reason: 'frame-not-ready' }
      const trialsBefore = doc.querySelector('#trials')?.textContent || ''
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
              trialsBefore,
              trialsAfter: doc.querySelector('#trials')?.textContent || '',
              score: doc.querySelector('#score')?.textContent || ''
            })
          }, 80)
        }, ${holdMs})
      })
    })()`
  )
}

async function sampleTrajectory(cdp, sessionId, sampleCount = 28, intervalMs = 100) {
  const samples = []
  for (let index = 0; index < sampleCount; index += 1) {
    samples.push(await evaluateJson(cdp, sessionId, readFrameStateExpression()))
    await delay(intervalMs)
  }
  return samples
}

function detectStuck(samples) {
  let stableNearRimCount = 0
  let previous = null

  for (const sample of samples) {
    if (!sample?.nearRim) {
      stableNearRimCount = 0
      previous = sample
      continue
    }

    if (!previous) {
      stableNearRimCount = 1
      previous = sample
      continue
    }

    const dx = Math.abs(sample.ball.worldX - previous.ball.worldX)
    const dy = Math.abs(sample.ball.worldY - previous.ball.worldY)
    if (dx < 0.35 && dy < 0.35) {
      stableNearRimCount += 1
    } else {
      stableNearRimCount = 1
    }

    if (stableNearRimCount >= 5) {
      return {
        stuck: true,
        worldX: sample.ball.worldX,
        worldY: sample.ball.worldY,
        stableNearRimCount
      }
    }

    previous = sample
  }

  return { stuck: false }
}

async function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true })
  const browserDir = mkdtempSync(join(tmpdir(), 'profile-arcade-stuck-'))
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
      readFrameStateExpression(),
      (state) => state?.pageReady && state?.arcadeReady,
      24,
      1000
    )
    await dismissViteOverlay(cdp, sessionId)
    await clickSelector(cdp, sessionId, '.profile-arcade-toggle')
    await waitForState(
      cdp,
      sessionId,
      readFrameStateExpression(),
      (state) => state?.panelOpen && state?.frameReady,
      24,
      500
    )

    const attempts = []
    for (const holdMs of HOLD_DURATIONS) {
      const shotResult = await takeShot(cdp, sessionId, holdMs)
      const samples = await sampleTrajectory(cdp, sessionId)
      const stuck = detectStuck(samples)
      attempts.push({
        holdMs,
        shotResult,
        stuck,
        firstSamples: samples.slice(0, 8),
        lastSamples: samples.slice(-8)
      })
      await delay(500)
    }

    const report = { attempts, exceptions, consoleLogs }
    writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2))
    console.log(JSON.stringify({ report: REPORT_PATH, attempts, exceptions, consoleLogs }, null, 2))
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

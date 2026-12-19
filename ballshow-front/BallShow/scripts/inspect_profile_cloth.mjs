import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { spawn } from 'node:child_process'

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const DEBUG_PORT = 9335
const APP_URL = 'http://localhost:81/basketball/profile'
const LOGIN_URL = 'http://localhost:8080/login'
const PROFILE_API_URL = 'http://localhost:8080/basketball/profile'
const OUTPUT_DIR = resolve('logs', 'profile-cloth')
const REPORT_PATH = join(OUTPUT_DIR, 'profile-cloth-report.json')
const SCREENSHOT_PATH = join(OUTPUT_DIR, 'profile-cloth-page.png')
const GRAB_SCREENSHOT_PATH = join(OUTPUT_DIR, 'profile-cloth-grab.png')
const CORNER_GRAB_SCREENSHOT_PATH = join(OUTPUT_DIR, 'profile-cloth-grab-corner.png')
const RELEASE_SCREENSHOT_PATH = join(OUTPUT_DIR, 'profile-cloth-release.png')
const DARK_SCREENSHOT_PATH = join(OUTPUT_DIR, 'profile-cloth-page-dark.png')
const VIEWPORT = { width: 1680, height: 1200 }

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
      if (message.error) reject(new Error(message.error.message))
      else resolve(message.result)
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
        if (data.webSocketDebuggerUrl) return data.webSocketDebuggerUrl
      }
    } catch {
      // ignore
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

async function fetchProfile(token) {
  const response = await fetch(PROFILE_API_URL, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })
  return response.json()
}

async function evaluateJson(cdp, sessionId, expression) {
  const result = await cdp.send(
    'Runtime.evaluate',
    { expression, returnByValue: true, awaitPromise: true },
    sessionId
  )
  return result.result?.value
}

async function dismissViteOverlay(cdp, sessionId) {
  return evaluateJson(
    cdp,
    sessionId,
    `(() => {
      const overlays = Array.from(document.querySelectorAll('vite-error-overlay'))
      overlays.forEach((overlay) => overlay.remove())
      return { removed: overlays.length }
    })()`
  )
}

async function readCanvasProbe(cdp, sessionId) {
  return evaluateJson(
    cdp,
    sessionId,
    `(() => {
      const canvas = document.querySelector('.cloth-stage__host canvas')
      if (!canvas) return { ok: false, reason: 'canvas-missing' }
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
      if (!gl) return { ok: false, reason: 'webgl-missing' }
      const readAt = (xRatio, yRatio) => {
        const x = Math.max(0, Math.min(gl.drawingBufferWidth - 1, Math.floor(gl.drawingBufferWidth * xRatio)))
        const y = Math.max(0, Math.min(gl.drawingBufferHeight - 1, Math.floor(gl.drawingBufferHeight * yRatio)))
        const data = new Uint8Array(4)
        gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, data)
        return Array.from(data)
      }
      return {
        ok: true,
        center: readAt(0.5, 0.5),
        upper: readAt(0.5, 0.72),
        lower: readAt(0.5, 0.28)
      }
    })()`
  )
}

async function waitForPageReady(cdp, sessionId) {
  for (let index = 0; index < 24; index += 1) {
    const state = await evaluateJson(
      cdp,
      sessionId,
      `(() => ({
        href: location.href,
        readyState: document.readyState,
        hasProfilePage: !!document.querySelector('.profile-page'),
        hasStageHost: !!document.querySelector('.cloth-stage__host canvas'),
        leftImage: document.querySelector('.portrait-card__image')?.getAttribute('src') || '',
        stageCanvas: !!document.querySelector('.cloth-stage__host canvas'),
        storedPortrait: window.localStorage.getItem('ballshow:player-profile:portrait-url') || ''
      }))()`
    )
    if (state?.hasProfilePage && state?.hasStageHost) return state
    await delay(1000)
  }
  return evaluateJson(
    cdp,
    sessionId,
    `(() => ({
      href: location.href,
      readyState: document.readyState,
      hasProfilePage: !!document.querySelector('.profile-page'),
      hasStageHost: !!document.querySelector('.cloth-stage__host canvas'),
      leftImage: document.querySelector('.portrait-card__image')?.getAttribute('src') || '',
      stageCanvas: !!document.querySelector('.cloth-stage__host canvas'),
      storedPortrait: window.localStorage.getItem('ballshow:player-profile:portrait-url') || ''
    }))()`
  )
}

async function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true })
  const browserDir = mkdtempSync(join(tmpdir(), 'profile-cloth-cdp-'))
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
    const profileResponse = await fetchProfile(auth.token)
    const wsUrl = await waitForDebuggerUrl()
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
    const readyState = await waitForPageReady(cdp, sessionId)
    await delay(3500)

    const readDiagnosticsExpression = `(() => {
        const stage = document.querySelector('.cloth-stage')
        const host = document.querySelector('.cloth-stage__host')
        const canvas = host?.querySelector('canvas')
        const reserve = document.querySelector('.profile-layout__reserve')
        const rect = (node) => {
          if (!node) return null
          const box = node.getBoundingClientRect()
          return {
            width: Math.round(box.width),
            height: Math.round(box.height),
            x: Math.round(box.x),
            y: Math.round(box.y)
          }
        }
        return {
          pageTitle: document.querySelector('.profile-page-title')?.innerText || '',
          leftImage: document.querySelector('.portrait-card__image')?.getAttribute('src') || '',
          storedPortrait: window.localStorage.getItem('ballshow:player-profile:portrait-url') || '',
          stageClass: stage?.className || '',
          hostRect: rect(host),
          reserveRect: rect(reserve),
          canvasRect: rect(canvas),
          canvasOpacity: canvas ? getComputedStyle(canvas).opacity : '',
          canvasCursor: canvas ? getComputedStyle(canvas).cursor : ''
        }
      })()`

    const diagnostics = await evaluateJson(
      cdp,
      sessionId,
      readDiagnosticsExpression
    )
    const preGrabDebug = await evaluateJson(
      cdp,
      sessionId,
      `(() => ({
        clothDebug: window.__portraitClothDebug || null,
        canvasDataset: (() => {
          const canvas = document.querySelector('.cloth-stage__host canvas')
          return canvas ? { ...canvas.dataset } : null
        })()
      }))()`
    )
    const preGrabProbe = await readCanvasProbe(cdp, sessionId)
    await dismissViteOverlay(cdp, sessionId)

    const screenshot = await cdp.send(
      'Page.captureScreenshot',
      { format: 'png', fromSurface: true, captureBeyondViewport: true },
      sessionId
    )
    const grabSimulation = await evaluateJson(
      cdp,
      sessionId,
      `(() => {
        const canvas = document.querySelector('.cloth-stage__host canvas')
        if (!canvas) return { ok: false, reason: 'canvas-missing' }
        const rect = canvas.getBoundingClientRect()
        const startX = rect.left + rect.width * 0.38
        const startY = rect.top + rect.height * 0.46
        const midX = startX + rect.width * 0.06
        const midY = startY - rect.height * 0.04
        const endX = startX + rect.width * 0.12
        const endY = startY - rect.height * 0.09
        const fire = (type, x, y, buttons) => {
          canvas.dispatchEvent(new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            composed: true,
            clientX: x,
            clientY: y,
            pointerId: 1,
            pointerType: 'mouse',
            isPrimary: true,
            button: 0,
            buttons
          }))
        }
        fire('pointerenter', startX, startY, 0)
        fire('pointermove', startX, startY, 0)
        fire('pointerdown', startX, startY, 1)
        fire('pointermove', midX, midY, 1)
        fire('pointermove', endX, endY, 1)
        return {
          ok: true,
          start: { x: Math.round(startX), y: Math.round(startY) },
          end: { x: Math.round(endX), y: Math.round(endY) }
        }
      })()`
    )
    await delay(360)
    const postGrabDebug = await evaluateJson(
      cdp,
      sessionId,
      `(() => ({
        clothDebug: window.__portraitClothDebug || null,
        canvasDataset: (() => {
          const canvas = document.querySelector('.cloth-stage__host canvas')
          return canvas ? { ...canvas.dataset } : null
        })()
      }))()`
    )
    const postGrabProbe = await readCanvasProbe(cdp, sessionId)
    await dismissViteOverlay(cdp, sessionId)
    const grabScreenshot = await cdp.send(
      'Page.captureScreenshot',
      { format: 'png', fromSurface: true, captureBeyondViewport: true },
      sessionId
    )
    await evaluateJson(
      cdp,
      sessionId,
      `(() => {
        const canvas = document.querySelector('.cloth-stage__host canvas')
        if (!canvas) return { ok: false, reason: 'canvas-missing' }
        const rect = canvas.getBoundingClientRect()
        canvas.dispatchEvent(new PointerEvent('pointerup', {
          bubbles: true,
          cancelable: true,
          composed: true,
          clientX: rect.left + rect.width * 0.5,
          clientY: rect.top + rect.height * 0.4,
          pointerId: 1,
          pointerType: 'mouse',
          isPrimary: true,
          button: 0,
          buttons: 0
        }))
        return { ok: true }
      })()`
    )
    await delay(180)
    const cornerGrabSimulation = await evaluateJson(
      cdp,
      sessionId,
      `(() => {
        const canvas = document.querySelector('.cloth-stage__host canvas')
        if (!canvas) return { ok: false, reason: 'canvas-missing' }
        const rect = canvas.getBoundingClientRect()
        const startX = rect.left + rect.width * 0.84
        const startY = rect.top + rect.height * 0.84
        const midX = startX - rect.width * 0.03
        const midY = startY - rect.height * 0.08
        const endX = startX - rect.width * 0.06
        const endY = startY - rect.height * 0.18
        const fire = (type, x, y, buttons) => {
          canvas.dispatchEvent(new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            composed: true,
            clientX: x,
            clientY: y,
            pointerId: 1,
            pointerType: 'mouse',
            isPrimary: true,
            button: 0,
            buttons
          }))
        }
        fire('pointerenter', startX, startY, 0)
        fire('pointermove', startX, startY, 0)
        fire('pointerdown', startX, startY, 1)
        fire('pointermove', midX, midY, 1)
        fire('pointermove', endX, endY, 1)
        return {
          ok: true,
          start: { x: Math.round(startX), y: Math.round(startY) },
          end: { x: Math.round(endX), y: Math.round(endY) }
        }
      })()`
    )
    await delay(360)
    const postCornerGrabDebug = await evaluateJson(
      cdp,
      sessionId,
      `(() => ({
        clothDebug: window.__portraitClothDebug || null,
        canvasDataset: (() => {
          const canvas = document.querySelector('.cloth-stage__host canvas')
          return canvas ? { ...canvas.dataset } : null
        })()
      }))()`
    )
    await dismissViteOverlay(cdp, sessionId)
    const cornerGrabScreenshot = await cdp.send(
      'Page.captureScreenshot',
      { format: 'png', fromSurface: true, captureBeyondViewport: true },
      sessionId
    )
    const grabReleaseState = await evaluateJson(
      cdp,
      sessionId,
      `(() => {
        const canvas = document.querySelector('.cloth-stage__host canvas')
        if (!canvas) return { ok: false, reason: 'canvas-missing' }
        const rect = canvas.getBoundingClientRect()
        const endX = rect.left + rect.width * 0.5
        const endY = rect.top + rect.height * 0.4
        canvas.dispatchEvent(new PointerEvent('pointerup', {
          bubbles: true,
          cancelable: true,
          composed: true,
          clientX: endX,
          clientY: endY,
          pointerId: 1,
          pointerType: 'mouse',
          isPrimary: true,
          button: 0,
          buttons: 0
        }))
        return { ok: true }
      })()`
    )
    await delay(420)
    const postReleaseDebug = await evaluateJson(
      cdp,
      sessionId,
      `(() => ({
        clothDebug: window.__portraitClothDebug || null,
        canvasDataset: (() => {
          const canvas = document.querySelector('.cloth-stage__host canvas')
          return canvas ? { ...canvas.dataset } : null
        })()
      }))()`
    )
    await dismissViteOverlay(cdp, sessionId)
    const releaseScreenshot = await cdp.send(
      'Page.captureScreenshot',
      { format: 'png', fromSurface: true, captureBeyondViewport: true },
      sessionId
    )
    const themeToggleResult = await evaluateJson(
      cdp,
      sessionId,
      `(() => {
        const toggle = document.querySelector('.theme-switch-wrapper .theme-toggle-switch')
        if (toggle) {
          toggle.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
          return { clicked: true }
        }
        return { clicked: false, htmlClass: document.documentElement.className, bodyClass: document.body.className }
      })()`
    )
    await delay(2200)
    const postToggleThemeState = await evaluateJson(
      cdp,
      sessionId,
      `(() => ({
        htmlClass: document.documentElement.className,
        bodyClass: document.body.className,
        htmlDataTheme: document.documentElement.getAttribute('data-theme') || '',
        bodyDataTheme: document.body.getAttribute('data-theme') || '',
        htmlStyle: document.documentElement.getAttribute('style') || '',
        bodyStyle: document.body.getAttribute('style') || ''
      }))()`
    )
    const diagnosticsAfterToggle = await evaluateJson(
      cdp,
      sessionId,
      readDiagnosticsExpression
    )
    await dismissViteOverlay(cdp, sessionId)
    const darkScreenshot = await cdp.send(
      'Page.captureScreenshot',
      { format: 'png', fromSurface: true, captureBeyondViewport: true },
      sessionId
    )
    writeFileSync(SCREENSHOT_PATH, Buffer.from(screenshot.data, 'base64'))
    writeFileSync(GRAB_SCREENSHOT_PATH, Buffer.from(grabScreenshot.data, 'base64'))
    writeFileSync(CORNER_GRAB_SCREENSHOT_PATH, Buffer.from(cornerGrabScreenshot.data, 'base64'))
    writeFileSync(RELEASE_SCREENSHOT_PATH, Buffer.from(releaseScreenshot.data, 'base64'))
    writeFileSync(DARK_SCREENSHOT_PATH, Buffer.from(darkScreenshot.data, 'base64'))
    writeFileSync(
      REPORT_PATH,
      JSON.stringify(
        {
          auth: { hasToken: Boolean(auth.token) },
          profileResponse,
          readyState,
          preGrabDebug,
          preGrabProbe,
          grabSimulation,
          postGrabDebug,
          postGrabProbe,
          cornerGrabSimulation,
          postCornerGrabDebug,
          grabReleaseState,
          postReleaseDebug,
          themeToggleResult,
          postToggleThemeState,
          diagnostics,
          diagnosticsAfterToggle,
          consoleLogs,
          exceptions,
          screenshot: SCREENSHOT_PATH,
          grabScreenshot: GRAB_SCREENSHOT_PATH,
          cornerGrabScreenshot: CORNER_GRAB_SCREENSHOT_PATH,
          releaseScreenshot: RELEASE_SCREENSHOT_PATH,
          darkScreenshot: DARK_SCREENSHOT_PATH
        },
        null,
        2
      )
    )

    cdp.close()
    console.log(JSON.stringify({ report: REPORT_PATH, screenshot: SCREENSHOT_PATH, grabScreenshot: GRAB_SCREENSHOT_PATH, cornerGrabScreenshot: CORNER_GRAB_SCREENSHOT_PATH, releaseScreenshot: RELEASE_SCREENSHOT_PATH, darkScreenshot: DARK_SCREENSHOT_PATH, readyState, diagnostics, preGrabDebug, preGrabProbe, grabSimulation, postGrabDebug, postGrabProbe, cornerGrabSimulation, postCornerGrabDebug, postReleaseDebug, exceptions, consoleLogs }, null, 2))
  } finally {
    chrome.kill('SIGTERM')
    await delay(1200)
    try {
      rmSync(browserDir, { recursive: true, force: true })
    } catch {
      // ignore
    }
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})

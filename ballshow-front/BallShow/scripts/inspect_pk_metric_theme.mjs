import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { spawn } from 'node:child_process'

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const DEBUG_PORT = 9336
const APP_URL = 'http://localhost:81/basketball/pk'
const LOGIN_URL = 'http://localhost:8080/login'
const OUTPUT_DIR = resolve('logs', 'pk-metric-theme')
const REPORT_PATH = join(OUTPUT_DIR, 'pk-metric-theme-report.json')
const SCREENSHOT_LIGHT = join(OUTPUT_DIR, 'pk-metric-light.png')
const SCREENSHOT_DARK = join(OUTPUT_DIR, 'pk-metric-dark.png')
const VIEWPORT = { width: 1600, height: 1400 }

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
      const payload = sessionId ? { id, method, params, sessionId } : { id, method, params }
      socket.send(JSON.stringify(payload))
      return new Promise((resolveSend, rejectSend) => pending.set(id, { resolve: resolveSend, reject: rejectSend }))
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
    } catch {}
    await delay(250)
  }
  throw new Error('Chrome debug port did not start')
}

async function login() {
  const response = await fetch(LOGIN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'admin123', code: '', uuid: '' })
  })
  const data = await response.json()
  if (!data?.token) {
    throw new Error(`Login failed: ${JSON.stringify(data)}`)
  }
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
  for (let index = 0; index < 30; index += 1) {
    const ready = await evaluate(
      cdp,
      sessionId,
      `(() => !!document.querySelector('.pk-page') && !!document.querySelector('.pk-hero-metric'))()`
    )
    if (ready) return
    await delay(500)
  }
  throw new Error('PK page did not become ready')
}

async function setTheme(cdp, sessionId, themeClass) {
  await evaluate(
    cdp,
    sessionId,
    `(() => {
      const modeClass = ${JSON.stringify(themeClass === 'theme-dark' ? 'dark' : 'light')}
      const storage = JSON.parse(localStorage.getItem('layout-setting') || '{}')
      storage.sideTheme = ${JSON.stringify(themeClass)}
      localStorage.setItem('layout-setting', JSON.stringify(storage))
      document.documentElement.classList.remove('theme-dark', 'theme-light', 'dark', 'light')
      document.body.classList.remove('theme-dark', 'theme-light', 'dark', 'light')
      document.documentElement.classList.add(${JSON.stringify(themeClass)}, modeClass)
      document.body.classList.add(${JSON.stringify(themeClass)}, modeClass)
      return {
        html: [...document.documentElement.classList],
        body: [...document.body.classList]
      }
    })()`
  )
  await delay(500)
}

async function collectThemeReport(cdp, sessionId, screenshotPath) {
  const report = await evaluate(
    cdp,
    sessionId,
    `(() => {
      const cards = [...document.querySelectorAll('.pk-hero-metric')].slice(0, 4).map((card, index) => {
        const label = card.querySelector('.pk-hero-metric__label')
        const value = card.querySelector('.pk-hero-metric__value')
        const cardStyle = getComputedStyle(card)
        const labelStyle = label ? getComputedStyle(label) : null
        const valueStyle = value ? getComputedStyle(value) : null
        return {
          index,
          labelText: label?.textContent?.trim() || '',
          metricAccent: cardStyle.getPropertyValue('--pk-metric-accent').trim(),
          cardBorderColor: cardStyle.borderColor,
          cardBackgroundImage: cardStyle.backgroundImage,
          labelColor: labelStyle?.color || null,
          labelBorderColor: labelStyle?.borderColor || null,
          labelBackgroundColor: labelStyle?.backgroundColor || null,
          valueText: value?.textContent?.trim() || '',
          valueTextShadow: valueStyle?.textShadow || null,
          valueBackgroundImage: valueStyle?.backgroundImage || null
        }
      })

      const selectors = []
      for (const sheet of [...document.styleSheets]) {
        let rules = []
        try {
          rules = [...sheet.cssRules]
        } catch {
          continue
        }
        for (const rule of rules) {
          if (!rule.selectorText) continue
          if (rule.selectorText.includes('pk-hero-metric') || rule.selectorText.includes('pk-page')) {
            selectors.push(rule.selectorText)
          }
        }
      }

      return {
        href: location.href,
        htmlClass: document.documentElement.className,
        bodyClass: document.body.className,
        pageClass: document.querySelector('.pk-page')?.className || '',
        cards,
        selectorSample: selectors.slice(-24)
      }
    })()`
  )

  const screenshot = await cdp.send(
    'Page.captureScreenshot',
    { format: 'png', fromSurface: true, captureBeyondViewport: false },
    sessionId
  )
  writeFileSync(screenshotPath, Buffer.from(screenshot.data, 'base64'))
  return report
}

async function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true })
  const browserDir = mkdtempSync(join(tmpdir(), 'pk-metric-theme-'))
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

    await setTheme(cdp, sessionId, 'theme-light')
    const light = await collectThemeReport(cdp, sessionId, SCREENSHOT_LIGHT)

    await setTheme(cdp, sessionId, 'theme-dark')
    const dark = await collectThemeReport(cdp, sessionId, SCREENSHOT_DARK)

    const payload = { light, dark, reportPath: REPORT_PATH, screenshots: { light: SCREENSHOT_LIGHT, dark: SCREENSHOT_DARK } }
    writeFileSync(REPORT_PATH, JSON.stringify(payload, null, 2))
    console.log(JSON.stringify(payload, null, 2))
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

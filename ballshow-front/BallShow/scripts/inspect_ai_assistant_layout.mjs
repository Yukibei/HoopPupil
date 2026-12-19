import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import {
  createCdpClient,
  dismissViteOverlay,
  evaluateJson,
  waitForDebuggerUrl
} from './lib/cdp-helpers.mjs'

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const DEBUG_PORT = 9336
const APP_URL = 'http://localhost:81/ai-center/assistant'
const LOGIN_URL = 'http://localhost:8080/login'
const OUTPUT_DIR = resolve('logs', 'ai-assistant-layout')
const EMPTY_SCREENSHOT_PATH = join(OUTPUT_DIR, 'assistant-empty.png')
const CHAT_SCREENSHOT_PATH = join(OUTPUT_DIR, 'assistant-chatting.png')
const REPORT_PATH = join(OUTPUT_DIR, 'assistant-layout-report.json')
const VIEWPORT = { width: 1600, height: 1800 }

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

async function waitForAssistantReady(cdp, sessionId) {
  for (let index = 0; index < 24; index += 1) {
    const state = await evaluateJson(
      cdp,
      sessionId,
      `(() => ({
        href: location.href,
        title: document.title,
        readyState: document.readyState,
        hasAssistant: !!document.querySelector('.assistant-page'),
        hasLogin: !!document.querySelector('input[placeholder="Username"]'),
        hasInput: !!document.querySelector('.assistant-chat-window .ai-input'),
        loaderVisible: !!document.querySelector('#loader-wrapper')
      }))()`
    )
    if (state?.hasAssistant || state?.hasLogin) {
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
      hasAssistant: !!document.querySelector('.assistant-page'),
      hasLogin: !!document.querySelector('input[placeholder="Username"]'),
      hasInput: !!document.querySelector('.assistant-chat-window .ai-input'),
      loaderVisible: !!document.querySelector('#loader-wrapper')
    }))()`
  )
}

async function ensureAssistantReady(cdp, sessionId) {
  let state = await waitForAssistantReady(cdp, sessionId)
  if (state?.hasAssistant) {
    return state
  }
  await cdp.send('Page.navigate', { url: APP_URL }, sessionId)
  state = await waitForAssistantReady(cdp, sessionId)
  return state
}

async function captureScreenshot(cdp, sessionId, filePath) {
  const screenshot = await cdp.send(
    'Page.captureScreenshot',
    { format: 'png', fromSurface: true, captureBeyondViewport: true },
    sessionId
  )
  writeFileSync(filePath, Buffer.from(screenshot.data, 'base64'))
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
          height: Math.round(rect.height)
        }
      }

      const attach = document.querySelector('.assistant-chat-window .ai-attach-btn')
      const send = document.querySelector('.assistant-chat-window .ai-send-btn')
      const footerPrompts = document.querySelector('.assistant-chat-window .ai-footer-starter-prompts')
      const inputShell = document.querySelector('.assistant-chat-window .ai-input-shell')

      const align = attach && send
        ? {
            attachCenterY: Math.round(attach.getBoundingClientRect().top + attach.getBoundingClientRect().height / 2),
            sendCenterY: Math.round(send.getBoundingClientRect().top + send.getBoundingClientRect().height / 2),
            deltaY: Math.round(
              (attach.getBoundingClientRect().top + attach.getBoundingClientRect().height / 2) -
              (send.getBoundingClientRect().top + send.getBoundingClientRect().height / 2)
            )
          }
        : null

      return {
        href: location.href,
        title: document.title,
        bodyText: (document.body.innerText || '').trim().slice(0, 1000),
        stage: box('.assistant-stage'),
        panel: box('.assistant-chat-window .ai-panel'),
        messageArea: box('.assistant-chat-window .ai-panel-messages'),
        emptyHero: box('.assistant-chat-window .ai-empty-hero'),
        footer: box('.assistant-chat-window .ai-panel-footer'),
        inputShell: box('.assistant-chat-window .ai-input-shell'),
        footerPrompts: box('.assistant-chat-window .ai-footer-starter-prompts'),
        attach: box('.assistant-chat-window .ai-attach-btn'),
        send: box('.assistant-chat-window .ai-send-btn'),
        firstBubble: box('.assistant-chat-window .ai-message-bubble'),
        align,
        widthDelta: footerPrompts && inputShell
          ? Math.round(footerPrompts.getBoundingClientRect().width - inputShell.getBoundingClientRect().width)
          : null
      }
    })()`
  )
}

async function sendFirstMessage(cdp, sessionId) {
  return evaluateJson(
    cdp,
    sessionId,
    `(() => {
      const input = document.querySelector('.assistant-chat-window .ai-input')
      const send = document.querySelector('.assistant-chat-window .ai-send-btn')
      if (!input || !send) return { ok: false, reason: 'missing-input-or-button' }
      input.value = '帮我介绍一下这个项目'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      send.click()
      return { ok: true }
    })()`
  )
}

async function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true })
  const browserDir = mkdtempSync(join(tmpdir(), 'ai-assistant-cdp-'))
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
    const wsUrl = await waitForDebuggerUrl(DEBUG_PORT)
    const cdp = createCdpClient(wsUrl)
    await cdp.open()

    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' })
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true })

    await cdp.send('Page.enable', {}, sessionId)
    await cdp.send('Runtime.enable', {}, sessionId)
    await cdp.send('Network.enable', {}, sessionId)

    await cdp.send('Network.setCookie', { name: 'Admin-Token', value: auth.token, url: 'http://localhost:81', path: '/' }, sessionId)
    if (auth.refreshToken) {
      await cdp.send('Network.setCookie', { name: 'Refresh-Token', value: auth.refreshToken, url: 'http://localhost:81', path: '/' }, sessionId)
    }

    await cdp.send('Page.navigate', { url: APP_URL }, sessionId)
    const state = await ensureAssistantReady(cdp, sessionId)
    await dismissViteOverlay(cdp, sessionId)
    await delay(2500)

    const emptyMetrics = await collectMetrics(cdp, sessionId)
    await captureScreenshot(cdp, sessionId, EMPTY_SCREENSHOT_PATH)

    const sendResult = await sendFirstMessage(cdp, sessionId)
    await delay(3200)

    const chatMetrics = await collectMetrics(cdp, sessionId)
    await captureScreenshot(cdp, sessionId, CHAT_SCREENSHOT_PATH)

    writeFileSync(
      REPORT_PATH,
      JSON.stringify(
        {
          state,
          sendResult,
          metrics: { empty: emptyMetrics, chat: chatMetrics },
          screenshots: {
            empty: EMPTY_SCREENSHOT_PATH,
            chat: CHAT_SCREENSHOT_PATH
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
          report: REPORT_PATH,
          screenshots: {
            empty: EMPTY_SCREENSHOT_PATH,
            chat: CHAT_SCREENSHOT_PATH
          },
          sendResult,
          metrics: { empty: emptyMetrics, chat: chatMetrics }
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
      // ignore windows chrome residue
    }
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})

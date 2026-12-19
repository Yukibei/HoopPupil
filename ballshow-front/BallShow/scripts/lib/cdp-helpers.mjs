import { setTimeout as delay } from 'node:timers/promises'

export function createCdpClient(wsUrl) {
  const socket = new WebSocket(wsUrl)
  let seq = 0
  const pending = new Map()
  const listeners = new Set()

  socket.addEventListener('message', (event) => {
    const message = JSON.parse(String(event.data))
    if (message.id && pending.has(message.id)) {
      const { resolve: onResolve, reject: onReject } = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) onReject(new Error(message.error.message))
      else onResolve(message.result)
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

export async function waitForDebuggerUrl(debugPort) {
  for (let index = 0; index < 40; index += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${debugPort}/json/version`)
      if (response.ok) {
        const data = await response.json()
        if (data.webSocketDebuggerUrl) return data.webSocketDebuggerUrl
      }
    } catch {
      // ignore bootstrap noise
    }
    await delay(250)
  }
  throw new Error('Chrome 调试端口未启动')
}

export async function evaluateJson(cdp, sessionId, expression) {
  const result = await cdp.send(
    'Runtime.evaluate',
    { expression, returnByValue: true, awaitPromise: true },
    sessionId
  )
  return result.result?.value
}

export async function dismissViteOverlay(cdp, sessionId) {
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

export async function waitForState(cdp, sessionId, expression, predicate, retries = 24, intervalMs = 1000) {
  for (let index = 0; index < retries; index += 1) {
    const state = await evaluateJson(cdp, sessionId, expression)
    if (predicate(state)) return state
    await delay(intervalMs)
  }
  return evaluateJson(cdp, sessionId, expression)
}

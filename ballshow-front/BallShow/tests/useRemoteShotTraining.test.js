import assert from 'node:assert/strict'
import test from 'node:test'

import { createRemoteShotTraining } from '../src/views/ai-pose/training/shot/useRemoteShotTraining.js'

class FakeWebSocket {
  static OPEN = 1
  static instances = []

  constructor(url) {
    this.url = url
    this.readyState = 0
    this.sent = []
    this.onopen = null
    this.onmessage = null
    this.onerror = null
    this.onclose = null
    FakeWebSocket.instances.push(this)
    queueMicrotask(() => {
      this.readyState = FakeWebSocket.OPEN
      this.onopen?.()
    })
  }

  send(payload) {
    this.sent.push(JSON.parse(payload))
  }

  close() {
    this.readyState = 3
    this.onclose?.()
  }
}

function createCanvasContext() {
  return {
    drawImage() {},
  }
}

test('手动设置篮筐后应向训练 WS 发送 set_hoop 消息', async (t) => {
  const originalWindow = globalThis.window
  const originalDocument = globalThis.document
  const originalWebSocket = globalThis.WebSocket

  FakeWebSocket.instances = []
  globalThis.window = {
    location: {
      protocol: 'http:',
      origin: 'http://127.0.0.1:5173',
      host: '127.0.0.1:5173',
      hostname: '127.0.0.1',
    },
    setTimeout,
  }
  globalThis.document = {
    createElement(tag) {
      if (tag !== 'canvas') {
        throw new Error(`unexpected tag: ${tag}`)
      }
      return {
        width: 0,
        height: 0,
        getContext() {
          return createCanvasContext()
        },
        toDataURL() {
          return 'data:image/jpeg;base64,test'
        },
      }
    },
  }
  globalThis.WebSocket = FakeWebSocket

  t.after(() => {
    globalThis.window = originalWindow
    globalThis.document = originalDocument
    globalThis.WebSocket = originalWebSocket
  })

  const training = createRemoteShotTraining({})
  const started = await training.start({ mode: 'spot_shooting', difficulty: 2 })
  assert.equal(started, true)

  const hoopPosition = { x: 0.42, y: 0.16, w: 0.18, h: 0.1, source: 'manual' }
  const sent = training.setHoopPosition(hoopPosition)

  assert.equal(sent, true)
  const socket = FakeWebSocket.instances.at(-1)
  assert.deepEqual(socket.sent.at(-1), {
    type: 'set_hoop',
    x: 0.51,
    y: 0.21,
    w: 0.18,
    h: 0.1,
    source: 'manual',
  })
})

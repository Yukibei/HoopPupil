import { createReconnectingWebSocket } from '../trainingWebSocket.js'
import { createTrainingFrameEncoder, encodeTrainingFrame } from '../trainingFrameEncoder.js'

const SEND_INTERVAL_MS = 95
const FRAME_RESPONSE_TIMEOUT_MS = 1500
const JPEG_QUALITY = 0.85

function normalizeHoopPayload(hoopPosition) {
  if (!hoopPosition) {
    return null
  }
  const x = Number(hoopPosition.x || 0)
  const y = Number(hoopPosition.y || 0)
  const w = Number(hoopPosition.w || 0)
  const h = Number(hoopPosition.h || 0)
  return {
    type: 'set_hoop',
    x: Number((x + w / 2).toFixed(4)),
    y: Number((y + h / 2).toFixed(4)),
    w: Number(w.toFixed(4)),
    h: Number(h.toFixed(4)),
    source: hoopPosition.source || 'manual',
  }
}

export function createRemoteShotTraining({
  onFrameResult,
  onShotResult,
  onError,
  onConnecting,
  onConnected,
  onReconnected,
  onTrackingLost,
}) {
  const frameEncoder = createTrainingFrameEncoder(JPEG_QUALITY)

  let pending = false
  let pendingFrameTimestamp = null
  let pendingFrameTimer = null
  let lastSentAt = 0
  let hasConnectedBefore = false
  let frameGeneration = 0
  let lastHoopPayload = null
  let startPayload = {
    mode: 'spot_shooting',
    difficulty: 1,
  }

  function clearPendingFrame(expectedTimestamp) {
    if (expectedTimestamp !== undefined && pendingFrameTimestamp !== expectedTimestamp) return false
    if (pendingFrameTimer !== null) clearTimeout(pendingFrameTimer)
    pendingFrameTimer = null
    pendingFrameTimestamp = null
    pending = false
    return true
  }

  const ws = createReconnectingWebSocket({
    pathSuffix: '/training/ws',
    connectMessage: null,
    onMessage(message) {
      if (message.type === 'init') {
        onFrameResult?.({
          type: 'frame_result',
          state: message.state,
        })
        return
      }
      if (message.type === 'frame_result') {
        const timestamp = Number(message.client_ts)
        if (!Number.isFinite(timestamp) || !clearPendingFrame(timestamp)) return
        onFrameResult?.(message)
        return
      }
      if (message.type === 'shot_result') {
        onShotResult?.(message)
        return
      }
      if (message.type === 'hoop_auto_detected') {
        onFrameResult?.({
          type: 'frame_result',
          state: {
            hoop_position: {
              ...message.hoop_position,
              source: 'training_ws',
            },
            court_calibrated: false,
          },
          hoop_position: {
            ...message.hoop_position,
            source: 'training_ws',
          },
        })
        return
      }
      if (message.type === 'error') {
        clearPendingFrame()
        onError?.(message.message || '投篮训练服务异常')
      }
    },
    onConnecting() {
      onConnecting?.()
    },
    onConnected(url) {
      // 首次连接发 start，重连发 resume 避免后端重置会话
      ws.send({
        type: hasConnectedBefore ? 'resume' : 'start',
        mode: startPayload.mode,
        difficulty: startPayload.difficulty,
      })
      if (lastHoopPayload) {
        ws.send(lastHoopPayload)
      }
      if (hasConnectedBefore) {
        onReconnected?.(url)
      } else {
        hasConnectedBefore = true
        onConnected?.(url)
      }
    },
    onDisconnected() {
      clearPendingFrame()
    },
    onReconnectFailed() {
      clearPendingFrame()
      onTrackingLost?.()
      onError?.('投篮识别暂不可用，已暂停计分')
    },
  })

  return {
    async start({ mode, difficulty }) {
      frameGeneration += 1
      clearPendingFrame()
      lastHoopPayload = null
      startPayload = {
        mode: mode || 'spot_shooting',
        difficulty: Number(difficulty || 1),
      }
      hasConnectedBefore = false
      return ws.start()
    },

    sendFrame(videoEl, now = performance.now()) {
      if (!ws.isOpen || !videoEl || !Number.isFinite(now)) {
        return
      }
      if (pending || now - lastSentAt < SEND_INTERVAL_MS || videoEl.readyState < 2) {
        return
      }

      pending = true
      lastSentAt = now
      const generation = frameGeneration
      pendingFrameTimestamp = now
      pendingFrameTimer = setTimeout(() => clearPendingFrame(now), FRAME_RESPONSE_TIMEOUT_MS)
      frameEncoder.encode(videoEl).then((image) => {
        if (generation !== frameGeneration || pendingFrameTimestamp !== now) return
        const packet = image && encodeTrainingFrame(image, now)
        if (!packet || !ws.sendBinary(packet)) clearPendingFrame(now)
      }).catch(() => {
        if (generation === frameGeneration) clearPendingFrame(now)
      })
    },

    setHoopPosition(hoopPosition) {
      const payload = normalizeHoopPayload(hoopPosition)
      if (!payload) {
        return false
      }
      lastHoopPayload = payload
      return ws.send(payload)
    },

    stop() {
      frameGeneration += 1
      clearPendingFrame()
      lastSentAt = 0
      lastHoopPayload = null
      ws.stop()
    },

    get isOpen() {
      return ws.isOpen
    },

    get droppedFrames() {
      return ws.droppedFrames
    },
  }
}

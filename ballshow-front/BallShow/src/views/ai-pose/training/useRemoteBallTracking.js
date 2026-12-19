import { createReconnectingWebSocket } from './trainingWebSocket.js'
import { createTrainingFrameEncoder, encodeTrainingFrame } from './trainingFrameEncoder.js'

const SEND_INTERVAL_MS = 45
const FRAME_RESPONSE_TIMEOUT_MS = 1500
const JPEG_QUALITY = 0.76

/**
 * 创建远程篮球追踪实例（基于可重连 WebSocket）
 *
 * @param {Object} callbacks
 * @param {function} callbacks.onBallResult - 收到球检测结果
 * @param {function} [callbacks.onError] - 错误回调
 * @param {function} [callbacks.onConnecting] - 正在连接/重连
 * @param {function} [callbacks.onConnected] - 连接成功
 * @param {function} [callbacks.onReconnected] - 重连成功（与首次连接区分）
 * @param {function} [callbacks.onTrackingLost] - 重连全部失败，球追踪不可用
 */
export function createRemoteBallTracking({
  onBallResult,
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

  function clearPendingFrame(expectedTimestamp) {
    if (expectedTimestamp !== undefined && pendingFrameTimestamp !== expectedTimestamp) return false
    if (pendingFrameTimer !== null) clearTimeout(pendingFrameTimer)
    pendingFrameTimer = null
    pendingFrameTimestamp = null
    pending = false
    return true
  }

  const ws = createReconnectingWebSocket({
    pathSuffix: '/training/ball/ws',
    onMessage(message) {
      if (message.type === 'ball_result') {
        const timestamp = Number(message.client_ts)
        if (!Number.isFinite(timestamp) || !clearPendingFrame(timestamp)) return
        onBallResult?.(message)
        return
      }
      if (message.type === 'error') {
        clearPendingFrame()
        onError?.(message.message || '篮球检测服务异常')
      }
    },
    onConnecting() {
      onConnecting?.()
    },
    onConnected(url) {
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
      onTrackingLost?.()
      onError?.('篮球检测连接失败，请检查网络')
    },
  })

  return {
    async start() {
      frameGeneration += 1
      clearPendingFrame()
      hasConnectedBefore = false
      return ws.start()
    },

    sendFrame(videoEl, now = performance.now()) {
      if (!ws.isOpen || !videoEl || !Number.isFinite(now)) return
      if (pending || now - lastSentAt < SEND_INTERVAL_MS || videoEl.readyState < 2) return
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

    stop() {
      frameGeneration += 1
      clearPendingFrame()
      lastSentAt = 0
      ws.stop()
    },

    /** 获取重连期间丢弃的帧数 */
    get droppedFrames() {
      return ws.droppedFrames
    },
  }
}

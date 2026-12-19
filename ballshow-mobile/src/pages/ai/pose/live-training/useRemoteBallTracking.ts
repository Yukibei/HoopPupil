import type { TrainingBox, TrainingPoint } from './liveTrainingModes'
import { buildTrainingWsCandidates } from './trainingSocketFactory'
import type { TrainingFrameElement } from './useTrainingFrameSource'

const HOLD_MS = 2000
const SEND_INTERVAL_MS = 120
const CONNECT_TIMEOUT_MS = 6000
const CAPTURE_WIDTH = 640
const CAPTURE_HEIGHT = 480
const JPEG_QUALITY = 0.72
const getNowMs = () => (typeof performance === 'undefined' ? Date.now() : performance.now())

export interface BallTrackingSnapshot {
  point: TrainingPoint | null
  box: TrainingBox | null
  receivedAt: number
  wristFallback?: boolean
}

const openSocket = (url: string) =>
  new Promise<WebSocket>((resolve, reject) => {
    const socket = new WebSocket(url)
    let settled = false
    const timer = globalThis.setTimeout(() => fail(`篮球识别连接超时：${url}`), CONNECT_TIMEOUT_MS)

    const fail = (message: string) => {
      if (settled) {
        return
      }

      settled = true
      globalThis.clearTimeout(timer)
      try {
        socket.close()
      } catch {
        // ignore
      }
      reject(new Error(message))
    }

    socket.onopen = () => {
      if (settled) {
        return
      }

      settled = true
      globalThis.clearTimeout(timer)
      resolve(socket)
    }
    socket.onerror = () => fail(`篮球识别连接失败：${url}`)
    socket.onclose = () => fail(`篮球识别连接已关闭：${url}`)
  })

const connectBallSocket = async () => {
  let lastError: unknown = null

  for (const url of buildTrainingWsCandidates()) {
    try {
      return await openSocket(url)
    } catch (error) {
      lastError = error
    }
  }

  throw lastError instanceof Error ? lastError : new Error('篮球识别服务未接通')
}

const resolveCenterFromBox = (box: TrainingBox | null) =>
  box
    ? {
        x: Number(box.x || 0) + Number(box.w || 0) / 2,
        y: Number(box.y || 0) + Number(box.h || 0) / 2
      }
    : null

export const resolveFreshBallTracking = (snapshot: BallTrackingSnapshot | null, now: number): BallTrackingSnapshot => {
  if (!snapshot || !snapshot.receivedAt || now - snapshot.receivedAt > HOLD_MS) {
    return {
      point: null,
      box: null,
      receivedAt: 0
    }
  }

  return snapshot
}

export const createRemoteBallTracking = (options: {
  onResult: (snapshot: BallTrackingSnapshot) => void
  onError: (message: string) => void
  onStatusChange: (status: 'idle' | 'connecting' | 'online' | 'offline') => void
}) => {
  const captureCanvas = typeof document === 'undefined' ? null : document.createElement('canvas')
  const context = captureCanvas?.getContext('2d') || null

  if (captureCanvas) {
    captureCanvas.width = CAPTURE_WIDTH
    captureCanvas.height = CAPTURE_HEIGHT
  }

  let socket: WebSocket | null = null
  let pending = false
  let lastSentAt = 0
  let startAttemptId = 0
  let activeSocketToken = 0
  let stoppedManually = false
  // drawImage 在部分 Android WebView 上对 <img> 会抛 SecurityError / tainted canvas，
  // 老实现直接 return 会让球追踪静默失效。这里计数连续失败次数，用于选择性上报。
  let drawImageFailCount = 0

  const handleMessage = (event: MessageEvent<string>, socketToken: number) => {
    if (socketToken !== activeSocketToken) {
      return
    }

    try {
      const message = JSON.parse(event.data) as {
        type?: string
        ball_bbox?: TrainingBox
        ball_center?: TrainingPoint
        message?: string
      }

      if (message.type === 'error') {
        pending = false
        options.onError(message.message || '篮球识别服务异常')
        return
      }

      if (message.type !== 'ball_result') {
        return
      }

      pending = false
      const box = message.ball_bbox || null
      options.onResult({
        box,
        point: message.ball_center || resolveCenterFromBox(box),
        receivedAt: getNowMs()
      })
    } catch {
      pending = false
      options.onError('篮球识别数据解析失败')
    }
  }

  return {
    async start() {
      if (!captureCanvas || !context || typeof WebSocket === 'undefined') {
        options.onStatusChange('offline')
        return false
      }

      const attemptId = ++startAttemptId
      stoppedManually = false
      options.onStatusChange('connecting')

      try {
        const nextSocket = await connectBallSocket()
        if (attemptId !== startAttemptId) {
          nextSocket.close()
          return false
        }

        socket = nextSocket
        const socketToken = ++activeSocketToken
        socket.onmessage = (event) => handleMessage(event, socketToken)
        socket.onerror = () => {
          if (socketToken !== activeSocketToken) {
            return
          }

          pending = false
          options.onStatusChange('offline')
          options.onError('篮球识别连接已中断')
        }
        socket.onclose = () => {
          if (socketToken !== activeSocketToken) {
            return
          }

          pending = false
          if (!stoppedManually) {
            options.onStatusChange('offline')
          }
        }
        socket.send(JSON.stringify({ type: 'start' }))
        options.onStatusChange('online')
        return true
      } catch (error) {
        if (attemptId !== startAttemptId) {
          return false
        }

        options.onStatusChange('offline')
        options.onError(error instanceof Error ? error.message : '篮球识别服务未接通')
        return false
      }
    },

    sendFrame(frame: TrainingFrameElement, now = getNowMs()) {
      if (typeof WebSocket === 'undefined') {
        return
      }
      if (!socket || socket.readyState !== WebSocket.OPEN || !context) {
        return
      }

      if (pending || now - lastSentAt < SEND_INTERVAL_MS) {
        return
      }

      // 同时接受 H5 的 HTMLVideoElement 和 App-Plus 下的 HTMLImageElement（snapshot）。
      // 前者要等 metadata 就绪，后者要等 img.complete + naturalWidth > 0。
      if (frame instanceof HTMLVideoElement) {
        if (frame.readyState < 2 || (frame.videoWidth || 0) === 0) {
          return
        }
      } else {
        if (!frame.complete || (frame.naturalWidth || 0) === 0) {
          return
        }
      }

      try {
        context.drawImage(frame, 0, 0, CAPTURE_WIDTH, CAPTURE_HEIGHT)
        if (drawImageFailCount) {
          drawImageFailCount = 0
        }
      } catch (error) {
        drawImageFailCount += 1
        const reason = (error as { message?: string } | undefined)?.message || '画面读取异常'
        // 避免每帧刷屏：首次、第 5 次、此后每 20 次上报一次 onError。
        if (drawImageFailCount === 1 || drawImageFailCount === 5 || drawImageFailCount % 20 === 0) {
          options.onError(`篮球识别抓帧失败：${reason}`)
        }
        // 连续失败超过 10 帧，判定通道不可用，切到 offline 让 UI 和状态机有响应。
        if (drawImageFailCount === 10) {
          options.onStatusChange('offline')
        }
        return
      }

      socket.send(
        JSON.stringify({
          type: 'frame',
          image: captureCanvas?.toDataURL('image/jpeg', JPEG_QUALITY),
          client_ts: now
        })
      )

      pending = true
      lastSentAt = now
    },

    stop() {
      startAttemptId += 1
      activeSocketToken += 1
      stoppedManually = true
      pending = false
      lastSentAt = 0
      options.onStatusChange('idle')

      // Vue errorHandler 在真机抓到过 `Cannot read property 'OPEN' of undefined`，
      // 定位到此处：部分老 WebView 下 typeof WebSocket === 'undefined'，
      // 读取 WebSocket.OPEN 会直接抛。stop() 路径必须对 WebSocket 全局做防御。
      if (typeof WebSocket !== 'undefined' && socket?.readyState === WebSocket.OPEN) {
        try {
          socket.send(JSON.stringify({ type: 'stop' }))
        } catch {
          // stop 失败无关紧要，下面会 close。
        }
      }

      if (socket) {
        try {
          socket.close()
        } catch {
          // 同上，忽略 close 阶段异常。
        }
        socket = null
      }
    }
  }
}

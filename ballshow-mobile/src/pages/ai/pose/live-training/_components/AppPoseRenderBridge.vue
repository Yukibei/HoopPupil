<template>
  <view
    class="pose-render-bridge"
    :bridge-owner-id="bridgeOwnerId"
    :command-json="commandJson"
    :change:command-json="poseRenderer.onCommandChange"
  >
    <view class="pose-render-bridge__command-source">
      <text class="pose-render-bridge__command-text">{{ commandJson }}</text>
    </view>
    <view v-if="detectorSlowVisible" class="pose-render-bridge__slow-hint">
      <text class="pose-render-bridge__slow-hint-title">姿态识别启动慢</text>
      <text class="pose-render-bridge__slow-hint-text">{{ detectorSlowMessage }}</text>
    </view>
    <image
      v-if="visualize && visibleFrameSrc"
      class="pose-render-bridge__frame"
      :src="visibleFrameSrc"
      :style="frameImageStyle"
      mode="aspectFill"
    />
    <canvas
      v-if="visualize"
      :id="bridgeCanvasId"
      :canvas-id="bridgeCanvasId"
      :style="bridgeCanvasStyle"
      class="pose-render-bridge__canvas"
    />
  </view>
</template>

<script lang="ts">
import { writeDiagnosticLog } from '../../../../../utils/app/diagnosticLog'
import { fitVisualBallBox } from '../ballBoxGeometry'

interface BridgeReadyPayload {
  hasDocument: boolean
  hasHTMLElement: boolean
  hasWindow: boolean
  ts: number
}

interface FrameLoadedPayload {
  width: number
  height: number
  path: string
  frameId?: number
  t0?: number
  t1?: number
  t2?: number
  ts: number
}

interface PoseDetectorReadyPayload {
  delegate: 'GPU' | 'CPU'
  runtimeMode?: string
  ts: number
}

interface PoseDetectorSlowPayload {
  message: string
  elapsedMs: number
  hardTimeoutMs: number
  ts: number
}

interface PoseKeypoint {
  name: string
  x: number
  y: number
  confidence: number
}

interface OverlayPoint {
  x: number
  y: number
}

interface OverlayBox {
  x: number
  y: number
  w: number
  h: number
}

interface OverlayTarget {
  id: number
  x: number
  y: number
  label: string
  status: 'pending' | 'active' | 'completed' | 'hit'
  side?: 'left' | 'right' | 'center'
  height?: 'low' | 'high'
}

interface OverlayStatePayload {
  mode: string
  targets: OverlayTarget[]
  trackingPoint: OverlayPoint | null
  ballBox: OverlayBox | null
  handBox: OverlayBox | null
  phaseLabel: string
  statusLabel: string
  targetHint: string
  fps: number
  score: number
  ballDetected: boolean
  showSkeleton?: boolean
}

interface PoseResultPayload {
  keypoints: PoseKeypoint[]
  keypointCount: number
  visibleKeypointCount: number
  averageConfidence: number
  ballBox?: OverlayBox | null
  ballPoint?: OverlayPoint | null
  ballConfidence?: number
  frameId?: number
  t0?: number
  t1?: number
  t2?: number
  t3?: number
  t4?: number
  fps: number
  frameWidth: number
  frameHeight: number
  ts: number
}

interface LatencyFrameDroppedPayload {
  frameId?: number
  t0?: number
  t1?: number
  t2?: number
  reason?: string
  stage?: string
  ts?: number
}

interface BridgeDiagnosticPayload {
  tag?: string
  payload?: unknown
  level?: 'log' | 'warn' | 'error'
}

interface BridgeDebugPayload {
  tag?: string
  payload?: unknown
  level?: 'log' | 'warn' | 'error'
  ts?: number
}

interface FrameProjection {
  canvasWidth: number
  canvasHeight: number
  sourceWidth: number
  sourceHeight: number
  normalizedWidth: number
  normalizedHeight: number
  drawWidth: number
  drawHeight: number
  offsetX: number
  offsetY: number
  rotateCw90: boolean
}

interface CanvasViewportSize {
  width: number
  height: number
}

const BRIDGE_CANVAS_ID = 'pose-bridge-canvas'
const MIN_DRAW_CONFIDENCE = 0.24
const BRIDGE_LOG_PREFIX = '[POSE-BRIDGE-VIEW]'
const BRIDGE_NOOP_COMMAND_JSON = JSON.stringify({
  type: 'noop',
  seq: 0
})
const HUD_PANEL_WIDTH = 248
const HUD_PANEL_HEIGHT = 86
const BRIDGE_CANVAS_MAX_EDGE = 720
const BALL_STATUS_MODES = ['dribble_touch', 'crossover_drill', 'spot_shooting', 'free_throw']
const BALL_BOX_MIN_SIZE = 0.07
const BALL_BOX_MAX_SIZE = 0.34
const SKELETON_LINES: Array<[string, string]> = [
  ['left_shoulder', 'right_shoulder'],
  ['left_shoulder', 'left_elbow'],
  ['left_elbow', 'left_wrist'],
  ['right_shoulder', 'right_elbow'],
  ['right_elbow', 'right_wrist'],
  ['left_shoulder', 'left_hip'],
  ['right_shoulder', 'right_hip'],
  ['left_hip', 'right_hip'],
  ['left_hip', 'left_knee'],
  ['left_knee', 'left_ankle'],
  ['right_hip', 'right_knee'],
  ['right_knee', 'right_ankle']
]

export default {
  name: 'AppPoseRenderBridge',
  props: {
    bridgeOwnerId: { type: String, default: '' },
    commandJson: { type: String, default: BRIDGE_NOOP_COMMAND_JSON },
    externalPoseJson: { type: String, default: '' },
    overlayStateJson: { type: String, default: '' },
    mirrored: { type: Boolean, default: true },
    isActive: { type: Boolean, default: false },
    isExpanded: { type: Boolean, default: false },
    drawBackground: { type: Boolean, default: true },
    visualize: { type: Boolean, default: true },
    viewportSizeJson: { type: String, default: '' }
  },
  emits: [
    'bridge-ready',
    'frame-loaded',
    'bridge-error',
    'pose-detector-ready',
    'pose-detector-slow',
    'pose-result',
    'latency-frame-dropped',
    'bridge-debug'
  ],
  data() {
    return {
      bridgeCanvasId: BRIDGE_CANVAS_ID,
      poseRenderer: {
        onCommandChange: null as unknown
      },
      canvasViewportSize: {
        width: 360,
        height: 240
      } as CanvasViewportSize,
      latestFrame: null as FrameLoadedPayload | null,
      latestPose: null as PoseResultPayload | null,
      latestOverlayState: null as OverlayStatePayload | null,
      detectorSlowVisible: false,
      detectorSlowMessage: '',
      drawTicket: 0,
      drawImageFailureCount: 0,
      lastDrawImageFailureKey: ''
    }
  },
  computed: {
    bridgeCanvasStyle() {
      return {
        width: `${Math.max(this.canvasViewportSize.width || 0, 1)}px`,
        height: `${Math.max(this.canvasViewportSize.height || 0, 1)}px`
      }
    },
    visibleFrameSrc() {
      return this.resolveDisplayFrameSrc(this.latestFrame?.path || '')
    },
    frameImageStyle() {
      return {
        width: `${Math.max(this.canvasViewportSize.width || 0, 1)}px`,
        height: `${Math.max(this.canvasViewportSize.height || 0, 1)}px`
      }
    }
  },
  mounted() {
    if (this.visualize) {
      void this.ensureCanvasViewportSize()
    }
  },
  updated() {
    if (!this.visualize) {
      return
    }
    if (!this.isActive || !this.latestFrame?.path) {
      void this.ensureCanvasViewportSize()
    }
  },
  watch: {
    commandJson(nextValue: string) {
      const raw = String(nextValue || '')
      if (!raw || raw === BRIDGE_NOOP_COMMAND_JSON) {
        return
      }
    },
    externalPoseJson: {
      immediate: true,
      handler(nextValue: string) {
        const raw = String(nextValue || '').trim()
        if (!raw) {
          this.latestPose = null
          if (this.isActive && this.latestFrame?.path) {
            void this.renderCanvas()
          }
          return
        }
        try {
          const parsed = JSON.parse(raw) as PoseResultPayload
          if (Array.isArray(parsed?.keypoints)) {
            this.latestPose = this.normalizePosePayload(parsed)
            if (this.isActive && this.latestFrame?.path) {
              void this.renderCanvas()
            }
          }
        } catch (error) {
          writeDiagnosticLog(BRIDGE_LOG_PREFIX, 'externalPoseJson:parse-failed', {
            message: error instanceof Error ? error.message : String(error)
          }, 'warn')
        }
      }
    },
    overlayStateJson: {
      immediate: true,
      handler(nextValue: string) {
        const raw = String(nextValue || '').trim()
        if (!raw) {
          this.latestOverlayState = null
          if (this.isActive && this.latestFrame?.path) {
            void this.renderCanvas()
          }
          return
        }
        try {
          const parsed = JSON.parse(raw) as OverlayStatePayload
          this.latestOverlayState = parsed
          if (this.isActive && this.latestFrame?.path) {
            void this.renderCanvas()
          }
        } catch (error) {
          writeDiagnosticLog(BRIDGE_LOG_PREFIX, 'overlayStateJson:parse-failed', {
            message: error instanceof Error ? error.message : String(error)
          }, 'warn')
        }
      }
    },
    mirrored() {
      if (this.isActive && this.latestFrame?.path) {
        void this.renderCanvas()
      }
    },
    isActive(next: boolean) {
      if (!next) {
        const hadFrame = !!this.latestFrame?.path
        this.latestPose = null
        this.latestOverlayState = null
        this.latestFrame = null
        if (hadFrame) {
          void this.clearCanvas()
        }
        return
      }
      if (this.latestFrame?.path) {
        void this.renderCanvas()
      }
    },
    isExpanded() {
      if (!this.visualize) {
        return
      }
      if (this.isActive && this.latestFrame?.path) {
        void this.renderCanvas()
        return
      }
      void this.ensureCanvasViewportSize()
    },
    viewportSizeJson: {
      immediate: true,
      handler() {
        if (!this.visualize) {
          return
        }
        const changed = this.applyProvidedViewportSize()
        if (changed && this.isActive && this.latestFrame?.path) {
          void this.renderCanvas()
        }
      }
    }
  },
  methods: {
    resolveProvidedViewportSize(): CanvasViewportSize | null {
      const raw = String(this.viewportSizeJson || '').trim()
      if (!raw) {
        return null
      }
      try {
        const parsed = JSON.parse(raw) as { width?: number; height?: number }
        const width = Math.max(Number(parsed?.width || 0), 1)
        const height = Math.max(Number(parsed?.height || 0), 1)
        if (!Number.isFinite(width) || !Number.isFinite(height)) {
          return null
        }
        return { width, height }
      } catch {
        return null
      }
    },
    applyProvidedViewportSize() {
      const nextSize = this.resolveProvidedViewportSize()
      if (!nextSize) {
        return false
      }
      const widthChanged = Math.abs(nextSize.width - this.canvasViewportSize.width) > 1
      const heightChanged = Math.abs(nextSize.height - this.canvasViewportSize.height) > 1
      if (!widthChanged && !heightChanged) {
        return false
      }
      writeDiagnosticLog(BRIDGE_LOG_PREFIX, 'canvasViewport:provided', {
        from: this.canvasViewportSize,
        to: nextSize,
        isExpanded: this.isExpanded,
        isActive: this.isActive
      })
      this.canvasViewportSize = nextSize
      return true
    },
    resolveDrawablePath(rawPath: string) {
      const path = String(rawPath || '').trim()
      if (!path) {
        return ''
      }
      try {
        const runtime = globalThis as typeof globalThis & {
          plus?: { io?: { convertLocalFileSystemURL?: (path: string) => string } }
        }
        const convert = runtime.plus?.io?.convertLocalFileSystemURL
        if (typeof convert === 'function') {
          return convert(path) || path
        }
      } catch {
        // 路径转换失败时继续回退原路径，避免阻断绘制。
      }
      return path
    },
    resolveDisplayFrameSrc(rawPath: string) {
      return this.resolveDrawablePath(rawPath)
    },
    onBridgeReady(payload: BridgeReadyPayload) {
      this.$emit('bridge-ready', payload)
    },
    onFrameLoaded(payload: FrameLoadedPayload) {
      this.latestFrame = payload
      // 新帧先只画底图，避免上一帧骨架停在新画面上。
      this.latestPose = null
      this.$emit('frame-loaded', payload)
      void this.renderCanvas()
    },
    onBridgeError(message: string) {
      if (String(message || '').startsWith('detector:')) {
        this.detectorSlowVisible = false
      }
      this.$emit('bridge-error', message)
    },
    onDiagnosticLog(payload: BridgeDiagnosticPayload) {
      const tag = String(payload?.tag || '').trim()
      if (!tag) {
        return
      }
      writeDiagnosticLog(BRIDGE_LOG_PREFIX, tag, payload?.payload, payload?.level || 'log')
    },
    onBridgeDebug(payload: BridgeDebugPayload) {
      const tag = String(payload?.tag || '').trim()
      if (!tag) {
        return
      }
      this.$emit('bridge-debug', {
        tag,
        payload: payload?.payload,
        level: payload?.level || 'log',
        ts: payload?.ts || Date.now()
      })
    },
    onDetectorReady(payload: PoseDetectorReadyPayload) {
      this.detectorSlowVisible = false
      this.detectorSlowMessage = ''
      this.$emit('pose-detector-ready', payload)
    },
    onDetectorSlow(payload: PoseDetectorSlowPayload) {
      this.detectorSlowMessage = payload?.message || '姿态识别启动慢，请稍候'
      this.detectorSlowVisible = true
      this.$emit('pose-detector-slow', payload)
    },
    onPoseResult(payload: PoseResultPayload) {
      const normalizedPayload = this.normalizePosePayload(payload)
      this.latestPose = normalizedPayload
      this.$emit('pose-result', normalizedPayload)
      void this.renderCanvas()
    },
    onLatencyFrameDropped(payload: LatencyFrameDroppedPayload) {
      this.$emit('latency-frame-dropped', payload)
    },
    shouldRotateSnapshot(frameWidth?: number, frameHeight?: number) {
      const width = Math.max(Number(frameWidth || this.latestFrame?.width || 0), 0)
      const height = Math.max(Number(frameHeight || this.latestFrame?.height || 0), 0)
      if (!width || !height) {
        return false
      }
      const viewportWidth = Math.max(Number(this.canvasViewportSize.width || 0), 1)
      const viewportHeight = Math.max(Number(this.canvasViewportSize.height || 0), 1)
      return (width >= height) !== (viewportWidth >= viewportHeight)
    },
    resolveCanvasSize() {
      const viewportWidth = Math.max(Number(this.canvasViewportSize.width || 0), 1)
      const viewportHeight = Math.max(Number(this.canvasViewportSize.height || 0), 1)
      const longestEdge = Math.max(viewportWidth, viewportHeight)
      if (longestEdge <= BRIDGE_CANVAS_MAX_EDGE) {
        return {
          width: viewportWidth,
          height: viewportHeight
        }
      }
      const scale = BRIDGE_CANVAS_MAX_EDGE / longestEdge
      return {
        width: Math.max(Math.round(viewportWidth * scale), 1),
        height: Math.max(Math.round(viewportHeight * scale), 1)
      }
    },
    queryCanvasViewportSize() {
      return new Promise<CanvasViewportSize>((resolve) => {
        const providedSize = this.resolveProvidedViewportSize()
        if (providedSize) {
          resolve(providedSize)
          return
        }
        try {
          uni
            .createSelectorQuery()
            .in(this)
            .select('.pose-render-bridge')
            .boundingClientRect((rect) => {
              const size = rect as { width?: number; height?: number } | undefined
              resolve({
                width: Math.max(Number(size?.width) || this.canvasViewportSize.width || 360, 1),
                height: Math.max(Number(size?.height) || this.canvasViewportSize.height || 240, 1)
              })
            })
            .exec()
        } catch {
          resolve({
            width: Math.max(Number(this.canvasViewportSize.width || 360), 1),
            height: Math.max(Number(this.canvasViewportSize.height || 240), 1)
          })
        }
      })
    },
    async ensureCanvasViewportSize() {
      const nextSize = await this.queryCanvasViewportSize()
      const widthChanged = Math.abs(nextSize.width - this.canvasViewportSize.width) > 1
      const heightChanged = Math.abs(nextSize.height - this.canvasViewportSize.height) > 1
      if (widthChanged || heightChanged) {
        writeDiagnosticLog(BRIDGE_LOG_PREFIX, 'canvasViewport:update', {
          from: this.canvasViewportSize,
          to: nextSize,
          isExpanded: this.isExpanded,
          isActive: this.isActive
        })
        this.canvasViewportSize = nextSize
      }
      return nextSize
    },
    resolveFrameProjection(size: { width: number; height: number }): FrameProjection {
      const sourceWidth = Math.max(this.latestFrame?.width || size.width || 360, 1)
      const sourceHeight = Math.max(this.latestFrame?.height || size.height || 640, 1)
      const rotateCw90 = this.shouldRotateSnapshot(sourceWidth, sourceHeight)
      const normalizedWidth = rotateCw90 ? sourceHeight : sourceWidth
      const normalizedHeight = rotateCw90 ? sourceWidth : sourceHeight
      const scale = Math.max(
        size.width / Math.max(normalizedWidth, 1),
        size.height / Math.max(normalizedHeight, 1)
      )
      const drawWidth = Math.max(Math.round(normalizedWidth * scale), 1)
      const drawHeight = Math.max(Math.round(normalizedHeight * scale), 1)
      return {
        canvasWidth: size.width,
        canvasHeight: size.height,
        sourceWidth,
        sourceHeight,
        normalizedWidth,
        normalizedHeight,
        drawWidth,
        drawHeight,
        offsetX: Math.round((size.width - drawWidth) / 2),
        offsetY: Math.round((size.height - drawHeight) / 2),
        rotateCw90
      }
    },
    normalizePosePayload(payload: PoseResultPayload): PoseResultPayload {
      const rawFrameWidth = Math.max(Number(payload?.frameWidth || this.latestFrame?.width || 0), 0)
      const rawFrameHeight = Math.max(Number(payload?.frameHeight || this.latestFrame?.height || 0), 0)
      const rotateCw90 = this.shouldRotateSnapshot(rawFrameWidth, rawFrameHeight)
      if (!rotateCw90) {
        return payload
      }
      const keypoints = Array.isArray(payload?.keypoints)
        ? payload.keypoints.map((point) => ({
          ...point,
          x: this.clampUnit(1 - Number(point?.y || 0)),
          y: this.clampUnit(Number(point?.x || 0))
        }))
        : []
      return {
        ...payload,
        keypoints,
        frameWidth: rawFrameHeight || payload.frameWidth,
        frameHeight: rawFrameWidth || payload.frameHeight
      }
    },
    clampUnit(value: number) {
      return Math.max(0, Math.min(1, Number(value || 0)))
    },
    projectX(x: number, projection: FrameProjection) {
      const unit = this.clampUnit(x)
      return projection.offsetX + (this.mirrored ? 1 - unit : unit) * projection.drawWidth
    },
    projectY(y: number, projection: FrameProjection) {
      return projection.offsetY + this.clampUnit(y) * projection.drawHeight
    },
    createCanvasContext() {
      return uni.createCanvasContext(this.bridgeCanvasId, this)
    },
    async clearCanvas() {
      if (!this.visualize) {
        return
      }
      try {
        await this.ensureCanvasViewportSize()
        const size = this.resolveCanvasSize()
        const ctx = this.createCanvasContext()
        ctx.clearRect(0, 0, size.width, size.height)
        ctx.draw(false)
      } catch {
        // canvas 清理在页面销毁时可能触发 null 引用
      }
    },
    drawSkeleton(ctx: UniApp.CanvasContext, projection: FrameProjection, keypoints: PoseKeypoint[]) {
      const visibleKeypoints = keypoints.reduce<Record<string, PoseKeypoint>>((result, point) => {
        if (point.confidence >= MIN_DRAW_CONFIDENCE) {
          result[point.name] = point
        }
        return result
      }, {})

      ctx.setStrokeStyle('rgba(80, 220, 255, 0.9)')
      ctx.setLineWidth(8)
      ctx.setLineCap('round')
      SKELETON_LINES.forEach(([from, to]) => {
        const a = visibleKeypoints[from]
        const b = visibleKeypoints[to]
        if (!a || !b) {
          return
        }
        ctx.beginPath()
        ctx.moveTo(this.projectX(a.x, projection), this.projectY(a.y, projection))
        ctx.lineTo(this.projectX(b.x, projection), this.projectY(b.y, projection))
        ctx.stroke()
      })

      ctx.setFillStyle('rgba(255, 228, 92, 0.95)')
      Object.values(visibleKeypoints).forEach((point) => {
        ctx.beginPath()
        ctx.arc(this.projectX(point.x, projection), this.projectY(point.y, projection), 7, 0, Math.PI * 2)
        ctx.fill()
      })
    },
    drawBallBox(ctx: UniApp.CanvasContext, projection: FrameProjection, box: OverlayBox | null) {
      if (!box) {
        return
      }
      const fittedBox = this.fitBallBox(box)
      const x = this.mirrored
        ? projection.offsetX + (1 - this.clampUnit(fittedBox.x) - this.clampUnit(fittedBox.w)) * projection.drawWidth
        : projection.offsetX + this.clampUnit(fittedBox.x) * projection.drawWidth
      const y = projection.offsetY + this.clampUnit(fittedBox.y) * projection.drawHeight
      const width = this.clampUnit(fittedBox.w) * projection.drawWidth
      const height = this.clampUnit(fittedBox.h) * projection.drawHeight
      ctx.setStrokeStyle('#f97316')
      ctx.setLineWidth(3)
      ctx.beginPath()
      const radius = Math.max(width, height) / 2
      ctx.arc(x + width / 2, y + height / 2, radius, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setFillStyle('rgba(249, 115, 22, 0.15)')
      ctx.beginPath()
      ctx.arc(x + width / 2, y + height / 2, radius, 0, Math.PI * 2)
      ctx.fill()
    },
    fitBallBox(box: OverlayBox): OverlayBox {
      return fitVisualBallBox(box, {
        minSize: BALL_BOX_MIN_SIZE,
        maxSize: BALL_BOX_MAX_SIZE
      }) || box
    },
    drawHandBox(ctx: UniApp.CanvasContext, projection: FrameProjection, box: OverlayBox | null) {
      if (!box) {
        return
      }
      const x = this.mirrored
        ? projection.offsetX + (1 - this.clampUnit(box.x) - this.clampUnit(box.w)) * projection.drawWidth
        : projection.offsetX + this.clampUnit(box.x) * projection.drawWidth
      const y = projection.offsetY + this.clampUnit(box.y) * projection.drawHeight
      const width = this.clampUnit(box.w) * projection.drawWidth
      const height = this.clampUnit(box.h) * projection.drawHeight
      ctx.setStrokeStyle('#38bdf8')
      ctx.setLineWidth(5)
      ctx.strokeRect(x, y, width, height)
    },
    drawTrackingPoint(ctx: UniApp.CanvasContext, projection: FrameProjection, point: OverlayPoint | null) {
      if (!point) {
        return
      }
      const x = this.projectX(point.x, projection)
      const y = this.projectY(point.y, projection)
      ctx.beginPath()
      ctx.arc(x, y, 10, 0, Math.PI * 2)
      ctx.setFillStyle('#f97316')
      ctx.fill()
      ctx.setStrokeStyle('rgba(255, 237, 213, 0.94)')
      ctx.setLineWidth(4)
      ctx.stroke()
    },
    drawLabel(
      ctx: UniApp.CanvasContext,
      x: number,
      y: number,
      text: string,
      options: { width?: number; fillStyle?: string; textColor?: string } = {}
    ) {
      const width = Math.max(options.width || Math.min(Math.max(text.length * 13 + 26, 88), 180), 72)
      ctx.setFillStyle(options.fillStyle || 'rgba(15, 23, 42, 0.84)')
      ctx.fillRect(x - width / 2, y - 16, width, 26)
      ctx.setFillStyle(options.textColor || '#ffffff')
      ctx.setFontSize(11)
      ctx.setTextAlign('center')
      ctx.fillText(text, x, y)
      ctx.setTextAlign('left')
    },
    drawStandardTarget(
      ctx: UniApp.CanvasContext,
      projection: FrameProjection,
      target: OverlayTarget
    ) {
      const x = this.projectX(target.x, projection)
      const y = this.projectY(target.y, projection)
      const isActive = target.status === 'active'
      const isSettled = target.status === 'completed' || target.status === 'hit'
      ctx.beginPath()
      ctx.arc(x, y, isActive ? 28 : 20, 0, Math.PI * 2)
      ctx.setFillStyle(isSettled ? 'rgba(148, 163, 184, 0.2)' : isActive ? 'rgba(249, 115, 22, 0.22)' : 'rgba(125, 211, 252, 0.14)')
      ctx.fill()

      ctx.beginPath()
      ctx.arc(x, y, isActive ? 18 : 12, 0, Math.PI * 2)
      ctx.setFillStyle(target.status === 'hit' ? 'rgba(52, 211, 153, 0.98)' : isSettled ? 'rgba(148, 163, 184, 0.94)' : isActive ? 'rgba(249, 115, 22, 0.98)' : 'rgba(59, 130, 246, 0.88)')
      ctx.fill()
      ctx.setStrokeStyle('rgba(255, 255, 255, 0.96)')
      ctx.setLineWidth(3)
      ctx.stroke()

      ctx.setFillStyle('#f8fafc')
      ctx.setFontSize(12)
      ctx.setTextAlign('center')
      ctx.fillText(String(target.id), x, y + 4)
      ctx.setTextAlign('left')

      if (!isActive) {
        return
      }
      const labelY = y < 72 ? y + 34 : y - 28
      this.drawLabel(ctx, x, labelY, target.label)
    },
    drawDribbleTarget(
      ctx: UniApp.CanvasContext,
      projection: FrameProjection,
      target: OverlayTarget
    ) {
      const x = this.projectX(target.x, projection)
      const y = this.projectY(target.y, projection)
      const coreRadius = 22
      const haloRadius = 30

      ctx.beginPath()
      ctx.arc(x, y, haloRadius, 0, Math.PI * 2)
      ctx.setFillStyle('rgba(249, 115, 22, 0.18)')
      ctx.fill()
      ctx.setStrokeStyle('rgba(255, 255, 255, 0.88)')
      ctx.setLineWidth(3)
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(x, y, coreRadius, 0, Math.PI * 2)
      ctx.setFillStyle('rgba(249, 115, 22, 0.94)')
      ctx.fill()
      ctx.setStrokeStyle('rgba(255, 255, 255, 0.96)')
      ctx.setLineWidth(2.5)
      ctx.stroke()

      ctx.setFillStyle('#ffffff')
      ctx.setFontSize(20)
      ctx.setTextAlign('center')
      ctx.fillText(String(target.id), x, y + 6)
      ctx.setTextAlign('left')
    },
    drawTargets(ctx: UniApp.CanvasContext, projection: FrameProjection, overlay: OverlayStatePayload) {
      const targets = (Array.isArray(overlay.targets) ? overlay.targets : [])
        .filter((target) => target.status === 'active')
      if (!targets.length) {
        return
      }
      targets.forEach((target) => {
        if (overlay.mode === 'dribble_touch' || overlay.mode === 'crossover_drill') {
          this.drawDribbleTarget(ctx, projection, target)
          return
        }
        this.drawStandardTarget(ctx, projection, target)
      })
    },
    drawHud(ctx: UniApp.CanvasContext, projection: FrameProjection, overlay: OverlayStatePayload) {
      const leftX = projection.offsetX + 20
      const topY = projection.offsetY + 20
      const rightX = projection.offsetX + projection.drawWidth - 20
      const panelH = 56
      const panelRadius = 8

      ctx.setFillStyle('rgba(15, 23, 42, 0.75)')
      ctx.fillRect(leftX, topY, 180, panelH)

      ctx.setFillStyle('#f8fafc')
      ctx.setFontSize(15)
      ctx.fillText(String(overlay.phaseLabel || '待开始').slice(0, 10), leftX + 14, topY + 24)

      ctx.setFillStyle('rgba(200, 210, 220, 0.9)')
      ctx.setFontSize(12)
      ctx.fillText(`${Math.max(0, Number(overlay.fps || 0))} FPS`, leftX + 14, topY + 44)

      if (BALL_STATUS_MODES.includes(overlay.mode)) {
        const ballLabel = overlay.ballDetected ? '球已识别' : '等待球'
        const ballColor = overlay.ballDetected ? '#34d399' : '#fbbf24'
        ctx.setFillStyle(ballColor)
        ctx.fillText(ballLabel, leftX + 80, topY + 44)
      }

      const scorePanelW = 140
      const scorePanelX = rightX - scorePanelW
      const scoreCenterX = scorePanelX + scorePanelW / 2
      ctx.setFillStyle('rgba(15, 23, 42, 0.75)')
      ctx.fillRect(scorePanelX, topY, scorePanelW, panelH)

      ctx.setTextAlign('center')
      ctx.setFillStyle('#f8fafc')
      ctx.setFontSize(15)
      ctx.fillText(`得分  ${Number(overlay.score || 0)}`, scoreCenterX, topY + 34)
      ctx.setTextAlign('left')
    },
    async renderCanvas() {
      if (!this.visualize) {
        return
      }
      const frame = this.latestFrame
      const ticket = ++this.drawTicket
      if (!this.isActive || !frame?.path) {
        return
      }

      this.applyProvidedViewportSize()
      const size = this.resolveCanvasSize()
      const projection = this.resolveFrameProjection(size)
      if (ticket !== this.drawTicket) {
        return
      }

      let ctx: UniApp.CanvasContext
      try {
        ctx = this.createCanvasContext()
      } catch {
        return
      }
      try {
        ctx.clearRect(0, 0, size.width, size.height)
        if (this.drawBackground) {
          ctx.save()
          try {
            const drawablePath = this.resolveDrawablePath(frame.path)
            if (projection.rotateCw90) {
              ctx.translate(projection.offsetX + projection.drawWidth, projection.offsetY)
              ctx.rotate(Math.PI / 2)
              if (this.mirrored) {
                ctx.translate(0, projection.drawWidth)
                ctx.scale(1, -1)
              }
              ctx.drawImage(drawablePath, 0, 0, projection.drawHeight, projection.drawWidth)
            } else if (this.mirrored) {
              ctx.translate(projection.offsetX + projection.drawWidth, projection.offsetY)
              ctx.scale(-1, 1)
              ctx.drawImage(drawablePath, 0, 0, projection.drawWidth, projection.drawHeight)
            } else {
              ctx.drawImage(drawablePath, projection.offsetX, projection.offsetY, projection.drawWidth, projection.drawHeight)
            }
          } catch (error) {
            const drawablePath = this.resolveDrawablePath(frame.path)
            const message = error instanceof Error ? error.message : String(error)
            const failureKey = `${frame.path}|${drawablePath}|${message}`
            this.drawImageFailureCount += 1
            if (failureKey !== this.lastDrawImageFailureKey || this.drawImageFailureCount === 1 || this.drawImageFailureCount % 20 === 0) {
              this.lastDrawImageFailureKey = failureKey
              writeDiagnosticLog(BRIDGE_LOG_PREFIX, 'canvas:drawImage:error', {
                rawPath: frame.path,
                drawablePath,
                message,
                count: this.drawImageFailureCount
              }, 'warn')
              this.$emit('bridge-debug', {
                tag: 'canvas:drawImage:error',
                payload: { rawPath: frame.path, drawablePath, message, count: this.drawImageFailureCount },
                level: 'warn',
                ts: Date.now()
              })
            }
          }
          ctx.restore()
        }
      if (this.latestOverlayState?.showSkeleton !== false && this.latestPose?.keypoints?.length) {
        this.drawSkeleton(ctx, projection, this.latestPose.keypoints)
      }
        if (this.latestOverlayState) {
          this.drawBallBox(ctx, projection, this.latestOverlayState.ballBox)
          this.drawHandBox(ctx, projection, this.latestOverlayState.ballBox ? null : this.latestOverlayState.handBox)
          this.drawTrackingPoint(ctx, projection, this.latestOverlayState.ballBox ? null : this.latestOverlayState.trackingPoint)
          this.drawTargets(ctx, projection, this.latestOverlayState)
          this.drawHud(ctx, projection, this.latestOverlayState)
        }
        ctx.draw(false)
      } catch {
        // uni canvas 内部可能在页面切换/销毁时抛出 null 引用
      }
    }
  }
}
</script>

<script module="poseRenderer" lang="renderjs">
const TASKS_VISION_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm'
const WASM_BASE_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
const POSE_MODEL_PATHS = [
  'static/models/pose_landmarker_lite.task'
]
const MODEL_FETCH_TIMEOUT_MS = 12000
const DETECTOR_CREATE_TIMEOUT_MS = 2500
const DETECTOR_CREATE_HARD_TIMEOUT_MS = 15000
const DETECTOR_CREATE_FALLBACK_TIMEOUT_MS = 1200
const DETECTOR_CREATE_HEARTBEAT_MS = 1500
const DETECT_INPUT_MAX_EDGE = 384

const KEYPOINT_MAPPING = [
  ['nose', 0], ['left_eye', 2], ['right_eye', 5], ['left_ear', 7], ['right_ear', 8],
  ['left_shoulder', 11], ['right_shoulder', 12],
  ['left_elbow', 13], ['right_elbow', 14], ['left_wrist', 15], ['right_wrist', 16],
  ['left_pinky', 17], ['right_pinky', 18], ['left_index', 19], ['right_index', 20],
  ['left_thumb', 21], ['right_thumb', 22],
  ['left_hip', 23], ['right_hip', 24], ['left_knee', 25], ['right_knee', 26],
  ['left_ankle', 27], ['right_ankle', 28], ['left_heel', 29], ['right_heel', 30],
  ['left_foot_index', 31], ['right_foot_index', 32]
]

const FPS_WINDOW = 16
const LOG_PREFIX = '[POSE-BRIDGE-VIEW]'
const MIN_DRAW_CONFIDENCE = 0.24
const KEYPOINT_STILL_DISTANCE = 0.01
const KEYPOINT_TRACK_DISTANCE = 0.026
// 0.62 是上一轮"为了跟得快"调高的（新值占 62%），确实有静止抖动副作用，
// 但 0.45 又太靠旧值导致用户感到果冻感卡顿。
// 当前结论：纯 JS smoothing 已经触顶，根本瓶颈在 2800×1260 snapshot + JPEG 解压链路。
// 真正解法走 UTS native Camera2 + native PoseLandmarker（live-training/index.vue
// 的 NATIVE_CAMERA_DEFAULT_ENABLED 开关），这一轮把 smoothing 回到 0.62 维持原手感，
// 等 UTS 路径接通后再重新评估这个权衡。
const KEYPOINT_STILL_SMOOTHING_WEIGHT = 0.62
const KEYPOINT_TRACK_SMOOTHING_WEIGHT = 0.84
const KEYPOINT_FAST_SMOOTHING_WEIGHT = 1
const KEYPOINT_SNAP_DISTANCE = 0.04
const KEYPOINT_SNAP_WEIGHT = 1
const KEYPOINT_LOW_CONFIDENCE = 0.36
const KEYPOINT_LOW_CONFIDENCE_WEIGHT_SCALE = 0.9
const KEYPOINT_MIN_SMOOTHING_WEIGHT = 0.55
const FLICKER_HOLD_MS = 250
const FLICKER_MIN_KEYPOINTS = 8
const FLICKER_MIN_CONFIDENCE = MIN_DRAW_CONFIDENCE
const FLICKER_REUSE_MAX_DISTANCE = 0.028
const FLICKER_MIN_MOVING_CONFIDENCE = 0.1
const FLICKER_SUMMARY_MS = 30000
const BALL_DETECT_MAX_EDGE = 320
const LOCAL_BALL_DETECT_DISABLED = true
const BALL_ANCHOR_RADIUS = 0.34
const BALL_MIN_LOCK_CONFIDENCE = 0.46
const BALL_TRACK_SMOOTHING_WEIGHT = 0.72
const LATENCY_LOG_INTERVAL = 30
const shouldLogLatencyFrame = (frameId, interval = LATENCY_LOG_INTERVAL) => {
  const id = Number(frameId || 0)
  return Number.isFinite(id) && id > 0 && (id <= 3 || id % interval === 0)
}
const BALL_TRACK_SNAP_DISTANCE = 0.18
const BALL_LOST_HOLD_MS = 260
const BRIDGE_DEBUG_TAG_PREFIXES = ['detector:', 'detect']
const DETECTOR_RUNTIME_DEFAULT = 'default'
const DETECTOR_RUNTIME_FALLBACK = 'fallback-mask-offscreen'
const DETECTOR_RUNTIME_GPU = 'gpu'
const DETECTOR_RUNTIME_CPU = 'cpu'
const DETECTOR_RUNTIME_MODE_CACHE_KEY = 'ballshow:live-training:detector-runtime-mode:v1'
const DETECTOR_DELEGATE_CACHE_KEY = 'ballshow:live-training:detector-delegate:v1'
let ownerInstanceRef = null
let detectorRuntimeModeMemory = ''
let detectorDelegateMemory = ''

const clamp = (value, minVal, maxVal) => Math.min(maxVal, Math.max(minVal, value))
const resolveLandmarkConfidence = (landmark) => {
  if (!landmark) return 0
  if (typeof landmark.visibility === 'number') return clamp(landmark.visibility, 0, 1)
  if (typeof landmark.presence === 'number') return clamp(landmark.presence, 0, 1)
  return typeof landmark.x === 'number' && typeof landmark.y === 'number' ? 1 : 0
}
const serialize = (payload) => {
  if (payload === undefined) return ''
  if (typeof payload === 'string') return payload
  try {
    return JSON.stringify(payload)
  } catch (_) {
    return String(payload)
  }
}
const setOwnerInstance = (ownerInstance) => {
  if (ownerInstance && typeof ownerInstance.callMethod === 'function') {
    ownerInstanceRef = ownerInstance
  }
}
const clearOwnerInstance = (ownerInstance) => {
  if (!ownerInstance) {
    ownerInstanceRef = null
    return
  }
  if (ownerInstanceRef === ownerInstance) {
    ownerInstanceRef = null
  }
}
const safeCallOwnerMethod = (ownerInstance, method, payload) => {
  try {
    if (!ownerInstance || typeof ownerInstance.callMethod !== 'function') {
      return false
    }
    ownerInstance.callMethod(method, payload)
    return true
  } catch (_) {
    return false
  }
}
const resolveLogLevel = (tag, explicitLevel) => {
  if (explicitLevel) {
    return explicitLevel
  }
  const normalizedTag = String(tag || '')
  if (normalizedTag.includes('error') || normalizedTag.includes('failed')) {
    return 'error'
  }
  return 'log'
}
const reportDiagnosticToOwner = (tag, payload, level) => {
  safeCallOwnerMethod(ownerInstanceRef, 'onDiagnosticLog', {
    tag,
    payload,
    level
  })
}
const shouldReportBridgeDebug = (tag) =>
  BRIDGE_DEBUG_TAG_PREFIXES.some((prefix) => String(tag || '').startsWith(prefix))
const reportBridgeDebugToOwner = (tag, payload, level) => {
  if (!shouldReportBridgeDebug(tag)) {
    return
  }
  safeCallOwnerMethod(ownerInstanceRef, 'onBridgeDebug', {
    tag,
    payload,
    level,
    ts: Date.now()
  })
}
const log = (tag, payload, explicitLevel) => {
  const level = resolveLogLevel(tag, explicitLevel)
  const suffix = serialize(payload)
  const message = suffix ? `${LOG_PREFIX} ${tag} ${suffix}` : `${LOG_PREFIX} ${tag}`
  if (level === 'error') {
    console.error(message)
  } else if (level === 'warn') {
    console.warn(message)
  } else {
    console.log(message)
  }
  reportDiagnosticToOwner(tag, payload, level)
  reportBridgeDebugToOwner(tag, payload, level)
}
const maskOffscreenCanvasApis = () => {
  const runtime = typeof window !== 'undefined' ? window : globalThis
  const restoreSteps = []
  let maskedOffscreenCanvas = false
  let maskedTransferControl = false

  try {
    const hasOwnOffscreen = Object.prototype.hasOwnProperty.call(runtime, 'OffscreenCanvas')
    const originalOffscreen = runtime.OffscreenCanvas
    const originalDescriptor = Object.getOwnPropertyDescriptor(runtime, 'OffscreenCanvas')
    Object.defineProperty(runtime, 'OffscreenCanvas', {
      configurable: true,
      writable: true,
      value: undefined
    })
    maskedOffscreenCanvas = true
    restoreSteps.push(() => {
      if (originalDescriptor) {
        Object.defineProperty(runtime, 'OffscreenCanvas', originalDescriptor)
      } else if (hasOwnOffscreen) {
        runtime.OffscreenCanvas = originalOffscreen
      } else {
        delete runtime.OffscreenCanvas
      }
    })
  } catch (_) {}

  try {
    const proto = typeof HTMLCanvasElement !== 'undefined' ? HTMLCanvasElement.prototype : null
    if (proto && typeof proto.transferControlToOffscreen === 'function') {
      const originalTransfer = proto.transferControlToOffscreen
      Object.defineProperty(proto, 'transferControlToOffscreen', {
        configurable: true,
        writable: true,
        value: undefined
      })
      maskedTransferControl = true
      restoreSteps.push(() => {
        Object.defineProperty(proto, 'transferControlToOffscreen', {
          configurable: true,
          writable: true,
          value: originalTransfer
        })
      })
    }
  } catch (_) {}

  return {
    maskedOffscreenCanvas,
    maskedTransferControl,
    restore() {
      while (restoreSteps.length) {
        const step = restoreSteps.pop()
        try {
          step && step()
        } catch (_) {}
      }
    }
  }
}
const isAppPlusRuntimeLike = () => {
  try {
    if (typeof window !== 'undefined' && window.plus) return true
    if (typeof globalThis !== 'undefined' && globalThis.plus) return true
    const ua = typeof navigator !== 'undefined' ? String(navigator.userAgent || '') : ''
    return /Html5Plus|DCloud|uni-app/i.test(ua)
  } catch (_) {
    return false
  }
}
const readDetectorRuntimeModeCache = () => {
  if (detectorRuntimeModeMemory) return detectorRuntimeModeMemory
  try {
    const storage = typeof localStorage !== 'undefined' ? localStorage : null
    const value = storage ? String(storage.getItem(DETECTOR_RUNTIME_MODE_CACHE_KEY) || '') : ''
    if (value === DETECTOR_RUNTIME_DEFAULT || value === DETECTOR_RUNTIME_FALLBACK) {
      detectorRuntimeModeMemory = value
      return value
    }
  } catch (_) {}
  return ''
}
const writeDetectorRuntimeModeCache = (mode) => {
  detectorRuntimeModeMemory = mode
  try {
    const storage = typeof localStorage !== 'undefined' ? localStorage : null
    storage && storage.setItem(DETECTOR_RUNTIME_MODE_CACHE_KEY, mode)
  } catch (_) {}
}
const clearDetectorRuntimeModeCache = () => {
  detectorRuntimeModeMemory = ''
  try {
    const storage = typeof localStorage !== 'undefined' ? localStorage : null
    storage && storage.removeItem(DETECTOR_RUNTIME_MODE_CACHE_KEY)
  } catch (_) {}
}
const readDetectorDelegateCache = () => {
  if (detectorDelegateMemory) return detectorDelegateMemory
  try {
    const storage = typeof localStorage !== 'undefined' ? localStorage : null
    const value = storage ? String(storage.getItem(DETECTOR_DELEGATE_CACHE_KEY) || '') : ''
    if (value === DETECTOR_RUNTIME_GPU || value === DETECTOR_RUNTIME_CPU) {
      detectorDelegateMemory = value
      return value
    }
  } catch (_) {}
  return ''
}
const writeDetectorDelegateCache = (delegate) => {
  detectorDelegateMemory = delegate
  try {
    const storage = typeof localStorage !== 'undefined' ? localStorage : null
    storage && storage.setItem(DETECTOR_DELEGATE_CACHE_KEY, delegate)
  } catch (_) {}
}
const clearDetectorDelegateCache = () => {
  detectorDelegateMemory = ''
  try {
    const storage = typeof localStorage !== 'undefined' ? localStorage : null
    storage && storage.removeItem(DETECTOR_DELEGATE_CACHE_KEY)
  } catch (_) {}
}
const runWarmupDetect = async (instance) => {
  if (!instance || !instance.detector || instance.disposed) {
    return { ok: false, elapsedMs: 0, reason: 'detector-unavailable' }
  }
  const startedAt = Date.now()
  const warmupCanvas = instance.taskCanvas || instance.detectionCanvas
  if (!warmupCanvas) {
    return { ok: false, elapsedMs: Date.now() - startedAt, reason: 'warmup-canvas-unavailable' }
  }
  try {
    const size = 256
    warmupCanvas.width = size
    warmupCanvas.height = size
    const ctx = warmupCanvas.getContext('2d', { willReadFrequently: true })
    if (!ctx || typeof ctx.fillRect !== 'function') {
      return { ok: false, elapsedMs: Date.now() - startedAt, reason: 'warmup-context-unavailable' }
    }
    ctx.clearRect(0, 0, size, size)
    ctx.fillStyle = '#2a2a2a'
    ctx.fillRect(0, 0, size, size)
    instance.detector.detect(warmupCanvas)
    return { ok: true, elapsedMs: Date.now() - startedAt, reason: 'ok' }
  } catch (_) {
    // warmup failure should never break training
    return { ok: false, elapsedMs: Date.now() - startedAt, reason: 'warmup-detect-failed' }
  }
}
const createPoseLandmarkerAttempt = (vision, fileset, options, reason, delegate, attempt, maxAttempts, startedAt) => {
  const attemptStartedAt = Date.now()
  log('detector:create:fallback-begin', {
    reason,
    delegate,
    attempt,
    maxAttempts,
    timeoutMs: DETECTOR_CREATE_FALLBACK_TIMEOUT_MS,
    hardTimeoutMs: DETECTOR_CREATE_HARD_TIMEOUT_MS
  })
  const fallbackPromise = Promise.resolve().then(() => vision.PoseLandmarker.createFromOptions(fileset, options))
  log('detector:create:fallback-promise', {
    hasThen: !!(fallbackPromise && typeof fallbackPromise.then === 'function'),
    stage: DETECTOR_RUNTIME_FALLBACK,
    delegate,
    attempt
  })
  return fallbackPromise.then((detector) => ({
    ok: true,
    detector,
    runtimeMode: DETECTOR_RUNTIME_FALLBACK,
    delegate,
    attempt,
    elapsedMs: Date.now() - attemptStartedAt,
    totalElapsedMs: Date.now() - startedAt,
    reason
  })).catch((error) => ({
    ok: false,
    error,
    delegate,
    attempt,
    elapsedMs: Date.now() - attemptStartedAt,
    totalElapsedMs: Date.now() - startedAt,
    reason
  }))
}
const createPoseLandmarkerWithRuntimeFallback = async (vision, fileset, options, hardTimeoutMs) => {
  const offscreenMask = maskOffscreenCanvasApis()
  const startedAt = Date.now()
  try {
    const cachedMode = readDetectorRuntimeModeCache()
    const cachedDelegate = readDetectorDelegateCache()
    const appPlusRuntime = isAppPlusRuntimeLike()
    const cachedDelegateValid = cachedDelegate === DETECTOR_RUNTIME_CPU || cachedDelegate === DETECTOR_RUNTIME_GPU
    const hasRuntimeCacheHit = cachedMode === DETECTOR_RUNTIME_FALLBACK && cachedDelegateValid
    const firstDelegate = hasRuntimeCacheHit ? cachedDelegate : DETECTOR_RUNTIME_CPU
    const secondDelegate = firstDelegate === DETECTOR_RUNTIME_CPU ? DETECTOR_RUNTIME_GPU : DETECTOR_RUNTIME_CPU
    const attemptDelegates = [firstDelegate, secondDelegate]
    log('detector:runtime-mode', {
      cachedMode: cachedMode || 'none',
      cachedDelegate: cachedDelegate || 'none',
      selectedMode: DETECTOR_RUNTIME_FALLBACK,
      appPlusRuntime,
      hasRuntimeCacheHit,
      skipPrimary: true,
      attemptDelegates,
      timeoutMs: DETECTOR_CREATE_TIMEOUT_MS,
      hardTimeoutMs,
      fallbackTimeoutMs: DETECTOR_CREATE_FALLBACK_TIMEOUT_MS,
      maskedOffscreenCanvas: offscreenMask.maskedOffscreenCanvas,
      maskedTransferControl: offscreenMask.maskedTransferControl
    })

    return await new Promise((resolve, reject) => {
      let settled = false
      let startedAttempts = 0
      let failedAttempts = 0
      let lastError = null
      let softTimer = null
      const hardTimer = setTimeout(() => {
        if (settled) return
        settled = true
        clearDetectorRuntimeModeCache()
        clearDetectorDelegateCache()
        reject(new Error(`detector create hard timeout after ${hardTimeoutMs}ms`))
      }, hardTimeoutMs)

      const clearTimers = () => {
        clearTimeout(hardTimer)
        if (softTimer != null) clearTimeout(softTimer)
      }
      const buildOptionsForDelegate = (delegate) => ({
        ...options,
        baseOptions: {
          ...(options?.baseOptions || {}),
          delegate: delegate.toUpperCase()
        }
      })
      const maybeRejectAfterAllFailed = () => {
        if (settled || startedAttempts < attemptDelegates.length || failedAttempts < attemptDelegates.length) return
        settled = true
        clearTimers()
        reject(lastError || new Error('detector fallback create failed'))
      }
      const startAttempt = (index) => {
        if (settled || index >= attemptDelegates.length) return
        startedAttempts = Math.max(startedAttempts, index + 1)
        const delegate = attemptDelegates[index]
        const reason = hasRuntimeCacheHit && index === 0 ? 'runtime-cache' : 'fallback-direct'
        const attempt = index + 1
        const attemptPromise = createPoseLandmarkerAttempt(
          vision,
          fileset,
          buildOptionsForDelegate(delegate),
          reason,
          delegate,
          attempt,
          attemptDelegates.length,
          startedAt
        )
        attemptPromise.then((result) => {
          if (settled) return
          if (result?.ok) {
            settled = true
            clearTimers()
            const delegate = result.delegate
            writeDetectorRuntimeModeCache(DETECTOR_RUNTIME_FALLBACK)
            writeDetectorDelegateCache(delegate)
            resolve(result)
            return
          }
          failedAttempts += 1
          lastError = result?.error || new Error('detector fallback create failed')
          clearDetectorRuntimeModeCache()
          clearDetectorDelegateCache()
          log('detector:create:fallback-attempt-failed', {
            reason: result?.reason || reason,
            delegate: result?.delegate || delegate,
            attempt,
            maxAttempts: attemptDelegates.length,
            message: normalizeErrorMessage(lastError, 'detector fallback create failed'),
            timeoutMs: DETECTOR_CREATE_FALLBACK_TIMEOUT_MS,
            elapsedMs: result?.totalElapsedMs || Date.now() - startedAt,
            remainingMs: Math.max(0, hardTimeoutMs - (Date.now() - startedAt))
          }, 'warn')
          if (attempt === 1 && startedAttempts < attemptDelegates.length) {
            if (softTimer != null) {
              clearTimeout(softTimer)
              softTimer = null
            }
            startAttempt(1)
          }
          maybeRejectAfterAllFailed()
        })
      }

      startAttempt(0)
      softTimer = setTimeout(() => {
        if (settled || startedAttempts >= attemptDelegates.length) return
        log('detector:create:fallback-attempt-soft-timeout', {
          reason: hasRuntimeCacheHit ? 'runtime-cache' : 'fallback-direct',
          delegate: attemptDelegates[0],
          attempt: 1,
          maxAttempts: attemptDelegates.length,
          timeoutMs: DETECTOR_CREATE_FALLBACK_TIMEOUT_MS,
          elapsedMs: Date.now() - startedAt,
          hardTimeoutMs
        }, 'warn')
        startAttempt(1)
      }, DETECTOR_CREATE_FALLBACK_TIMEOUT_MS)
    })
  } finally {
    offscreenMask.restore()
  }
}
const withTimeout = (promise, timeoutMs, label) => new Promise((resolve, reject) => {
  let settled = false
  const timer = setTimeout(() => {
    if (settled) return
    settled = true
    reject(new Error(`${label} timeout after ${timeoutMs}ms`))
  }, timeoutMs)
  promise.then((value) => {
    if (settled) return
    settled = true
    clearTimeout(timer)
    resolve(value)
  }).catch((error) => {
    if (settled) return
    settled = true
    clearTimeout(timer)
    reject(error)
  })
})
const resolveLocalPath = (raw) => {
  const path = String(raw || '').trim()
  if (!path) return ''
  try {
    const plus = (typeof window !== 'undefined' && window.plus) ? window.plus : null
    const convert = plus && plus.io && plus.io.convertLocalFileSystemURL
    if (typeof convert === 'function') {
      return convert.call(plus.io, path) || path
    }
  } catch (_) {}
  return path
}
const normalizeErrorMessage = (error, fallback = 'unknown error') => {
  if (error && typeof error === 'object' && typeof error.message === 'string' && error.message) {
    return error.message
  }
  const message = String(error || '').trim()
  return message || fallback
}
const buildFileUrl = (rawPath) => {
  const path = String(rawPath || '').trim().replace(/\\/g, '/')
  if (!path) return ''
  if (path.startsWith('file://')) return path
  if (/^[A-Za-z]:\//.test(path)) return `file:///${path}`
  if (path.startsWith('/')) return `file://${path}`
  return ''
}
const appendRelativePath = (baseUrl, relativePath) => {
  const base = String(baseUrl || '').trim()
  const relative = String(relativePath || '').trim().replace(/^\/+/, '')
  if (!base || !relative) {
    return ''
  }
  try {
    if (/^(https?:|file:)/i.test(base)) {
      const normalizedBase = base.endsWith('/') ? base : `${base}/`
      return new URL(relative, normalizedBase).href
    }
  } catch (_) {}
  return `${base.replace(/\/+$/, '')}/${relative}`
}
const getEntryUrlInfo = (entry) => {
  const read = (methodName) => {
    try {
      const fn = entry && entry[methodName]
      if (typeof fn === 'function') {
        return String(fn.call(entry) || '').trim()
      }
    } catch (_) {}
    return ''
  }
  return {
    toURL: read('toURL'),
    toLocalURL: read('toLocalURL'),
    toRemoteURL: read('toRemoteURL'),
    fullPath: String(entry && entry.fullPath ? entry.fullPath : '').trim(),
    name: String(entry && entry.name ? entry.name : '').trim(),
    isFile: !!(entry && entry.isFile)
  }
}
const requestPrivateWwwFileSystem = async () => {
  return await new Promise((resolve, reject) => {
    try {
      const plus = (typeof window !== 'undefined' && window.plus) ? window.plus : null
      const requestFileSystem = plus && plus.io && plus.io.requestFileSystem
      const fsType = plus && plus.io ? plus.io.PRIVATE_WWW : undefined
      if (typeof requestFileSystem !== 'function' || typeof fsType === 'undefined') {
        reject(new Error('plus.io.requestFileSystem(PRIVATE_WWW) unavailable'))
        return
      }
      requestFileSystem.call(plus.io, fsType, (fs) => {
        resolve(fs)
      }, (error) => {
        reject(new Error(normalizeErrorMessage(error, 'requestFileSystem(PRIVATE_WWW) failed')))
      })
    } catch (error) {
      reject(error)
    }
  })
}
const inspectPrivateWwwRoot = async () => {
  const fs = await requestPrivateWwwFileSystem()
  if (!fs || !fs.root) {
    throw new Error('PRIVATE_WWW root unavailable')
  }
  return getEntryUrlInfo(fs.root)
}
const getModelPathLabel = (modelPath) => {
  const normalized = String(modelPath || '').trim()
  if (!normalized) {
    return 'unknown-model'
  }
  const segments = normalized.split('/').filter(Boolean)
  return segments[segments.length - 1] || normalized
}
const resolveModelAssetUrl = (modelPath = POSE_MODEL_PATHS[0]) => {
  try {
    if (typeof window !== 'undefined' && window.plus) {
      if (window.location && /^https?:/i.test(String(window.location.href || ''))) {
        return new URL(`/_www/${modelPath}`, window.location.href).href
      }
      return `http://localhost:13131/_www/${modelPath}`
    }
    if (typeof window !== 'undefined' && window.location && window.location.href) {
      return new URL(modelPath, window.location.href).href
    }
  } catch (_) {}
  return `./${modelPath}`
}
const resolvePreferredModelAssets = () =>
  POSE_MODEL_PATHS.map((modelPath) => ({
    modelPath,
    preferredUrl: resolveModelAssetUrl(modelPath)
  }))
const selectPathBasedModelAsset = (preferredAssets) => preferredAssets[0] || null
const resolveModelAssetCandidates = (preferredAssets, privateWwwRootInfo = null) => {
  const candidates = []
  const seen = Object.create(null)
  const push = (baseLabel, url, methods, modelPath) => {
    const normalizedUrl = String(url || '').trim()
    if (!normalizedUrl || seen[normalizedUrl]) {
      return
    }
    seen[normalizedUrl] = true
    candidates.push({
      label: `${baseLabel}:${getModelPathLabel(modelPath)}`,
      url: normalizedUrl,
      methods,
      modelPath
    })
  }
  preferredAssets.forEach(({ modelPath, preferredUrl }) => {
    const plusRelativeUrl = `_www/${modelPath}`
    const plusRootedUrl = `/_www/${modelPath}`

    push('preferred', preferredUrl, ['xhr', 'plusResolver'], modelPath)
    push('localhost-www', `http://localhost:13131/${plusRelativeUrl}`, ['xhr', 'plusResolver'], modelPath)
    push('loopback-www', `http://127.0.0.1:13131/${plusRelativeUrl}`, ['xhr', 'plusResolver'], modelPath)
    push('plus-www-rooted', plusRootedUrl, ['plusResolver', 'xhr'], modelPath)
    push('plus-www', plusRelativeUrl, ['plusResolver', 'xhr'], modelPath)
    if (privateWwwRootInfo) {
      push('private-www-remote-root', appendRelativePath(privateWwwRootInfo.toRemoteURL, modelPath), ['xhr', 'plusResolver'], modelPath)
      push('private-www-local-root', appendRelativePath(privateWwwRootInfo.toLocalURL, modelPath), ['plusResolver', 'xhr'], modelPath)
      push('private-www-url-root', appendRelativePath(privateWwwRootInfo.toURL, modelPath), ['plusResolver', 'xhr'], modelPath)
    }

    try {
      if (typeof window !== 'undefined' && window.location && window.location.href) {
        push('window-www-rooted', new URL(plusRootedUrl, window.location.href).href, ['xhr', 'plusResolver'], modelPath)
        push('window-relative', new URL(modelPath, window.location.href).href, ['xhr'], modelPath)
      }
    } catch (_) {}

    try {
      const plus = (typeof window !== 'undefined' && window.plus) ? window.plus : null
      const convert = plus && plus.io && plus.io.convertLocalFileSystemURL
      if (typeof convert === 'function') {
        const convertedWww = String(convert.call(plus.io, plusRelativeUrl) || '').trim()
        const convertedRootedWww = String(convert.call(plus.io, plusRootedUrl) || '').trim()
        push('plus-convert-www', convertedWww, ['plusResolver', 'xhr'], modelPath)
        push('plus-convert-www-file', buildFileUrl(convertedWww), ['xhr', 'plusResolver'], modelPath)
        push('plus-convert-rooted-www', convertedRootedWww, ['plusResolver', 'xhr'], modelPath)
        push('plus-convert-rooted-www-file', buildFileUrl(convertedRootedWww), ['xhr', 'plusResolver'], modelPath)
      }
    } catch (_) {}
  })

  return candidates
}
const readEntryAsArrayBuffer = async (entry) => {
  return await new Promise((resolve, reject) => {
    try {
      if (!entry || typeof entry.file !== 'function') {
        reject(new Error('file entry unavailable'))
        return
      }
      entry.file((file) => {
        try {
          const reader = new FileReader()
          reader.onload = () => {
            const result = reader.result
            if (!result) {
              reject(new Error('file reader returned empty result'))
              return
            }
            resolve(new Uint8Array(result))
          }
          reader.onerror = () => reject(new Error('file reader error'))
          reader.readAsArrayBuffer(file)
        } catch (error) {
          reject(error)
        }
      }, (error) => {
        reject(new Error(normalizeErrorMessage(error, 'entry.file failed')))
      })
    } catch (error) {
      reject(error)
    }
  })
}
const readFileUrlAsArrayBuffer = async (fileUrl) => {
  return await new Promise((resolve, reject) => {
    try {
      const plus = (typeof window !== 'undefined' && window.plus) ? window.plus : null
      const resolver = plus && plus.io && plus.io.resolveLocalFileSystemURL
      if (typeof resolver !== 'function') {
        reject(new Error('plus.io.resolveLocalFileSystemURL unavailable'))
        return
      }
      resolver.call(plus.io, fileUrl, async (entry) => {
        try {
          const buffer = await readEntryAsArrayBuffer(entry)
          resolve(buffer)
        } catch (error) {
          reject(error)
        }
      }, (error) => {
        reject(new Error(normalizeErrorMessage(error, 'resolveLocalFileSystemURL failed')))
      })
    } catch (error) {
      reject(error)
    }
  })
}
const readPrivateWwwFileAsArrayBuffer = async (relativePath) => {
  const fs = await requestPrivateWwwFileSystem()
  if (!fs || !fs.root || typeof fs.root.getFile !== 'function') {
    throw new Error('PRIVATE_WWW root.getFile unavailable')
  }
  const rootInfo = getEntryUrlInfo(fs.root)
  const entry = await new Promise((resolve, reject) => {
    try {
      fs.root.getFile(relativePath, { create: false }, (fileEntry) => {
        resolve(fileEntry)
      }, (error) => {
        reject(new Error(normalizeErrorMessage(error, 'PRIVATE_WWW getFile failed')))
      })
    } catch (error) {
      reject(error)
    }
  })
  const entryInfo = getEntryUrlInfo(entry)
  const buffer = await readEntryAsArrayBuffer(entry)
  return {
    buffer,
    rootInfo,
    entryInfo
  }
}
const readUrlAsArrayBufferViaXhr = async (url) => {
  return await new Promise((resolve, reject) => {
    try {
      const xhr = new XMLHttpRequest()
      xhr.open('GET', url, true)
      xhr.responseType = 'arraybuffer'
      xhr.timeout = MODEL_FETCH_TIMEOUT_MS
      xhr.onload = () => {
        const isOkStatus = (xhr.status >= 200 && xhr.status < 300) || xhr.status === 0
        if (isOkStatus && xhr.response) {
          resolve(new Uint8Array(xhr.response))
          return
        }
        reject(new Error(`model xhr failed: ${xhr.status}`))
      }
      xhr.onerror = () => reject(new Error('model xhr error'))
      xhr.ontimeout = () => reject(new Error(`model xhr timeout after ${MODEL_FETCH_TIMEOUT_MS}ms`))
      xhr.send()
    } catch (error) {
      reject(error)
    }
  })
}
const fetchModelAssetBuffer = async (preferredAssets) => {
  let privateWwwRootInfo = null
  try {
    privateWwwRootInfo = await inspectPrivateWwwRoot()
    log('detector:model:private-www-root', privateWwwRootInfo)
  } catch (error) {
    log('detector:model:private-www-root-failed', {
      message: normalizeErrorMessage(error, 'inspect PRIVATE_WWW failed')
    })
  }
  for (let i = 0; i < preferredAssets.length; i++) {
    const { modelPath } = preferredAssets[i]
    const privateLabel = `private-www-getfile:${getModelPathLabel(modelPath)}`
    log('detector:model:try', {
      label: privateLabel,
      method: 'privateWww',
      url: modelPath
    })
    try {
      const privateWwwFile = await withTimeout(
        readPrivateWwwFileAsArrayBuffer(modelPath),
        MODEL_FETCH_TIMEOUT_MS,
        `model privateWww getFile ${modelPath}`
      )
      log('detector:model:try-ok', {
        label: privateLabel,
        method: 'privateWww',
        url: privateWwwFile.entryInfo.toRemoteURL || privateWwwFile.entryInfo.toLocalURL || privateWwwFile.entryInfo.toURL || modelPath,
        bytes: privateWwwFile.buffer.byteLength,
        entry: privateWwwFile.entryInfo
      })
      return {
        buffer: privateWwwFile.buffer,
        url: privateWwwFile.entryInfo.toRemoteURL || privateWwwFile.entryInfo.toLocalURL || privateWwwFile.entryInfo.toURL || modelPath,
        label: privateLabel,
        method: 'privateWww',
        modelPath
      }
    } catch (error) {
      log('detector:model:try-failed', {
        label: privateLabel,
        method: 'privateWww',
        url: modelPath,
        message: normalizeErrorMessage(error, 'PRIVATE_WWW getFile failed')
      })
    }
  }

  const candidates = resolveModelAssetCandidates(preferredAssets, privateWwwRootInfo)
  log('detector:model:candidates', {
    preferredUrl: preferredAssets[0] ? preferredAssets[0].preferredUrl : '',
    preferredModelPaths: preferredAssets.map((item) => item.modelPath),
    count: candidates.length,
    locationHref: typeof window !== 'undefined' && window.location ? String(window.location.href || '') : '',
    candidates: candidates.map((item) => ({
      label: item.label,
      url: item.url,
      methods: item.methods.join('+')
    }))
  })

  let lastError = null
  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i]
    for (let j = 0; j < candidate.methods.length; j++) {
      const method = candidate.methods[j]
      log('detector:model:try', {
        label: candidate.label,
        method,
        url: candidate.url
      })
      try {
        const buffer = method === 'plusResolver'
          ? await withTimeout(readFileUrlAsArrayBuffer(candidate.url), MODEL_FETCH_TIMEOUT_MS, `model plusResolver ${candidate.label}`)
          : await withTimeout(readUrlAsArrayBufferViaXhr(candidate.url), MODEL_FETCH_TIMEOUT_MS, `model xhr ${candidate.label}`)
        log('detector:model:try-ok', {
          label: candidate.label,
          method,
          url: candidate.url,
          bytes: buffer.byteLength
        })
        return {
          buffer,
          url: candidate.url,
          label: candidate.label,
          method,
          modelPath: candidate.modelPath
        }
      } catch (error) {
        const message = normalizeErrorMessage(error, 'model load failed')
        lastError = new Error(`[${candidate.label}/${method}] ${message}`)
        log('detector:model:try-failed', {
          label: candidate.label,
          method,
          url: candidate.url,
          message
        })
      }
    }
  }

  throw lastError || new Error('no model asset candidate succeeded')
}

export default {
  data() {
    return {
      hiddenImage: null,
      taskCanvas: null,
      detectionCanvas: null,
      commandSourceElement: null,
      commandObserver: null,
      commandPollTimer: null,
      commandBindRetryTimer: null,
      commandSourceUpdateCount: 0,
      lastObservedCommandText: '',
      lastHandledCommandSeq: 0,
      currentMirrored: true,
      currentActive: false,
      detectorEnabled: true,
      lastDrawnPath: '',
      lastDrawnSnapshotVersion: 0,
      inflight: false,
      activeSnapshotToken: 0,
      activeFrameId: 0,
      activeFrameT0: 0,
      activeFrameT1: 0,
      activeImageOnLoad: null,
      activeImageOnError: null,
      ready: false,
      frameCount: 0,
      detector: null,
      detectorReady: false,
      detectorLoading: false,
      detectorTerminalFailed: false,
      detectorTerminalFailedAt: 0,
      detectorTerminalFailedMessage: '',
      detectorTerminalSkipCount: 0,
      detectorWarmupPending: false,
      detectorRuntimeMode: '',
      lastLoadedFrameWidth: 0,
      lastLoadedFrameHeight: 0,
      previousKeypoints: null,
      previousReliableKeypoints: null,
      previousReliableKeypointsAt: 0,
      flickerWindowStartedAt: 0,
      flickerTotalFrames: 0,
      flickerReuseFrames: 0,
      flickerClearFrames: 0,
      lowConfidenceReuseLogCount: 0,
      previousBallCandidate: null,
      lastBallCandidateAt: 0,
      frameTimes: [],
      detectCount: 0,
      lastForeignBridgeOwnerId: '',
      disposed: false
    }
    },
    mounted() {
      this.disposed = false
      setOwnerInstance(this.$ownerInstance)
      log('mounted:env', {
        hasDocument: typeof document !== 'undefined',
        hasWindow: typeof window !== 'undefined',
        hasHTMLElement: typeof HTMLElement !== 'undefined',
        hasImage: typeof Image !== 'undefined',
        hasOffscreenCanvas: typeof OffscreenCanvas !== 'undefined'
      })
      log('mounted:state', {
        currentActive: this.currentActive,
        ready: this.ready
      })
      this.bootstrap()
    },
  beforeDestroy() {
    this.teardown()
  },
  beforeUnmount() {
    this.teardown()
  },
  methods: {
    resolveBridgeOwnerId() {
      const propOwnerId = String(this.bridgeOwnerId || '').trim()
      if (propOwnerId) {
        return propOwnerId
      }
      const root = this.resolveBridgeRootElement()
      if (root && typeof root.getAttribute === 'function') {
        return String(root.getAttribute('bridge-owner-id') || '').trim()
      }
      return ''
    },
    resetActiveFrameState() {
      this.currentActive = false
      this.lastDrawnPath = ''
      this.lastDrawnSnapshotVersion = 0
      this.frameCount = 0
      this.lastLoadedFrameWidth = 0
      this.lastLoadedFrameHeight = 0
      this.resetFlickerState()
      this.previousBallCandidate = null
      this.lastBallCandidateAt = 0
      this.frameTimes = []
      this.detectCount = 0
      this.inflight = false
      this.activeSnapshotToken += 1
      this.activeFrameId = 0
      this.activeFrameT0 = 0
      this.activeFrameT1 = 0
    },
    dropLatencyFrame(ownerInstance, payload) {
      const frameId = Number(payload && payload.frameId ? payload.frameId : this.activeFrameId || 0)
      const reason = String(payload && payload.reason ? payload.reason : 'dropped')
      const stage = String(payload && payload.stage ? payload.stage : 'renderjs')
      const droppedPayload = {
        ...(payload || {}),
        frameId,
        reason,
        stage,
        ts: Date.now()
      }
      if (shouldLogLatencyFrame(frameId)) {
        console.log('[LATENCY] dropped', droppedPayload)
      }
      if (frameId > 0) {
        safeCallOwnerMethod(ownerInstance, 'onLatencyFrameDropped', droppedPayload)
      }
    },
    isOwnedBridgeCommand(command) {
      const commandOwnerId = String(command && command.bridgeOwnerId ? command.bridgeOwnerId : '').trim()
      const bridgeOwnerId = this.resolveBridgeOwnerId()
      if (!commandOwnerId || !bridgeOwnerId || commandOwnerId === bridgeOwnerId) {
        return true
      }
      this.resetActiveFrameState()
      if (this.lastForeignBridgeOwnerId !== commandOwnerId) {
        this.lastForeignBridgeOwnerId = commandOwnerId
        log('onCommandChange:skip-foreign-owner', {
          bridgeOwnerId,
          commandOwnerId,
          seq: command.seq || 0
        })
      }
      return false
    },
    syncCommand(command, ownerInstance) {
      const previousActive = this.currentActive
      this.currentMirrored = typeof command.overlayMirrorX === 'boolean' ? command.overlayMirrorX : !!command.mirrored
      this.currentActive = !!command.isActive
      this.detectorEnabled = command.detectorEnabled !== false
      const shouldPrewarmDetector = command.prewarmDetector === true && this.detectorEnabled
      const snapshotVersion = Number(command.snapshotVersion || 0)
      if (command.seq <= 3 || previousActive !== this.currentActive || (snapshotVersion > 0 && snapshotVersion % 30 === 0)) {
        log('onCommandChange:sync', {
          seq: command.seq,
          reason: command.reason || '',
          currentActive: this.currentActive,
          currentMirrored: this.currentMirrored,
          previewMirrored: command.previewMirrored === true,
          snapshotMirrored: command.snapshotMirrored === true,
          overlayMirrorX: command.overlayMirrorX === true,
          prewarmDetector: shouldPrewarmDetector,
          detectorEnabled: this.detectorEnabled,
          detectorTerminalFailed: this.detectorTerminalFailed,
          hasSnapshotPath: !!String(command.snapshotPath || '').trim(),
          snapshotVersion
        })
      }
      if (shouldPrewarmDetector && !this.detectorReady && !this.detectorLoading) {
        this.ensureDetector()
      }
      if (!this.currentActive) {
        this.resetActiveFrameState()
        return
      }
      if (this.detectorEnabled && !this.detectorReady && !this.detectorLoading) {
        this.ensureDetector()
      }
      const path = String(command.snapshotPath || '').trim()
      if (!path) {
        return
      }
      this.acceptSnapshotPath(path, ownerInstance, command)
    },
    acceptSnapshotPath(path, ownerInstance, command = {}) {
      if (this.disposed) {
        return
      }
      const o = String(path || '').trim()
      const nextSnapshotVersion = Number(command.snapshotVersion || command.ts || 0)
      const frameId = Number(command.frameId || nextSnapshotVersion || 0)
      const t0 = Number(command.t0 || 0)
      const t1 = Number(command.t1 || 0)
      if (!o) {
        log('onSnapshotPathChange:skip-empty')
        return
      }
      if (
        o === this.lastDrawnPath
        && (nextSnapshotVersion <= 0 || nextSnapshotVersion === this.lastDrawnSnapshotVersion)
      ) {
        log('onSnapshotPathChange:skip-same', {
          path: o,
          snapshotVersion: nextSnapshotVersion,
          lastDrawnSnapshotVersion: this.lastDrawnSnapshotVersion
        })
        return
      }
      if (!this.ready || !this.hiddenImage) {
        log('onSnapshotPath:notReady', { ready: this.ready, snapshotVersion: nextSnapshotVersion })
        this.dropLatencyFrame(ownerInstance, {
          frameId,
          t0,
          t1,
          stage: 'renderjs:accept',
          reason: 'bridge-not-ready'
        })
        return
      }
      if (this.inflight) {
        if (this.activeFrameId > 0 && frameId > 0 && frameId <= this.activeFrameId) {
          if (shouldLogLatencyFrame(frameId)) {
            console.log('[LATENCY] dropped', {
              frameId,
              activeFrameId: this.activeFrameId,
              stage: 'renderjs',
              reason: 'incoming-not-newer'
            })
          }
          return
        }
        this.activeSnapshotToken += 1
        log('onSnapshotPathChange:cancel-inflight-latest-only', {
          previousFrameId: this.activeFrameId,
          nextFrameId: frameId,
          snapshotVersion: nextSnapshotVersion
        })
        if (shouldLogLatencyFrame(frameId) || shouldLogLatencyFrame(this.activeFrameId)) {
          console.log('[LATENCY] dropped', {
            frameId: this.activeFrameId,
            nextFrameId: frameId,
            stage: 'renderjs',
            reason: 'cancelled-by-newer-frame'
          })
        }
        try {
          if (this.activeImageOnLoad) this.hiddenImage.removeEventListener('load', this.activeImageOnLoad)
          if (this.activeImageOnError) this.hiddenImage.removeEventListener('error', this.activeImageOnError)
        } catch (_) {}
        this.inflight = false
      }
      if (shouldLogLatencyFrame(frameId || nextSnapshotVersion)) {
        log('onSnapshotPathChange:accept', {
          path: o,
          currentActive: this.currentActive,
          ready: this.ready,
          snapshotVersion: nextSnapshotVersion,
          frameId
        })
      }
      this.inflight = true
      const token = this.activeSnapshotToken + 1
      this.activeSnapshotToken = token
      this.activeFrameId = frameId
      this.activeFrameT0 = t0
      this.activeFrameT1 = t1
      const img = this.hiddenImage
      const localPath = resolveLocalPath(o)
      const finalSrc = localPath.indexOf('?') >= 0
        ? `${localPath}&_ts=${Date.now()}`
        : `${localPath}?_ts=${Date.now()}`
      const self = this

      const onLoad = () => {
        img.removeEventListener('load', onLoad)
        img.removeEventListener('error', onError)
        if (token !== self.activeSnapshotToken || frameId !== self.activeFrameId) {
          if (shouldLogLatencyFrame(frameId)) {
            console.log('[LATENCY] dropped', {
              frameId,
              stage: 'renderjs:image-onload',
              reason: 'stale-frame'
            })
          }
          return
        }
        if (self.disposed) {
          self.inflight = false
          return
        }
        if (!self.currentActive) {
          self.inflight = false
          return
        }
        try {
          const w = img.naturalWidth || 0
          const h = img.naturalHeight || 0
          const t2 = Date.now()
          self.activeFrameT0 = t0
          self.activeFrameT1 = t1
          if (shouldLogLatencyFrame(frameId)) {
            console.log('[LATENCY] t2:image-loaded', {
              frameId,
              dt: t1 > 0 ? Math.max(0, t2 - t1) : 0,
              width: w,
              height: h
            })
          }
          self.lastDrawnPath = o
          self.lastDrawnSnapshotVersion = nextSnapshotVersion
          self.lastLoadedFrameWidth = w
          self.lastLoadedFrameHeight = h
          self.frameCount += 1
          safeCallOwnerMethod(ownerInstance, 'onFrameLoaded', {
            width: w,
            height: h,
            path: o,
            frameId,
            t0,
            t1,
            t2,
            ts: t2
          })
          if (self.frameCount === 1 || self.frameCount % 15 === 0) {
            log(`frameLoaded#${self.frameCount}`, { width: w, height: h })
          }
          if (!self.detectorEnabled) {
            if (self.frameCount === 1 || self.frameCount % 30 === 0) {
              log('detector:disabled', { reason: 'service-remote-analysis' })
            }
            self.dropLatencyFrame(ownerInstance, {
              frameId,
              t0,
              t1,
              t2,
              stage: 'renderjs:image-onload',
              reason: 'detector-disabled'
            })
          } else if (!self.detectorReady && !self.detectorLoading) {
            self.ensureDetector()
          }
          if (self.detectorEnabled && w > 0 && h > 0 && self.detectorReady) {
            if (self.detectorWarmupPending) {
              if (shouldLogLatencyFrame(frameId)) {
                log('detector:warmup:pending-frame', {
                  frameId,
                  reason: 'warmup-not-finished'
                })
              }
              self.dropLatencyFrame(ownerInstance, {
                frameId,
                t0,
                t1,
                t2,
                stage: 'renderjs:image-onload',
                reason: 'detector-warmup-pending'
              })
              self.inflight = false
              return
            }
            self.runDetection(img, ownerInstance, w, h, {
              frameId,
              token,
              t0,
              t1,
              t2
            })
          } else if (self.detectorEnabled && (!self.detectorReady || w <= 0 || h <= 0)) {
            self.dropLatencyFrame(ownerInstance, {
              frameId,
              t0,
              t1,
              t2,
              stage: 'renderjs:image-onload',
              reason: !self.detectorReady
                ? (self.detectorTerminalFailed ? 'detector-terminal-failed' : 'detector-not-ready')
                : 'invalid-frame-size'
            })
          }
        } catch (error) {
          const message = (error && error.message) ? error.message : String(error)
          self.dropLatencyFrame(ownerInstance, {
            frameId,
            t0,
            t1,
            stage: 'renderjs:image-onload',
            reason: 'frame-load-exception'
          })
          safeCallOwnerMethod(ownerInstance, 'onBridgeError', 'frameLoad:' + message)
        }
        self.inflight = false
      }

      const onError = (event) => {
        img.removeEventListener('load', onLoad)
        img.removeEventListener('error', onError)
        if (self.disposed) {
          self.inflight = false
          return
        }
        const detail = event && event.message ? event.message : 'img load error'
        self.dropLatencyFrame(ownerInstance, {
          frameId,
          t0,
          t1,
          stage: 'renderjs:image-onerror',
          reason: 'image-load-error'
        })
        safeCallOwnerMethod(ownerInstance, 'onBridgeError', 'imgLoad:' + detail)
        self.inflight = false
      }

      this.activeImageOnLoad = onLoad
      this.activeImageOnError = onError
      img.addEventListener('load', onLoad)
      img.addEventListener('error', onError)
      img.src = finalSrc
    },
    bootstrap() {
      try {
        if (this.disposed) {
          return
        }
        if (typeof document === 'undefined') {
          throw new Error('document unavailable in renderjs')
        }
        const img = document.createElement('img')
        img.style.display = 'none'
        img.crossOrigin = 'anonymous'
        document.body.appendChild(img)
        const taskCanvas = document.createElement('canvas')
        taskCanvas.width = 1
        taskCanvas.height = 1
        taskCanvas.style.display = 'none'
        document.body.appendChild(taskCanvas)
        const detectionCanvas = document.createElement('canvas')
        detectionCanvas.style.display = 'none'
        document.body.appendChild(detectionCanvas)
        this.hiddenImage = img
        this.taskCanvas = taskCanvas
        this.detectionCanvas = detectionCanvas
        this.ready = true
        safeCallOwnerMethod(this.$ownerInstance, 'onBridgeReady', {
          hasDocument: true,
          hasWindow: typeof window !== 'undefined',
          hasHTMLElement: typeof HTMLElement !== 'undefined',
          ts: Date.now()
        })
        log('bootstrap:ok')
        this.bindCommandSource()
        this.consumeCurrentCommand('bootstrap', this.$ownerInstance)
      } catch (error) {
        const message = (error && error.message) ? error.message : String(error)
        log('bootstrap:error', { message })
        safeCallOwnerMethod(this.$ownerInstance, 'onBridgeError', 'bootstrap:' + message)
      }
    },
    teardown() {
      this.disposed = true
      try {
        if (this.hiddenImage && this.hiddenImage.parentNode) {
          this.hiddenImage.parentNode.removeChild(this.hiddenImage)
        }
      } catch (_) {}
      try {
        if (this.taskCanvas && this.taskCanvas.parentNode) {
          this.taskCanvas.parentNode.removeChild(this.taskCanvas)
        }
      } catch (_) {}
      try {
        if (this.detectionCanvas && this.detectionCanvas.parentNode) {
          this.detectionCanvas.parentNode.removeChild(this.detectionCanvas)
        }
      } catch (_) {}
      try {
        if (this.commandObserver && typeof this.commandObserver.disconnect === 'function') {
          this.commandObserver.disconnect()
        }
      } catch (_) {}
      if (this.commandPollTimer) {
        clearInterval(this.commandPollTimer)
      }
      if (this.commandBindRetryTimer) {
        clearTimeout(this.commandBindRetryTimer)
      }
      this.hiddenImage = null
      this.taskCanvas = null
      this.detectionCanvas = null
      this.commandSourceElement = null
      this.commandObserver = null
      this.commandPollTimer = null
      this.commandBindRetryTimer = null
      this.lastObservedCommandText = ''
      this.lastHandledCommandSeq = 0
      this.lastDrawnPath = ''
      this.lastDrawnSnapshotVersion = 0
      this.inflight = false
      this.ready = false
      this.frameCount = 0
      this.lastLoadedFrameWidth = 0
      this.lastLoadedFrameHeight = 0
      this.resetFlickerState()
      this.previousBallCandidate = null
      this.lastBallCandidateAt = 0
      this.frameTimes = []
      this.detectCount = 0
      clearOwnerInstance(this.$ownerInstance)
    },
    resolveBridgeRootElement() {
      const ownElement = this.$el
      if (ownElement && typeof ownElement.getAttribute === 'function') {
        return ownElement
      }
      return null
    },
    resolveFallbackBridgeRootElement() {
      if (typeof document === 'undefined') {
        return null
      }
      const elements = document.querySelectorAll('.pose-render-bridge')
      return elements && elements.length > 0 ? elements[elements.length - 1] : null
    },
    resolveCommandSourceElement() {
      const root = this.resolveBridgeRootElement() || this.resolveFallbackBridgeRootElement()
      if (root && typeof root.querySelector === 'function') {
        const scopedElement = root.querySelector('.pose-render-bridge__command-text')
        if (scopedElement) {
          return scopedElement
        }
      }
      if (typeof document === 'undefined') {
        return null
      }
      const elements = document.querySelectorAll('.pose-render-bridge__command-text')
      return elements && elements.length > 0 ? elements[elements.length - 1] : null
    },
    readCommandTextFromElement(element) {
      if (!element) {
        return ''
      }
      return String(element.textContent || element.innerText || '').trim()
    },
    resolveCurrentCommandCandidate() {
      const propText = String(this.commandJson || '').trim()
      if (propText) {
        return { source: 'prop', text: propText }
      }
      const root = this.resolveBridgeRootElement()
      const attrText = root && typeof root.getAttribute === 'function'
        ? String(root.getAttribute('command-json') || '').trim()
        : ''
      if (attrText) {
        return { source: 'root-attr', text: attrText }
      }
      const sourceElement = this.commandSourceElement || this.resolveCommandSourceElement()
      const sourceText = this.readCommandTextFromElement(sourceElement)
      if (sourceText) {
        return { source: 'command-text', text: sourceText }
      }
      return { source: 'empty', text: '' }
    },
    consumeCurrentCommand(reason, ownerInstance) {
      const consumeTag = reason === 'bootstrap' ? 'bootstrap:consume-current-command' : `${reason}:consume-current-command`
      const emptyTag = reason === 'bootstrap' ? 'bootstrap:current-command-empty' : `${reason}:current-command-empty`
      const errorTag = reason === 'bootstrap' ? 'bootstrap:current-command-error' : `${reason}:current-command-error`
      try {
        const candidate = this.resolveCurrentCommandCandidate()
        if (!candidate.text) {
          log(emptyTag, {
            hasProp: typeof this.commandJson !== 'undefined',
            hasCommandSource: !!this.commandSourceElement
          })
          return false
        }
        log(consumeTag, {
          source: candidate.source,
          len: candidate.text.length,
          preview: candidate.text.slice(0, 180)
        })
        this.onCommandChange(candidate.text, '', ownerInstance)
        return true
      } catch (error) {
        log(errorTag, {
          message: error && error.message ? error.message : String(error)
        })
        return false
      }
    },
    bindCommandSource(attempt = 0) {
      if (this.disposed || typeof document === 'undefined') {
        return
      }
      const element = this.resolveCommandSourceElement()
      if (!element) {
        if (attempt < 8) {
          this.commandBindRetryTimer = setTimeout(() => {
            this.commandBindRetryTimer = null
            this.bindCommandSource(attempt + 1)
          }, 80)
        } else {
          log('commandSource:not-found')
        }
        return
      }
      this.commandSourceElement = element
      log('commandSource:bound', {
        tagName: element.tagName || 'unknown'
      })
      this.observeCommandSource(this.$ownerInstance)
      this.consumeCommandSourceText(this.$ownerInstance)
    },
    observeCommandSource(ownerInstance) {
      if (this.disposed || !this.commandSourceElement) {
        return
      }
      if (typeof MutationObserver === 'function') {
        try {
          this.commandObserver = new MutationObserver(() => {
            if (this.disposed) {
              return
            }
            this.consumeCommandSourceText(ownerInstance)
          })
          this.commandObserver.observe(this.commandSourceElement, {
            childList: true,
            characterData: true,
            subtree: true
          })
          log('commandSource:observer:ready')
        } catch (error) {
          log('commandSource:observer:error', {
            message: error && error.message ? error.message : String(error)
          })
        }
      }
      if (!this.commandPollTimer) {
        this.commandPollTimer = setInterval(() => {
          if (this.disposed) {
            return
          }
          this.consumeCommandSourceText(ownerInstance)
        }, 120)
        log('commandSource:poll:ready', { intervalMs: 120 })
      }
    },
    consumeCommandSourceText(ownerInstance) {
      if (this.disposed) {
        return
      }
      const element = this.commandSourceElement
      if (!element) {
        return
      }
      const rawText = String(element.textContent || element.innerText || '').trim()
      if (!rawText || rawText === this.lastObservedCommandText) {
        return
      }
      this.lastObservedCommandText = rawText
      this.commandSourceUpdateCount += 1
      if (this.commandSourceUpdateCount <= 3 || this.commandSourceUpdateCount % LATENCY_LOG_INTERVAL === 0) {
        log('commandSource:update', {
          len: rawText.length,
          preview: rawText.slice(0, 180)
        })
      }
      this.onCommandChange(rawText, '', ownerInstance)
    },
    logDetectorTerminalSkip(stage = 'ensureDetector', extra = {}) {
      this.detectorTerminalSkipCount += 1
      if (this.detectorTerminalSkipCount <= 3 || this.detectorTerminalSkipCount % LATENCY_LOG_INTERVAL === 0) {
        log('detector:terminal-skip', {
          stage,
          detectorTerminalFailed: true,
          failedAt: this.detectorTerminalFailedAt,
          message: this.detectorTerminalFailedMessage,
          ...extra
        })
      }
    },
    async ensureDetector() {
      if (this.disposed) {
        return
      }
      if (this.detectorTerminalFailed) {
        this.logDetectorTerminalSkip('ensureDetector', {
          activeFrameId: this.activeFrameId,
          currentActive: this.currentActive
        })
        return
      }
      if (this.detector || this.detectorLoading) {
        return
      }
      const detectorStartedAt = Date.now()
      this.detectorLoading = true
      log('detector:loading', { tasksVisionUrl: TASKS_VISION_URL })
      try {
        const vision = await import(/* @vite-ignore */ TASKS_VISION_URL)
        if (!vision || !vision.FilesetResolver || !vision.PoseLandmarker) {
          throw new Error('tasks-vision module missing FilesetResolver / PoseLandmarker exports')
        }
        const fileset = await vision.FilesetResolver.forVisionTasks(WASM_BASE_URL)
        log('detector:fileset:ready', { wasmBase: WASM_BASE_URL })
        const preferredModelAssets = resolvePreferredModelAssets()
        const pathBasedAsset = selectPathBasedModelAsset(preferredModelAssets)
        if (!pathBasedAsset?.preferredUrl) {
          throw new Error('no preferred modelAssetPath candidate')
        }
        log('detector:model:fetch-begin', {
          modelUrl: preferredModelAssets[0] ? preferredModelAssets[0].preferredUrl : '',
          modelPaths: preferredModelAssets.map((item) => item.modelPath)
        })
        const fetchedModelAsset = await fetchModelAssetBuffer(preferredModelAssets)
        log('detector:model:fetch-ok', {
          modelUrl: fetchedModelAsset.url,
          modelPath: fetchedModelAsset.modelPath,
          label: fetchedModelAsset.label,
          method: fetchedModelAsset.method,
          bytes: fetchedModelAsset.buffer.byteLength
        })
        log('detector:model:path-selected', {
          modelUrl: fetchedModelAsset.url,
          modelPath: fetchedModelAsset.modelPath,
          source: 'modelAssetBuffer',
          fallbackModelUrl: pathBasedAsset.preferredUrl,
          fallbackModelPath: pathBasedAsset.modelPath
        })
        log('detector:create:image-options-begin', {
          modelUrl: fetchedModelAsset.url,
          modelPath: fetchedModelAsset.modelPath,
          source: 'modelAssetBuffer',
          runningMode: 'IMAGE'
        })
        log('detector:create:canvas-mode', {
          mode: 'mediapipe-default-runtime-canvas',
          hasTaskCanvas: !!this.taskCanvas,
          hasOffscreenCanvas: typeof OffscreenCanvas !== 'undefined'
        })
        const createOptions = {
          baseOptions: {
            modelAssetBuffer: fetchedModelAsset.buffer
          },
          runningMode: 'IMAGE',
          numPoses: 1,
          minPoseDetectionConfidence: 0.24,
          minPosePresenceConfidence: 0.24,
          minTrackingConfidence: 0.24
        }
        const createStartedAt = Date.now()
        log('detector:create:begin', {
          timeoutMs: DETECTOR_CREATE_TIMEOUT_MS,
          hardTimeoutMs: DETECTOR_CREATE_HARD_TIMEOUT_MS,
          fallbackTimeoutMs: DETECTOR_CREATE_FALLBACK_TIMEOUT_MS,
          heartbeatMs: DETECTOR_CREATE_HEARTBEAT_MS,
          modelUrl: fetchedModelAsset.url,
          modelPath: fetchedModelAsset.modelPath,
          maxAttempts: 2
        })
        const createHeartbeatTimer = setInterval(() => {
          log('detector:create:pending', {
            elapsedMs: Date.now() - createStartedAt,
            timeoutMs: DETECTOR_CREATE_TIMEOUT_MS,
            hardTimeoutMs: DETECTOR_CREATE_HARD_TIMEOUT_MS
          })
        }, DETECTOR_CREATE_HEARTBEAT_MS)
        let createResult = null
        let resolvedDelegate = DETECTOR_RUNTIME_CPU
        let detectorTimeoutSoft = false
        const createSlowTimer = setTimeout(() => {
          detectorTimeoutSoft = true
          const elapsedMs = Date.now() - createStartedAt
          const message = '姿态识别启动慢，请稍候'
          log('detector:create:soft-timeout', {
            elapsedMs,
            timeoutMs: DETECTOR_CREATE_TIMEOUT_MS,
            hardTimeoutMs: DETECTOR_CREATE_HARD_TIMEOUT_MS,
            currentActive: this.currentActive,
            activeFrameId: this.activeFrameId
          }, 'warn')
          safeCallOwnerMethod(this.$ownerInstance, 'onDetectorSlow', {
            message,
            elapsedMs,
            hardTimeoutMs: DETECTOR_CREATE_HARD_TIMEOUT_MS,
            ts: Date.now()
          })
        }, DETECTOR_CREATE_TIMEOUT_MS)
        try {
          createResult = await withTimeout(
            createPoseLandmarkerWithRuntimeFallback(
              vision,
              fileset,
              createOptions,
              DETECTOR_CREATE_HARD_TIMEOUT_MS
            ),
            DETECTOR_CREATE_HARD_TIMEOUT_MS,
            'detector create hard'
          )
          resolvedDelegate = createResult?.delegate === DETECTOR_RUNTIME_GPU
            ? DETECTOR_RUNTIME_GPU
            : DETECTOR_RUNTIME_CPU
          log('detector:delegate:selected', {
            delegate: resolvedDelegate,
            order: createResult?.attempt || 1
          })
        } finally {
          clearInterval(createHeartbeatTimer)
          clearTimeout(createSlowTimer)
        }
        log('detector:create:image-ok', {
          elapsedMs: Date.now() - createStartedAt,
          modelUrl: fetchedModelAsset.url,
          modelPath: fetchedModelAsset.modelPath,
          runtimeMode: createResult?.runtimeMode || 'default',
          softTimeout: detectorTimeoutSoft
        })
        log('detector:create:cpu-ok', {
          elapsedMs: Date.now() - createStartedAt,
          modelUrl: fetchedModelAsset.url,
          modelPath: fetchedModelAsset.modelPath,
          source: 'modelAssetBuffer',
          runtimeMode: createResult?.runtimeMode || 'default',
          createElapsedMs: createResult?.elapsedMs || 0,
          softTimeout: detectorTimeoutSoft
        })

        if (this.disposed) {
          this.detectorLoading = false
          if (createResult?.detector && typeof createResult.detector.close === 'function') {
            try { createResult.detector.close() } catch (_) {}
          }
          return
        }
        this.detector = createResult?.detector || null
        this.detectorRuntimeMode = createResult?.runtimeMode || DETECTOR_RUNTIME_DEFAULT
        this.detectorWarmupPending = true
        this.detectorReady = true
        this.detectorTerminalFailed = false
        this.detectorTerminalFailedAt = 0
        this.detectorTerminalFailedMessage = ''
        this.detectorTerminalSkipCount = 0
        this.detectorLoading = false
        log('detector:warmup:begin', {
          runtimeMode: this.detectorRuntimeMode,
          warmupFrame: 'dummy-256x256'
        })
        const warmupResult = await runWarmupDetect(this)
        this.detectorWarmupPending = false
        log('detector:warmup:done', {
          runtimeMode: this.detectorRuntimeMode,
          elapsedMs: Number(warmupResult?.elapsedMs || 0),
          ok: warmupResult?.ok !== false,
          reason: warmupResult?.reason || 'ok'
        })
        safeCallOwnerMethod(this.$ownerInstance, 'onDetectorReady', {
          delegate: resolvedDelegate === DETECTOR_RUNTIME_GPU ? 'GPU' : 'CPU',
          runtimeMode: this.detectorRuntimeMode,
          ts: Date.now()
        })
        log('detect:ready:wait-next-latest-frame', {
          reason: 'avoid-replaying-stale-snapshot',
          lastFrameId: this.activeFrameId
        })
      } catch (error) {
        const failedAt = Date.now()
        this.detectorWarmupPending = false
        this.detectorReady = false
        this.detectorLoading = false
        this.detector = null
        const message = (error && error.message) ? error.message : String(error)
        this.detectorTerminalFailed = true
        this.detectorTerminalFailedAt = failedAt
        this.detectorTerminalFailedMessage = message
        log('detector:terminal-failed', {
          detectorTerminalFailed: true,
          message,
          elapsedMs: Math.max(0, failedAt - detectorStartedAt),
          currentActive: this.currentActive,
          activeFrameId: this.activeFrameId
        })
        log('detector:error', { message, terminal: true })
        safeCallOwnerMethod(this.$ownerInstance, 'onBridgeError', 'detector:' + message)
      }
    },
    cloneKeypoints(keypoints) {
      return Array.isArray(keypoints) ? keypoints.map((item) => ({ ...item })) : []
    },
    countVisibleKeypoints(keypoints) {
      if (!Array.isArray(keypoints)) return 0
      let count = 0
      for (let i = 0; i < keypoints.length; i++) {
        if (Number(keypoints[i].confidence || 0) >= FLICKER_MIN_CONFIDENCE) count += 1
      }
      return count
    },
    averageKeypointConfidence(keypoints) {
      if (!Array.isArray(keypoints) || !keypoints.length) return 0
      let sum = 0
      for (let i = 0; i < keypoints.length; i++) {
        sum += Number(keypoints[i].confidence || 0)
      }
      return sum / keypoints.length
    },
    resetFlickerState() {
      this.previousKeypoints = null
      this.previousReliableKeypoints = null
      this.previousReliableKeypointsAt = 0
      this.flickerWindowStartedAt = 0
      this.flickerTotalFrames = 0
      this.flickerReuseFrames = 0
      this.flickerClearFrames = 0
      this.lowConfidenceReuseLogCount = 0
    },
    recordFlickerFrame(kind) {
      const now = Date.now()
      if (!this.flickerWindowStartedAt) this.flickerWindowStartedAt = now
      this.flickerTotalFrames += 1
      if (kind === 'reuse') this.flickerReuseFrames += 1
      if (kind === 'clear') this.flickerClearFrames += 1
      if (now - this.flickerWindowStartedAt < FLICKER_SUMMARY_MS) return
      console.log('[FLICKER] summary', {
        source: 'app-renderjs',
        totalFrames: this.flickerTotalFrames,
        reuseFrames: this.flickerReuseFrames,
        clearFrames: this.flickerClearFrames,
        reuseRatio: this.flickerTotalFrames
          ? Number((this.flickerReuseFrames / this.flickerTotalFrames).toFixed(3))
          : 0
      })
      this.flickerWindowStartedAt = now
      this.flickerTotalFrames = 0
      this.flickerReuseFrames = 0
      this.flickerClearFrames = 0
    },
    reusePreviousKeypoints(reason, visibleCount, keypointCount) {
      const now = Date.now()
      const ageMs = this.previousReliableKeypointsAt > 0
        ? now - this.previousReliableKeypointsAt
        : Number.POSITIVE_INFINITY
      if (this.previousReliableKeypoints && this.previousReliableKeypoints.length && ageMs <= FLICKER_HOLD_MS) {
        this.recordFlickerFrame('reuse')
        console.log('[FLICKER] reuse-last-keypoints', {
          source: 'app-renderjs',
          reason,
          ageMs: Math.max(0, Math.round(ageMs)),
          visibleKeypointCount: visibleCount,
          keypointCount
        })
        this.previousKeypoints = this.cloneKeypoints(this.previousReliableKeypoints)
        return this.cloneKeypoints(this.previousReliableKeypoints)
      }
      this.recordFlickerFrame('clear')
      this.previousKeypoints = null
      this.previousReliableKeypoints = null
      this.previousReliableKeypointsAt = 0
      return []
    },
    mergeLowConfidenceKeypoints(keypoints) {
      if (!this.previousReliableKeypoints || !this.previousReliableKeypoints.length) return keypoints
      const previousMap = {}
      for (let i = 0; i < this.previousReliableKeypoints.length; i++) {
        previousMap[this.previousReliableKeypoints[i].name] = this.previousReliableKeypoints[i]
      }
      let reusedCount = 0
      const merged = []
      for (let i = 0; i < keypoints.length; i++) {
        const item = keypoints[i]
        const previous = previousMap[item.name]
        if (!previous || Number(item.confidence || 0) >= FLICKER_MIN_CONFIDENCE) {
          merged.push(item)
          continue
        }
        const confidence = Number(item.confidence || 0)
        const moveDistance = Math.hypot(Number(item.x || 0) - Number(previous.x || 0), Number(item.y || 0) - Number(previous.y || 0))
        const shouldReuse = confidence < FLICKER_MIN_MOVING_CONFIDENCE || moveDistance <= FLICKER_REUSE_MAX_DISTANCE
        if (!shouldReuse) {
          merged.push(item)
          continue
        }
        reusedCount += 1
        merged.push({
          ...previous,
          confidence: Math.max(confidence, Number(previous.confidence || 0) * 0.94)
        })
      }
      if (reusedCount > 0) {
        this.lowConfidenceReuseLogCount += 1
        if (this.lowConfidenceReuseLogCount <= 3 || this.lowConfidenceReuseLogCount % 30 === 0) {
          console.log('[FLICKER] reuse-low-confidence-keypoints', {
            source: 'app-renderjs',
            reason: 'single-keypoint-low-confidence',
            reusedCount
          })
        }
      }
      return merged
    },
    buildKeypoints(landmarks) {
      if (!landmarks || !landmarks.length) {
        return this.reusePreviousKeypoints('detector-null', 0, 0)
      }
      const raw = []
      for (let i = 0; i < KEYPOINT_MAPPING.length; i++) {
        const [name, idx] = KEYPOINT_MAPPING[i]
        const landmark = landmarks[idx]
        raw.push({
          name,
          x: clamp(landmark && typeof landmark.x === 'number' ? landmark.x : 0, 0, 1),
          y: clamp(landmark && typeof landmark.y === 'number' ? landmark.y : 0, 0, 1),
          confidence: resolveLandmarkConfidence(landmark)
        })
      }
      const visibleCount = this.countVisibleKeypoints(raw)
      const avgConf = this.averageKeypointConfidence(raw)
      const rejectReason = raw.length < FLICKER_MIN_KEYPOINTS
        ? 'keypoint-count-low'
        : visibleCount < FLICKER_MIN_KEYPOINTS
        ? 'visible-keypoint-count-low'
        : avgConf < FLICKER_MIN_CONFIDENCE
        ? 'average-confidence-low'
        : ''
      if (rejectReason) {
        return this.reusePreviousKeypoints(rejectReason, visibleCount, raw.length)
      }
      const safeRaw = this.mergeLowConfidenceKeypoints(raw)
      if (!this.previousKeypoints || !this.previousKeypoints.length) {
        this.previousKeypoints = safeRaw
        this.previousReliableKeypoints = this.cloneKeypoints(safeRaw)
        this.previousReliableKeypointsAt = Date.now()
        this.recordFlickerFrame('normal')
        return safeRaw
      }
      const prevMap = {}
      for (let i = 0; i < this.previousKeypoints.length; i++) {
        prevMap[this.previousKeypoints[i].name] = this.previousKeypoints[i]
      }
      const smoothed = []
      for (let i = 0; i < safeRaw.length; i++) {
        const item = safeRaw[i]
        const prev = prevMap[item.name]
        if (!prev) {
          smoothed.push(item)
          continue
        }
        const weight = this.resolveKeypointSmoothingWeight(prev, item)
        smoothed.push({
          name: item.name,
          x: clamp(prev.x * (1 - weight) + item.x * weight, 0, 1),
          y: clamp(prev.y * (1 - weight) + item.y * weight, 0, 1),
          confidence: item.confidence
        })
      }
      this.previousKeypoints = smoothed
      this.previousReliableKeypoints = this.cloneKeypoints(smoothed)
      this.previousReliableKeypointsAt = Date.now()
      this.recordFlickerFrame('normal')
      return smoothed
    },
    resolveKeypointSmoothingWeight(prev, next) {
      const dx = Number(next.x || 0) - Number(prev.x || 0)
      const dy = Number(next.y || 0) - Number(prev.y || 0)
      const distance = Math.hypot(dx, dy)
      if (distance >= KEYPOINT_SNAP_DISTANCE) {
        return KEYPOINT_SNAP_WEIGHT
      }
      let weight = KEYPOINT_FAST_SMOOTHING_WEIGHT
      if (distance <= KEYPOINT_STILL_DISTANCE) {
        weight = KEYPOINT_STILL_SMOOTHING_WEIGHT
      } else if (distance <= KEYPOINT_TRACK_DISTANCE) {
        weight = KEYPOINT_TRACK_SMOOTHING_WEIGHT
      }
      if (Number(next.confidence || 0) < KEYPOINT_LOW_CONFIDENCE) {
        weight = Math.max(KEYPOINT_MIN_SMOOTHING_WEIGHT, weight * KEYPOINT_LOW_CONFIDENCE_WEIGHT_SCALE)
      }
      return weight
    },
    recordFrameAndComputeFps() {
      const now = (typeof performance !== 'undefined' ? performance.now() : Date.now())
      this.frameTimes.push(now)
      while (this.frameTimes.length > FPS_WINDOW) {
        this.frameTimes.shift()
      }
      if (this.frameTimes.length < 2) return 0
      const first = this.frameTimes[0]
      const last = this.frameTimes[this.frameTimes.length - 1]
      const spanMs = last - first
      if (spanMs <= 0) return 0
      return Math.round((this.frameTimes.length - 1) * 1000 / spanMs)
    },
    resolveDetectionSource(img, frameWidth, frameHeight) {
      const width = Math.max(Number(frameWidth || img.naturalWidth || img.width || 0), 1)
      const height = Math.max(Number(frameHeight || img.naturalHeight || img.height || 0), 1)
      const maxEdge = Math.max(width, height)
      if (maxEdge <= DETECT_INPUT_MAX_EDGE || !this.detectionCanvas) {
        return {
          source: img,
          width,
          height,
          downscaled: false
        }
      }
      try {
        const scale = DETECT_INPUT_MAX_EDGE / maxEdge
        const targetWidth = Math.max(Math.round(width * scale), 1)
        const targetHeight = Math.max(Math.round(height * scale), 1)
        const canvas = this.detectionCanvas
        canvas.width = targetWidth
        canvas.height = targetHeight
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx || typeof ctx.drawImage !== 'function') {
          return {
            source: img,
            width,
            height,
            downscaled: false
          }
        }
        ctx.clearRect(0, 0, targetWidth, targetHeight)
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight)
        return {
          source: canvas,
          width: targetWidth,
          height: targetHeight,
          downscaled: true
        }
      } catch (_) {
        return {
          source: img,
          width,
          height,
          downscaled: false
        }
      }
    },
    resolveBallAnchors(keypoints) {
      const names = ['left_wrist', 'right_wrist', 'left_index', 'right_index', 'left_thumb', 'right_thumb']
      return keypoints
        .filter((point) => names.indexOf(point.name) >= 0 && Number(point.confidence || 0) >= 0.12)
        .map((point) => ({
          x: clamp(Number(point.x || 0), 0, 1),
          y: clamp(Number(point.y || 0), 0, 1)
        }))
    },
    resolveClosestBallAnchorDistance(point, anchors) {
      if (!anchors || !anchors.length || !point) {
        return null
      }
      let minDistance = Infinity
      for (let i = 0; i < anchors.length; i++) {
        const anchor = anchors[i]
        minDistance = Math.min(minDistance, Math.hypot(point.x - anchor.x, point.y - anchor.y))
      }
      return Number.isFinite(minDistance) ? minDistance : null
    },
    isNearBallAnchor(x, y, anchors) {
      if (!anchors || !anchors.length) {
        return false
      }
      const radiusSq = BALL_ANCHOR_RADIUS * BALL_ANCHOR_RADIUS
      for (let i = 0; i < anchors.length; i++) {
        const anchor = anchors[i]
        const dx = x - anchor.x
        const dy = y - anchor.y
        if (dx * dx + dy * dy <= radiusSq) {
          return true
        }
      }
      return false
    },
    isBasketballColorPixel(r, g, b) {
      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      return r >= 115
        && g >= 42
        && max - min >= 48
        && r - g >= 22
        && g - b >= 10
        && g <= r * 0.82
        && b <= r * 0.58
    },
    resolveLocalBallCandidate(img, frameWidth, frameHeight, keypoints) {
      if (!this.taskCanvas) {
        return null
      }
      const sourceWidth = Math.max(Number(frameWidth || img.naturalWidth || img.width || 0), 1)
      const sourceHeight = Math.max(Number(frameHeight || img.naturalHeight || img.height || 0), 1)
      const scale = BALL_DETECT_MAX_EDGE / Math.max(sourceWidth, sourceHeight)
      const width = Math.max(Math.round(sourceWidth * Math.min(scale, 1)), 1)
      const height = Math.max(Math.round(sourceHeight * Math.min(scale, 1)), 1)
      const canvas = this.taskCanvas
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx || typeof ctx.drawImage !== 'function' || typeof ctx.getImageData !== 'function') {
        return null
      }
      try {
        ctx.clearRect(0, 0, width, height)
        ctx.drawImage(img, 0, 0, width, height)
        const imageData = ctx.getImageData(0, 0, width, height)
        const data = imageData.data
        const mask = new Uint8Array(width * height)
        const anchors = this.resolveBallAnchors(keypoints)
        if (!anchors.length) {
          return this.resolveTrackedBallCandidate(null)
        }
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            if (!this.isNearBallAnchor(x / width, y / height, anchors)) {
              continue
            }
            const idx = (y * width + x) * 4
            if (this.isBasketballColorPixel(data[idx], data[idx + 1], data[idx + 2])) {
              mask[y * width + x] = 1
            }
          }
        }
        return this.resolveTrackedBallCandidate(this.resolveBestBallComponent(mask, width, height, anchors))
      } catch (_) {
        return this.resolveTrackedBallCandidate(null)
      }
    },
    resolveBestBallComponent(mask, width, height, anchors) {
      const visited = new Uint8Array(mask.length)
      const stack = []
      const minArea = Math.max(24, Math.round(width * height * 0.00026))
      let best = null
      for (let index = 0; index < mask.length; index++) {
        if (!mask[index] || visited[index]) {
          continue
        }
        let area = 0
        let minX = width
        let minY = height
        let maxX = 0
        let maxY = 0
        stack.length = 0
        stack.push(index)
        visited[index] = 1
        while (stack.length) {
          const current = stack.pop()
          const x = current % width
          const y = Math.floor(current / width)
          area += 1
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y
          const neighbors = [current - 1, current + 1, current - width, current + width]
          for (let i = 0; i < neighbors.length; i++) {
            const next = neighbors[i]
            if (next < 0 || next >= mask.length || visited[next] || !mask[next]) {
              continue
            }
            const nextX = next % width
            if (Math.abs(nextX - x) > 1) {
              continue
            }
            visited[next] = 1
            stack.push(next)
          }
        }
        const boxWidth = maxX - minX + 1
        const boxHeight = maxY - minY + 1
        const ratio = boxWidth / Math.max(boxHeight, 1)
        const fill = area / Math.max(boxWidth * boxHeight, 1)
        const normalizedSize = Math.max(boxWidth / width, boxHeight / height)
        const point = {
          x: clamp((minX + boxWidth / 2) / width, 0, 1),
          y: clamp((minY + boxHeight / 2) / height, 0, 1)
        }
        const anchorDistance = this.resolveClosestBallAnchorDistance(point, anchors)
        const anchorScore = anchorDistance === null ? 0 : clamp(1 - anchorDistance / BALL_ANCHOR_RADIUS, 0, 1)
        if (
          area < minArea
          || ratio < 0.55
          || ratio > 1.82
          || fill < 0.28
          || normalizedSize < 0.025
          || normalizedSize > 0.32
          || anchorScore < 0.22
        ) {
          continue
        }
        const previousPoint = this.previousBallCandidate ? this.previousBallCandidate.point : null
        const previousDistance = previousPoint ? Math.hypot(point.x - previousPoint.x, point.y - previousPoint.y) : null
        const previousScore = previousDistance === null ? 0.5 : clamp(1 - previousDistance / BALL_TRACK_SNAP_DISTANCE, 0, 1)
        const roundScore = clamp(1 - Math.abs(1 - ratio) / 0.72, 0, 1)
        const fillScore = clamp((fill - 0.28) / 0.42, 0, 1)
        const sizeScore = normalizedSize <= 0.16
          ? clamp((normalizedSize - 0.025) / 0.1, 0, 1)
          : clamp((0.32 - normalizedSize) / 0.12, 0, 1)
        const confidence = clamp(
          0.14 + roundScore * 0.22 + fillScore * 0.25 + anchorScore * 0.23 + previousScore * 0.1 + sizeScore * 0.06,
          0,
          0.98
        )
        const score = confidence * Math.min(area / minArea, 8) * (0.7 + anchorScore * 0.3)
        if (!best || score > best.score) {
          best = {
            score,
            confidence,
            box: {
              x: clamp(minX / width, 0, 1),
              y: clamp(minY / height, 0, 1),
              w: clamp(boxWidth / width, 0, 1),
              h: clamp(boxHeight / height, 0, 1)
            },
            point
          }
        }
      }
      if (!best) {
        return null
      }
      return {
        box: best.box,
        point: best.point,
        confidence: Number(best.confidence.toFixed(3))
      }
    },
    blendBallCandidate(previous, next, weight) {
      const smooth = clamp(weight, 0, 1)
      const blendValue = (a, b) => clamp(Number(a || 0) * (1 - smooth) + Number(b || 0) * smooth, 0, 1)
      return {
        box: {
          x: blendValue(previous.box.x, next.box.x),
          y: blendValue(previous.box.y, next.box.y),
          w: blendValue(previous.box.w, next.box.w),
          h: blendValue(previous.box.h, next.box.h)
        },
        point: {
          x: blendValue(previous.point.x, next.point.x),
          y: blendValue(previous.point.y, next.point.y)
        },
        confidence: Number(Math.max(previous.confidence * 0.92, next.confidence).toFixed(3))
      }
    },
    resolveTrackedBallCandidate(candidate) {
      const now = Date.now()
      const previous = this.previousBallCandidate
      if (candidate) {
        const distance = previous
          ? Math.hypot(candidate.point.x - previous.point.x, candidate.point.y - previous.point.y)
          : 0
        const canReuseTrack = previous && distance <= BALL_TRACK_SNAP_DISTANCE && candidate.confidence >= BALL_MIN_LOCK_CONFIDENCE - 0.08
        if (candidate.confidence >= BALL_MIN_LOCK_CONFIDENCE || canReuseTrack) {
          const shouldSnap = !previous || distance > BALL_TRACK_SNAP_DISTANCE || now - this.lastBallCandidateAt > BALL_LOST_HOLD_MS
          const next = shouldSnap
            ? candidate
            : this.blendBallCandidate(previous, candidate, distance > 0.08 ? 0.86 : BALL_TRACK_SMOOTHING_WEIGHT)
          this.previousBallCandidate = next
          this.lastBallCandidateAt = now
          return next
        }
      }
      if (previous && now - this.lastBallCandidateAt <= BALL_LOST_HOLD_MS) {
        return {
          box: previous.box,
          point: previous.point,
          confidence: Number(Math.max(0.35, previous.confidence * 0.82).toFixed(3))
        }
      }
      this.previousBallCandidate = null
      this.lastBallCandidateAt = 0
      return null
    },
    runDetection(img, ownerInstance, frameWidth, frameHeight, meta = {}) {
      const frameId = Number(meta.frameId || this.activeFrameId || 0)
      const token = Number(meta.token || this.activeSnapshotToken || 0)
      const t0 = Number(meta.t0 || this.activeFrameT0 || 0)
      const t1 = Number(meta.t1 || this.activeFrameT1 || 0)
      const t2 = Number(meta.t2 || 0)
      if (this.disposed || !this.currentActive || !this.detectorReady || !this.detector) {
        this.dropLatencyFrame(ownerInstance, {
          frameId,
          t0,
          t1,
          t2,
          stage: 'renderjs:detect',
          reason: 'detector-unavailable'
        })
        return
      }
      try {
        const detectionInput = this.resolveDetectionSource(img, frameWidth, frameHeight)
        if (detectionInput.downscaled && (this.detectCount === 0 || (this.detectCount + 1) % 30 === 0)) {
          log('detect:input:downscaled', {
            sourceWidth: frameWidth || img.naturalWidth || img.width || 0,
            sourceHeight: frameHeight || img.naturalHeight || img.height || 0,
            detectWidth: detectionInput.width,
            detectHeight: detectionInput.height
          })
        }
        const result = this.detector.detect(detectionInput.source)
        const t3 = Date.now()
        if (shouldLogLatencyFrame(frameId)) {
          console.log('[LATENCY] t3:detect-done', {
            frameId,
            dt: t2 > 0 ? Math.max(0, t3 - t2) : 0,
            detectWidth: detectionInput.width,
            detectHeight: detectionInput.height
          })
        }
        if (token !== this.activeSnapshotToken || frameId !== this.activeFrameId) {
          if (shouldLogLatencyFrame(frameId)) {
            console.log('[LATENCY] dropped', {
              frameId,
              activeFrameId: this.activeFrameId,
              stage: 'renderjs:detect',
              reason: 'stale-detect-result'
            })
          }
          return
        }
        const landmarks = (result && result.landmarks && result.landmarks[0]) ? result.landmarks[0] : []
        const keypoints = this.buildKeypoints(landmarks)
        const shouldRunBallDetection = !LOCAL_BALL_DETECT_DISABLED && this.detectCount % 2 === 0
        const ballCandidate = LOCAL_BALL_DETECT_DISABLED
          ? null
          : shouldRunBallDetection
          ? this.resolveLocalBallCandidate(img, frameWidth, frameHeight, keypoints)
          : this.resolveTrackedBallCandidate(null)
        const fps = this.recordFrameAndComputeFps()

        let sumConf = 0
        let visibleCount = 0
        for (let i = 0; i < keypoints.length; i++) {
          sumConf += keypoints[i].confidence
          if (keypoints[i].confidence >= MIN_DRAW_CONFIDENCE) {
            visibleCount += 1
          }
        }
        const avgConf = keypoints.length ? (sumConf / keypoints.length) : 0
        this.detectCount += 1
        if (this.detectCount === 1 || this.detectCount % 30 === 0) {
          log(`detect#${this.detectCount}`, {
            keypointCount: keypoints.length,
            visibleKeypointCount: visibleCount,
            fps,
            avgConf: Number(avgConf.toFixed(3)),
            ballDetection: LOCAL_BALL_DETECT_DISABLED ? 'disabled' : shouldRunBallDetection ? 'run' : 'reuse',
            hasBallCandidate: !!ballCandidate,
            ballConfidence: ballCandidate ? ballCandidate.confidence : 0
          })
        }

        const t4 = Date.now()
        if (shouldLogLatencyFrame(frameId)) {
          console.log('[LATENCY] t4:keypoints-post-service', {
            frameId,
            dt: Math.max(0, t4 - t3),
            keypointCount: keypoints.length
          })
        }
        safeCallOwnerMethod(ownerInstance, 'onPoseResult', {
          keypoints,
          keypointCount: keypoints.length,
          visibleKeypointCount: visibleCount,
          averageConfidence: Number(avgConf.toFixed(3)),
          ballBox: ballCandidate ? ballCandidate.box : null,
          ballPoint: ballCandidate ? ballCandidate.point : null,
          ballConfidence: ballCandidate ? ballCandidate.confidence : 0,
          frameId,
          t0,
          t1,
          t2,
          t3,
          t4,
          fps,
          frameWidth: frameWidth || 0,
          frameHeight: frameHeight || 0,
          ts: t4
        })
      } catch (error) {
        const message = (error && error.message) ? error.message : String(error)
        log('detect:error', { message })
        this.dropLatencyFrame(ownerInstance, {
          frameId,
          t0,
          t1,
          t2,
          stage: 'renderjs:detect',
          reason: 'detect-error'
        })
        safeCallOwnerMethod(ownerInstance, 'onBridgeError', 'detect:' + message)
      }
    },
    onCommandChange(newCommandJson, _oldCommandJson, ownerInstance) {
      if (!newCommandJson) {
        return
      }
      const activeOwnerInstance = ownerInstance || this.$ownerInstance || ownerInstanceRef
      let command = null
      try {
        command = JSON.parse(String(newCommandJson))
      } catch (error) {
        log('onCommandChange:bad-json', {
          message: error && error.message ? error.message : String(error)
        })
        return
      }
      if (!command || typeof command.seq !== 'number') {
        return
      }
      if (command.type === 'noop') {
        return
      }
      if (!this.isOwnedBridgeCommand(command)) {
        return
      }
      if (command.seq <= this.lastHandledCommandSeq) {
        return
      }
      this.lastHandledCommandSeq = command.seq
      const snapshotVersion = Number(command.snapshotVersion || 0)
      if (command.seq <= 3 || (snapshotVersion > 0 && snapshotVersion % 30 === 0)) {
        log('onCommandChange:raw', {
          type: typeof newCommandJson,
          preview: String(newCommandJson || '').slice(0, 180)
        })
      }
      this.syncCommand(command, activeOwnerInstance)
    }
  }
}
</script>

<style lang="scss" scoped>
.pose-render-bridge {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 2;
}

.pose-render-bridge__command-source {
  position: absolute;
  width: 0;
  height: 0;
  opacity: 0;
  overflow: hidden;
  pointer-events: none;
}

.pose-render-bridge__slow-hint {
  position: absolute;
  left: 24rpx;
  right: 24rpx;
  bottom: 24rpx;
  z-index: 6;
  padding: 18rpx 20rpx;
  border-radius: 20rpx;
  background: rgba(8, 18, 36, 0.76);
  border: 2rpx solid rgba(125, 211, 252, 0.28);
  box-shadow: 0 16rpx 32rpx rgba(2, 8, 23, 0.2);
}

.pose-render-bridge__slow-hint-title,
.pose-render-bridge__slow-hint-text {
  display: block;
}

.pose-render-bridge__slow-hint-title {
  color: #f8fbff;
  font-size: 22rpx;
  font-weight: 900;
  line-height: 28rpx;
}

.pose-render-bridge__slow-hint-text {
  margin-top: 6rpx;
  color: rgba(224, 242, 254, 0.92);
  font-size: 18rpx;
  font-weight: 700;
  line-height: 24rpx;
}

.pose-render-bridge__frame {
  position: absolute;
  inset: 0;
  display: block;
  z-index: 1;
}

.pose-render-bridge__canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  z-index: 2;
}
</style>

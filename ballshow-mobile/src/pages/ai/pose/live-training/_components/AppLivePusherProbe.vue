<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import {
  buildKeypointMap,
  buildKeypoints,
  getPoseLandmarker,
  resetPoseDetectionState,
  type NormalizedKeypoint
} from '../trainingPoseDetection'
import { useAppLivePusherCapture } from '../useAppLivePusherCapture'

const COMPONENT_ID = 'ball-live-pusher-probe'
const OVERLAY_CANVAS_ID = 'ball-live-pusher-probe__overlay'

// 基于 MediaPipe 33 点定义的骨架连线；顺序无关，仅用于画线。
const SKELETON_EDGES: Array<[string, string]> = [
  ['left_shoulder', 'right_shoulder'],
  ['left_shoulder', 'left_elbow'],
  ['right_shoulder', 'right_elbow'],
  ['left_elbow', 'left_wrist'],
  ['right_elbow', 'right_wrist'],
  ['left_shoulder', 'left_hip'],
  ['right_shoulder', 'right_hip'],
  ['left_hip', 'right_hip'],
  ['left_hip', 'left_knee'],
  ['right_hip', 'right_knee'],
  ['left_knee', 'left_ankle'],
  ['right_knee', 'right_ankle']
]

const {
  phase,
  lastError,
  snapshotCount,
  lastFramePath,
  handleStateChange,
  startPreview,
  startSnapshotLoop,
  switchCamera,
  stop
} = useAppLivePusherCapture()

const modelPhase = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
const modelError = ref('')
const detectedCount = ref(0)
const keypointCount = ref(0)
const averageConfidence = ref(0)
const fps = ref(0)
const poseLandmarker = shallowRef<{ detectForVideo: (image: unknown, ts: number) => unknown } | null>(null)

let latestImage: HTMLImageElement | null = null
let processing = false
let lastDetectAt = 0

const phaseLabel = computed(() => {
  switch (phase.value) {
    case 'idle':
      return '未启动'
    case 'permission':
      return '请求权限'
    case 'preview-starting':
      return '启动预览中'
    case 'preview-running':
      return '预览运行中'
    case 'snapshot-running':
      return `截帧中（已抓 ${snapshotCount.value} 帧）`
    case 'error':
      return '错误'
    case 'stopped':
      return '已停止'
    default:
      return '未知'
  }
})

const modelLabel = computed(() => {
  switch (modelPhase.value) {
    case 'idle':
      return '未加载'
    case 'loading':
      return '模型加载中'
    case 'ready':
      return '模型就绪'
    case 'error':
      return '模型加载失败'
  }
})

const canStartPreview = computed(
  () => phase.value === 'idle' || phase.value === 'stopped' || phase.value === 'error'
)
const canStartDetect = computed(() => phase.value === 'preview-running' && modelPhase.value !== 'loading')
const canStop = computed(() => phase.value === 'preview-running' || phase.value === 'snapshot-running')

const resolvePreviewPath = (path: string) => {
  const runtime = globalThis as typeof globalThis & {
    plus?: { io?: { convertLocalFileSystemURL?: (p: string) => string } }
  }
  const convert = runtime.plus?.io?.convertLocalFileSystemURL
  if (typeof convert === 'function') {
    try {
      return convert(path) || path
    } catch {
      return path
    }
  }
  return path
}

const latestPreview = computed(() => (lastFramePath.value ? resolvePreviewPath(lastFramePath.value) : ''))

const queryCanvasSize = async (): Promise<{ width: number; height: number }> => {
  return new Promise((resolve) => {
    uni
      .createSelectorQuery()
      .select(`#${OVERLAY_CANVAS_ID}`)
      .boundingClientRect((rect) => {
        const r = rect as { width?: number; height?: number } | undefined
        resolve({
          width: Math.max(Number(r?.width) || 360, 1),
          height: Math.max(Number(r?.height) || 480, 1)
        })
      })
      .exec()
  })
}

const drawOverlay = async (keypoints: NormalizedKeypoint[], imagePath: string) => {
  const ctx = uni.createCanvasContext(OVERLAY_CANVAS_ID)
  const size = await queryCanvasSize()
  ctx.clearRect(0, 0, size.width, size.height)

  // 优先把底图画到 canvas 里，这样就不依赖 DOM image 和 canvas 的层级叠加
  // （App-Plus 下 image/canvas 都是原生组件，直接叠加会被 WebView 层序打乱）。
  if (imagePath) {
    try {
      ctx.drawImage(imagePath, 0, 0, size.width, size.height)
    } catch {
      // drawImage 失败（例如基座不支持绝对路径）时保留黑底，继续画骨架。
    }
  }

  if (!keypoints.length) {
    ctx.draw(false)
    return
  }

  const keypointMap = buildKeypointMap(keypoints)

  ctx.setStrokeStyle('#2d6df6')
  ctx.setLineWidth(3)
  SKELETON_EDGES.forEach(([from, to]) => {
    const a = keypointMap[from]
    const b = keypointMap[to]
    if (!a || !b) {
      return
    }
    ctx.beginPath()
    ctx.moveTo(a.x * size.width, a.y * size.height)
    ctx.lineTo(b.x * size.width, b.y * size.height)
    ctx.stroke()
  })

  ctx.setFillStyle('#facc15')
  keypoints.forEach((point) => {
    if (point.confidence < 0.3) {
      return
    }
    ctx.beginPath()
    ctx.arc(point.x * size.width, point.y * size.height, 4, 0, Math.PI * 2)
    ctx.fill()
  })

  ctx.draw(false)
}

const ensureImageDetection = async (path: string) => {
  if (processing) {
    return
  }
  if (!poseLandmarker.value) {
    return
  }
  if (typeof document === 'undefined') {
    return
  }
  processing = true
  try {
    const webPath = resolvePreviewPath(path)
    const image = latestImage || document.createElement('img')
    latestImage = image
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error('image load failed'))
      image.src = webPath
    })

    const now = Date.now()
    const result = poseLandmarker.value.detectForVideo(image, now) as {
      landmarks?: Array<Array<{ x?: number; y?: number; visibility?: number }>>
    }
    const landmarks = result?.landmarks?.[0] || []
    const keypoints = buildKeypoints(landmarks)
    detectedCount.value += 1
    keypointCount.value = keypoints.length
    averageConfidence.value = keypoints.length
      ? Math.round((keypoints.reduce((sum, p) => sum + p.confidence, 0) / keypoints.length) * 100)
      : 0
    if (lastDetectAt) {
      fps.value = Math.round(1000 / Math.max(now - lastDetectAt, 16))
    }
    lastDetectAt = now
    await drawOverlay(keypoints, webPath)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    modelError.value = message
  } finally {
    processing = false
  }
}

const ensureModel = async () => {
  if (modelPhase.value === 'ready' || modelPhase.value === 'loading') {
    return modelPhase.value === 'ready'
  }
  modelPhase.value = 'loading'
  modelError.value = ''
  try {
    const landmarker = await getPoseLandmarker()
    poseLandmarker.value = landmarker as unknown as {
      detectForVideo: (image: unknown, ts: number) => unknown
    }
    modelPhase.value = 'ready'
    return true
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    modelError.value = message
    modelPhase.value = 'error'
    return false
  }
}

const handleStart = async () => {
  const ok = await startPreview(COMPONENT_ID)
  if (!ok) {
    uni.showToast({ title: lastError.value || '预览启动失败', icon: 'none' })
    return
  }
  // 预览成功后立即开始预热模型，节省用户等待
  void ensureModel()
}

const handleStartDetect = async () => {
  const modelOk = await ensureModel()
  if (!modelOk) {
    uni.showToast({ title: modelError.value || '姿态模型加载失败', icon: 'none' })
    return
  }
  resetPoseDetectionState()
  detectedCount.value = 0
  lastDetectAt = 0
  startSnapshotLoop(COMPONENT_ID, {
    intervalMs: 300,
    onFrame: async (path) => {
      await ensureImageDetection(path)
    },
    onError: (message) => {
      uni.showToast({ title: message, icon: 'none' })
    }
  })
}

const handleStop = () => {
  stop()
  processing = false
  resetPoseDetectionState()
}

const handleSwitchCamera = async () => {
  const ok = await switchCamera()
  if (!ok) {
    uni.showToast({ title: lastError.value || '切换摄像头失败', icon: 'none' })
  }
}

onBeforeUnmount(() => {
  stop()
  latestImage = null
  poseLandmarker.value = null
})
</script>

<template>
  <view class="live-pusher-probe">
    <view class="live-pusher-probe__header">
      <text class="live-pusher-probe__title">App 端实时训练（探路版）</text>
      <view class="live-pusher-probe__phases">
        <text class="live-pusher-probe__phase">{{ phaseLabel }}</text>
        <text class="live-pusher-probe__phase live-pusher-probe__phase--model">{{ modelLabel }}</text>
      </view>
    </view>

    <!-- #ifdef APP-PLUS -->
    <view class="live-pusher-probe__stage">
      <div
        :id="COMPONENT_ID"
        class="live-pusher-probe__pusher"
      ></div>
    </view>
    <!-- #endif -->

    <view class="live-pusher-probe__metrics">
      <view class="live-pusher-probe__metric">
        <text class="live-pusher-probe__metric-label">已识别帧</text>
        <text class="live-pusher-probe__metric-value">{{ detectedCount }}</text>
      </view>
      <view class="live-pusher-probe__metric">
        <text class="live-pusher-probe__metric-label">关键点</text>
        <text class="live-pusher-probe__metric-value">{{ keypointCount }}</text>
      </view>
      <view class="live-pusher-probe__metric">
        <text class="live-pusher-probe__metric-label">平均置信</text>
        <text class="live-pusher-probe__metric-value">{{ averageConfidence }}%</text>
      </view>
      <view class="live-pusher-probe__metric">
        <text class="live-pusher-probe__metric-label">识别 FPS</text>
        <text class="live-pusher-probe__metric-value">{{ fps }}</text>
      </view>
    </view>

    <view v-if="lastError" class="live-pusher-probe__error">
      <text class="live-pusher-probe__error-title">预览错误</text>
      <text class="live-pusher-probe__error-text">{{ lastError }}</text>
    </view>

    <view v-if="modelError" class="live-pusher-probe__error">
      <text class="live-pusher-probe__error-title">模型错误</text>
      <text class="live-pusher-probe__error-text">{{ modelError }}</text>
      <text class="live-pusher-probe__error-hint">
        MediaPipe 需要从 CDN 加载 WASM 与 ESM；若 App WebView 受限可尝试清缓存或切换网络。持续失败则需要走后端姿态接口。
      </text>
    </view>

    <view v-if="latestPreview || snapshotCount > 0" class="live-pusher-probe__frame">
      <view class="live-pusher-probe__frame-head">
        <text class="live-pusher-probe__frame-label">识别画面 + 骨架叠加</text>
        <text class="live-pusher-probe__frame-meta">#{{ snapshotCount }}</text>
      </view>
      <view class="live-pusher-probe__frame-stage">
        <canvas
          :id="OVERLAY_CANVAS_ID"
          :canvas-id="OVERLAY_CANVAS_ID"
          class="live-pusher-probe__frame-canvas"
        />
      </view>
    </view>

    <view class="live-pusher-probe__actions">
      <button
        class="live-pusher-probe__button live-pusher-probe__button--primary"
        :disabled="!canStartPreview"
        @tap="handleStart"
      >
        ① 开启摄像头预览
      </button>
      <button
        class="live-pusher-probe__button live-pusher-probe__button--primary"
        :disabled="!canStartDetect"
        @tap="handleStartDetect"
      >
        ② 开始实时姿态识别（必须点，否则没骨架）
      </button>
      <view class="live-pusher-probe__row">
        <button
          class="live-pusher-probe__button live-pusher-probe__button--ghost"
          :disabled="phase !== 'preview-running' && phase !== 'snapshot-running'"
          @tap="handleSwitchCamera"
        >
          切换前后摄像头
        </button>
        <button
          class="live-pusher-probe__button live-pusher-probe__button--ghost"
          :disabled="!canStop"
          @tap="handleStop"
        >
          停止
        </button>
      </view>
    </view>

    <view class="live-pusher-probe__tip">
      <text>
        初次点"开始实时姿态识别"需要 5-15 秒从 CDN 下载姿态模型（约 13MB）。
        画面默认前置摄像头，若是后置请点"切换前后摄像头"。
      </text>
    </view>
  </view>
</template>

<style scoped lang="scss">
.live-pusher-probe {
  margin-top: 32rpx;
  padding: 32rpx;
  border-radius: 32rpx;
  background: linear-gradient(180deg, #ffffff 0%, #f3f6ff 100%);
  box-shadow: 0 18rpx 44rpx rgba(15, 23, 42, 0.08);
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.live-pusher-probe__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20rpx;
}

.live-pusher-probe__title {
  font-size: 30rpx;
  font-weight: 800;
  color: #0f172a;
}

.live-pusher-probe__phases {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6rpx;
}

.live-pusher-probe__phase {
  font-size: 22rpx;
  font-weight: 700;
  color: #2d6df6;
}

.live-pusher-probe__phase--model {
  color: #0f766e;
}

.live-pusher-probe__stage {
  width: 100%;
  aspect-ratio: 9 / 16;
  max-height: 720rpx;
  border-radius: 28rpx;
  overflow: hidden;
  background: #0f172a;
}

.live-pusher-probe__pusher {
  width: 100%;
  height: 100%;
}

.live-pusher-probe__metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14rpx;
}

.live-pusher-probe__metric {
  padding: 16rpx 12rpx;
  border-radius: 18rpx;
  background: rgba(45, 109, 246, 0.08);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4rpx;
}

.live-pusher-probe__metric-label {
  font-size: 20rpx;
  font-weight: 700;
  color: #64748b;
}

.live-pusher-probe__metric-value {
  font-size: 28rpx;
  font-weight: 900;
  color: #0f172a;
}

.live-pusher-probe__error {
  padding: 20rpx 22rpx;
  border-radius: 20rpx;
  background: rgba(244, 63, 94, 0.1);
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.live-pusher-probe__error-title {
  font-size: 22rpx;
  font-weight: 800;
  color: #e11d48;
}

.live-pusher-probe__error-text {
  font-size: 22rpx;
  font-weight: 600;
  color: #e11d48;
  word-break: break-all;
}

.live-pusher-probe__error-hint {
  font-size: 20rpx;
  font-weight: 500;
  color: #9f1239;
}

.live-pusher-probe__frame {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  padding: 18rpx;
  border-radius: 20rpx;
  background: rgba(45, 109, 246, 0.08);
}

.live-pusher-probe__frame-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.live-pusher-probe__frame-label {
  font-size: 22rpx;
  font-weight: 700;
  color: #2d6df6;
}

.live-pusher-probe__frame-meta {
  font-size: 22rpx;
  font-weight: 700;
  color: #94a3b8;
}

.live-pusher-probe__frame-stage {
  position: relative;
  width: 100%;
  height: 640rpx;
  border-radius: 16rpx;
  overflow: hidden;
  background: #0f172a;
}

.live-pusher-probe__frame-canvas {
  width: 100%;
  height: 100%;
}

.live-pusher-probe__actions {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.live-pusher-probe__row {
  display: flex;
  gap: 16rpx;

  .live-pusher-probe__button {
    flex: 1;
  }
}

.live-pusher-probe__tip {
  padding: 16rpx 20rpx;
  border-radius: 16rpx;
  background: rgba(251, 191, 36, 0.16);
  color: #92400e;
  font-size: 22rpx;
  line-height: 1.6;
}

.live-pusher-probe__button {
  height: 84rpx;
  border-radius: 999rpx;
  background: #f1f5f9;
  color: #334155;
  font-size: 26rpx;
  font-weight: 800;

  &[disabled] {
    opacity: 0.5;
  }
}

.live-pusher-probe__button--primary {
  background: #0846ed;
  color: #ffffff;
  box-shadow: 0 16rpx 36rpx rgba(8, 70, 237, 0.28);
}

.live-pusher-probe__button--ghost {
  background: transparent;
  border: 2rpx solid rgba(15, 23, 42, 0.12);
  color: #64748b;
}
</style>

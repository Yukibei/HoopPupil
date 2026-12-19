<template>
  <div class="skeleton-canvas-wrap">
    <canvas ref="canvasRef" class="skeleton-canvas"></canvas>
    <div v-if="show3dToggle" class="depth-toggle">
      <el-switch v-model="depthMode" size="small" active-text="3D深度" inactive-text="2D" />
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, nextTick, computed } from 'vue'

const props = defineProps({
  imageUrl: { type: String, default: '' },
  keypoints: { type: Array, default: () => [] },
  width: { type: Number, default: 480 },
  height: { type: Number, default: 480 },
  show3dToggle: { type: Boolean, default: true }
})

const canvasRef = ref(null)
const depthMode = ref(false)

const SKELETON_EDGES = [
  ['left_shoulder', 'right_shoulder'],
  ['left_shoulder', 'left_elbow'], ['left_elbow', 'left_wrist'],
  ['right_shoulder', 'right_elbow'], ['right_elbow', 'right_wrist'],
  ['left_shoulder', 'left_hip'], ['right_shoulder', 'right_hip'],
  ['left_hip', 'right_hip'],
  ['left_hip', 'left_knee'], ['left_knee', 'left_ankle'],
  ['right_hip', 'right_knee'], ['right_knee', 'right_ankle'],
  ['nose', 'left_eye'], ['nose', 'right_eye'],
  ['left_eye', 'left_ear'], ['right_eye', 'right_ear']
]

function getConfColor(conf) {
  if (conf >= 0.8) return '#10b981'
  if (conf >= 0.5) return '#f59e0b'
  return '#ef4444'
}

/** z 值归一化：深度越深（z 大）透明度越低 */
function depthAlpha(kp) {
  if (!depthMode.value || kp.z == null) return 1
  const z = Math.max(0, Math.min(1, kp.z))
  return 0.3 + 0.7 * (1 - z)
}

function drawSkeleton() {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  canvas.width = props.width
  canvas.height = props.height
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  if (!props.imageUrl) return

  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.onload = () => {
    const scale = Math.min(canvas.width / img.width, canvas.height / img.height)
    const dw = img.width * scale
    const dh = img.height * scale
    const dx = (canvas.width - dw) / 2
    const dy = (canvas.height - dh) / 2
    ctx.drawImage(img, dx, dy, dw, dh)

    if (!props.keypoints.length) return

    const kpMap = {}
    props.keypoints.forEach((kp) => {
      kpMap[kp.name] = {
        x: dx + kp.x * dw,
        y: dy + kp.y * dh,
        confidence: kp.confidence,
        z: kp.z ?? 0
      }
    })

    // 绘制骨骼连线
    ctx.lineWidth = 2.5
    SKELETON_EDGES.forEach(([from, to]) => {
      const a = kpMap[from]
      const b = kpMap[to]
      if (!a || !b) return
      const minConf = Math.min(a.confidence, b.confidence)
      ctx.strokeStyle = getConfColor(minConf)
      const avgAlpha = (depthAlpha(a) + depthAlpha(b)) / 2
      ctx.globalAlpha = Math.max(0.3, minConf) * avgAlpha
      // 3D 模式下线宽随深度变化
      ctx.lineWidth = depthMode.value ? 1.5 + 2 * avgAlpha : 2.5
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.stroke()
    })

    // 绘制关键点
    ctx.globalAlpha = 1
    props.keypoints.forEach((kp) => {
      const px = dx + kp.x * dw
      const py = dy + kp.y * dh
      const alpha = depthAlpha(kp)
      const radius = depthMode.value ? 3 + 4 * alpha : (kp.confidence >= 0.8 ? 5 : 4)

      ctx.globalAlpha = alpha
      ctx.beginPath()
      ctx.arc(px, py, radius, 0, Math.PI * 2)
      ctx.fillStyle = getConfColor(kp.confidence)
      ctx.fill()
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 1.5
      ctx.stroke()
    })
    ctx.globalAlpha = 1
  }
  img.src = props.imageUrl
}

watch([() => props.imageUrl, () => props.keypoints, depthMode], () => {
  nextTick(drawSkeleton)
}, { deep: true })

onMounted(() => { nextTick(drawSkeleton) })
</script>

<style scoped>
.skeleton-canvas-wrap {
  position: relative;
  display: flex;
  justify-content: center;
  background: rgba(20, 20, 35, 0.6);
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  padding: 12px;
  overflow: hidden;
}
.skeleton-canvas { display: block; max-width: 100%; border-radius: 8px; }
.depth-toggle {
  position: absolute;
  top: 8px;
  right: 12px;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 8px;
  padding: 4px 8px;
}
</style>

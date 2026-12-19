<template>
  <section class="joint-overview">
    <header class="joint-overview__header">
      <div class="joint-overview__heading">
        <h4 class="joint-overview__title">{{ TEXT.title }}</h4>
        <p class="joint-overview__subtitle">{{ noteText }}</p>
      </div>
      <div class="joint-overview__meta">
        <span class="joint-overview__chip">{{ TEXT.avgSpeed }} {{ avgSpeed.toFixed(2) }}</span>
        <span class="joint-overview__chip">{{ TEXT.maxSpeed }} {{ maxSpeed.toFixed(2) }}</span>
        <span class="joint-overview__chip">{{ TEXT.samples }} {{ displayTimeline.length }} {{ TEXT.segment }}</span>
      </div>
    </header>

    <div class="joint-overview__main">
      <div class="joint-overview__card joint-overview__card--canvas">
        <div class="joint-overview__label">{{ TEXT.trail }}</div>
        <canvas ref="canvasRef" class="joint-overview__canvas" :width="192" :height="248"></canvas>
        <div class="joint-overview__caption">{{ canvasCaption }}</div>
        <div v-if="motionRoles.length" class="joint-overview__legend">
          <span v-for="role in motionRoles" :key="role.key" class="joint-overview__legend-item">
            <i class="joint-overview__legend-dot" :style="{ backgroundColor: role.color }"></i>{{ role.label }}
          </span>
        </div>
      </div>

      <div class="joint-overview__card">
        <div class="joint-overview__label">{{ TEXT.summary }}</div>
        <div class="joint-overview__summary-grid">
          <article v-for="card in summaryCards" :key="card.label" class="joint-overview__summary-card">
            <span class="joint-overview__summary-label">{{ card.label }}</span>
            <strong class="joint-overview__summary-value">{{ card.value }}</strong>
            <span class="joint-overview__summary-note">{{ card.note }}</span>
          </article>
        </div>
        <div class="joint-overview__zone-list">
          <div v-for="item in quadrantBars" :key="item.key" class="joint-overview__zone-item">
            <div class="joint-overview__zone-head"><span>{{ item.label }}</span><strong>{{ item.value.toFixed(1) }}%</strong></div>
            <div class="joint-overview__zone-track">
              <span class="joint-overview__zone-fill" :class="{ 'is-active': item.key === dominantQuadrant }" :style="{ width: `${item.value}%` }"></span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="joint-overview__card joint-overview__card--timeline">
      <div class="joint-overview__label">{{ TEXT.timeline }}</div>
      <div v-if="displayTimeline.length" class="joint-overview__timeline">
        <button
          v-for="(cue, index) in displayTimeline"
          :key="`${cue.frameIndex}-${cue.timestampSec}`"
          type="button"
          class="joint-overview__tick-item"
          @click="emit('select-frame', cue.frameIndex)"
        >
          <span class="joint-overview__tick-time">{{ formatTickTime(cue, index) }}</span>
          <span class="joint-overview__tick" :class="{ 'is-active': cue.frameIndex === activeFrameIndex }">
            <span class="joint-overview__tick-fill" :class="phaseClass(cue.phase)" :style="{ height: `${tickHeight(cue)}px`, opacity: tickOpacity(cue) }"></span>
          </span>
          <span class="joint-overview__tick-phase">{{ phaseLabel(cue.phase) }}</span>
        </button>
      </div>
      <div v-else class="joint-overview__timeline-empty">{{ TEXT.timelineEmpty }}</div>
      <div v-if="activeCue" class="joint-overview__focus">
        <span>{{ TEXT.phaseCurrent }} {{ phaseLabel(activeCue.phase) }}</span>
        <span>{{ formatTickTime(activeCue, 0) }}</span>
        <span>{{ TEXT.frame }} {{ activeCue.frameIndex }}</span>
      </div>
      <div class="joint-overview__phase-row">
        <span v-for="item in phaseCards" :key="item.phase" class="joint-overview__phase-chip">{{ item.label }} {{ item.count }}</span>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import useSettingsStore from '@/store/modules/settings'
import { drawMotionTrailCanvas, resolveMotionRoles } from '@/views/ai-pose/composables/motionTrailCanvas'

const TEXT = {
  title: '动态动作总览',
  avgSpeed: '均速',
  maxSpeed: '峰值',
  samples: '采样',
  segment: '段',
  trail: '人体移动轨迹',
  summary: '节奏与区域',
  timeline: '时间轴定位',
  timelineEmpty: '暂未生成可定位的动作时间轴',
  frame: '帧',
  noteWithFrames: '左侧展示人体中心与关键关节轨迹，底部时间轴可直接定位到对应关键帧。',
  noteFallback: '当前未拿到完整时序数据，先按关键帧生成动作节奏参考。',
  phaseCurrent: '当前阶段',
  phaseCurrentNote: '点击下方时间轴可切换关键帧',
  region: '主活跃区',
  regionNote: '动作密度最高的区域',
  peakMoment: '峰值时刻',
  peakFallback: '等待更多动作数据',
  energy: '能量',
  sampling: '节奏采样',
  samplingNote: '覆盖整段视频的动作节奏',
  samplingFallback: '暂无有效采样'
}

const QUADRANT_LABELS = {
  upper_left: '上肢左侧',
  upper_right: '上肢右侧',
  lower_left: '下肢左侧',
  lower_right: '下肢右侧'
}

const PHASE_LABELS = { load: '蓄力', release: '出手', finish: '终结', adjust: '调整' }
const GARBLED_RE = /[锛鍔鏈鐞浣鎶瑙闃璺绔鈥�]/u

const props = defineProps({
  speedHeatmap: { type: Object, default: () => null },
  frames: { type: Array, default: () => [] },
  currentFrameIndex: { type: Number, default: -1 }
})

const emit = defineEmits(['select-frame'])
const settingsStore = useSettingsStore()
const canvasRef = ref(null)
const isDark = computed(() => settingsStore.isDark)

function toNumber(value, fallback = 0) {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : fallback
}

function resolvePhase(cue = {}) {
  const raw = String(cue?.phase || '').toLowerCase()
  if (raw.includes('finish')) return 'finish'
  if (raw.includes('release')) return 'release'
  if (raw.includes('load')) return 'load'
  if (toNumber(cue.rimScore ?? cue.rim_score) >= 0.65) return 'finish'
  if (toNumber(cue.releaseScore ?? cue.release_score) >= 0.58) return 'release'
  if (toNumber(cue.controlScore ?? cue.control_score) >= 0.45) return 'load'
  return 'adjust'
}

function buildTimelineFallback(frames) {
  const validFrames = Array.isArray(frames) ? frames.filter((frame) => Array.isArray(frame?.keypoints) && frame.keypoints.length) : []
  if (validFrames.length < 2) return []
  const step = validFrames.length <= 18 ? 1 : (validFrames.length - 1) / 17
  const picked = Array.from({ length: Math.min(18, validFrames.length) }, (_, index) => validFrames[Math.min(validFrames.length - 1, Math.round(index * step))])
  return picked.map((frame, index) => {
    const prev = picked[Math.max(index - 1, 0)]
    const joints = ['left_wrist', 'right_wrist', 'left_knee', 'right_knee', 'left_ankle', 'right_ankle']
    const prevMap = Object.fromEntries((prev?.keypoints || []).map((point) => [point.name, point]))
    const currMap = Object.fromEntries((frame?.keypoints || []).map((point) => [point.name, point]))
    const energy = joints.map((joint) => {
      if (!prevMap[joint] || !currMap[joint]) return 0
      const dx = toNumber(currMap[joint].x) - toNumber(prevMap[joint].x)
      const dy = toNumber(currMap[joint].y) - toNumber(prevMap[joint].y)
      return Math.sqrt(dx * dx + dy * dy)
    }).reduce((sum, value) => sum + value, 0) / joints.length
    const progress = picked.length > 1 ? index / (picked.length - 1) : 0
    return {
      frameIndex: toNumber(frame?.frameIndex, index),
      timestampSec: toNumber(frame?.timestampSec, index * 0.12),
      poseEnergy: Number(energy.toFixed(4)),
      releaseScore: progress > 0.42 && progress <= 0.76 ? 0.62 : 0,
      rimScore: progress > 0.76 ? 0.72 : 0,
      controlScore: progress <= 0.42 ? 0.58 : 0,
      dominantQuadrant: progress <= 0.5 ? 'lower_right' : 'upper_right',
      phase: progress <= 0.42 ? 'load' : progress <= 0.76 ? 'release' : 'finish'
    }
  })
}

const motionFrames = computed(() => (Array.isArray(props.frames) ? props.frames.filter((frame) => Array.isArray(frame?.keypoints) && frame.keypoints.length) : []))
const rawNote = computed(() => String(props.speedHeatmap?.note || '').trim())
const backendNote = computed(() => (rawNote.value && !GARBLED_RE.test(rawNote.value) ? rawNote.value : ''))
const displayTimeline = computed(() => {
  const raw = Array.isArray(props.speedHeatmap?.timeline) ? props.speedHeatmap.timeline : []
  const normalized = raw.map((item, index) => ({
    frameIndex: toNumber(item?.frameIndex ?? item?.frame_index, index),
    timestampSec: toNumber(item?.timestampSec ?? item?.timestamp_sec, index * 0.12),
    poseEnergy: toNumber(item?.poseEnergy ?? item?.pose_energy, 0),
    releaseScore: toNumber(item?.releaseScore ?? item?.release_score, 0),
    rimScore: toNumber(item?.rimScore ?? item?.rim_score, 0),
    controlScore: toNumber(item?.controlScore ?? item?.control_score, 0),
    dominantQuadrant: item?.dominantQuadrant || item?.dominant_quadrant || 'upper_right',
    phase: resolvePhase(item)
  }))
  return normalized.length ? normalized : buildTimelineFallback(motionFrames.value)
})
const peakEnergy = computed(() => Math.max(...displayTimeline.value.map((cue) => cue.poseEnergy), 0))
const avgSpeed = computed(() => toNumber(props.speedHeatmap?.avgSpeed ?? props.speedHeatmap?.avg_speed, peakEnergy.value ? displayTimeline.value.reduce((sum, cue) => sum + cue.poseEnergy, 0) / displayTimeline.value.length : 0))
const maxSpeed = computed(() => toNumber(props.speedHeatmap?.maxSpeed ?? props.speedHeatmap?.max_speed, peakEnergy.value))
const activeFrameIndex = computed(() => {
  if (!displayTimeline.value.length) return -1
  const current = toNumber(props.currentFrameIndex, -1)
  if (current < 0) return displayTimeline.value[0].frameIndex
  return displayTimeline.value.reduce((nearest, cue) => (Math.abs(cue.frameIndex - current) < Math.abs(nearest.frameIndex - current) ? cue : nearest), displayTimeline.value[0]).frameIndex
})
const activeCue = computed(() => displayTimeline.value.find((cue) => cue.frameIndex === activeFrameIndex.value) || null)
const motionRoles = computed(() => resolveMotionRoles(motionFrames.value, isDark.value))
const phaseCards = computed(() => ['load', 'release', 'finish', 'adjust'].map((phase) => ({ phase, label: PHASE_LABELS[phase], count: displayTimeline.value.filter((cue) => cue.phase === phase).length })))
const dominantQuadrant = computed(() => {
  const quadrant = props.speedHeatmap?.quadrantIntensity || props.speedHeatmap?.quadrant_intensity
  if (quadrant?.dominant) return String(quadrant.dominant)
  const weights = displayTimeline.value.reduce((map, cue) => ({ ...map, [cue.dominantQuadrant]: (map[cue.dominantQuadrant] || 0) + 1 }), {})
  return Object.entries(weights).sort((left, right) => right[1] - left[1])[0]?.[0] || 'upper_right'
})
const quadrantBars = computed(() => {
  const quadrant = props.speedHeatmap?.quadrantIntensity || props.speedHeatmap?.quadrant_intensity
  const fallbackWeights = displayTimeline.value.reduce((map, cue) => ({ ...map, [cue.dominantQuadrant]: (map[cue.dominantQuadrant] || 0) + 1 }), {})
  const total = Object.values(fallbackWeights).reduce((sum, value) => sum + value, 0) || 1
  return ['upper_left', 'upper_right', 'lower_left', 'lower_right'].map((key) => ({
    key,
    label: QUADRANT_LABELS[key],
    value: toNumber(quadrant?.[key.replace(/_([a-z])/g, (_, char) => char.toUpperCase())] ?? quadrant?.[key], fallbackWeights[key] ? fallbackWeights[key] / total * 100 : 25)
  }))
})
const summaryCards = computed(() => {
  const peakCue = displayTimeline.value.reduce((best, cue) => (cue.poseEnergy > (best?.poseEnergy || 0) ? cue : best), null)
  const lastCue = displayTimeline.value[displayTimeline.value.length - 1]
  const span = displayTimeline.value.length > 1 ? `${(lastCue.timestampSec - displayTimeline.value[0].timestampSec).toFixed(2)}s` : TEXT.samplingFallback
  return [
    { label: TEXT.phaseCurrent, value: phaseLabel(activeCue.value?.phase || 'adjust'), note: TEXT.phaseCurrentNote },
    { label: TEXT.region, value: QUADRANT_LABELS[dominantQuadrant.value] || QUADRANT_LABELS.upper_right, note: TEXT.regionNote },
    { label: TEXT.peakMoment, value: peakCue ? formatTickTime(peakCue, 0) : '--', note: peakCue ? `${TEXT.energy} ${peakCue.poseEnergy.toFixed(2)}` : TEXT.peakFallback },
    { label: TEXT.sampling, value: `${displayTimeline.value.length} 段`, note: span === TEXT.samplingFallback ? span : `${TEXT.samplingNote} · ${span}` }
  ]
})
const noteText = computed(() => backendNote.value || (motionFrames.value.length ? TEXT.noteWithFrames : TEXT.noteFallback))
const canvasCaption = computed(() => activeCue.value ? `当前阶段：${phaseLabel(activeCue.value.phase)} · 主活跃区：${QUADRANT_LABELS[dominantQuadrant.value] || QUADRANT_LABELS.upper_right}` : `${TEXT.trail} · ${TEXT.summary}`)

function phaseLabel(phase) {
  return PHASE_LABELS[phase] || PHASE_LABELS.adjust
}

function phaseClass(phase) {
  return `is-${phase}`
}

function tickOpacity(cue) {
  const base = peakEnergy.value > 0 ? cue.poseEnergy / peakEnergy.value : 0.42
  return Math.min(1, Math.max(0.35, base * 0.7 + cue.releaseScore * 0.18 + cue.rimScore * 0.12))
}

function tickHeight(cue) {
  const base = peakEnergy.value > 0 ? cue.poseEnergy / peakEnergy.value : 0.4
  return Math.round(42 + base * 70 + cue.releaseScore * 18 + cue.rimScore * 12)
}

function formatTickTime(cue, index) {
  const time = toNumber(cue?.timestampSec, index * 0.12)
  return `${time.toFixed(time >= 10 ? 1 : 2)}s`
}

function drawCanvas() {
  drawMotionTrailCanvas({
    canvas: canvasRef.value,
    frames: motionFrames.value,
    activeFrameIndex: activeFrameIndex.value,
    isDark: isDark.value,
    fallbackGrid: props.speedHeatmap?.bodyHeatmap?.grid || props.speedHeatmap?.body_heatmap?.grid || []
  })
}

watch([motionFrames, activeFrameIndex, isDark, () => props.speedHeatmap], drawCanvas, { deep: true })
onMounted(drawCanvas)
</script>

<style scoped lang="scss">
.joint-overview { display:flex; flex-direction:column; gap:16px; padding:18px; min-height:100%; border-radius:20px; border:1px solid rgba(var(--bs-primary-rgb,37,99,235),.18); background:linear-gradient(150deg,rgba(255,255,255,.96),rgba(245,249,255,.92)); box-shadow:0 18px 36px rgba(148,163,184,.14); }
.joint-overview__header,.joint-overview__main,.joint-overview__meta,.joint-overview__legend,.joint-overview__zone-head,.joint-overview__focus,.joint-overview__phase-row,.joint-overview__timeline { display:flex; }
.joint-overview__header,.joint-overview__focus { align-items:center; justify-content:space-between; gap:12px; }
.joint-overview__main { gap:16px; }
.joint-overview__heading { min-width:0; }
.joint-overview__title { margin:0; font-size:15px; font-weight:700; color:var(--bs-text-primary,#0f172a); }
.joint-overview__subtitle { margin:6px 0 0; font-size:12px; line-height:1.7; color:var(--bs-text-secondary,#64748b); }
.joint-overview__meta,.joint-overview__legend,.joint-overview__phase-row { flex-wrap:wrap; gap:8px; }
.joint-overview__meta { justify-content:flex-end; }
.joint-overview__chip,.joint-overview__phase-chip,.joint-overview__legend-item { padding:6px 10px; border-radius:999px; font-size:11px; line-height:1; color:var(--bs-text-secondary,#475569); background:rgba(248,250,252,.9); border:1px solid rgba(226,232,240,.9); }
.joint-overview__card { flex:1; display:flex; flex-direction:column; gap:12px; padding:14px; border-radius:18px; border:1px solid rgba(226,232,240,.94); background:rgba(255,255,255,.78); }
.joint-overview__card--canvas { max-width:252px; }
.joint-overview__label,.joint-overview__caption { font-size:12px; color:var(--bs-text-secondary,#64748b); }
.joint-overview__canvas { width:100%; height:248px; border-radius:16px; border:1px solid rgba(var(--bs-primary-rgb,37,99,235),.12); background:rgba(255,255,255,.84); }
.joint-overview__legend-dot { width:8px; height:8px; border-radius:999px; display:inline-block; margin-right:6px; }
.joint-overview__summary-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
.joint-overview__summary-card { padding:12px; border-radius:14px; background:linear-gradient(145deg,rgba(248,250,252,.94),rgba(241,245,249,.88)); border:1px solid rgba(226,232,240,.9); }
.joint-overview__summary-label,.joint-overview__summary-note { display:block; font-size:11px; color:var(--bs-text-secondary,#64748b); }
.joint-overview__summary-value { display:block; margin:8px 0 6px; font-size:16px; color:var(--bs-text-primary,#0f172a); }
.joint-overview__zone-list { display:grid; gap:10px; }
.joint-overview__zone-head { justify-content:space-between; margin-bottom:6px; font-size:12px; color:var(--bs-text-primary,#0f172a); }
.joint-overview__zone-track { height:8px; border-radius:999px; background:rgba(226,232,240,.9); overflow:hidden; }
.joint-overview__zone-fill { display:block; height:100%; border-radius:inherit; background:linear-gradient(90deg,rgba(96,165,250,.6),rgba(37,99,235,.88)); }
.joint-overview__zone-fill.is-active { background:linear-gradient(90deg,rgba(59,130,246,.78),rgba(29,78,216,1)); }
.joint-overview__card--timeline { gap:14px; }
.joint-overview__timeline { align-items:flex-end; gap:10px; min-height:152px; overflow-x:auto; padding:4px 2px 6px; }
.joint-overview__tick-item { display:flex; flex-direction:column; align-items:center; gap:8px; min-width:34px; border:0; padding:0; background:none; cursor:pointer; }
.joint-overview__tick-time,.joint-overview__tick-phase,.joint-overview__timeline-empty,.joint-overview__focus { font-size:12px; color:var(--bs-text-secondary,#475569); }
.joint-overview__tick { display:flex; align-items:flex-end; justify-content:center; width:26px; min-width:26px; height:124px; padding:4px; border-radius:999px; background:rgba(226,232,240,.92); transition:transform .18s ease, box-shadow .18s ease; }
.joint-overview__tick:hover,.joint-overview__tick.is-active { transform:translateY(-2px); box-shadow:0 12px 24px rgba(37,99,235,.16); }
.joint-overview__tick-fill { width:100%; border-radius:999px; min-height:32px; }
.joint-overview__tick-fill.is-load { background:linear-gradient(180deg,rgba(96,165,250,.7),rgba(37,99,235,.92)); }
.joint-overview__tick-fill.is-release { background:linear-gradient(180deg,rgba(14,165,233,.76),rgba(2,132,199,.96)); }
.joint-overview__tick-fill.is-finish { background:linear-gradient(180deg,rgba(251,191,36,.84),rgba(249,115,22,1)); }
.joint-overview__tick-fill.is-adjust { background:linear-gradient(180deg,rgba(148,163,184,.5),rgba(100,116,139,.74)); }
.joint-overview__timeline-empty { padding:8px 0 2px; }
:global(html.dark) .joint-overview,:global(body.dark) .joint-overview,:global(.dark) .joint-overview,:global(html.theme-dark) .joint-overview,:global(body.theme-dark) .joint-overview,:global(.theme-dark) .joint-overview { background:linear-gradient(155deg,rgba(18,20,26,.94),rgba(24,26,33,.9)); border-color:rgba(248,113,113,.22); box-shadow:0 20px 36px rgba(0,0,0,.28); }
:global(html.dark) .joint-overview :is(.joint-overview__card,.joint-overview__summary-card,.joint-overview__chip,.joint-overview__phase-chip,.joint-overview__legend-item),:global(body.dark) .joint-overview :is(.joint-overview__card,.joint-overview__summary-card,.joint-overview__chip,.joint-overview__phase-chip,.joint-overview__legend-item),:global(.dark) .joint-overview :is(.joint-overview__card,.joint-overview__summary-card,.joint-overview__chip,.joint-overview__phase-chip,.joint-overview__legend-item),:global(html.theme-dark) .joint-overview :is(.joint-overview__card,.joint-overview__summary-card,.joint-overview__chip,.joint-overview__phase-chip,.joint-overview__legend-item),:global(body.theme-dark) .joint-overview :is(.joint-overview__card,.joint-overview__summary-card,.joint-overview__chip,.joint-overview__phase-chip,.joint-overview__legend-item),:global(.theme-dark) .joint-overview :is(.joint-overview__card,.joint-overview__summary-card,.joint-overview__chip,.joint-overview__phase-chip,.joint-overview__legend-item) { background:rgba(15,17,22,.84); border-color:rgba(71,85,105,.3); color:#e2e8f0; }
:global(html.dark) .joint-overview :is(.joint-overview__title,.joint-overview__summary-value,.joint-overview__zone-head),:global(body.dark) .joint-overview :is(.joint-overview__title,.joint-overview__summary-value,.joint-overview__zone-head),:global(.dark) .joint-overview :is(.joint-overview__title,.joint-overview__summary-value,.joint-overview__zone-head),:global(html.theme-dark) .joint-overview :is(.joint-overview__title,.joint-overview__summary-value,.joint-overview__zone-head),:global(body.theme-dark) .joint-overview :is(.joint-overview__title,.joint-overview__summary-value,.joint-overview__zone-head),:global(.theme-dark) .joint-overview :is(.joint-overview__title,.joint-overview__summary-value,.joint-overview__zone-head) { color:#f8fafc; }
:global(html.dark) .joint-overview :is(.joint-overview__subtitle,.joint-overview__label,.joint-overview__caption,.joint-overview__summary-label,.joint-overview__summary-note,.joint-overview__tick-time,.joint-overview__tick-phase,.joint-overview__timeline-empty,.joint-overview__focus),:global(body.dark) .joint-overview :is(.joint-overview__subtitle,.joint-overview__label,.joint-overview__caption,.joint-overview__summary-label,.joint-overview__summary-note,.joint-overview__tick-time,.joint-overview__tick-phase,.joint-overview__timeline-empty,.joint-overview__focus),:global(.dark) .joint-overview :is(.joint-overview__subtitle,.joint-overview__label,.joint-overview__caption,.joint-overview__summary-label,.joint-overview__summary-note,.joint-overview__tick-time,.joint-overview__tick-phase,.joint-overview__timeline-empty,.joint-overview__focus),:global(html.theme-dark) .joint-overview :is(.joint-overview__subtitle,.joint-overview__label,.joint-overview__caption,.joint-overview__summary-label,.joint-overview__summary-note,.joint-overview__tick-time,.joint-overview__tick-phase,.joint-overview__timeline-empty,.joint-overview__focus),:global(body.theme-dark) .joint-overview :is(.joint-overview__subtitle,.joint-overview__label,.joint-overview__caption,.joint-overview__summary-label,.joint-overview__summary-note,.joint-overview__tick-time,.joint-overview__tick-phase,.joint-overview__timeline-empty,.joint-overview__focus),:global(.theme-dark) .joint-overview :is(.joint-overview__subtitle,.joint-overview__label,.joint-overview__caption,.joint-overview__summary-label,.joint-overview__summary-note,.joint-overview__tick-time,.joint-overview__tick-phase,.joint-overview__timeline-empty,.joint-overview__focus) { color:#cbd5e1; }
:global(html.dark) .joint-overview .joint-overview__zone-track,:global(body.dark) .joint-overview .joint-overview__zone-track,:global(.dark) .joint-overview .joint-overview__zone-track,:global(html.theme-dark) .joint-overview .joint-overview__zone-track,:global(body.theme-dark) .joint-overview .joint-overview__zone-track,:global(.theme-dark) .joint-overview .joint-overview__zone-track,:global(html.dark) .joint-overview .joint-overview__tick,:global(body.dark) .joint-overview .joint-overview__tick,:global(.dark) .joint-overview .joint-overview__tick,:global(html.theme-dark) .joint-overview .joint-overview__tick,:global(body.theme-dark) .joint-overview .joint-overview__tick,:global(.theme-dark) .joint-overview .joint-overview__tick { background:rgba(30,41,59,.86); }
:global(html.dark) .joint-overview .joint-overview__zone-fill,:global(body.dark) .joint-overview .joint-overview__zone-fill,:global(.dark) .joint-overview .joint-overview__zone-fill,:global(html.theme-dark) .joint-overview .joint-overview__zone-fill,:global(body.theme-dark) .joint-overview .joint-overview__zone-fill,:global(.theme-dark) .joint-overview .joint-overview__zone-fill { background:linear-gradient(90deg,rgba(248,113,113,.62),rgba(190,24,93,.9)); }
:global(html.dark) .joint-overview .joint-overview__zone-fill.is-active,:global(body.dark) .joint-overview .joint-overview__zone-fill.is-active,:global(.dark) .joint-overview .joint-overview__zone-fill.is-active,:global(html.theme-dark) .joint-overview .joint-overview__zone-fill.is-active,:global(body.theme-dark) .joint-overview .joint-overview__zone-fill.is-active,:global(.theme-dark) .joint-overview .joint-overview__zone-fill.is-active { background:linear-gradient(90deg,rgba(251,113,133,.8),rgba(220,38,38,1)); }
@media (max-width:992px) { .joint-overview__header,.joint-overview__main { flex-direction:column; } .joint-overview__card--canvas { max-width:none; } .joint-overview__summary-grid { grid-template-columns:1fr; } }
</style>

<template>
  <div class="training-panel" :class="{ 'training-panel--dark': isDark }" :style="themeVars">
    <div class="panel-topbar">
      <div class="panel-kicker-wrap">
        <span class="panel-kicker">LIVE TRAINING</span>
        <span class="panel-dot"></span>
      </div>
      <span class="panel-status">实时反馈</span>
    </div>

    <div class="panel-header">
      <div class="panel-title-wrap">
        <div class="panel-title">{{ meta.title }}</div>
        <div class="panel-subtitle">{{ meta.guide }}</div>
      </div>
      <div class="feedback-strip">
        <span class="feedback-pill feedback-pill--mode">
          <span class="mode-badge__dot"></span>
          <span>{{ modeBadge }}</span>
        </span>
        <span v-if="isBallControlMode" class="feedback-pill">
          {{ controlShortLabel }}
        </span>
        <span v-else-if="mode === 'shooting_form'" class="feedback-pill">
          {{ shootingPhaseLabel }}
        </span>
      </div>
    </div>

    <div class="hint-card">
      <span class="hint-label">当前目标</span>
      <strong class="hint-value">{{ currentHint || meta.guide }}</strong>
      <span v-if="nextHint" class="hint-meta">下一步：{{ nextHint }}</span>
    </div>

    <div v-if="isBallControlMode" class="control-card">
      <div class="control-row">
        <div class="control-copy">
          <span class="hint-label">控球判定</span>
          <strong class="control-value">{{ controlLabel }}</strong>
        </div>
        <span class="control-side" :class="{ 'control-side--active': state.ball_in_control }">
          {{ controlHandLabel }}
        </span>
      </div>
      <div class="control-meter" aria-hidden="true">
        <div class="control-meter__fill" :style="{ width: `${controlPercent}%` }"></div>
      </div>
      <div class="control-meta-row">
        <span class="control-meta">重叠强度 {{ controlScore }}</span>
        <span class="control-meta">{{ mode === 'crossover_drill' ? `已确认换手 ${state.crossover_count || 0} 次` : '带球进入当前高亮目标' }}</span>
      </div>
    </div>

    <div v-else-if="mode === 'shooting_form'" class="control-card">
      <div class="control-row">
        <div class="control-copy">
          <span class="hint-label">投篮阶段</span>
          <strong class="control-value">{{ shootingPhaseLabel }}</strong>
        </div>
        <span class="control-side" :class="{ 'control-side--active': shotQualityPercent >= 72 }">
          {{ shootingSideLabel }}
        </span>
      </div>
      <div class="control-meter" aria-hidden="true">
        <div class="control-meter__fill" :style="{ width: `${shotQualityPercent}%` }"></div>
      </div>
    <div class="control-meta-row">
      <span class="control-meta">出手高度 {{ releaseHeightPercent }}%</span>
      <span class="control-meta">高点停留 {{ followHoldLabel }}</span>
    </div>
      <div class="control-meta-row">
        <span class="control-meta">{{ shootingFeedback }}</span>
      </div>
    </div>

    <div v-else class="control-card">
      <div class="control-row">
        <div class="control-copy">
          <span class="hint-label">{{ auxiliaryLabel }}</span>
          <strong class="control-value">{{ auxiliaryValue }}</strong>
        </div>
        <span class="control-side" :class="{ 'control-side--active': auxiliaryActive }">
          {{ auxiliaryBadge }}
        </span>
      </div>
      <div class="control-meta-row">
        <span class="control-meta">{{ auxiliaryMeta }}</span>
      </div>
      <div v-if="nextHint" class="control-meta-row">
        <span class="control-meta">下一目标：{{ nextHint }}</span>
      </div>
    </div>

    <div v-if="showPoseOverlayToggle" class="overlay-card">
      <div class="overlay-copy">
        <span class="hint-label">骨架辅助</span>
        <strong class="control-value">{{ poseOverlayVisible ? '已开启' : '已关闭' }}</strong>
      </div>
      <button
        type="button"
        class="overlay-toggle"
        :class="{ 'overlay-toggle--active': poseOverlayVisible }"
        role="switch"
        :aria-checked="String(poseOverlayVisible)"
        @click="emit('toggle-pose-overlay', !poseOverlayVisible)"
      >
        <span class="overlay-toggle__track">
          <span class="overlay-toggle__thumb"></span>
        </span>
        <span class="overlay-toggle__label">{{ poseOverlayVisible ? '关闭骨架' : '显示骨架' }}</span>
      </button>
    </div>

    <div class="metrics-grid">
      <article class="metric-card">
        <span class="metric-label">得分</span>
        <strong class="metric-value">{{ state.score || 0 }}</strong>
      </article>
      <article class="metric-card">
        <span class="metric-label">命中</span>
        <strong class="metric-value">{{ state.targets_hit || 0 }}</strong>
      </article>
      <article class="metric-card">
        <span class="metric-label">连击</span>
        <strong class="metric-value">{{ state.combo || 0 }}</strong>
      </article>
      <article class="metric-card">
        <span class="metric-label">完成率</span>
        <strong class="metric-value">{{ accuracy }}%</strong>
      </article>
    </div>

    <div class="session-card">
      <div class="session-copy">
        <span class="session-label">训练时长</span>
        <strong class="session-value">{{ formatTime(state.elapsed_sec || 0) }}</strong>
      </div>
      <div class="session-copy">
        <span class="session-label">当前等级</span>
        <strong class="session-value">{{ state.level_label || 'Lv1' }}</strong>
      </div>
    </div>

    <!-- 拍摄条件实时警告 -->
    <div v-if="conditionWarnings.length" class="condition-warnings">
      <div
        v-for="w in conditionWarnings"
        :key="w.key"
        class="condition-warn-item"
        :class="`condition-warn--${w.level}`"
      >
        <span class="condition-warn-icon">{{ w.level === 'error' ? '!' : w.level === 'warn' ? '~' : 'i' }}</span>
        <span class="condition-warn-text">{{ w.message }}</span>
      </div>
    </div>

    <!-- 实时生物力学指标面板（仅在后端推送了 biomechanics 数据时渲染） -->
    <TrainingBiomechanicsPanel
      v-if="hasBiomechanics"
      :biomechanics="state.biomechanics"
      :is-dark="isDark"
    />

    <!-- 实时投篮热力图（仅在定点投篮/罚球模式且球场已校准时渲染） -->
    <TrainingLiveHeatmap
      v-if="showCourtHeatmap"
      :shots="courtShots"
      :is-dark="isDark"
      :court-calibrated="state.court_calibrated || false"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { getModeMeta, supportsManualPoseOverlay } from '../../training/trainingModeConfig.js'
import { getTrainingPanelTheme } from '../../training/trainingLiveVisualConfig.js'
import TrainingBiomechanicsPanel from './TrainingBiomechanicsPanel.vue'
import TrainingLiveHeatmap from './TrainingLiveHeatmap.vue'

const props = defineProps({
  state: { type: Object, default: () => ({}) },
  isDark: { type: Boolean, default: false },
  conditionWarnings: { type: Array, default: () => [] },
})
const emit = defineEmits(['toggle-pose-overlay'])

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

const mode = computed(() => props.state.mode || 'free_practice')
const meta = computed(() => getModeMeta(mode.value))
const showPoseOverlayToggle = computed(() => supportsManualPoseOverlay(mode.value))
const poseOverlayVisible = computed(() => props.state.show_pose_overlay !== false)
const theme = computed(() => getTrainingPanelTheme(mode.value, props.isDark))
const currentHint = computed(() => props.state.current_target_label || '')
const nextHint = computed(() => props.state.next_target_label || '')
const modeBadge = computed(() => theme.value.badge)
const isBallControlMode = computed(() => mode.value === 'dribble_touch' || mode.value === 'crossover_drill')
const controlScore = computed(() => Number(props.state.control_score || 0).toFixed(2))
const controlPercent = computed(() => clamp(Number(props.state.control_score || 0) * 100, 0, 100))
const controlHandLabel = computed(() => {
  if (!props.state.control_hand_side) {
    return '待识别'
  }
  return props.state.control_hand_side === 'left' ? '左手控球' : '右手控球'
})
const controlShortLabel = computed(() => {
  if (props.state.ball_tracking_status !== 'tracking') return '等待篮球入镜'
  return props.state.ball_in_control ? '已识别控球' : '等待控球'
})
const controlLabel = computed(() => {
  if (props.state.ball_tracking_status !== 'tracking') {
    return '让篮球和持球手同时入镜'
  }
  if (!props.state.ball_in_control) {
    return '已看到篮球，等持球手入镜'
  }
  return controlHandLabel.value
})
const shootingPhaseLabel = computed(() => props.state.shooting_phase_label || '起手')
const shootingSideLabel = computed(() => {
  if (props.state.shooting_side_locked === 'left') {
    return '左手出手'
  }
  if (props.state.shooting_side_locked === 'right') {
    return '右手出手'
  }
  return '识别中'
})
const releaseHeightPercent = computed(() => Math.round(clamp(Number(props.state.release_height_score || 0) * 100, 0, 100)))
const shotQualityPercent = computed(() => Math.round(clamp(Number(props.state.shot_quality_score || 0) * 100, 0, 100)))
const followHoldLabel = computed(() => `${Math.round(Number(props.state.follow_hold_ms || 0))}ms`)
const shootingFeedback = computed(() => props.state.shooting_feedback || '先回到起手区，再顺着轨迹连贯出手')
const isShotMode = computed(() => ['spot_shooting', 'free_throw'].includes(mode.value))
const shotTrackingStatus = computed(() => props.state.ball_tracking_status || 'lost')
const accuracy = computed(() => {
  const hit = Number(props.state.targets_hit || 0)
  // 投篮模式: targets_total 等于实际投篮次数，无需减 1
  // 其他模式: targets_total 包含当前进行中的目标，需要减 1
  const isShotBasedMode = ['spot_shooting', 'free_throw'].includes(mode.value)
  const total = isShotBasedMode
    ? Number(props.state.targets_total || 0)
    : Math.max(Number(props.state.targets_total || 0) - 1, 0)
  return total ? Math.round((hit / total) * 100) : (hit ? 100 : 0)
})
const auxiliaryLabel = computed(() => {
  if (mode.value === 'defense_slide') {
    return '滑步判定'
  }
  if (isShotMode.value) {
    return '投篮追踪'
  }
  return '自由观察'
})
const auxiliaryValue = computed(() => {
  if (mode.value === 'defense_slide') {
    return props.state.defense_feedback || '让髋部和双脚入镜，再向高亮目标移动'
  }
  if (isShotMode.value) {
    if (props.state.shot_tracking_unavailable) return '识别服务暂不可用，已暂停计分'
    if (shotTrackingStatus.value === 'tracking') {
      return '已追踪到篮球，等待投篮结果'
    }
    if (shotTrackingStatus.value === 'stale') {
      return '篮球短暂丢失，等待重新识别'
    }
    return '让篮球的飞行路径和篮筐同时入镜'
  }
  return '前 20 秒展示识别结构，随后保留纯净训练画面'
})
const auxiliaryBadge = computed(() => {
  if (mode.value === 'defense_slide') {
    return '重心追踪'
  }
  if (isShotMode.value) {
    if (props.state.shot_tracking_unavailable) {
      return '等待连接'
    }
    if (props.state.court_calibrated) {
      return '球场 READY'
    }
    if (props.state.hoop_set || props.state.hoop_position) {
      return '篮筐 READY'
    }
    return '默认估计'
  }
  return '骨架观察'
})
const auxiliaryMeta = computed(() => {
  if (mode.value === 'defense_slide') {
    return '髋部横移到目标后，站稳约 0.3 秒计分'
  }
  if (isShotMode.value) {
    const metaParts = []
    if (props.state.shot_tracking_unavailable) return '识别恢复后自动继续计分'
    if (props.state.tracking_warning) {
      metaParts.push(props.state.tracking_warning)
    }
    if (Number(props.state.tracking_dropped_frames || 0) > 0) {
      metaParts.push(`累计丢帧 ${Number(props.state.tracking_dropped_frames || 0)}`)
    }
    return metaParts.join(' · ') || '正在等待第一条稳定投篮轨迹'
  }
  return '适合自检动作流畅度、入镜稳定性和整体节奏'
})
const auxiliaryActive = computed(() => {
  if (mode.value === 'defense_slide') {
    return Number(props.state.targets_hit || 0) > 0 || Number(props.state.combo || 0) > 0
  }
  if (isShotMode.value) {
    return !props.state.shot_tracking_unavailable && (shotTrackingStatus.value !== 'lost' || Boolean(props.state.court_calibrated))
  }
  return true
})

const themeVars = computed(() => ({
  '--tp-accent': theme.value.accent,
  '--tp-accent-soft': theme.value.accentSoft,
  '--tp-accent-border': theme.value.accentBorder,
  '--tp-secondary': theme.value.secondary,
}))

/** 判断后端是否推送了生物力学数据 */
const hasBiomechanics = computed(() => {
  const bio = props.state.biomechanics
  return bio != null && typeof bio === 'object' && Object.keys(bio).length > 0
})

/** 球场感知热力图：定点投篮/罚球模式统一显示，由组件内部呈现 READY / 定位中 */
const showCourtHeatmap = computed(() => isShotMode.value)

/** 从 state 中提取投篮记录（来源于 WebSocket shot_result 消息的累积） */
const courtShots = computed(() => {
  const shots = props.state.court_shots
  if (!Array.isArray(shots)) return []
  return shots
})

function formatTime(value) {
  const seconds = Math.max(0, Number(value || 0))
  const minute = Math.floor(seconds / 60)
  const second = Math.floor(seconds % 60)
  return `${minute}:${second.toString().padStart(2, '0')}`
}
</script>

<style scoped src="./TrainingPanel.scss" lang="scss"></style>

<template>
  <div class="feature-page training-page" ref="pageRootRef" data-agent-key="pose-training-root">
    <div class="feature-page-header training-header">
      <div class="training-header__title">
        <div class="training-header__copy">
          <ReidAnimatedTitle text="互动训练" tag="h1" size="2.5rem" tracking="0.04em" />
          <p class="training-header__desc">围绕骨架识别、篮球落点与屏幕靶区，构建更轻盈的现场训练交互。</p>
        </div>
      </div>
    </div>
    <div class="feature-content">
      <!-- 配置面板：训练开始前展示 -->
      <el-card v-if="!isRunning" shadow="never" class="config-card" data-agent-key="config-panel">
        <div class="config-shell">
          <section class="config-hero">
            <p class="config-hero__eyebrow">POSE LAB / LIVE TRAINING</p>
            <h3 class="config-title">选择训练模式</h3>
            <p class="config-desc">把摄像头训练入口做成真正的训练舱。先选目标，再进入实时动作反馈，整个流程保持直接、轻盈、清晰。</p>

            <DailyGoalWidget v-if="!isRunning" />

            <div class="config-record-board" v-if="!isRunning">
              <TrainingRecordBoard :mode="selectedMode || 'dribble_touch'" :refresh-key="recordRefreshKey" />
            </div>

            <div class="config-tags" aria-label="训练能力">
              <span class="config-tag">骨架识别</span>
              <span class="config-tag">靶区反馈</span>
              <span class="config-tag">动作节奏</span>
              <span class="config-tag">实时总结</span>
            </div>
          </section>

          <section class="config-panel">
            <div class="config-head">
              <p class="config-kicker">MODE LIBRARY</p>
              <div class="config-focus">
                <span class="config-focus__label">当前模式</span>
                <strong class="config-focus__value">{{ selectedModeMeta.label }}</strong>
                <p class="config-focus__desc">{{ selectedModeMeta.desc }}</p>
              </div>
            </div>

            <div class="mode-grid" data-agent-key="mode-grid">
              <div
                v-for="(m, index) in modes"
                :key="m.value"
                class="mode-card"
                :class="{ active: selectedMode === m.value }"
                :data-agent-key="`mode-card-${m.value}`"
                :data-agent-role="m.value"
                @click="selectedMode = m.value"
              >
                <div class="mode-card__top">
                  <span class="mode-index">{{ index + 1 }}</span>
                  <div class="mode-icon">{{ m.icon }}</div>
                </div>
                <div class="mode-copy">
                  <div class="mode-name">{{ m.label }}</div>
                  <div class="mode-desc">{{ m.desc }}</div>
                </div>
                <div class="mode-card__footer">
                  <span class="mode-card__hint">{{ selectedMode === m.value ? '已选择' : '点击切换' }}</span>
                  <span class="mode-card__arrow" aria-hidden="true">↗</span>
                </div>
              </div>
            </div>

            <div class="config-row">
              <div class="config-row__copy">
                <span class="config-row__eyebrow">CAPTURE TIPS</span>
                <ul class="capture-tips">
                  <li v-for="(tip, i) in shootingTips" :key="i" class="capture-tip">
                    <span class="capture-tip__icon">{{ tip.icon === 'target' ? '\u25CE' : tip.icon === 'person' ? '\u2603' : tip.icon === 'stable' ? '\u2693' : '\u2600' }}</span>
                    <span>{{ tip.text }}</span>
                  </li>
                </ul>
              </div>
            </div>

            <div class="config-row">
              <div class="config-row__copy">
                <span class="config-row__eyebrow">READY CHECK</span>
                <p>建议站在摄像头正前方，完整露出上半身与双臂活动范围，再开始训练。</p>
              </div>
              <div class="config-row__actions">
                <div class="audio-control">
                  <span class="audio-toggle" @click="toggleMute" :title="audioMuted ? '取消静音' : '静音'">{{ audioMuted ? '🔇' : '🔊' }}</span>
                  <el-slider v-if="!audioMuted" v-model="audioVolume" :min="0" :max="100" :show-tooltip="false" class="audio-slider" @input="onVolumeChange" />
                </div>
                <el-button class="training-start-btn" type="primary" size="large" round @click="onStartClick" :loading="connecting" data-agent-key="start-button">
                  {{ connecting ? '连接中...' : '开始训练' }}
                </el-button>
              </div>
            </div>
          </section>
        </div>
      </el-card>

      <!-- 训练中：左侧画布 + 右侧面板 -->
      <div v-else class="training-layout" data-agent-key="training-area">
        <div ref="canvasWrapRef" class="canvas-wrap" :class="{ 'canvas-wrap--wide': isWideCanvasMode }" data-agent-key="canvas-area">
          <video ref="videoRef" autoplay playsinline muted class="hidden-video"></video>
          <TrainingCanvas
            ref="canvasRef"
            :width="canvasSize.width"
            :height="canvasSize.height"
            :video-frame="videoRef"
            :keypoints="frameData.keypoints"
            :targets="frameData.targets"
            :tracking-point="frameData.tracking_point"
            :ball-box="frameData.display_ball_box"
            :hand-boxes="frameData.hand_boxes"
            :hit-target-id="frameData.hit_target_id"
            :state="frameData.state"
            :fps="frameData.fps"
            :source-ts="frameData.source_ts"
            :is-dark="isDark"
          />
          <CalibrationOverlay
            :visible="showCalibration"
            :phase="frameData.calibration.phase"
            :message="frameData.calibration.message"
            :progress="calibrationProgress"
            :from-cache="frameData.calibration.fromCache"
            :is-dark="isDark"
            @confirm="onCalibrationConfirm"
            @manual="onCalibrationManual"
            @recalibrate="onCalibrationRecalibrate"
            @skip="onCalibrationSkip"
            @set-hoop="onManualHoopSet"
          />
          <HoopDragHandle
            :visible="isHoopDraggable"
            :hoop-box="currentHoopBox"
            :mirror="true"
            @update-hoop="onDragHoopUpdate"
          />
          <div class="canvas-actions">
            <el-button type="danger" round @click="stopTraining" data-agent-key="stop-button">结束训练</el-button>
          </div>
        </div>
        <div class="panel-wrap" :style="panelWrapStyle">
          <TrainingPanel
            :state="frameData.state"
            :is-dark="isDark"
            :condition-warnings="frameData.condition_warnings || []"
            @toggle-pose-overlay="onTogglePoseOverlay"
          />
        </div>
      </div>

      <!-- 训练总结弹窗 -->
      <el-dialog v-model="showSummary" title="训练结束" width="420" center data-agent-key="summary-dialog">
        <div class="summary-content" v-if="summary">
          <div class="summary-score">{{ summary.score }}</div>
          <div class="summary-label">最终得分</div>

          <!-- 称号展示 -->
          <div class="summary-title-row" v-if="summaryTitle">
            <span class="summary-title-icon">{{ summaryTitle.icon }}</span>
            <span class="summary-title-label" :style="{ color: summaryTitle.color }">{{ summaryTitle.label }}</span>
          </div>

          <!-- 破纪录提示 -->
          <div class="summary-record" v-if="recordResult?.isNewRecord">
            <span class="record-badge">NEW RECORD</span>
          </div>

          <!-- 下一称号目标 -->
          <div class="summary-next-title" v-if="summaryNextTitle?.nextTitle">
            距 <b :style="{ color: summaryNextTitle.nextTitle.color }">{{ summaryNextTitle.nextTitle.icon }} {{ summaryNextTitle.nextTitle.label }}</b>
            还差 <b>{{ summaryNextTitle.scoreNeeded }}</b> 分
          </div>

          <div class="summary-stats">
            <div class="ss-item"><span>最高连击</span><strong>{{ summary.max_combo }}</strong></div>
            <div class="ss-item"><span>命中数</span><strong>{{ summary.targets_hit }}</strong></div>
            <div class="ss-item"><span>准确率</span><strong>{{ summary.accuracy }}%</strong></div>
            <div class="ss-item"><span>用时</span><strong>{{ summary.duration_sec }}秒</strong></div>
          </div>

          <!-- 投篮模式评分明细 -->
          <div v-if="summary.score_breakdown" class="summary-breakdown">
            <div class="sb-title">评分构成</div>
            <div class="sb-items">
              <div class="sb-item" v-if="summary.score_breakdown.hitRate != null">
                <span class="sb-label">命中率</span>
                <div class="sb-bar"><div class="sb-fill" :style="{ width: summary.score_breakdown.hitRate + '%' }"></div></div>
                <span class="sb-val">{{ summary.score_breakdown.hitRate }}</span>
              </div>
              <div class="sb-item" v-if="summary.score_breakdown.zoneCompletion != null">
                <span class="sb-label">区域完成度</span>
                <div class="sb-bar"><div class="sb-fill sb-fill--blue" :style="{ width: summary.score_breakdown.zoneCompletion + '%' }"></div></div>
                <span class="sb-val">{{ summary.score_breakdown.zoneCompletion }}</span>
              </div>
              <div class="sb-item" v-if="summary.score_breakdown.heatmapCoverage != null">
                <span class="sb-label">热区覆盖</span>
                <div class="sb-bar"><div class="sb-fill sb-fill--purple" :style="{ width: summary.score_breakdown.heatmapCoverage + '%' }"></div></div>
                <span class="sb-val">{{ summary.score_breakdown.heatmapCoverage }}</span>
              </div>
              <div class="sb-item" v-if="summary.score_breakdown.streak != null">
                <span class="sb-label">连续命中</span>
                <div class="sb-bar"><div class="sb-fill sb-fill--green" :style="{ width: summary.score_breakdown.streak + '%' }"></div></div>
                <span class="sb-val">{{ summary.score_breakdown.streak }}</span>
              </div>
              <div class="sb-item" v-if="summary.score_breakdown.consistency != null">
                <span class="sb-label">出手一致性</span>
                <div class="sb-bar"><div class="sb-fill sb-fill--amber" :style="{ width: summary.score_breakdown.consistency + '%' }"></div></div>
                <span class="sb-val">{{ summary.score_breakdown.consistency }}</span>
              </div>
            </div>
          </div>
        </div>
        <template #footer>
          <div class="summary-footer-actions">
            <ChallengeButton
            v-if="recordResult?.recordId"
            :mode="selectedMode || 'free_practice'"
            :difficulty="difficulty"
            :score="summary?.score || 0"
            :accuracy="summary?.accuracy || 0"
            :max-combo="summary?.max_combo || 0"
            :record-id="recordResult?.recordId"
          />
          <el-button round @click="showSharePoster = true">分享海报</el-button>
          <el-button type="primary" round @click="showSummary = false">确定</el-button>
          </div>
        </template>
      </el-dialog>

      <!-- 分享海报弹窗 -->
      <SharePosterDialog
        v-model="showSharePoster"
        :summary="summary"
        :mode="selectedMode"
        :title="summaryTitle"
        :is-new-record="recordResult?.isNewRecord || false"
        :user-name="userStore.nickName || userStore.name || ''"
        :avatar-url="userStore.avatar || ''"
      />

      <!-- 冠军动画 (破纪录时) -->
      <TrainingChampion
        :visible="showChampion"
        :score="summary?.score || 0"
        :previous-best="recordResult?.previousBest || 0"
        :title="currentTitle"
        :title-upgraded="titleUpgraded"
        @close="closeChampion"
      />
    </div>

  </div>
</template>

<script setup name="PoseTraining">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import useSettingsStore from '@/store/modules/settings'
import useUserStore from '@/store/modules/user'
import { ElMessage } from '@/utils/element-message'
import ReidAnimatedTitle from '@/views/reid/components/ReidAnimatedTitle.vue'
import TrainingCanvas from '@/views/ai-pose/components/training/TrainingCanvas.vue'
import TrainingPanel from '@/views/ai-pose/components/training/TrainingPanel.vue'
import CalibrationOverlay from '@/views/ai-pose/components/training/CalibrationOverlay.vue'
import HoopDragHandle from '@/views/ai-pose/components/training/HoopDragHandle.vue'
import TrainingRecordBoard from '@/views/ai-pose/components/training/TrainingRecordBoard.vue'
import TrainingChampion from '@/views/ai-pose/components/training/TrainingChampion.vue'
import DailyGoalWidget from '@/views/ai-pose/training/components/DailyGoalWidget.vue'
import SharePosterDialog from '@/views/ai-pose/training/components/SharePosterDialog.vue'
import ChallengeButton from '@/views/ai-pose/training/components/ChallengeButton.vue'
import { getTrainingCanvasSize, isWideTrainingMode } from './trainingLiveVisualConfig.js'
import { useLocalPoseTraining } from './useLocalPoseTraining.js'
import { useMatchedPanelHeight } from './useMatchedPanelHeight.js'
import { saveTrainingRecord, getBestRecord, flushPendingUploads, syncFromServer } from './trainingRecords.js'
import { getTitle, getNextTitle, checkTitleUpgrade } from './trainingTitles.js'
import { createTrainingAudio } from './trainingAudioFeedback.js'
import { TRAINING_MODE_OPTIONS, TRAINING_MODE_ORDER } from './trainingModeConfig.js'
import { SHOT_MODE_TIPS, GENERAL_MODE_TIPS } from './trainingConditionChecker.js'
import { syncTrainingCompletion } from './trainingCompletionFlow.js'
import { shouldShowCalibrationOverlay } from './trainingCalibrationOverlayState.js'
import { createPoseTrainingPageContext } from '@/components/ai-agent/page-contexts/poseTrainingPageContext'
import { registerAgentPageContext, unregisterAgentPageContext } from '@/components/ai-agent/support/agentPageContextRegistry'

const route = useRoute()
const router = useRouter()
const settingsStore = useSettingsStore()
const userStore = useUserStore()
const isDark = computed(() => settingsStore.sideTheme === 'theme-dark' || settingsStore.isDark)
const pageRootRef = ref(null)
const modes = TRAINING_MODE_OPTIONS

const {
  selectedMode,
  difficulty,
  isRunning,
  connecting,
  showSummary,
  summary,
  videoRef,
  frameData,
  startTraining,
  stopTraining,
  setPoseOverlayVisible,
  cleanup,
  confirmCalibration,
  manualCalibration,
  setManualHoop,
  recalibrate,
  skipCalibration,
} = useLocalPoseTraining()

const activeTrainingMode = computed(() => frameData.state.mode || selectedMode.value || 'free_practice')
const isWideCanvasMode = computed(() => isWideTrainingMode(activeTrainingMode.value))
const canvasSize = computed(() => getTrainingCanvasSize(activeTrainingMode.value))
const selectedModeMeta = computed(() => modes.find((item) => item.value === selectedMode.value) || modes[0])
const shootingTips = computed(() =>
  ['spot_shooting', 'free_throw'].includes(selectedMode.value) ? SHOT_MODE_TIPS : GENERAL_MODE_TIPS,
)
const canvasWrapRef = ref(null)
const { panelWrapStyle } = useMatchedPanelHeight(canvasWrapRef, isRunning)

/* ---- 校准引导 ---- */
const isShotMode = computed(() => ['spot_shooting', 'free_throw'].includes(selectedMode.value))
const showCalibration = computed(() =>
  shouldShowCalibrationOverlay({
    isRunning: isRunning.value,
    isShotMode: isShotMode.value,
    calibration: frameData.calibration,
  }),
)
const calibrationProgress = computed(() => {
  if (!showCalibration.value) return 100
  const { phase, confirmStartedAt, detectStartedAt } = frameData.calibration
  if (phase === 'confirming' && confirmStartedAt > 0) {
    return Math.min(99, Math.round(((performance.now() - confirmStartedAt) / 1500) * 100))
  }
  if (phase === 'detecting' && detectStartedAt > 0) {
    return Math.min(40, Math.round(((performance.now() - detectStartedAt) / 8000) * 40))
  }
  return 0
})

function onCalibrationConfirm() {
  confirmCalibration()
}
function onCalibrationManual() {
  manualCalibration()
}
function onCalibrationRecalibrate() {
  recalibrate()
}
function onCalibrationSkip() {
  skipCalibration()
}
function onManualHoopSet(pos) {
  setManualHoop(pos)
}

/* ---- 训练中篮筐拖动 ---- */
const isHoopDraggable = computed(() =>
  isRunning.value
  && isShotMode.value
  && !showCalibration.value
  && frameData.calibration.phase === 'calibrated'
)
const currentHoopBox = computed(() =>
  frameData.rim_box || frameData.calibration.hoopPosition || null
)
function onDragHoopUpdate(pos) {
  setManualHoop(pos)
}

function onTogglePoseOverlay(visible) {
  setPoseOverlayVisible(visible)
}

/* ---- 音频反馈引擎 ---- */
const audioEngine = createTrainingAudio()
const audioMuted = ref(audioEngine.isMuted())
const audioVolume = ref(audioEngine.getVolume() * 100)

function toggleMute() {
  audioMuted.value = !audioMuted.value
  audioEngine.setMuted(audioMuted.value)
}
function onVolumeChange(val) {
  audioEngine.setVolume(val / 100)
}

/* ---- 得分记录 + 称号 + 冠军动画 ---- */
const recordRefreshKey = ref(0)
const recordResult = ref(null)     // { isNewRecord, previousBest, currentBest, recordId }
const currentTitle = ref(null)     // 当前获得的称号
const titleUpgraded = ref(false)   // 是否解锁了新称号
const showChampion = ref(false)    // 冠军动画是否显示
const showSharePoster = ref(false) // 分享海报弹窗

function applyRouteTrainingPreset(query) {
  if (isRunning.value) return

  if (TRAINING_MODE_ORDER.includes(query.mode)) {
    selectedMode.value = query.mode
  }

  const routeDifficulty = Number(query.difficulty)
  if (Number.isInteger(routeDifficulty) && routeDifficulty >= 1 && routeDifficulty <= 3) {
    difficulty.value = routeDifficulty
  }
}

// 监听 summary 出现 → 异步保存记录 + 音效
watch(showSummary, async (val) => {
  if (!val || !summary.value) return

  audioEngine.play('session_end')

  const mode = selectedMode.value || 'free_practice'
  const oldBest = getBestRecord(mode)?.score || 0
  const titleKey = getTitle(mode, summary.value.score)?.key || null

  // 保存记录（async: API + localStorage 双写）
  recordResult.value = await saveTrainingRecord(mode, summary.value, titleKey)
  recordRefreshKey.value++

  const completionResult = await syncTrainingCompletion(recordResult.value.recordId, mode, route.query)
  if (completionResult.planCompleted) {
    router.replace({
      query: {
        ...route.query,
        planId: undefined,
        day: undefined,
      },
    }).catch(() => {})
  }
  if (completionResult.messages.length) {
    ElMessage.success(completionResult.messages.join('，'))
  }

  // 计算称号
  currentTitle.value = getTitle(mode, recordResult.value.currentBest)
  const upgrade = checkTitleUpgrade(mode, oldBest, summary.value.score)
  titleUpgraded.value = upgrade.unlocked

  // 音效: 破纪录 / 称号提升
  if (recordResult.value.isNewRecord && summary.value.score > 0) {
    audioEngine.play('new_record')
  }
  if (upgrade.unlocked) {
    setTimeout(() => audioEngine.play('title_upgrade'), 400)
  }

  // 如果破纪录 → 延迟显示冠军动画
  if (recordResult.value.isNewRecord && summary.value.score > 0) {
    setTimeout(() => {
      showSummary.value = false
      showChampion.value = true
    }, 1200)
  }
})

/* ---- 训练中音效: 命中 + 连击 ---- */
let _prevCombo = 0
watch(() => frameData.hit_target_id, (id) => {
  if (id != null && isRunning.value) {
    audioEngine.play('target_hit')
  }
})
watch(() => frameData.state.last_shot_result, (result, prevResult) => {
  if (!isRunning.value || !result || result === prevResult) return
  audioEngine.play(result === 'make' ? 'target_hit' : 'miss')
})
watch(() => frameData.state.ball_tracking_status, (status, prevStatus) => {
  if (!isRunning.value || !status) return
  if (status === 'lost' && prevStatus && prevStatus !== 'lost') {
    audioEngine.play('tracking_lost')
  }
})
watch(() => frameData.state.combo, (combo) => {
  if (!isRunning.value || combo == null) return
  const c = Number(combo)
  if (c >= 10 && _prevCombo < 10) audioEngine.play('combo_10')
  else if (c >= 5 && _prevCombo < 5) audioEngine.play('combo_5')
  else if (c >= 3 && _prevCombo < 3) audioEngine.play('combo_3')
  _prevCombo = c
})
watch(() => frameData.state.ball_in_control, (controlled, prevControlled) => {
  if (!isRunning.value) return
  if (controlled && !prevControlled) {
    audioEngine.play('ball_controlled')
  }
})

/** 开始训练按钮: 初始化音频 → 播放开始音效 → 启动训练 */
function onStartClick() {
  audioEngine.init()
  _prevCombo = 0
  audioEngine.play('session_start')
  startTraining()
}

function closeChampion() {
  showChampion.value = false
}

const summaryTitle = computed(() => {
  if (!summary.value || !selectedMode.value) return null
  return getTitle(selectedMode.value, summary.value.score)
})

const summaryNextTitle = computed(() => {
  if (!summary.value || !selectedMode.value) return { nextTitle: null, scoreNeeded: 0 }
  return getNextTitle(selectedMode.value, summary.value.score)
})

/* ---- Agent 接线 ---- */
const poseTrainingContext = createPoseTrainingPageContext({
  rootRef: pageRootRef,
  selectedMode,
  isRunning,
  connecting,
  showSummary,
  summary,
  startTraining,
  stopTraining
})

onMounted(() => {
  registerAgentPageContext('pose-training', poseTrainingContext)
  // 页面加载时静默同步服务端记录 + 清空离线队列
  applyRouteTrainingPreset(route.query)
  syncFromServer().catch(() => {})
  flushPendingUploads().catch(() => {})
})

watch(() => route.query, (query) => {
  applyRouteTrainingPreset(query)
}, { deep: true })

onUnmounted(() => {
  cleanup()
  audioEngine.destroy()
  unregisterAgentPageContext('pose-training')
})
</script>

<style scoped lang="scss">
.training-page {
  min-height: 100vh;
}

.training-header {
  margin-bottom: 26px;
}

.training-header__title {
  display: flex;
  align-items: flex-start;
}

.training-header__copy {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 14px;
}

.training-header__desc {
  max-width: 720px;
  margin: 0;
  font-size: 14px;
  line-height: 1.75;
  color: #64748b;
}

.training-page .feature-content {
  width: 100%;
  max-width: 1460px;
  margin: 0 auto;
}

.config-card {
  position: relative;
  max-width: 1320px;
  margin: 0 auto;
  overflow: hidden;
  border-radius: 34px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.96), rgba(241, 245, 249, 0.92));
  box-shadow:
    0 28px 58px rgba(15, 23, 42, 0.14),
    0 8px 20px rgba(148, 163, 184, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(14px);
}

.config-card::before {
  content: "";
  position: absolute;
  top: -72px;
  left: -48px;
  width: 240px;
  height: 240px;
  border-radius: 999px;
  background: radial-gradient(circle, rgba(59, 130, 246, 0.18), rgba(59, 130, 246, 0));
  pointer-events: none;
}

.config-card::after {
  content: "";
  position: absolute;
  right: -120px;
  bottom: -140px;
  width: 320px;
  height: 320px;
  border-radius: 999px;
  background: radial-gradient(circle, rgba(251, 113, 133, 0.16), rgba(251, 113, 133, 0));
  pointer-events: none;
}

.config-card :deep(.el-card__body) {
  position: relative;
  padding: 0;
}

.config-shell {
  display: grid;
  grid-template-columns: minmax(280px, 0.78fr) minmax(0, 1.22fr);
  min-height: 540px;
}

.config-hero {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 16px;
  padding: 28px 28px 24px 32px;
  color: #0f172a;
  background:
    radial-gradient(circle at top left, rgba(59, 130, 246, 0.2), transparent 30%),
    radial-gradient(circle at bottom left, rgba(125, 211, 252, 0.18), transparent 34%),
    linear-gradient(160deg, #eaf3ff 0%, #f4f9ff 46%, #ffffff 100%);
}

.config-hero::after {
  content: "";
  position: absolute;
  inset: 18px;
  border-radius: 28px;
  border: 1px solid rgba(148, 163, 184, 0.16);
  pointer-events: none;
}

.config-hero > * {
  position: relative;
  z-index: 1;
}

.config-hero__eyebrow {
  margin: 0;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.24em;
  color: rgba(37, 99, 235, 0.84);
}

.config-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 0;
}

.config-kicker {
  margin: 0 0 8px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.2em;
  color: #64748b;
}

.config-title {
  margin: 0;
  font-size: clamp(1.8rem, 3vw, 2.6rem);
  font-weight: 900;
  color: #0f172a;
  letter-spacing: 0.02em;
  line-height: 1.04;
}

.config-desc {
  margin: 0;
  max-width: 480px;
  font-size: 13px;
  line-height: 1.7;
  color: #475569;
}

.config-points {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.config-point {
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr);
  gap: 14px;
  align-items: flex-start;
  padding: 16px 18px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.68);
  border: 1px solid rgba(96, 165, 250, 0.16);
  box-shadow:
    0 10px 24px rgba(148, 163, 184, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
}

.config-point__index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 18px;
  background: linear-gradient(145deg, #2563eb, #1d4ed8);
  color: #eff6ff;
  font-size: 20px;
  font-weight: 900;
  letter-spacing: 0;
  box-shadow: 0 14px 26px rgba(37, 99, 235, 0.28);
}

.config-point strong {
  display: block;
  font-size: 15px;
  font-weight: 800;
  color: #0f172a;
}

.config-point p {
  margin: 6px 0 0;
  font-size: 13px;
  line-height: 1.75;
  color: #64748b;
}

.config-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.config-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 8px 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.74);
  border: 1px solid rgba(96, 165, 250, 0.16);
  color: #1d4ed8;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.config-panel {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 18px;
  padding: 28px 28px 24px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(248, 250, 252, 0.94));
}

.config-focus {
  flex-shrink: 0;
  max-width: 320px;
  padding: 14px 16px;
  border-radius: 18px;
  border: 1px solid rgba(148, 163, 184, 0.16);
  background: rgba(255, 255, 255, 0.72);
  box-shadow:
    0 12px 24px rgba(15, 23, 42, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 0.92);
}

.config-focus__label {
  display: block;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.16em;
  color: #94a3b8;
}

.config-focus__value {
  display: block;
  margin-top: 6px;
  font-size: 26px;
  font-weight: 900;
  line-height: 1.05;
  color: #0f172a;
}

.config-focus__desc {
  margin: 8px 0 0;
  font-size: 13px;
  line-height: 1.7;
  color: #64748b;
}

.mode-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14px 18px;
  padding: 4px 0 0;
}

.mode-card {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  min-height: 158px;
  padding: 14px 14px;
  border-radius: 18px;
  border: 1px solid rgba(148, 163, 184, 0.16);
  background:
    radial-gradient(circle at top right, rgba(59, 130, 246, 0.08), transparent 28%),
    linear-gradient(155deg, rgba(255, 255, 255, 0.98), rgba(248, 250, 252, 0.96) 55%, rgba(241, 245, 249, 0.92) 100%);
  text-align: left;
  cursor: pointer;
  transition: transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease;
  box-shadow:
    0 8px 18px rgba(15, 23, 42, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 0.92);

  &::before {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.45), transparent 34%);
    pointer-events: none;
  }

  &:hover {
    border-color: rgba(37, 99, 235, 0.2);
    transform: translateY(-3px);
    box-shadow: 0 14px 28px rgba(15, 23, 42, 0.1);
  }

  &.active {
    border-color: rgba(239, 68, 68, 0.24);
    background:
      radial-gradient(circle at top right, rgba(251, 113, 133, 0.18), transparent 32%),
      linear-gradient(155deg, rgba(255, 247, 237, 0.98), rgba(255, 241, 242, 0.97) 54%, rgba(254, 226, 226, 0.94) 100%);
    box-shadow:
      0 10px 24px rgba(239, 68, 68, 0.1),
      inset 0 1px 0 rgba(255, 255, 255, 0.94);
  }
}

.mode-card__top,
.mode-card__footer {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.mode-card__top {
  align-items: flex-start;
  margin-bottom: 6px;
}

.mode-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 30px;
  height: 30px;
  padding: 0 8px;
  border-radius: 10px;
  border: 1px solid rgba(148, 163, 184, 0.16);
  background: rgba(255, 255, 255, 0.72);
  color: #64748b;
  font-size: 14px;
  font-weight: 900;
}

.mode-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border-radius: 16px;
  font-size: 22px;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.14);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.92),
    0 6px 14px rgba(15, 23, 42, 0.06);
}

.mode-copy {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
}

.mode-name {
  font-size: 15px;
  font-weight: 900;
  color: #0f172a;
  line-height: 1.15;
}

.mode-desc {
  font-size: 11.5px;
  line-height: 1.5;
  color: #475569;
}

.mode-card__footer {
  margin-top: auto;
  padding-top: 6px;
}

.mode-card__hint {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #64748b;
}

.mode-card__arrow {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.06);
  color: #0f172a;
  font-size: 18px;
  transition: transform 0.22s ease, background 0.22s ease, color 0.22s ease;
}

.mode-card:hover .mode-card__arrow {
  transform: translate(2px, -2px);
}

.mode-card.active .mode-card__hint {
  color: #b91c1c;
}

.mode-card.active .mode-card__arrow {
  background: linear-gradient(135deg, #ef4444, #b91c1c);
  color: #fff5f5;
}

.config-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 20px 22px;
  border-radius: 26px;
  border: 1px solid rgba(148, 163, 184, 0.14);
  background:
    linear-gradient(155deg, rgba(248, 250, 252, 0.98), rgba(241, 245, 249, 0.94));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.94),
    0 14px 26px rgba(15, 23, 42, 0.04);
}

.config-row__copy {
  max-width: 460px;
}

.config-row__eyebrow {
  display: inline-flex;
  margin-bottom: 8px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.18em;
  color: #94a3b8;
}

.config-row__copy p {
  margin: 0;
  font-size: 14px;
  line-height: 1.75;
  color: #475569;
}

.config-row__actions {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-shrink: 0;
}

.audio-control {
  display: flex;
  align-items: center;
  gap: 8px;
}

.audio-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.18);
  font-size: 18px;
  cursor: pointer;
  transition: background 0.2s ease, transform 0.2s ease;
  user-select: none;
}
.audio-toggle:hover {
  background: rgba(255, 255, 255, 0.9);
  transform: scale(1.06);
}

.audio-slider {
  width: 80px;
}
.audio-slider :deep(.el-slider__runway) {
  height: 4px;
  border-radius: 2px;
}
.audio-slider :deep(.el-slider__button) {
  width: 14px;
  height: 14px;
}

.training-layout {
  display: flex;
  justify-content: flex-start;
  gap: 18px;
  align-items: flex-start;
}

.canvas-wrap {
  position: relative;
  display: flex;
  flex-direction: column;
  flex: 0 1 760px;
  width: min(100%, 760px);
  min-width: 0;
}

.canvas-wrap--wide {
  flex-basis: 1110px;
  width: min(100%, 1110px);
}

.hidden-video {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
  overflow: hidden;
}

.canvas-actions {
  margin-top: 14px;
  text-align: center;
}

.panel-wrap {
  width: 304px;
  flex-shrink: 0;
  display: flex;
  min-height: 0;
  overflow: hidden;
}

.config-row :deep(.el-button) {
  min-width: 170px;
  height: 54px;
  border: 1px solid rgba(148, 163, 184, 0.24);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  color: #0f172a;
  box-shadow:
    0 16px 28px rgba(15, 23, 42, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.92);
  font-weight: 800;
  transition: transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease;
}

.config-row :deep(.el-button:hover) {
  transform: translateY(-1px);
  border-color: rgba(37, 99, 235, 0.24);
  box-shadow:
    0 18px 30px rgba(15, 23, 42, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.94);
}

.config-row :deep(.training-start-btn.el-button) {
  --el-button-bg-color: #2563eb;
  --el-button-border-color: #1d4ed8;
  --el-button-text-color: #eff6ff;
  --el-button-hover-bg-color: #1d4ed8;
  --el-button-hover-border-color: #1e40af;
  --el-button-hover-text-color: #ffffff;
  --el-button-active-bg-color: #1e3a8a;
  --el-button-active-border-color: #1e3a8a;
  --el-button-active-text-color: #ffffff;
  position: relative;
  isolation: isolate;
  overflow: visible !important;
  min-width: 208px;
  height: 58px;
  padding: 0 34px;
  border: 1px solid rgba(37, 99, 235, 0.96) !important;
  border-radius: 999px;
  background: linear-gradient(135deg, #2563eb, #1d4ed8) !important;
  color: #eff6ff !important;
  font-size: 15px;
  font-weight: 900;
  text-transform: none;
  letter-spacing: 0.04em;
  text-shadow: none;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.18),
    0 14px 28px rgba(37, 99, 235, 0.34),
    0 0 0 1px rgba(96, 165, 250, 0.28) !important;
}

.config-row :deep(.training-start-btn.el-button::after) {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: 999px;
  background: radial-gradient(circle at center, rgba(96, 165, 250, 0.38), rgba(37, 99, 235, 0.08));
  transition: transform 0.4s ease, opacity 0.4s ease;
}

.config-row :deep(.training-start-btn.el-button:hover) {
  transform: translateY(-3px);
  background: linear-gradient(135deg, #3b82f6, #1d4ed8) !important;
  color: #ffffff !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.24),
    0 18px 34px rgba(37, 99, 235, 0.4),
    0 0 0 1px rgba(147, 197, 253, 0.34) !important;
}

.config-row :deep(.training-start-btn.el-button:hover::after) {
  transform: scaleX(1.18) scaleY(1.32);
  opacity: 0;
}

.config-row :deep(.training-start-btn.el-button:active) {
  transform: translateY(-1px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.18),
    0 8px 16px rgba(37, 99, 235, 0.28) !important;
}

.config-row :deep(.training-start-btn.el-button .el-icon),
.config-row :deep(.training-start-btn.el-button .el-button__loading) {
  color: currentColor;
}

.canvas-actions :deep(.el-button) {
  min-width: 124px;
  height: 44px;
  border: 1px solid rgba(239, 68, 68, 0.2);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  color: #b91c1c;
  box-shadow:
    0 14px 24px rgba(15, 23, 42, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.92);
  font-weight: 800;
}

.canvas-actions :deep(.el-button:hover) {
  transform: translateY(-1px);
  box-shadow:
    0 18px 28px rgba(15, 23, 42, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.94);
}

.training-page :deep(.el-dialog__headerbtn) {
  top: 18px;
  right: 18px;
  width: 38px;
  height: 38px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.22);
  background: rgba(248, 250, 252, 0.94);
  box-shadow:
    0 10px 22px rgba(15, 23, 42, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.94);
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.training-page :deep(.el-dialog__headerbtn:hover) {
  transform: translateY(-1px);
  border-color: rgba(37, 99, 235, 0.24);
  background: rgba(239, 246, 255, 0.98);
  box-shadow:
    0 14px 26px rgba(15, 23, 42, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.98);
}

.training-page :deep(.el-dialog__headerbtn .el-dialog__close) {
  color: #475569;
  font-size: 16px;
  font-weight: 800;
}

/* 璁粌鎬荤粨寮圭獥 */
.summary-content {
  text-align: center;
  padding: 10px 0;
}

.summary-score {
  font-size: 56px;
  font-weight: 800;
  color: #22c55e;
}

.summary-label {
  font-size: 14px;
  color: #64748b;
  margin-bottom: 8px;
}

.summary-title-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-bottom: 6px;
}

.summary-title-icon {
  font-size: 22px;
}

.summary-title-label {
  font-size: 17px;
  font-weight: 700;
}

.summary-record {
  margin-bottom: 8px;
}

.record-badge {
  display: inline-block;
  background: linear-gradient(135deg, #f59e0b, #ef4444);
  color: #fff;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.12em;
  padding: 3px 14px;
  border-radius: 16px;
  animation: record-pulse 1.2s ease-in-out infinite;
}

@keyframes record-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.35); }
  50% { box-shadow: 0 0 0 6px rgba(245, 158, 11, 0); }
}

.summary-next-title {
  font-size: 12px;
  color: #94a3b8;
  margin-bottom: 14px;
}


.summary-stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.ss-item {
  padding: 10px;
  border-radius: 8px;
  background: #f8fafc;
  span { display: block; font-size: 12px; color: #94a3b8; }
  strong { font-size: 18px; color: #1e293b; }
}

@media (max-width: 768px) {
  .training-header__copy {
    padding-top: 8px;
  }

  .training-page .feature-content {
    max-width: none;
  }

  .config-shell {
    grid-template-columns: 1fr;
    min-height: auto;
  }

  .config-hero,
  .config-panel {
    padding: 28px 22px;
  }

  .config-head {
    flex-direction: column;
  }

  .config-focus {
    max-width: none;
    width: 100%;
  }

  .mode-grid {
    grid-template-columns: 1fr;
  }

  .config-row {
    flex-direction: column;
    align-items: stretch;
  }

  .config-row__copy {
    max-width: none;
  }

  .config-row :deep(.el-button),
  .config-row :deep(.training-start-btn.el-button) {
    width: 100%;
    min-width: 0;
  }

  .training-layout {
    flex-direction: column;
  }

  .panel-wrap {
    width: 100%;
  }
}

@media (max-width: 1180px) {
  .config-shell {
    grid-template-columns: 1fr;
  }

  .config-hero {
    padding: 36px 32px 28px;
  }

  .config-panel {
    padding: 32px;
  }
}

@media (max-width: 960px) {
  .mode-grid {
    grid-template-columns: 1fr;
  }

  .config-head {
    flex-direction: column;
  }

  .config-focus {
    max-width: none;
    width: 100%;
  }

  .config-row {
    flex-direction: column;
    align-items: stretch;
  }

  .training-layout {
    flex-direction: column;
  }

  .panel-wrap {
    width: 100%;
  }
}

.capture-tips {
  list-style: none;
  margin: 8px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.capture-tip {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  line-height: 1.6;
  color: #475569;
}

.capture-tip__icon {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: rgba(59, 130, 246, 0.1);
  color: #2563eb;
  font-size: 12px;
}

.summary-footer-actions {
  display: flex;
  gap: 10px;
  justify-content: center;
  flex-wrap: wrap;
}

.summary-breakdown {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid rgba(148, 163, 184, 0.15);
}

.sb-title {
  font-size: 12px;
  font-weight: 700;
  color: #64748b;
  margin-bottom: 10px;
  letter-spacing: 0.06em;
}

.sb-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sb-item {
  display: grid;
  grid-template-columns: 80px 1fr 32px;
  align-items: center;
  gap: 8px;
}

.sb-label {
  font-size: 12px;
  color: #475569;
}

.sb-bar {
  height: 6px;
  border-radius: 3px;
  background: rgba(148, 163, 184, 0.15);
  overflow: hidden;
}

.sb-fill {
  height: 100%;
  border-radius: 3px;
  background: linear-gradient(90deg, #22c55e, #16a34a);
  transition: width 0.5s ease;
}

.sb-fill--blue { background: linear-gradient(90deg, #3b82f6, #2563eb); }
.sb-fill--purple { background: linear-gradient(90deg, #8b5cf6, #7c3aed); }
.sb-fill--green { background: linear-gradient(90deg, #22c55e, #16a34a); }
.sb-fill--amber { background: linear-gradient(90deg, #f59e0b, #d97706); }

.sb-val {
  font-size: 12px;
  font-weight: 700;
  color: #0f172a;
  text-align: right;
}
</style>

<!-- 鏆楄壊涓婚 -->
<style lang="scss">
.dark, html.dark {
  .training-page { background: var(--bs-bg-darkest) !important; }
  .training-page .training-header__desc {
    color: var(--bs-text-secondary) !important;
  }
  .training-page .config-card,
  .training-page .config-card.el-card {
    background:
      radial-gradient(circle at top right, rgba(248, 113, 113, 0.14), transparent 28%),
      linear-gradient(155deg, rgba(10, 10, 12, 0.98), rgba(22, 8, 10, 0.96)) !important;
    border-color: rgba(153, 27, 27, 0.34) !important;
    box-shadow:
      0 28px 64px rgba(0, 0, 0, 0.42),
      inset 0 1px 0 rgba(255, 255, 255, 0.04),
      inset 0 -24px 40px rgba(127, 29, 29, 0.14) !important;
  }
  .training-page .config-card::before {
    background: radial-gradient(circle, rgba(248, 113, 113, 0.2), rgba(248, 113, 113, 0)) !important;
  }
  .training-page .config-card::after {
    background: radial-gradient(circle, rgba(127, 29, 29, 0.32), rgba(127, 29, 29, 0)) !important;
  }
  .training-page .el-dialog__headerbtn {
    border-color: rgba(153, 27, 27, 0.28) !important;
    background: rgba(17, 21, 27, 0.94) !important;
    box-shadow:
      0 14px 28px rgba(0, 0, 0, 0.28),
      inset 0 1px 0 rgba(255, 255, 255, 0.06) !important;
  }
  .training-page .el-dialog__headerbtn:hover {
    border-color: rgba(248, 113, 113, 0.34) !important;
    background: rgba(28, 34, 42, 0.98) !important;
  }
  .training-page .el-dialog__headerbtn .el-dialog__close {
    color: #f8fafc !important;
  }
  .training-page .config-hero {
    background:
      radial-gradient(circle at top left, rgba(248, 113, 113, 0.18), transparent 28%),
      radial-gradient(circle at bottom left, rgba(127, 29, 29, 0.24), transparent 32%),
      linear-gradient(160deg, rgba(10, 10, 12, 0.98), rgba(24, 9, 12, 0.98) 46%, rgba(52, 14, 18, 0.94) 100%) !important;
  }
  .training-page .config-hero__eyebrow,
  .training-page .config-kicker,
  .training-page .config-row__eyebrow {
    color: #fca5a5 !important;
  }
  .training-page .config-desc {
    color: rgba(226, 232, 240, 0.8) !important;
  }
  .training-page .config-point {
    background: rgba(15, 15, 18, 0.46) !important;
    border-color: rgba(248, 113, 113, 0.14) !important;
  }
  .training-page .config-point__index {
    background: linear-gradient(145deg, #ef4444, #991b1b) !important;
    box-shadow: 0 14px 26px rgba(127, 29, 29, 0.34) !important;
  }
  .training-page .config-point p {
    color: rgba(254, 226, 226, 0.74) !important;
  }
  .training-page .config-tag {
    background: rgba(248, 113, 113, 0.08) !important;
    border-color: rgba(248, 113, 113, 0.16) !important;
    color: #fee2e2 !important;
  }
  .training-page .config-panel {
    background:
      linear-gradient(180deg, rgba(14, 14, 18, 0.98), rgba(24, 10, 14, 0.96)) !important;
  }
  .training-page .config-focus {
    background: rgba(18, 18, 22, 0.84) !important;
    border-color: rgba(248, 113, 113, 0.18) !important;
    box-shadow:
      0 12px 24px rgba(0, 0, 0, 0.22),
      inset 0 1px 0 rgba(255, 255, 255, 0.04) !important;
  }
  .training-page .config-focus__label {
    color: rgba(252, 165, 165, 0.82) !important;
  }
  .training-page .config-focus__value {
    color: #fff7f7 !important;
  }
  .training-page .config-focus__desc {
    color: rgba(254, 226, 226, 0.72) !important;
  }
  .training-page .mode-card {
    background:
      radial-gradient(circle at top right, rgba(248, 113, 113, 0.14), transparent 34%),
      linear-gradient(145deg, rgba(14, 14, 18, 0.96), rgba(34, 10, 14, 0.94)) !important;
    border-color: rgba(248, 113, 113, 0.2) !important;
    box-shadow:
      0 18px 34px rgba(0, 0, 0, 0.28),
      inset 0 1px 0 rgba(255, 255, 255, 0.05),
      inset 0 -18px 30px rgba(127, 29, 29, 0.12) !important;
  }
  .training-page .mode-card::before {
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.03), transparent 34%) !important;
  }
  .training-page .mode-card:hover {
    border-color: rgba(248, 113, 113, 0.34) !important;
    box-shadow:
      0 22px 38px rgba(0, 0, 0, 0.34),
      0 0 0 1px rgba(127, 29, 29, 0.18),
      inset 0 1px 0 rgba(255, 255, 255, 0.06),
      inset 0 -20px 34px rgba(127, 29, 29, 0.16) !important;
  }
  .training-page .mode-index {
    background: rgba(127, 29, 29, 0.16) !important;
    border-color: rgba(248, 113, 113, 0.22) !important;
    color: #fecaca !important;
  }
  .training-page .mode-icon {
    background: linear-gradient(145deg, rgba(52, 16, 20, 0.92), rgba(18, 18, 22, 0.98)) !important;
    color: #fff5f5 !important;
    border-color: rgba(248, 113, 113, 0.24) !important;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.06),
      0 10px 20px rgba(127, 29, 29, 0.2) !important;
  }
  .training-page .mode-name { color: var(--bs-text-primary) !important; }
  .training-page .mode-desc { color: rgba(226, 232, 240, 0.72) !important; }
  .training-page .mode-card__hint {
    color: rgba(252, 165, 165, 0.76) !important;
  }
  .training-page .mode-card__arrow {
    background: rgba(127, 29, 29, 0.22) !important;
    color: #fee2e2 !important;
  }
  .training-page .mode-card.active {
    border-color: rgba(252, 165, 165, 0.58) !important;
    background:
      radial-gradient(circle at top right, rgba(252, 165, 165, 0.24), transparent 38%),
      linear-gradient(145deg, rgba(28, 8, 10, 0.98), rgba(75, 11, 18, 0.92)) !important;
    box-shadow:
      0 24px 42px rgba(69, 10, 10, 0.38),
      0 0 0 1px rgba(248, 113, 113, 0.18),
      inset 0 1px 0 rgba(255, 255, 255, 0.08),
      inset 0 -24px 34px rgba(127, 29, 29, 0.22) !important;
  }
  .training-page .mode-card.active .mode-icon {
    background: linear-gradient(145deg, rgba(127, 29, 29, 0.9), rgba(42, 14, 18, 0.96)) !important;
    border-color: rgba(254, 202, 202, 0.3) !important;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.08),
      0 12px 24px rgba(127, 29, 29, 0.28) !important;
  }
  .training-page .mode-card.active .mode-name {
    color: #fff7f7 !important;
  }
  .training-page .mode-card.active .mode-desc,
  .training-page .mode-card.active .mode-card__hint {
    color: rgba(254, 226, 226, 0.84) !important;
  }
  .training-page .mode-card.active .mode-card__arrow {
    background: linear-gradient(135deg, #ef4444, #991b1b) !important;
    color: #ffffff !important;
  }
  .training-page .config-row {
    background: linear-gradient(155deg, rgba(12, 12, 16, 0.96), rgba(30, 10, 14, 0.94)) !important;
    border-color: rgba(248, 113, 113, 0.18) !important;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.04),
      0 14px 26px rgba(0, 0, 0, 0.2) !important;
  }
  .training-page .config-row__copy p {
    color: rgba(254, 226, 226, 0.76) !important;
  }
  .training-page .audio-toggle {
    background: rgba(127, 29, 29, 0.16) !important;
    border-color: rgba(248, 113, 113, 0.22) !important;
  }
  .training-page .audio-toggle:hover {
    background: rgba(127, 29, 29, 0.28) !important;
  }
  .training-page .audio-slider :deep(.el-slider__runway) {
    background: rgba(127, 29, 29, 0.22) !important;
  }
  .training-page .audio-slider :deep(.el-slider__bar) {
    background: #ef4444 !important;
  }
  .training-page .audio-slider :deep(.el-slider__button) {
    border-color: #ef4444 !important;
  }
  .training-page .config-row .el-button {
    background: rgba(15, 23, 42, 0.82) !important;
    color: #f8fafc !important;
    border-color: rgba(71, 85, 105, 0.42) !important;
  }
  .training-page .config-row .training-start-btn.el-button {
    --el-button-bg-color: #b91c1c;
    --el-button-border-color: #ef4444;
    --el-button-text-color: #fff5f5;
    --el-button-hover-bg-color: #dc2626;
    --el-button-hover-border-color: #f87171;
    --el-button-hover-text-color: #ffffff;
    --el-button-active-bg-color: #991b1b;
    --el-button-active-border-color: #b91c1c;
    --el-button-active-text-color: #ffffff;
    border: 1px solid rgba(248, 113, 113, 0.92) !important;
    background:
      linear-gradient(135deg, #dc2626, #7f1d1d) !important;
    color: #fff7f7 !important;
    text-shadow: none !important;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.18),
      0 16px 32px rgba(127, 29, 29, 0.42),
      0 0 0 1px rgba(248, 113, 113, 0.32) !important;
  }
  .training-page .config-row .training-start-btn.el-button::after {
    background: radial-gradient(circle at center, rgba(248, 113, 113, 0.42), rgba(127, 29, 29, 0.1)) !important;
  }
  .training-page .config-row .training-start-btn.el-button:hover {
    background: linear-gradient(135deg, #ef4444, #991b1b) !important;
    color: #ffffff !important;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.2),
      0 18px 34px rgba(127, 29, 29, 0.48),
      0 0 0 1px rgba(252, 165, 165, 0.34) !important;
  }
  .training-page .config-row .training-start-btn.el-button:active {
    transform: translateY(-1px) !important;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.16),
      0 8px 16px rgba(127, 29, 29, 0.32) !important;
  }
  .training-page .canvas-actions .el-button {
    background: rgba(15, 23, 42, 0.82) !important;
    color: #fecaca !important;
    border-color: rgba(239, 68, 68, 0.28) !important;
  }
  .training-page .stat-item {
    background: var(--bs-bg-dark-hover) !important;
    .stat-val { color: var(--bs-text-primary) !important; }
    .stat-lbl { color: var(--bs-text-secondary) !important; }
  }
  .training-page .elapsed-time { color: var(--bs-text-primary) !important; }
  .training-page .stat-label { color: var(--bs-text-secondary) !important; }
  .training-page .ss-item {
    background: var(--bs-bg-dark-hover) !important;
    span { color: var(--bs-text-secondary) !important; }
    strong { color: var(--bs-text-primary) !important; }
  }
  .training-page .summary-score { color: #22c55e !important; }
  .training-page .summary-label { color: var(--bs-text-secondary) !important; }
}
</style>

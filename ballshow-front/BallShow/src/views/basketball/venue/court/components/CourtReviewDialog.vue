<template>
  <el-dialog
    v-model="visible"
    class="court-review-dialog"
    width="min(1240px, calc(100vw - 32px))"
    top="4vh"
    :show-close="false"
    append-to-body
    destroy-on-close
  >
    <template #header>
      <div class="review-header">
        <div class="review-header__copy">
          <p class="review-eyebrow">MATCH REVIEW WORKSPACE</p>
          <h2 class="review-title">比赛视频复盘</h2>
          <p class="review-desc">{{ headerDescription }}</p>
        </div>
        <div class="review-header__tag-slot">
          <el-tag round effect="plain" type="info" class="review-header__tag">AI 复盘工作台</el-tag>
        </div>
        <button type="button" class="review-close-btn" aria-label="关闭复盘弹窗" @click="visible = false">
          <el-icon><Close /></el-icon>
        </button>
      </div>
    </template>

    <div class="review-workspace">
      <section class="review-sidebar">
        <div class="review-sidebar__head">
          <div>
            <span class="review-panel__eyebrow">上传与控制</span>
            <h3 class="review-panel__title">复盘设置</h3>
          </div>
          <el-tooltip content="重置当前复盘" placement="top">
            <el-button circle class="review-reset-btn" :disabled="loading" @click="resetWorkspace">
              <el-icon><RefreshRight /></el-icon>
            </el-button>
          </el-tooltip>
        </div>

        <div class="review-sidebar__section review-sidebar__section--spotlight">
          <p class="review-sidebar__label">比赛视频</p>
          <input
            ref="pickerRef"
            class="review-upload__input"
            type="file"
            accept="video/*"
            @change="handleFileChange"
          >
          <div class="review-upload__control">
            <el-button type="primary" class="review-primary-btn review-picker-btn" :disabled="loading" @click="openPicker">
              {{ pickerButtonText }}
            </el-button>
          </div>
          <p class="review-upload__file" :class="{ 'is-selected': Boolean(selectedFileName) }">
            {{ selectedFileName || '支持常见视频格式，建议上传完整回合。' }}
          </p>
        </div>

        <div class="review-sidebar__section">
          <p class="review-sidebar__label">分析参数</p>
          <div class="review-field-grid">
            <label class="review-field">
              <span>场地类型</span>
              <el-select v-model="form.courtType" :disabled="loading">
                <el-option label="室内" value="indoor" />
                <el-option label="室外" value="outdoor" />
              </el-select>
            </label>
            <label class="review-field">
              <span>篮筐朝向</span>
              <el-select v-model="form.courtSide" :disabled="loading">
                <el-option label="自动" value="auto" />
                <el-option label="左侧" value="left" />
                <el-option label="右侧" value="right" />
              </el-select>
            </label>
            <label class="review-field">
              <span>抽帧间隔</span>
              <el-input-number v-model="form.frameInterval" :min="1" :max="10" :disabled="loading" />
            </label>
            <div class="review-field review-field--status">
              <span>任务状态</span>
              <div class="review-status review-status--inline" :class="`is-${statusTone}`">
                <div class="review-status__head">
                  <FlipTextChip
                    class="review-status-chip"
                    :class="`review-status-chip--${statusTone}`"
                    :text="statusTitle"
                    variant="soft"
                    size="sm"
                  />
                  <span v-if="loading" class="review-elapsed">已耗时 {{ elapsedText }}</span>
                </div>
                <span v-if="statusText" class="review-status__text">{{ statusText }}</span>
                <el-progress
                  v-if="loading"
                  :percentage="progressPercent"
                  :stroke-width="8"
                  :show-text="false"
                  class="review-progress"
                />
              </div>
            </div>
          </div>
        </div>

        <div v-if="resultLinks.length" class="review-sidebar__section">
          <p class="review-sidebar__label">结果链接</p>
          <div class="review-link-stack">
            <a
              v-for="item in resultLinks"
              :key="item.label"
              class="review-link-chip"
              :href="item.href"
              target="_blank"
              rel="noreferrer"
            >
              <span class="review-link-chip__label">{{ item.label }}</span>
              <span class="review-link-chip__action">打开</span>
            </a>
          </div>
        </div>

        <div class="review-sidebar__footer">
          <div class="review-footer__meta">
            <div class="review-scoring">
              <label
                :for="scoringToggleId"
                class="review-scoring-toggle reduceMotionToggle st-reduceMotionToggleBtn"
                :class="{ 'is-disabled': loading }"
              >
                <input
                  :id="scoringToggleId"
                  v-model="form.enableScoring"
                  class="review-scoring-toggle__input reduceMotionToggleInput"
                  type="checkbox"
                  :disabled="loading"
                >
                <svg
                  stroke-width="0"
                  stroke="currentColor"
                  fill="currentColor"
                  viewBox="0 0 18 18"
                  height="18"
                  width="18"
                  aria-hidden="true"
                >
                  <mask :id="scoringMaskId">
                    <rect fill="white" height="18" width="18" />
                    <line
                      x1="11.8"
                      y1="1.8"
                      x2="6.4"
                      y2="16.2"
                      class="line line--mask"
                    />
                  </mask>
                  <line
                    x1="11.8"
                    y1="1.8"
                    x2="6.4"
                    y2="16.2"
                    class="line line--visible"
                  />
                  <g :mask="`url(#${scoringMaskId})`">
                    <circle
                      style="--_toCenterXOffset: 5.76px; --_appearOffset: -.1s;"
                      fill="none"
                      stroke-width=".1"
                      r="2.95"
                      cy="9"
                      cx="3.24"
                      class="ballTrace"
                    />
                    <circle
                      style="--_toCenterXOffset: 3px; --_appearOffset: .02s;"
                      fill="none"
                      stroke-width=".2"
                      r="2.9"
                      cy="9"
                      cx="6"
                      class="ballTrace"
                    />
                    <circle
                      style="--_toCenterXOffset: 0px; --_appearOffset: .07s;"
                      fill="none"
                      stroke-width=".3"
                      r="2.8"
                      cy="9"
                      cx="9"
                      class="ballTrace"
                    />
                    <circle
                      style="--_toCenterXOffset: -2.75px; --_appearOffset: .13s;"
                      fill="none"
                      stroke-width=".4"
                      r="2.75"
                      cy="9"
                      cx="11.75"
                      class="ballTrace"
                    />
                    <circle
                      style="--_toCenterXOffset: -5.7px;"
                      r="3"
                      cy="9"
                      cx="14.7"
                      class="ball"
                    />
                  </g>
                </svg>
              </label>
              <span class="review-scoring-toggle__text">计分开关</span>
              <span class="review-scoring-toggle__caption">
                {{ form.enableScoring ? '开启后补充进球统计' : '关闭后仅做跑位分析' }}
              </span>
            </div>
          </div>
          <el-button
            type="primary"
            class="review-primary-btn review-submit-btn"
            :loading="loading"
            :disabled="!selectedFile"
            @click="submitAnalysis"
          >
            {{ submitButtonText }}
          </el-button>
        </div>
      </section>

      <section class="review-stage" :class="{ 'review-stage--idle': !result && !loading }">
        <div class="review-stage__head">
          <div>
            <span class="review-panel__eyebrow">复盘舞台</span>
            <h3 class="review-panel__title">{{ activeMediaTitle }}</h3>
            <p class="review-stage__desc">{{ activeMediaDescription }}</p>
          </div>
        </div>

        <template v-if="result">
          <div class="review-stage__content">
            <div class="review-stage__toolbar">
              <div v-if="mediaTabOptions.length" class="review-stage-switch" role="tablist" aria-label="复盘媒体切换">
                <button
                  v-for="option in mediaTabOptions"
                  :key="String(option.value)"
                  type="button"
                  class="review-stage-switch__tab"
                  :class="{ 'is-active': activeMediaTab === option.value }"
                  role="tab"
                  :aria-label="option.label"
                  :aria-selected="activeMediaTab === option.value"
                  @click="activeMediaTab = option.value"
                >
                  {{ option.label }}
                </button>
              </div>
              <p class="review-stage__hint">{{ activeMediaHint }}</p>
            </div>

            <div class="review-stage__hero">
            <template v-if="activeMediaTab === 'movement'">
              <video
                v-if="resolvedDynamicReviewVideoUrl"
                :key="resolvedDynamicReviewVideoUrl"
                ref="dynamicVideoRef"
                :src="resolvedDynamicReviewVideoUrl"
                class="review-media"
                controls
                playsinline
                preload="metadata"
                @error="handleDynamicVideoError"
              />
              <div v-else class="review-media-fallback">
                <el-empty :image-size="64" description="本次结果未返回 2D 跑位复盘" />
              </div>
              <p v-if="dynamicVideoError" class="review-media-error">
                2D 跑位复盘加载失败，可尝试通过下方链接在新标签页打开。
              </p>
            </template>

            <template v-else-if="activeMediaTab === 'analysis'">
              <video
                v-if="resolvedVideoUrl"
                :key="resolvedVideoUrl"
                ref="videoRef"
                :src="resolvedVideoUrl"
                class="review-media"
                controls
                playsinline
                preload="metadata"
                @error="handleVideoError"
              />
              <div v-else class="review-media-fallback">
                <el-empty :image-size="64" description="本次结果未返回原视频分析叠加" />
              </div>
              <p v-if="videoError" class="review-media-error">
                原视频分析叠加加载失败，可尝试通过下方链接在新标签页打开。
              </p>
            </template>

            <template v-else-if="activeMediaTab === 'activity'">
              <div v-if="resolvedReviewImageUrl" class="review-image-shell">
                <el-image
                  :key="resolvedReviewImageUrl"
                  :src="resolvedReviewImageUrl"
                  fit="contain"
                  class="review-media review-media--image"
                  :preview-src-list="[resolvedReviewImageUrl]"
                  preview-teleported
                  @error="handleReviewImageError"
                />
              </div>
              <div v-else class="review-media-fallback">
                <el-empty :image-size="64" :description="`本次结果未返回${reviewImageLabel}`" />
              </div>
              <p v-if="reviewImageError" class="review-media-error">{{ reviewImageLabel }}加载失败</p>
            </template>

            <template v-else>
              <div v-if="resolvedRawTrajectoryUrl" class="review-image-shell review-image-shell--raw">
                <el-image
                  :key="resolvedRawTrajectoryUrl"
                  :src="resolvedRawTrajectoryUrl"
                  fit="contain"
                  class="review-media review-media--image"
                  :preview-src-list="[resolvedRawTrajectoryUrl]"
                  preview-teleported
                />
              </div>
              <div v-else class="review-media-fallback">
                <el-empty :image-size="64" description="本次结果未返回原始轨迹素材" />
              </div>
            </template>
          </div>

            <div class="review-metrics">
              <article v-for="item in metricCards" :key="item.label" class="review-metric">
                <span>{{ item.label }}</span>
                <strong>{{ item.value }}</strong>
                <em>{{ item.helper }}</em>
              </article>
            </div>
          </div>
        </template>

        <div v-else-if="loading" class="review-waiting">
          <div class="review-waiting__hero">
            <el-skeleton :rows="6" animated />
          </div>
          <div class="review-waiting__metrics">
            <el-skeleton :rows="3" animated />
          </div>
          <p class="review-waiting__text">AI 正在逐帧分析比赛视频，识别球员、统计人数并生成复盘素材...</p>
          <div class="review-waiting__motion" aria-hidden="true">
            <div class="review-speed-loader">
              <span>
                <span />
                <span />
                <span />
                <span />
              </span>
              <div class="review-speed-loader__base">
                <span />
                <div class="review-speed-loader__face" />
              </div>
            </div>
            <div class="review-speed-trails">
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>
        </div>

        <div v-else class="review-stage__empty">
          <el-empty
            :image-size="92"
            description="上传比赛视频后，这里会优先展示 2D 跑位复盘，再提供原视频分析叠加和活动区域图。"
          />
        </div>
      </section>
    </div>
  </el-dialog>
</template>

<script setup>
import { computed, nextTick, onUnmounted, reactive, ref, watch } from 'vue'
import { ElMessage } from '@/utils/element-message'
import { Close, RefreshRight } from '@element-plus/icons-vue'
import { analyzeCourtVideoV2, resolveCourtTrainingAssetUrls } from '@/api/basketball/venue/court'
import FlipTextChip from '@/components/ui/FlipTextChip.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  court: { type: Object, default: null }
})

const emit = defineEmits(['update:modelValue'])

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const pickerRef = ref(null)
const dynamicVideoRef = ref(null)
const videoRef = ref(null)
const selectedFile = ref(null)
const selectedFileName = ref('')
const loading = ref(false)
const result = ref(null)
const activeMediaTab = ref('analysis')
const dynamicVideoError = ref(false)
const videoError = ref(false)
const reviewImageError = ref(false)
const dynamicVideoSourceIndex = ref(0)
const videoSourceIndex = ref(0)
const reviewImageSourceIndex = ref(0)
const statusTone = ref('idle')
const statusTitle = ref('等待开始')
const statusText = ref('')
const elapsedSeconds = ref(0)

let elapsedTimer = null

const form = reactive({ courtType: 'indoor', courtSide: 'auto', frameInterval: 1, enableScoring: true })
const scoringToggleId = 'reviewScoringToggle'
const scoringMaskId = 'reviewScoringLineMask'
const headerDescription = computed(() => (
  props.court?.courtName
    ? `当前场馆：${props.court.courtName}。上传比赛视频后，优先生成 2D 跑位复盘，再查看原视频分析叠加与活动区域图。`
    : '当前未绑定具体场馆，也可以直接上传比赛视频，生成 2D 跑位与分析结果。'
))
const pickerButtonText = computed(() => (selectedFileName.value ? '重新选择视频' : '选择比赛视频'))
const submitButtonText = computed(() => (loading.value ? '正在分析...' : '开始生成复盘'))
const elapsedText = computed(() => (elapsedSeconds.value < 60 ? `${elapsedSeconds.value}s` : `${Math.floor(elapsedSeconds.value / 60)}m ${elapsedSeconds.value % 60}s`))
const progressPercent = computed(() => Math.min(Math.round(95 * (1 - Math.exp(-elapsedSeconds.value / 120))), 95))
const dynamicVideoUrlCandidates = computed(() => resolveCourtTrainingAssetUrls(result.value?.movement_video_url))
const videoUrlCandidates = computed(() => resolveCourtTrainingAssetUrls(result.value?.video_url))
const reviewImageCandidates = computed(() => resolveCourtTrainingAssetUrls(result.value?.movement_map_url || result.value?.trajectory_url))
const rawTrajectoryCandidates = computed(() => resolveCourtTrainingAssetUrls(result.value?.trajectory_url))
const statsUrlCandidates = computed(() => resolveCourtTrainingAssetUrls(result.value?.stats_url))
const resolvedDynamicReviewVideoUrl = computed(() => dynamicVideoUrlCandidates.value[dynamicVideoSourceIndex.value] || '')
const resolvedVideoUrl = computed(() => videoUrlCandidates.value[videoSourceIndex.value] || '')
const resolvedReviewImageUrl = computed(() => reviewImageCandidates.value[reviewImageSourceIndex.value] || '')
const resolvedRawTrajectoryUrl = computed(() => rawTrajectoryCandidates.value[0] || '')
const resolvedStatsUrl = computed(() => statsUrlCandidates.value[0] || '')
const hasMovementVideo = computed(() => Boolean(result.value?.movement_video_url))
const hasDedicatedMovementMap = computed(() => Boolean(result.value?.movement_map_url))
const reviewImageLabel = computed(() => (hasDedicatedMovementMap.value ? '活动区域图' : '原始轨迹素材'))
const showRawTrajectoryTab = computed(() => Boolean(hasDedicatedMovementMap.value && resolvedRawTrajectoryUrl.value))
const mediaTabOrder = Object.freeze({
  analysis: 0,
  movement: 1,
  activity: 2,
  trajectory: 3
})
const mediaTabOptions = computed(() => {
  const options = []
  if (hasMovementVideo.value) options.push({ label: '2D 跑位复盘', value: 'movement' })
  if (resolvedVideoUrl.value) options.push({ label: '原视频分析叠加', value: 'analysis' })
  if (resolvedReviewImageUrl.value) options.push({ label: reviewImageLabel.value, value: 'activity' })
  if (showRawTrajectoryTab.value) options.push({ label: '原始轨迹素材', value: 'trajectory' })
  options.sort((left, right) => mediaTabOrder[left.value] - mediaTabOrder[right.value])
  return options
})
const activeMediaTitle = computed(() => mediaTabOptions.value.find((item) => item.value === activeMediaTab.value)?.label || '2D 跑位复盘')
const activeMediaDescription = computed(() => ({
  movement: '用 2D 小球场动态呈现球员从哪里启动、往哪里移动，优先看空间与跑位。',
  analysis: '在原视频上叠加识别结果，适合回看真实比赛画面与检测覆盖效果。',
  activity: hasDedicatedMovementMap.value ? '用活动区域图快速识别本回合热点区域与人员分布。' : '当前仅返回轨迹素材，可放大查看原始路径。',
  trajectory: '原始轨迹素材保留给深入排查使用，不作为默认主画面。'
}[activeMediaTab.value] || '上传比赛视频后，这里会展示复盘结果。'))
const activeMediaHint = computed(() => ({
  movement: '主舞台默认展示 2D 跑位复盘，优先满足战术阅读。',
  analysis: '原视频分析叠加更适合核对识别位置与原始画面的对应关系。',
  activity: hasDedicatedMovementMap.value ? '活动区域图用于看热点，不再把满屏轨迹直接推到主视图。' : '当前结果未单独产生活动区域图，因此展示轨迹素材。',
  trajectory: '原始轨迹素材保留为辅助阅览入口，避免默认主视图被密集线条干扰。'
}[activeMediaTab.value] || ''))
const resultLinks = computed(() => {
  if (!result.value) return []
  const links = []
  if (resolvedDynamicReviewVideoUrl.value) links.push({ label: '打开 2D 跑位复盘', href: resolvedDynamicReviewVideoUrl.value })
  if (resolvedVideoUrl.value) links.push({ label: '打开原视频分析叠加', href: resolvedVideoUrl.value })
  if (resolvedReviewImageUrl.value) links.push({ label: `查看${reviewImageLabel.value}`, href: resolvedReviewImageUrl.value })
  if (showRawTrajectoryTab.value) links.push({ label: '查看原始轨迹素材', href: resolvedRawTrajectoryUrl.value })
  if (resolvedStatsUrl.value) links.push({ label: '查看统计 JSON', href: resolvedStatsUrl.value })
  return links
})
const metricCards = computed(() => {
  const stats = result.value?.stats
  if (!stats) return []
  return [
    { label: '在场峰值', value: stats.player_count ?? '-', helper: '同屏识别人数' },
    { label: '唯一球员', value: stats.unique_player_count ?? '-', helper: '轨迹去重结果' },
    { label: 'A 队人数', value: stats.team_a_players ?? '-', helper: '队服聚类结果' },
    { label: 'B 队人数', value: stats.team_b_players ?? '-', helper: '队服聚类结果' },
    { label: '进球次数', value: stats.goal_count ?? '-', helper: '计分链路输出' },
    { label: '处理速度', value: stats.processing_fps ? `${Number(stats.processing_fps).toFixed(1)} fps` : '--', helper: '后端推理速度' }
  ]
})

watch(mediaTabOptions, (options) => {
  if (!options.length) {
    activeMediaTab.value = 'analysis'
    return
  }
  if (!options.some((item) => item.value === activeMediaTab.value)) activeMediaTab.value = options[0].value
}, { immediate: true })

function startTimer() {
  stopTimer()
  elapsedSeconds.value = 0
  elapsedTimer = setInterval(() => { elapsedSeconds.value += 1 }, 1000)
}

function stopTimer() {
  if (!elapsedTimer) return
  clearInterval(elapsedTimer)
  elapsedTimer = null
}

function resetAssetFallbackState() {
  activeMediaTab.value = 'analysis'
  dynamicVideoSourceIndex.value = 0
  videoSourceIndex.value = 0
  reviewImageSourceIndex.value = 0
  dynamicVideoError.value = false
  videoError.value = false
  reviewImageError.value = false
}

function openPicker() {
  pickerRef.value?.click?.()
}

function handleFileChange(event) {
  const file = event.target.files?.[0]
  if (!file) return
  if (file.type && !file.type.startsWith('video/')) {
    ElMessage.warning('请上传视频文件')
    event.target.value = ''
    return
  }
  selectedFile.value = file
  selectedFileName.value = file.name
  result.value = null
  resetAssetFallbackState()
}

function resetWorkspace() {
  selectedFile.value = null
  selectedFileName.value = ''
  result.value = null
  resetAssetFallbackState()
  statusTone.value = 'idle'
  statusTitle.value = '等待开始'
  statusText.value = ''
  if (pickerRef.value) pickerRef.value.value = ''
  stopTimer()
}

async function handleDynamicVideoError() {
  if (dynamicVideoSourceIndex.value + 1 < dynamicVideoUrlCandidates.value.length) {
    dynamicVideoSourceIndex.value += 1
    await nextTick()
    dynamicVideoRef.value?.load?.()
    return
  }
  dynamicVideoError.value = true
}

async function handleVideoError() {
  if (videoSourceIndex.value + 1 < videoUrlCandidates.value.length) {
    videoSourceIndex.value += 1
    await nextTick()
    videoRef.value?.load?.()
    return
  }
  videoError.value = true
}

function handleReviewImageError() {
  if (reviewImageSourceIndex.value + 1 < reviewImageCandidates.value.length) {
    reviewImageSourceIndex.value += 1
    return
  }
  reviewImageError.value = true
}

async function submitAnalysis() {
  if (!selectedFile.value) {
    ElMessage.warning('请先选择比赛视频')
    return
  }

  loading.value = true
  result.value = null
  resetAssetFallbackState()
  statusTone.value = 'loading'
  statusTitle.value = '分析处理中'
  statusText.value = 'AI 正在逐帧分析比赛视频，请耐心等待；视频越长、抽帧越密，耗时越久。'
  startTimer()

  try {
    result.value = await analyzeCourtVideoV2(selectedFile.value, form)
    resetAssetFallbackState()
    statusTone.value = 'success'
    statusTitle.value = '分析完成'
    statusText.value = hasMovementVideo.value
      ? `已返回 2D 跑位复盘、原视频分析叠加和${reviewImageLabel.value}，耗时 ${elapsedText.value}。`
      : `已返回原视频分析结果和${reviewImageLabel.value}，耗时 ${elapsedText.value}。`
  } catch (error) {
    const message = error?.message || ''
    statusTone.value = 'error'
    statusTitle.value = '分析失败'
    statusText.value = message.includes('timeout')
      ? `请求超时（已等待 ${elapsedText.value}）。建议缩短视频时长、增大抽帧间隔，或确认后端服务运行正常。`
      : (message || '战术复盘生成失败，请稍后重试。')
  } finally {
    loading.value = false
    stopTimer()
  }
}

onUnmounted(() => {
  stopTimer()
})
</script>

<style scoped src="./CourtReviewDialog.css"></style>
<style scoped src="./styles/review-form.css"></style>
<style scoped src="./styles/review-controls.css"></style>
<style scoped src="./styles/review-results.css"></style>
<style scoped src="./styles/review-loading.css"></style>
<style scoped src="./styles/review-motion.css"></style>
<style scoped src="./styles/review-responsive.css"></style>

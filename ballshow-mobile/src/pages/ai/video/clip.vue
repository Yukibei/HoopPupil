<script setup lang="ts">
import { computed } from 'vue'
import { onReady, onShow } from '@dcloudio/uni-app'
import MobileWorkbenchPageShell from '../../_components/MobileWorkbenchPageShell.vue'
import MobileWorkbenchSectionCard from '../../_components/MobileWorkbenchSectionCard.vue'
import MobileStateCard from '../../_components/MobileStateCard.vue'
import MobileTaskMeta from '../../_components/MobileTaskMeta.vue'
import MobileMetricStrip from '../../_components/MobileMetricStrip.vue'
import MobileActionButton from '../../_components/MobileActionButton.vue'
import AiToolSwitch from '../../_components/AiToolSwitch.vue'
import AiMediaCard from '../_components/shared/AiMediaCard.vue'
import AiTipChipRow from '../_components/shared/AiTipChipRow.vue'
import ClipEventList from '../_components/video/ClipEventList.vue'
import ClipHistoryList from '../_components/video/ClipHistoryList.vue'
import { useAuthStore } from '../../../store/auth'
import { AI_PAGE_ROUTES } from '../../../utils/pageRoutes'
import { getCurrentPageUrl, openLoginPage } from '../../../utils/auth'
import { useVideoClipPage } from '../../../hooks/ai/video'
import type { NormalizedClipEvent } from '../../../utils/ai'

interface SliderChangeEvent { detail: { value: number } }

const switchItems = [
  { key: 'clip', label: '智能剪辑' },
  { key: 'video', label: 'AI 视频生成' }
]
const materialTips = ['上传比赛视频', '自动识别得分回合', '同步沉淀历史任务']
const clipCountPresets = [3, 5, 8, 10]

const authStore = useAuthStore()
const {
  selectedVideoPath,
  selectedVideoName,
  clipCount,
  loadingHistory,
  submitting,
  deletingTaskId,
  errorMessage,
  historyTasks,
  latestTask,
  chooseVideo,
  updateClipCount,
  loadHistory,
  submitTask,
  viewTask,
  selectHistoryTask,
  copyVideoUrl,
  deleteTask
} = useVideoClipPage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const heroMetrics = computed(() => [
  { value: String(clipCount.value), label: '保留片段', hint: '自动集锦上限' },
  { value: historyTasks.value.length ? String(historyTasks.value.length) : '--', label: '历史任务', hint: '最近剪辑记录' },
  { value: latestTask.value?.progressText || '--', label: '当前进度', hint: latestTask.value?.statusLabel || '等待提交' }
])
const latestMetrics = computed(() => {
  if (!latestTask.value) {
    return []
  }
  return [
    { value: String(latestTask.value.segmentCount), label: '集锦片段' },
    { value: String(latestTask.value.eventCount), label: '得分事件' },
    { value: latestTask.value.costText, label: '耗时' }
  ]
})
const heroTitle = computed(() => latestTask.value?.title || selectedVideoName.value || '准备上传比赛素材')
const heroDescription = computed(() => {
  if (latestTask.value) {
    return `当前任务处于${latestTask.value.phaseLabel}阶段，结果视频、得分事件和历史回看会统一沉到这页。`
  }
  if (selectedVideoPath.value) {
    return '素材已经就绪，接下来只需要确认保留片段数量，即可开始自动生成比赛集锦。'
  }
  return '上传比赛视频后，系统会自动识别得分回合，生成可回看的短视频集锦。'
})
const heroStatus = computed(() => {
  if (latestTask.value) {
    return latestTask.value.statusLabel
  }
  return selectedVideoPath.value ? '素材已就绪' : '待上传'
})
const heroFootnote = computed(() => {
  if (!latestTask.value) {
    return '先上传比赛视频，再设置保留片段数量，剪辑工作台会自动承接最新任务。'
  }
  return `${latestTask.value.phaseLabel} · ${latestTask.value.displayTime} · ${latestTask.value.summaryText}`
})
const heroTags = computed(() => [
  `${clipCount.value} 段保留`,
  latestTask.value?.phaseLabel || '自动识别',
  historyTasks.value.length ? `${historyTasks.value.length} 条历史` : '暂无历史'
])
const resultSummary = computed(() => latestTask.value?.summaryText || '上传素材并提交任务后，这里会展示集锦结果和得分事件。')
let resultVideoContext: ReturnType<typeof uni.createVideoContext> | null = null
const openLogin = () => openLoginPage({ redirect: getCurrentPageUrl() })
const openVideoPage = () => uni.navigateTo({ url: AI_PAGE_ROUTES.video })
const openClipStudio = () => uni.navigateTo({ url: AI_PAGE_ROUTES.clipStudio })
const handleToolSelect = (key: string) => { if (key === 'video') openVideoPage() }
const handleClipCountChange = (event: SliderChangeEvent) => updateClipCount(event.detail.value)
const setClipCount = (value: number) => updateClipCount(value)
const seekToEvent = (event: NormalizedClipEvent) => {
  if (!latestTask.value?.outputVideoUrl) {
    return
  }
  if (!resultVideoContext) {
    resultVideoContext = uni.createVideoContext('clip-result-video')
  }
  resultVideoContext.seek(event.timeSec)
  resultVideoContext.play()
}
onReady(() => {
  resultVideoContext = uni.createVideoContext('clip-result-video')
})
onShow(() => {
  authStore.bootstrap()
  if (authStore.isLoggedIn) {
    void loadHistory()
  }
})
</script>

<template>
  <MobileWorkbenchPageShell
    eyebrow="智能剪辑"
    title="智能剪辑工作台"
    description="把素材上传、得分检测、成片回看和历史沉淀统一到一条清晰的比赛剪辑链路里。"
    :metrics="heroMetrics"
    :footnote="heroFootnote"
    show-brand-bar
  >
    <template #toolbar>
      <AiToolSwitch :items="switchItems" active-key="clip" @select="handleToolSelect" />
    </template>
    <template #heroFooter>
      <view class="clip-hero__overview">
        <view class="clip-hero__visual">
          <view class="clip-hero__orb clip-hero__orb--one" />
          <view class="clip-hero__orb clip-hero__orb--two" />
          <text class="clip-hero__visual-label">智能剪辑</text>
          <text class="clip-hero__visual-title">{{ heroTitle }}</text>
          <text class="clip-hero__visual-desc">{{ resultSummary }}</text>
          <view class="clip-hero__status">
            <text>{{ heroStatus }}</text>
          </view>
        </view>

        <view class="clip-hero__summary">
          <text class="clip-hero__summary-title">{{ heroTitle }}</text>
          <text class="clip-hero__summary-desc">{{ heroDescription }}</text>
          <view class="clip-tag-row">
            <text v-for="item in heroTags" :key="item" class="clip-tag-row__item">{{ item }}</text>
          </view>
        </view>
      </view>
      <view class="action-row">
        <MobileActionButton compact variant="ghost" @tap="openVideoPage">进入 AI 视频生成</MobileActionButton>
        <MobileActionButton compact variant="ghost" @tap="openClipStudio">进入工作室模式</MobileActionButton>
        <MobileActionButton compact :loading="submitting" :disabled="submitting" @tap="submitTask">
          {{ submitting ? '生成中...' : '开始生成集锦' }}
        </MobileActionButton>
      </view>
    </template>

    <view v-if="!isLoggedIn" class="state-wrap">
      <MobileStateCard
        title="登录后继续使用"
        message="登录后可上传比赛视频、创建剪辑任务、回看自动集锦，并管理个人历史记录。"
        button-text="去登录"
        @action="openLogin"
      />
    </view>
    <template v-else>
      <view v-if="errorMessage" class="state-wrap">
        <MobileStateCard title="当前提示" :message="errorMessage" tone="error" />
      </view>
      <MobileWorkbenchSectionCard
        step="素材"
        title="选择比赛素材"
        description="建议保留完整回合画面，方便算法识别关键事件并生成连续集锦。"
      >
        <AiTipChipRow :items="materialTips" />
        <AiMediaCard
          v-if="selectedVideoPath"
          :src="selectedVideoPath"
          kind="video"
          :title="selectedVideoName || '已选择视频'"
          description="本轮上传素材"
          flush
        />
        <view v-else class="material-empty">
          <text class="material-empty__title">还没有上传比赛视频</text>
          <text class="material-empty__desc">支持从相册或相机选择素材，上传后这里会直接承接视频预览。</text>
        </view>
        <view class="action-row action-row--single">
          <MobileActionButton compact variant="ghost" @tap="chooseVideo">
            {{ selectedVideoPath ? '重新选择视频' : '上传比赛视频' }}
          </MobileActionButton>
        </view>
      </MobileWorkbenchSectionCard>
      <MobileWorkbenchSectionCard
        step="配置"
        title="配置输出数量"
        :description="`当前最多保留 ${clipCount} 个得分片段，用于生成自动集锦。`"
      >
        <view class="count-panel">
          <text class="count-panel__eyebrow">保留数量</text>
          <text class="count-panel__value">{{ clipCount }}</text>
          <text class="count-panel__desc">推荐保留 5 到 8 段，适合比赛回看和短视频分享。</text>
        </view>
        <slider
          class="slider"
          :value="clipCount"
          :min="1"
          :max="10"
          :step="1"
          show-value
          activeColor="#2453ff"
          backgroundColor="#dbeafe"
          @change="handleClipCountChange"
        />
        <view class="preset-row">
          <text
            v-for="item in clipCountPresets"
            :key="item"
            class="preset-chip"
            :class="{ 'preset-chip--active': clipCount === item }"
            @tap="setClipCount(item)"
          >
            {{ item }} 段
          </text>
        </view>
      </MobileWorkbenchSectionCard>
      <MobileWorkbenchSectionCard
        step="结果"
        title="当前任务"
        description="当前页保留进度、结果视频和得分事件，避免任务状态散落在多个区域。"
      >
        <template v-if="latestTask">
          <view class="task-stack">
            <view class="task-overview">
              <MobileTaskMeta :badge="latestTask.statusLabel" :line="`${latestTask.phaseLabel} / ${latestTask.displayTime}`" />
              <view class="metric-box">
                <MobileMetricStrip :items="latestMetrics" />
              </view>
            </view>
            <view class="progress-panel">
              <view class="progress-panel__head">
                <text class="progress-panel__label">任务进度</text>
                <text class="progress-panel__value">{{ latestTask.progressText }}</text>
              </view>
              <view class="progress-panel__track">
                <view class="progress-panel__bar" :style="{ width: latestTask.progressText }" />
              </view>
            </view>
            <view class="task-summary">
              <text class="task-summary__label">任务摘要</text>
              <text class="task-summary__text">{{ latestTask.summaryText }}</text>
            </view>
            <video
              v-if="latestTask.outputVideoUrl && latestTask.status === '2'"
              id="clip-result-video"
              class="video-player"
              :src="latestTask.outputVideoUrl"
              controls
              object-fit="contain"
            />
            <view v-else class="result-empty">
              <text class="result-empty__title">
                {{ latestTask.status === '2' ? '本次任务未生成集锦视频' : '结果视频仍在生成中' }}
              </text>
              <text class="result-empty__desc">
                {{ latestTask.status === '2' ? '算法已完成处理，但当前素材中没有检测到可用于剪辑的得分事件。' : '进度完成后，这里会自动承接最新生成的视频结果。' }}
              </text>
            </view>
            <text v-if="latestTask.errorMessage" class="section-card__error">{{ latestTask.errorMessage }}</text>
            <view class="action-row action-row--section">
              <MobileActionButton compact variant="ghost" @tap="viewTask(latestTask)">刷新任务</MobileActionButton>
              <MobileActionButton compact :variant="latestTask.status === '2' ? 'primary' : 'neutral'" @tap="latestTask.status === '2' ? copyVideoUrl(latestTask) : chooseVideo()">
                {{ latestTask.status === '2' ? '复制视频链接' : '重新选择素材' }}
              </MobileActionButton>
            </view>
            <ClipEventList v-if="latestTask.events.length" :events="latestTask.events" @seek="seekToEvent" />
          </view>
        </template>
        <view v-else class="result-empty">
          <text class="result-empty__title">还没有正在处理的剪辑任务</text>
          <text class="result-empty__desc">上传比赛视频并确认保留片段数量后，当前任务会在这里持续更新。</text>
        </view>
      </MobileWorkbenchSectionCard>
      <MobileWorkbenchSectionCard
        step="历史"
        title="历史任务"
        description="统一保留查看、选中、复制链接和删除动作，保证剪辑链路足够稳定。"
      >
        <ClipHistoryList
          :tasks="historyTasks"
          :loading="loadingHistory"
          :deleting-task-id="deletingTaskId"
          @select="selectHistoryTask"
          @view="viewTask"
          @copy="copyVideoUrl"
          @delete="deleteTask"
        />
      </MobileWorkbenchSectionCard>
    </template>
  </MobileWorkbenchPageShell>
</template>

<style scoped src="./clip.scss" lang="scss"></style>

<script setup lang="ts">
import { computed } from 'vue'
import { onReady, onShow } from '@dcloudio/uni-app'
import AppPageHeader from '../../../_components/AppPageHeader.vue'
import MobileWorkbenchSectionCard from '../../../_components/MobileWorkbenchSectionCard.vue'
import MobileStateCard from '../../../_components/MobileStateCard.vue'
import MobileTaskMeta from '../../../_components/MobileTaskMeta.vue'
import MobileMetricStrip from '../../../_components/MobileMetricStrip.vue'
import MobileActionButton from '../../../_components/MobileActionButton.vue'
import AiTipChipRow from '../../_components/shared/AiTipChipRow.vue'
import ReidFrameSelector from '../../_components/reid/ReidFrameSelector.vue'
import ReidVideoTimeline from '../../_components/reid/ReidVideoTimeline.vue'
import ReidVideoHistoryList from '../../_components/reid/ReidVideoHistoryList.vue'
import { useAuthStore } from '../../../../store/auth'
import { AI_PAGE_ROUTES } from '../../../../utils/pageRoutes'
import { getCurrentPageUrl, openLoginPage } from '../../../../utils/auth'
import { resolveDisplayImageUrl } from '../../../../utils/media/display'
import { reidDefaultLocalImage } from '../../../../utils/media/localGallery'
import { useReidVideoPage } from '../../../../hooks/ai/reid'
import type { NormalizedReidVideoSegment } from '../../../../utils/ai'

const defaultPreviewImage = reidDefaultLocalImage

const materialTips = ['时间轴回看', '15 / 30 / 60 帧', '历史任务']
const frameMetaMap: Record<number, string> = {
  15: '高精度',
  30: '标准',
  60: '极速'
}

const authStore = useAuthStore()
const {
  selectedVideoPath,
  selectedVideoName,
  frameInterval,
  loadingHistory,
  loadingTimeline,
  submitting,
  deletingTaskId,
  errorMessage,
  historyTasks,
  latestTask,
  latestSegments,
  chooseVideo,
  updateFrameInterval,
  loadHistory,
  submitTask,
  viewTask,
  copyVideoUrl,
  deleteTask
} = useReidVideoPage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const activeFrameMeta = computed(() => frameMetaMap[frameInterval.value] || '标准')
const hasSelectedVideo = computed(() => Boolean(selectedVideoPath.value))
const previewImage = computed(() => resolveDisplayImageUrl(defaultPreviewImage, defaultPreviewImage))
const materialStatus = computed(() => (selectedVideoPath.value ? '已就绪' : latestTask.value ? '可复用' : '待上传'))
const materialName = computed(() => selectedVideoName.value || latestTask.value?.videoName || '等待选择比赛视频')
const heroMetrics = computed(() => [
  {
    value: materialStatus.value,
    label: '当前状态',
    hint: selectedVideoPath.value ? '当前素材' : latestTask.value ? '最近任务' : '等待视频'
  },
  { value: `${frameInterval.value} 帧`, label: '抽帧策略', hint: activeFrameMeta.value },
  {
    value: historyTasks.value.length ? String(historyTasks.value.length) : '--',
    label: '历史任务',
    hint: '最近记录'
  }
])
const heroNotice = computed(() => {
  if (submitting.value) {
    return '视频检索任务提交中，请稍候查看当前任务进度。'
  }

  if (selectedVideoPath.value) {
    return '素材已就绪，确认抽帧后即可开始视频检索。'
  }

  if (latestTask.value) {
    return '可继续回看最近任务，也可以重新选择视频发起新任务。'
  }

  return '请先选择比赛视频，再配置抽帧策略。'
})
const latestMetrics = computed(() => {
  if (!latestTask.value) {
    return []
  }

  return [
    { value: latestTask.value.progressText, label: '任务进度', hint: latestTask.value.statusLabel },
    { value: latestTask.value.frameIntervalText.replace('每', ''), label: '抽帧策略', hint: latestTask.value.durationText || '视频长度' },
    { value: latestTask.value.summaryText, label: '处理摘要', hint: latestSegments.value.length ? `${latestSegments.value.length} 个片段` : '等待结果' }
  ]
})

let resultVideoContext: ReturnType<typeof uni.createVideoContext> | null = null

const openLogin = () => {
  openLoginPage({ redirect: getCurrentPageUrl() })
}

const openHistoryPage = () => {
  uni.navigateTo({ url: AI_PAGE_ROUTES.reidHistory })
}

const seekToSegment = (segment: NormalizedReidVideoSegment) => {
  if (!latestTask.value?.videoUrl) {
    return
  }

  if (!resultVideoContext) {
    resultVideoContext = uni.createVideoContext('reid-video-player')
  }

  resultVideoContext.seek(segment.startSec)
  resultVideoContext.play()
}

onReady(() => {
  resultVideoContext = uni.createVideoContext('reid-video-player')
})

onShow(() => {
  authStore.bootstrap()
  if (authStore.isLoggedIn) {
    void loadHistory()
  }
})
</script>

<template>
  <view class="reid-video-page">
    <AppPageHeader subtitle="视频检索" :back-url="AI_PAGE_ROUTES.center" />

    <view class="reid-video-page__body">
      <view class="reid-video-hero">
        <view class="reid-video-hero__head">
          <view class="reid-video-hero__title-block">
            <text class="reid-video-hero__eyebrow">Video Retrieval</text>
            <text class="reid-video-hero__title">上传比赛视频后快速完成抽帧检索与时间轴回看</text>
            <text class="reid-video-hero__desc">保留素材确认、抽帧配置、任务提交和结果复盘四个核心动作，结构直接对齐图片检索页。</text>
          </view>
        </view>

        <view class="reid-video-hero__metric-row">
          <view v-for="item in heroMetrics" :key="item.label" class="reid-video-hero__metric">
            <text class="reid-video-hero__metric-label">{{ item.label }}</text>
            <text class="reid-video-hero__metric-value">{{ item.value }}</text>
            <text class="reid-video-hero__metric-hint">{{ item.hint }}</text>
          </view>
        </view>

        <view class="reid-video-hero__notice">
          <view class="reid-video-hero__notice-dot" />
          <text class="reid-video-hero__notice-text">{{ heroNotice }}</text>
        </view>
      </view>

      <view class="reid-video-sample-head">
        <text class="reid-video-sample-head__label">Latest Video</text>
        <text class="reid-video-sample-head__value">Current Input</text>
      </view>

      <view class="reid-video-sample-card">
        <view class="reid-video-sample-card__media" :class="{ 'reid-video-sample-card__media--uploaded': hasSelectedVideo }">
          <video
            v-if="hasSelectedVideo"
            class="reid-video-sample-card__player"
            :src="selectedVideoPath"
            controls
            object-fit="contain"
          />
          <view v-else class="reid-video-sample-card__placeholder">
            <image class="reid-video-sample-card__placeholder-image" :src="previewImage" mode="aspectFill" />
            <view class="reid-video-sample-card__placeholder-mask" />
          </view>
          <view class="reid-video-sample-card__overlay" />
          <view class="reid-video-sample-card__copy">
            <text class="reid-video-sample-card__status">{{ materialStatus }}</text>
            <text class="reid-video-sample-card__title">{{ materialName }}</text>
            <text class="reid-video-sample-card__desc">当前抽帧策略：每 {{ frameInterval }} 帧抽 1 帧，{{ activeFrameMeta }} 模式。</text>
            <AiTipChipRow :items="materialTips" />
          </view>
          <view class="reid-video-sample-card__actions">
            <view class="reid-video-sample-card__button" @tap="chooseVideo">{{ hasSelectedVideo ? '重新选择' : '选择视频' }}</view>
            <view class="reid-video-sample-card__button reid-video-sample-card__button--ghost" @tap="openHistoryPage">检索历史</view>
          </view>
        </view>
      </view>

      <template v-if="!isLoggedIn">
        <view class="state-wrap">
          <MobileStateCard
            title="登录后继续使用视频检索"
            message="登录后可创建视频检索任务、查看时间轴片段，并统一管理历史记录。"
            button-text="去登录"
            @action="openLogin"
          />
        </view>
      </template>

      <template v-else>
        <view v-if="errorMessage" class="state-wrap">
          <MobileStateCard title="当前提示" :message="errorMessage" tone="error" />
        </view>

        <MobileWorkbenchSectionCard step="FRAME" title="抽帧策略" :description="`当前模式：${activeFrameMeta}，每 ${frameInterval} 帧抽 1 帧。`">
          <view class="reid-video-control-panel">
            <ReidFrameSelector :active-value="frameInterval" @select="updateFrameInterval" />
            <view class="reid-video-control-panel__cta">
              <MobileActionButton :loading="submitting" :disabled="submitting" @tap="submitTask">
                {{ submitting ? '任务提交中...' : '开始视频检索' }}
              </MobileActionButton>
            </view>
          </view>
        </MobileWorkbenchSectionCard>

        <MobileWorkbenchSectionCard v-if="latestTask" step="RESULT" title="当前任务" description="保留任务进度、结果视频和时间轴入口，方便直接在这一页继续推进。">
          <view class="reid-video-result-card">
            <MobileTaskMeta :badge="latestTask.statusLabel" :line="`${latestTask.frameIntervalText} / ${latestTask.displayTime}`" />
            <view v-if="latestMetrics.length" class="metric-box">
              <MobileMetricStrip :items="latestMetrics" />
            </view>
            <progress
              class="reid-video-progress"
              :percent="latestTask.progress"
              stroke-width="6"
              activeColor="#3251c5"
              backgroundColor="#e2e8f0"
            />
            <video
              v-if="latestTask.videoUrl"
              id="reid-video-player"
              class="reid-video-result-card__player"
              :src="latestTask.videoUrl"
              controls
              object-fit="contain"
            />
            <text v-if="latestTask.errorMessage" class="section-card__error">{{ latestTask.errorMessage }}</text>
            <view v-if="latestTask.videoUrl" class="reid-video-result-card__actions">
              <MobileActionButton variant="ghost" @tap="copyVideoUrl(latestTask)">复制视频链接</MobileActionButton>
            </view>
          </view>
        </MobileWorkbenchSectionCard>

        <MobileWorkbenchSectionCard v-if="latestTask" step="TIMELINE" title="时间轴结果" description="任务完成后可按时间片段回看命中结果，快速核对检索准确度。">
          <view class="reid-video-timeline-wrap">
            <ReidVideoTimeline
              :task="latestTask"
              :loading="loadingTimeline"
              :segments="latestSegments"
              @seek="seekToSegment"
            />
          </view>
        </MobileWorkbenchSectionCard>

        <MobileWorkbenchSectionCard step="HISTORY" title="历史任务" description="统一保留查看、复制链接和删除动作，避免任务状态散落在不同页面。">
          <view class="reid-video-history-wrap">
            <ReidVideoHistoryList
              :tasks="historyTasks"
              :loading="loadingHistory"
              :deleting-task-id="deletingTaskId"
              @view="viewTask"
              @copy="copyVideoUrl"
              @delete="deleteTask"
            />
          </view>
        </MobileWorkbenchSectionCard>
      </template>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>

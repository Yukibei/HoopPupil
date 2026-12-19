<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import AppPageHeader from '../../_components/AppPageHeader.vue'
import MobileWorkbenchSectionCard from '../../_components/MobileWorkbenchSectionCard.vue'
import MobileMetricStrip from '../../_components/MobileMetricStrip.vue'
import MobileStateCard from '../../_components/MobileStateCard.vue'
import MobileTaskMeta from '../../_components/MobileTaskMeta.vue'
import AiWorkbenchIcon from '../index/AiWorkbenchIcon.vue'
import { useAuthStore } from '../../../store/auth'
import { AI_PAGE_ROUTES } from '../../../utils/pageRoutes'
import { getCurrentPageUrl, openLoginPage } from '../../../utils/auth'
import { resolveDisplayImageUrl } from '../../../utils/media/display'
import { reidPreviewLocalImage } from '../../../utils/media/localGallery'
import {
  clearLobsterAgentAttachmentBundle,
  readFirstLobsterImageFromQuery,
  type LobsterAgentAttachmentQuery
} from '../../../utils/ai/mobile-agent'
import { useReidPage, useReidResultImageFallback } from '../../../hooks/ai/reid'
import type { NormalizedReidMatchItem, NormalizedReidTask } from '../../../utils/ai'

const defaultTargetImage = reidPreviewLocalImage

const authStore = useAuthStore()
const {
  selectedImagePath,
  topK,
  loadingHistory,
  searching,
  deletingTaskId,
  errorMessage,
  historyTasks,
  latestTask,
  chooseImage,
  applyAgentImage,
  updateTopK,
  previewImage,
  openPlayerDetail,
  loadHistory,
  submitQuery,
  selectHistoryTask,
  removeTask
} = useReidPage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const isSampleReady = computed(() => Boolean(selectedImagePath.value))
const targetImage = computed(() => resolveDisplayImageUrl(selectedImagePath.value || defaultTargetImage, defaultTargetImage))
const localSampleImage = computed(() => (selectedImagePath.value ? targetImage.value : ''))
const {
  resolveResultImage,
  markResultImageFailed
} = useReidResultImageFallback({
  latestTask,
  targetImage,
  localSampleImage
})
const topResult = computed(() => latestTask.value?.results[0] || null)
const candidateResults = computed(() => latestTask.value?.results.slice(1, 3) || [])
const historyPreviewTasks = computed(() => historyTasks.value.slice(0, 3))
const pendingDeleteTask = ref<NormalizedReidTask | null>(null)
const sampleStatus = computed(() => (selectedImagePath.value ? '已就绪' : latestTask.value ? '可复用' : '待上传'))
const sampleDescription = computed(() => {
  if (selectedImagePath.value) {
    return '当前样本将用于快速开始新一轮球员识别与回看'
  }

  if (latestTask.value) {
    return '沿用最近一次识别样本，可直接预览或重新识别'
  }

  return '上传球员图像后快速完成识别与回看'
})
const heroMetrics = computed(() => [
  {
    value: sampleStatus.value,
    label: 'Status',
    hint: selectedImagePath.value || latestTask.value ? '已就绪' : '等待样本'
  },
  { value: String(topK.value), label: 'Top K', hint: '候选数' },
  {
    value: historyTasks.value.length ? String(historyTasks.value.length) : '--',
    label: 'Recent',
    hint: '最近任务'
  }
])
const heroNotice = computed(() => {
  if (searching.value) {
    return '识别任务进行中，请稍候查看结果'
  }

  if (selectedImagePath.value) {
    return '样本已就绪，点击开始识别'
  }

  if (latestTask.value) {
    return '可直接使用最近样本继续识别'
  }

  return '请先上传样本，再开始识别'
})
const resultMetrics = computed(() => {
  if (!latestTask.value) {
    return []
  }

  return [
    { value: latestTask.value.resultCountText, label: '候选返回', hint: latestTask.value.topKText ? `本轮 Top ${latestTask.value.topKText}` : '本轮结果' },
    { value: topResult.value?.similarityText || '--', label: '最高匹配', hint: topResult.value ? 'Top1 候选置信度' : '等待主候选' },
    { value: latestTask.value.costText, label: '识别耗时', hint: latestTask.value.displayTime || '系统返回时间' }
  ]
})
const workspaceLine = computed(() => {
  if (!latestTask.value) {
    return '上传样本后将生成新的球员识别任务'
  }

  return `${latestTask.value.displayTime} / ${latestTask.value.costText}`
})

const openLogin = () => {
  openLoginPage({ redirect: getCurrentPageUrl() })
}

const setTopK = (value: number) => {
  updateTopK(value)
}

const openHistoryPage = () => {
  uni.navigateTo({ url: AI_PAGE_ROUTES.reidHistory })
}

const openVideoPage = () => {
  uni.navigateTo({ url: AI_PAGE_ROUTES.reidVideo })
}

const openFeedbackPage = () => {
  uni.navigateTo({ url: AI_PAGE_ROUTES.reidFeedback })
}

const previewTargetImage = () => {
  previewImage(targetImage.value)
}

const handlePrimaryAction = () => {
  if (selectedImagePath.value || latestTask.value) {
    void submitQuery()
    return
  }

  chooseImage()
}

const previewMainResult = () => {
  if (!latestTask.value || !topResult.value) {
    return
  }

  previewResolvedResultImage(topResult.value)
}

const previewCandidate = (item: NormalizedReidMatchItem) => {
  if (!latestTask.value) {
    return
  }

  previewResolvedResultImage(item)
}

const previewResolvedResultImage = (item: NormalizedReidMatchItem) => {
  const current = resolveResultImage(item)
  previewImage(
    current,
    latestTask.value?.results.map(resolveResultImage).filter((imageUrl) => imageUrl.length > 0)
  )
}

const previewHistoryTask = (task: NormalizedReidTask) => {
  previewImage(task.queryImgUrl)
}

const askRemoveHistoryTask = (task: NormalizedReidTask) => {
  pendingDeleteTask.value = task
}

const closeRemoveHistoryDialog = () => {
  if (deletingTaskId.value) {
    return
  }

  pendingDeleteTask.value = null
}

const confirmRemoveHistoryTask = async () => {
  if (!pendingDeleteTask.value) {
    return
  }

  const task = pendingDeleteTask.value
  pendingDeleteTask.value = null
  await removeTask(task)
}

onLoad((query) => {
  const { bundleId, autoRun, image } = readFirstLobsterImageFromQuery(query as LobsterAgentAttachmentQuery)
  if (!bundleId || !image?.filePath) {
    return
  }

  void applyAgentImage(image.filePath, autoRun).finally(() => clearLobsterAgentAttachmentBundle(bundleId))
})

onShow(() => {
  authStore.bootstrap()
  if (authStore.isLoggedIn) {
    void loadHistory()
  }
})
</script>

<template>
  <view class="reid-page">
    <AppPageHeader subtitle="训练球员识别" :back-url="AI_PAGE_ROUTES.center" />

    <view class="reid-page__body">

      <view class="reid-overview-card">
        <text class="reid-overview-card__desc">{{ sampleDescription }}</text>

        <view class="reid-overview-card__metrics">
          <view v-for="item in heroMetrics" :key="item.label" class="reid-overview-metric">
            <text class="reid-overview-metric__label">{{ item.label }}</text>
            <view class="reid-overview-metric__value-row" :class="{ 'reid-overview-metric__value-row--status': item.label === 'Status' }">
              <view v-if="item.label === 'Status'" class="reid-overview-metric__dot" />
              <text class="reid-overview-metric__value">{{ item.value }}</text>
            </view>
          </view>
        </view>

        <view class="reid-overview-card__notice">
          <text class="reid-overview-card__notice-icon">✦</text>
          <text class="reid-overview-card__notice-text">{{ heroNotice }}</text>
        </view>
      </view>

      <view class="reid-sample-head">
        <text class="reid-sample-head__label">Latest Sample</text>
        <text class="reid-sample-head__value">Current Input</text>
      </view>

      <view class="reid-sample-card">
        <view class="reid-sample-card__media" :class="{ 'reid-sample-card__media--uploaded': isSampleReady }">
          <image class="reid-sample-card__image" :src="targetImage" :mode="isSampleReady ? 'aspectFit' : 'aspectFill'" />
          <view v-if="!isSampleReady" class="reid-sample-card__fallback-tint" />
          <view v-if="isSampleReady" class="reid-sample-card__mask" />
          <view class="reid-sample-card__actions">
            <view class="reid-sample-card__button" @tap="chooseImage">
              <text class="reid-sample-card__button-icon">↻</text>
              <text>替换样本</text>
            </view>
            <view class="reid-sample-card__button reid-sample-card__button--secondary" @tap="previewTargetImage">
              <text class="reid-sample-card__button-icon">◉</text>
              <text>预览</text>
            </view>
          </view>
        </view>
      </view>

      <template v-if="!isLoggedIn">
        <view class="state-wrap">
          <MobileStateCard
            title="登录后使用训练球员识别"
            message="登录后可上传识别样本、查看主候选结果，并继续进入视频检索、识别历史和人工纠偏页面。"
            button-text="去登录"
            @action="openLogin"
          />
        </view>
      </template>

      <template v-else>
        <view v-if="errorMessage" class="state-wrap">
          <MobileStateCard title="当前提示" :message="errorMessage" tone="error" />
        </view>

        <view class="reid-control-panel">
          <view class="reid-query-row reid-query-row--panel">
            <view class="reid-query-chip" :class="{ 'reid-query-chip--active': topK === 3 }" @tap="setTopK(3)">K=3</view>
            <view class="reid-query-chip" :class="{ 'reid-query-chip--active': topK === 5 }" @tap="setTopK(5)">K=5</view>
            <view class="reid-query-chip" :class="{ 'reid-query-chip--active': topK === 10 }" @tap="setTopK(10)">K=10</view>
          </view>
          <view class="reid-query-actions reid-query-actions--hero">
            <view class="reid-primary-cta" @tap="handlePrimaryAction">
              <text class="reid-primary-cta__icon">⚡</text>
              <text>{{ searching ? '球员识别中...' : '开始识别' }}</text>
            </view>
            <view class="reid-secondary-cta" @tap="openFeedbackPage">人工纠偏</view>
          </view>
        </view>

        <MobileWorkbenchSectionCard v-if="latestTask" step="RESULT" title="识别结果" description="主候选优先展示，次候选仅作为辅助判断。">
          <MobileTaskMeta :badge="latestTask.statusLabel" :line="workspaceLine" />

          <view v-if="resultMetrics.length" class="metric-box">
            <MobileMetricStrip :items="resultMetrics" />
          </view>

          <view class="reid-result-card">
            <view v-if="topResult" class="result-stage__main">
              <view class="result-stage__hero">
                <view class="result-stage__media" @tap="previewMainResult">
                  <image class="result-stage__image result-stage__image--fit" :src="resolveResultImage(topResult)" mode="aspectFit" @error="markResultImageFailed(topResult)" />
                  <view class="result-stage__mask" />
                  <view class="result-stage__score-chip">
                    <text class="result-stage__score-value">{{ topResult.similarityText }}</text>
                    <text class="result-stage__score-label">主匹配</text>
                  </view>
                </view>

                <view class="result-stage__body">
                  <view class="result-stage__title-row">
                    <text class="result-stage__medal result-stage__medal--gold">🥇</text>
                    <text class="result-stage__title">{{ topResult.playerName }}</text>
                  </view>
                  <text class="result-stage__eyebrow result-stage__eyebrow--sub">{{ topResult.rankLabel }}</text>
                  <text class="result-stage__meta">
                    {{ latestTask?.topKText ? `Top ${latestTask.topKText}` : 'Top K' }} / {{ latestTask?.costText || '本轮识别' }}
                  </text>
                  <text class="result-stage__desc">当前主候选，优先预览大图并进入球员档案完成核对。</text>
                  <view class="result-stage__actions">
                    <text class="mini-action" @tap="previewMainResult">预览结果</text>
                    <text class="mini-action mini-action--primary" @tap="openFeedbackPage">去纠错</text>
                  </view>
                </view>
              </view>
            </view>

            <view class="reid-result-card__hint">当前页仅展示 Top1、Top2、Top3 作为快速判断。若需查看更多候选，请进入检索历史继续查看完整结果。</view>

            <view v-if="candidateResults.length" class="candidate-grid">
              <view v-for="(item, index) in candidateResults" :key="item.key" class="candidate-card">
                <view class="candidate-card__media" @tap="previewCandidate(item)">
                  <image class="candidate-card__image" :src="resolveResultImage(item)" mode="aspectFill" @error="markResultImageFailed(item)" />
                  <text class="candidate-card__score">{{ item.similarityText }}</text>
                </view>
                <text class="candidate-card__rank">{{ item.rankLabel }}</text>
                <view class="candidate-card__title-row">
                  <text v-if="index < 2" class="candidate-card__medal" :class="index === 0 ? 'candidate-card__medal--silver' : 'candidate-card__medal--bronze'">{{ index === 0 ? '🥈' : '🥉' }}</text>
                  <text class="candidate-card__title">{{ item.playerName }}</text>
                </view>
                <view class="candidate-card__actions">
                  <text class="mini-action" @tap="previewCandidate(item)">预览</text>
                  <text class="mini-action mini-action--primary" @tap="openFeedbackPage">纠错</text>
                </view>
              </view>
            </view>
          </view>

          <text v-if="latestTask.errorMessage" class="task-error">{{ latestTask.errorMessage }}</text>
        </MobileWorkbenchSectionCard>

        <MobileWorkbenchSectionCard step="TOOLS" title="工具与分析" description="识别完成后继续进入视频检索、识别历史或人工纠偏。">
          <view class="reid-shortcut-grid">
            <view class="shortcut-card shortcut-card--video" @tap="openVideoPage">
              <view class="shortcut-card__inner">
                <view class="shortcut-card__shine" />
                <view class="shortcut-card__icon-wrap shortcut-card__icon-wrap--video">
                  <AiWorkbenchIcon name="clip" class="shortcut-card__platform-icon" />
                </view>
                <text class="shortcut-card__title">视频检索</text>
                <text class="shortcut-card__desc">继续做片段级人物检索与时间轴回看。</text>
                <view class="shortcut-card__cta shortcut-card__cta--video">
                  <text>进入检索</text>
                  <text class="shortcut-card__arrow">→</text>
                </view>
              </view>
            </view>

            <view class="shortcut-card shortcut-card--history" @tap="openHistoryPage">
              <view class="shortcut-card__inner">
                <view class="shortcut-card__shine" />
                <view class="shortcut-card__icon-wrap shortcut-card__icon-wrap--history">
                  <AiWorkbenchIcon name="history" class="shortcut-card__platform-icon" />
                </view>
                <text class="shortcut-card__title">识别历史</text>
                <text class="shortcut-card__desc">回看最近任务并复盘主候选结果。</text>
                <view class="shortcut-card__cta shortcut-card__cta--history">
                  <text>查看记录</text>
                  <text class="shortcut-card__arrow">→</text>
                </view>
              </view>
            </view>

            <view class="shortcut-card shortcut-card--feedback" @tap="openFeedbackPage">
              <view class="shortcut-card__inner">
                <view class="shortcut-card__shine" />
                <view class="shortcut-card__icon-wrap shortcut-card__icon-wrap--feedback">
                  <AiWorkbenchIcon name="advice" class="shortcut-card__platform-icon" />
                </view>
                <text class="shortcut-card__title">人工纠偏</text>
                <text class="shortcut-card__desc">对低置信结果做确认、驳回与重绑。</text>
                <view class="shortcut-card__cta shortcut-card__cta--feedback">
                  <text>开始纠偏</text>
                  <text class="shortcut-card__arrow">→</text>
                </view>
              </view>
            </view>
          </view>
        </MobileWorkbenchSectionCard>

        <MobileWorkbenchSectionCard step="RECORDS" title="最近记录" description="最近三条高频回看任务，完整列表再进入历史页。">
          <view class="history-list">
            <view v-if="historyPreviewTasks.length" v-for="item in historyPreviewTasks" :key="item.taskId" class="history-card">
              <view class="history-card__content" @tap="selectHistoryTask(item)">
                <view class="history-card__thumb">
                  <image v-if="item.queryImgUrl" class="history-card__image" :src="item.queryImgUrl" mode="aspectFill" />
                </view>
                <view class="history-card__copy">
                  <view class="history-card__top">
                    <text class="history-card__title">{{ item.statusLabel }}</text>
                    <text class="history-card__badge">{{ item.resultCountText }} 条</text>
                  </view>
                  <text class="history-card__meta">{{ item.displayTime }} • Top K {{ item.topKText }}</text>
                  <text class="history-card__desc">{{ item.costText }}，可直接载入继续回看。</text>
                </view>
              </view>
              <view class="history-card__actions">
                <text class="mini-action" @tap="previewHistoryTask(item)">原图</text>
                <text class="mini-action mini-action--danger" @tap="askRemoveHistoryTask(item)">
                  {{ deletingTaskId === item.taskId ? '删除中...' : '删除' }}
                </text>
              </view>
            </view>
            <view v-else-if="loadingHistory" class="inline-status">正在同步历史任务...</view>
            <view v-else class="inline-status">还没有图片检索记录。</view>
          </view>
        </MobileWorkbenchSectionCard>
      </template>
    </view>

    <view v-if="pendingDeleteTask" class="reid-modal">
      <view class="reid-modal__scrim" @tap="closeRemoveHistoryDialog" />
      <view class="reid-modal__panel">
        <text class="reid-modal__title">删除最近记录</text>
        <text class="reid-modal__desc">删除后将无法在最近记录中继续查看这条检索结果，是否继续？</text>
        <view class="reid-modal__actions">
          <view class="reid-modal__button reid-modal__button--ghost" @tap="closeRemoveHistoryDialog">我再想想</view>
          <view class="reid-modal__button reid-modal__button--danger" @tap="confirmRemoveHistoryTask">
            {{ deletingTaskId ? '删除中...' : '确认删除' }}
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>

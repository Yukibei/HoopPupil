<script setup lang="ts">
import { computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import MobileWorkbenchPageShell from '../../_components/MobileWorkbenchPageShell.vue'
import MobileWorkbenchSectionCard from '../../_components/MobileWorkbenchSectionCard.vue'
import MobileStateCard from '../../_components/MobileStateCard.vue'
import MobileTaskMeta from '../../_components/MobileTaskMeta.vue'
import MobileMetricStrip from '../../_components/MobileMetricStrip.vue'
import MobileActionButton from '../../_components/MobileActionButton.vue'
import AiToolSwitch from '../../_components/AiToolSwitch.vue'
import AiTipChipRow from '../_components/shared/AiTipChipRow.vue'
import VideoMaterialGrid from '../_components/video/VideoMaterialGrid.vue'
import VideoHistoryList from '../_components/video/VideoHistoryList.vue'
import { useAuthStore } from '../../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../../utils/auth'
import { resolveDisplayImageUrl } from '../../../utils/media/display'
import { videoMaterialLocalImages } from '../../../utils/media/localGallery'
import { AI_PAGE_ROUTES } from '../../../utils/pageRoutes'
import { useVideoPage } from '../../../hooks/ai/video'

const switchItems = [
  { key: 'video', label: 'AI 视频生成' },
  { key: 'clip', label: '智能剪辑' }
]

const materialTips = ['选择球员样本', '生成成片预览', '历史任务回看']
const durationPresets = [8, 15, 30]
const fallbackMaterials = [
  {
    key: 'player',
    title: '球员样本',
    meta: '默认训练样本',
    imageUrl: videoMaterialLocalImages[0]
  },
  {
    key: 'rim',
    title: '球馆镜头',
    meta: '环境光效参考',
    imageUrl: videoMaterialLocalImages[1]
  },
  {
    key: 'shoe',
    title: '装备氛围',
    meta: '品牌质感参考',
    imageUrl: videoMaterialLocalImages[2]
  }
]

const authStore = useAuthStore()
const {
  playerOptions,
  selectedPlayerId,
  selectedPlayerName,
  selectedType,
  title,
  style,
  duration,
  prompt,
  loadingHistory,
  generating,
  deletingVideoId,
  errorMessage,
  historyVideos,
  currentVideo,
  videoTypeOptions,
  loadPlayerOptions,
  selectPlayer,
  loadHistory,
  submitCreate,
  viewVideo,
  copyVideoUrl,
  deleteVideo
} = useVideoPage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const selectedMode = computed(() => videoTypeOptions.find((item) => item.value === selectedType.value) || videoTypeOptions[0])
const materialCards = computed(() => {
  if (playerOptions.value.length > 0) {
    return playerOptions.value.slice(0, 3).map((item, index) => ({
      key: item.playerId || `material-${index}`,
      title: item.playerName,
      meta: item.meta,
      imageUrl: resolveDisplayImageUrl(item.avatarUrl, fallbackMaterials[index]?.imageUrl || fallbackMaterials[0].imageUrl),
      selected: selectedPlayerId.value === item.playerId,
      playerId: item.playerId
    }))
  }

  return fallbackMaterials.map((item) => ({
    ...item,
    selected: false,
    playerId: ''
  }))
})

const selectedMaterial = computed(() => materialCards.value.find((item) => item.selected) || materialCards.value[0] || fallbackMaterials[0])
const heroMetrics = computed(() => [
  { value: selectedMode.value?.label || '个人集锦', label: '生成模式', hint: '当前视频协议' },
  { value: `${duration.value}s`, label: '片长预设', hint: '输出时长' },
  {
    value: historyVideos.value.length ? String(historyVideos.value.length) : '--',
    label: '历史任务',
    hint: currentVideo.value?.statusLabel || '等待创建'
  }
])
const heroFootnote = computed(() => {
  if (!currentVideo.value) {
    return '先选择球员样本并填写标题，工作台会自动接入最新视频任务。'
  }
  return `${currentVideo.value.statusLabel} · ${currentVideo.value.displayTime} · ${currentVideo.value.providerLabel}`
})
const resultMetrics = computed(() => {
  if (!currentVideo.value) {
    return []
  }
  return [
    { value: currentVideo.value.durationText, label: '成片时长', hint: currentVideo.value.videoTypeLabel },
    { value: currentVideo.value.costText, label: '生成耗时', hint: currentVideo.value.providerLabel },
    { value: currentVideo.value.statusLabel, label: '任务状态', hint: currentVideo.value.statsLine }
  ]
})
const progressValue = computed(() => {
  if (!currentVideo.value) {
    return 0
  }
  if (currentVideo.value.status === '2' || currentVideo.value.status === '3') {
    return 100
  }
  if (currentVideo.value.status === '1') {
    return 74
  }
  return 18
})
const resultPreviewImage = computed(
  () =>
    resolveDisplayImageUrl(
      currentVideo.value?.thumbnailUrl || currentVideo.value?.coverUrl || selectedMaterial.value?.imageUrl,
      fallbackMaterials[0].imageUrl
    )
)
const visibleHistoryVideos = computed(() => historyVideos.value.slice(0, 4))

const openLogin = () => {
  openLoginPage({ redirect: getCurrentPageUrl() })
}

const openClipPage = () => {
  uni.navigateTo({ url: AI_PAGE_ROUTES.clip })
}

const handleToolSelect = (key: string) => {
  if (key === 'clip') {
    openClipPage()
  }
}
const pickMaterial = (playerId: string) => {
  if (!playerId) {
    return
  }
  const option = playerOptions.value.find((item) => item.playerId === playerId)
  if (!option) {
    return
  }
  selectPlayer(option)
}
const selectType = (value: (typeof videoTypeOptions)[number]['value']) => {
  selectedType.value = value
}
const setDuration = (value: number) => {
  duration.value = value
}

onShow(() => {
  authStore.bootstrap()
  if (authStore.isLoggedIn) {
    void Promise.all([loadPlayerOptions(), loadHistory()])
  }
})
</script>

<template>
  <MobileWorkbenchPageShell
    eyebrow="AI Video"
    title="AI 视频生成工作台"
    description="把球员样本、风格参数、生成进度和历史记录统一到一条更清晰的视频生产链路里。"
    :metrics="heroMetrics"
    :footnote="heroFootnote"
    show-brand-bar
  >
    <template #toolbar>
      <AiToolSwitch :items="switchItems" active-key="video" @select="handleToolSelect" />
    </template>
    <template #heroFooter>
      <view class="video-hero__overview">
        <view class="video-hero__media">
          <image class="video-hero__image" :src="selectedMaterial.imageUrl" mode="aspectFill" />
          <view class="video-hero__status-badge">
            <text>{{ currentVideo?.statusLabel || 'READY' }}</text>
          </view>
        </view>
        <view class="video-hero__summary">
          <text class="video-hero__eyebrow">Cinematic Pipeline</text>
          <text class="video-hero__title">{{ selectedPlayerName || selectedMaterial.title }}</text>
          <text class="video-hero__desc">{{ selectedMode.description }}</text>
          <text class="video-hero__task-line">标题：{{ title || '未填写' }} · 风格：{{ style || '默认风格' }}</text>
          <view class="video-tag-row">
            <text class="video-tag-row__item">{{ selectedMode.label }}</text>
            <text class="video-tag-row__item">{{ duration }}s</text>
            <text class="video-tag-row__item">{{ currentVideo?.providerLabel || '默认引擎' }}</text>
          </view>
        </view>
      </view>
      <view class="action-row">
        <MobileActionButton compact variant="ghost" @tap="openClipPage">进入智能剪辑</MobileActionButton>
        <MobileActionButton compact :loading="generating" :disabled="generating" @tap="submitCreate">
          {{ generating ? '生成中...' : '开始生成视频' }}
        </MobileActionButton>
      </view>
    </template>

    <view v-if="!isLoggedIn" class="state-wrap">
      <MobileStateCard
        title="登录后创建 AI 视频"
        message="登录后可选择球员样本、生成视频成片，并继续查看历史记录和智能剪辑结果。"
        button-text="去登录"
        @action="openLogin"
      />
    </view>
    <template v-else>
      <view v-if="errorMessage" class="state-wrap">
        <MobileStateCard title="当前提示" :message="errorMessage" tone="error" />
      </view>
      <MobileWorkbenchSectionCard
        step="MATERIAL"
        title="选择球员样本"
        description="优先选择本次要出片的球员，工作台会用样本卡来承接首屏视觉和生成上下文。"
      >
        <AiTipChipRow :items="materialTips" />
        <VideoMaterialGrid :items="materialCards" @select="pickMaterial" />
      </MobileWorkbenchSectionCard>
      <MobileWorkbenchSectionCard
        step="CONFIG"
        title="配置生成参数"
        description="保留模式、标题、风格和片长四类关键参数，让首支成片路径更明确。"
      >
        <view class="mode-row">
          <text
            v-for="item in videoTypeOptions"
            :key="item.value"
            class="mode-chip"
            :class="{ 'mode-chip--active': selectedType === item.value }"
            @tap="selectType(item.value)"
          >
            {{ item.label }}
          </text>
        </view>
        <input v-model.trim="title" class="field-input" type="text" placeholder="输入视频标题" />
        <input v-model.trim="style" class="field-input" type="text" placeholder="输入风格，如：热血集锦 / 纪实战报" />
        <view class="preset-row">
          <text
            v-for="item in durationPresets"
            :key="item"
            class="preset-chip"
            :class="{ 'preset-chip--active': duration === item }"
            @tap="setDuration(item)"
          >
            {{ item }}s
          </text>
        </view>
        <textarea
          v-if="selectedType === 'custom'"
          v-model.trim="prompt"
          class="field-textarea"
          placeholder="补充镜头节奏、字幕风格和情绪关键词"
        />
      </MobileWorkbenchSectionCard>
      <MobileWorkbenchSectionCard
        step="OUTPUT"
        title="当前任务"
        description="把当前任务进度、预览画面和结果动作放到一张卡里，方便连续回看。"
      >
        <template v-if="currentVideo">
          <MobileTaskMeta :badge="currentVideo.statusLabel" :line="`${currentVideo.videoTypeLabel} / ${currentVideo.displayTime}`" />
          <view class="metric-box">
            <MobileMetricStrip :items="resultMetrics" />
          </view>
          <view class="progress-panel">
            <view class="progress-panel__head">
              <text class="progress-panel__label">任务进度</text>
              <text class="progress-panel__value">{{ progressValue }}%</text>
            </view>
            <view class="progress-panel__track">
              <view class="progress-panel__bar" :style="{ width: `${progressValue}%` }" />
            </view>
          </view>
          <video
            v-if="currentVideo.status === '2' && currentVideo.videoUrl"
            class="result-player"
            :src="currentVideo.videoUrl"
            controls
            object-fit="cover"
          />
          <image v-else class="result-cover" :src="resultPreviewImage" mode="aspectFill" />
          <text v-if="currentVideo.errorMessage" class="section-card__error">{{ currentVideo.errorMessage }}</text>
          <view class="action-row action-row--section">
            <MobileActionButton compact variant="ghost" @tap="viewVideo(currentVideo)">刷新任务</MobileActionButton>
            <MobileActionButton
              compact
              :variant="currentVideo.status === '2' ? 'primary' : 'neutral'"
              @tap="currentVideo.status === '2' ? copyVideoUrl(currentVideo) : openClipPage()"
            >
              {{ currentVideo.status === '2' ? '复制视频链接' : '去智能剪辑' }}
            </MobileActionButton>
          </view>
        </template>
        <view v-else class="result-empty">
          <text class="result-empty__title">还没有正在处理的视频任务</text>
          <text class="result-empty__desc">选择球员、填写标题后点击开始生成，当前任务会显示在这里。</text>
        </view>
      </MobileWorkbenchSectionCard>
      <MobileWorkbenchSectionCard
        step="HISTORY"
        title="历史记录"
        description="保留最新任务回看、复制链接和删除动作，确保视频工作流始终可追溯。"
      >
        <view v-if="loadingHistory && !historyVideos.length" class="inline-status">
          <text>历史任务加载中...</text>
        </view>
        <view v-else-if="!historyVideos.length" class="result-empty">
          <text class="result-empty__title">还没有历史视频任务</text>
          <text class="result-empty__desc">首支成片生成后，会在这里沉淀最近的视频记录。</text>
        </view>
        <VideoHistoryList
          v-else
          :items="visibleHistoryVideos"
          :deleting-video-id="deletingVideoId"
          :fallback-image="fallbackMaterials[0].imageUrl"
          @view="viewVideo"
          @copy="copyVideoUrl"
          @delete="deleteVideo"
        />
      </MobileWorkbenchSectionCard>
    </template>
  </MobileWorkbenchPageShell>
</template>

<style scoped src="./index.scss" lang="scss"></style>

<script setup lang="ts">
import { computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import MobileWorkbenchPageShell from '../../_components/MobileWorkbenchPageShell.vue'
import MobileWorkbenchSectionCard from '../../_components/MobileWorkbenchSectionCard.vue'
import MobileStateCard from '../../_components/MobileStateCard.vue'
import MobileTaskMeta from '../../_components/MobileTaskMeta.vue'
import MobileMetricStrip from '../../_components/MobileMetricStrip.vue'
import MobileActionButton from '../../_components/MobileActionButton.vue'
import AppPageHeader from '../../_components/AppPageHeader.vue'
import StyleSelector from '../_components/StyleSelector.vue'
import AiHistoryRecordCard from '../_components/shared/AiHistoryRecordCard.vue'
import AiTipChipRow from '../_components/shared/AiTipChipRow.vue'
import { useAuthStore } from '../../../store/auth'
import { buildPageUrl, getCurrentPageUrl, openLoginPage } from '../../../utils/auth'
import { resolveDisplayImageUrl } from '../../../utils/media/display'
import { aiAvatarLocalImage } from '../../../utils/media/localGallery'
import { AI_PAGE_ROUTES } from '../../../utils/pageRoutes'
import {
  clearLobsterAgentAttachmentBundle,
  readFirstLobsterImageFromQuery,
  type LobsterAgentAttachmentQuery
} from '../../../utils/ai/mobile-agent'
import { useAvatarPage } from '../../../hooks/ai/avatar'

const uploadTips = ['光线充足', '面部清晰', '避免遮挡']

const authStore = useAuthStore()
const avatarPreviewFallback = resolveDisplayImageUrl(aiAvatarLocalImage, aiAvatarLocalImage)
const {
  avatarStyleOptions,
  selectedImagePath,
  selectedStyle,
  loadingHistory,
  generating,
  applyingAvatarId,
  errorMessage,
  avatarTasks,
  latestTask,
  chooseImage,
  applyAgentImage,
  loadAvatarHistory,
  submitGenerate,
  previewAvatar,
  applyAvatarToProfile,
  saveAvatar
} = useAvatarPage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const profileAvatar = computed(() => resolveDisplayImageUrl(authStore.profile?.avatar?.trim() || '', ''))
const selectedStyleLabel = computed(
  () => avatarStyleOptions.find((item) => item.value === selectedStyle.value)?.label || '热血头像'
)
const latestCompletedTask = computed(() =>
  avatarTasks.value.find((item) => item.status === '1') || (latestTask.value?.status === '1' ? latestTask.value : null)
)
const latestPreviewUrl = computed(() =>
  latestTask.value?.previewImg || selectedImagePath.value || avatarPreviewFallback
)
const latestPreviewBadge = computed(() => {
  if (generating.value || latestTask.value?.status === '0') return '生成中'
  if (latestTask.value?.status === '2') return '失败留底'
  if (latestTask.value?.isDemoResult) return '演示模式'
  if (latestTask.value?.status === '1') return '最新头像'
  if (selectedImagePath.value) return '底图就绪'
  return '兜底预览'
})
const latestPreviewHint = computed(() => {
  if (generating.value || latestTask.value?.status === '0') {
    return '当前先展示底图，完成后会自动切换成片。'
  }
  if (latestTask.value?.status === '2') {
    return latestTask.value.errorMessage || '生成失败，保留底图方便你重新提交。'
  }
  if (latestTask.value?.isDemoResult) {
    return '当前为演示模式，结果沿用原图。接入真实引擎后会显示新头像。'
  }
  if (latestTask.value?.status === '1') {
    return '头像成片已就绪，可预览、保存或设为头像。'
  }
  if (selectedImagePath.value) {
    return '底图已就绪，点击开始生成后这里会承接成片。'
  }
  return '生成前先显示篮球头像兜底图，避免工作台留白。'
})
const historyImageSrc = (item: { previewImg?: string }) => item.previewImg || avatarPreviewFallback
const heroMetrics = computed(() => [
  { value: selectedStyleLabel.value, label: '当前风格', hint: '先定风格再生成' },
  {
    value: avatarTasks.value.length ? String(avatarTasks.value.length) : '--',
    label: '已创作作品数',
    hint: '最近头像记录'
  },
  {
    value: isLoggedIn.value ? 'PRO 专家级' : '未登录',
    label: '账户状态',
    hint: latestTask.value?.displayTime || '等待同步'
  }
])
const latestMetrics = computed(() => {
  if (!latestTask.value) {
    return []
  }

  return [
    { value: latestTask.value.styleLabel, label: '风格' },
    { value: latestTask.value.provider, label: '引擎' },
    { value: latestTask.value.costText, label: '耗时' }
  ]
})
const jerseySourceLine = computed(() => {
  if (latestCompletedTask.value?.styleLabel) {
    return `${latestCompletedTask.value.styleLabel} 已可直接带入球衣换装。`
  }

  if (selectedImagePath.value) {
    return '当前底图已就绪，可先进入球衣页预览换装布局。'
  }

  return '先完成头像生成，再把最近作品作为球衣换装的起点。'
})

const openLogin = () => {
  openLoginPage({
    redirect: getCurrentPageUrl()
  })
}

const openJerseyPage = () => {
  const sourceTask = latestCompletedTask.value
  const previewImage = sourceTask?.previewImg || selectedImagePath.value || avatarPreviewFallback

  uni.navigateTo({
    url: buildPageUrl(AI_PAGE_ROUTES.jersey, {
      avatarId: sourceTask?.avatarId,
      previewImage,
      styleLabel: sourceTask?.styleLabel || selectedStyleLabel.value,
      sourceTitle: sourceTask ? '最近头像作品' : selectedImagePath.value ? '当前上传底图' : '当前头像底图'
    })
  })
}

const previewLatestTask = () => {
  if (!latestTask.value) {
    return
  }

  previewAvatar(latestTask.value)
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
    void loadAvatarHistory()
  }
})
</script>

<template>
  <view class="ai-avatar-page-wrap">
    <AppPageHeader subtitle="训练中枢" :back-url="AI_PAGE_ROUTES.center">
      <template #default>
        <view class="ai-avatar-topbar__avatar">
          <image
            v-if="profileAvatar"
            class="ai-avatar-topbar__avatar-img"
            :src="profileAvatar"
            mode="aspectFill"
          />
          <view v-else class="ai-avatar-topbar__avatar-placeholder">
            <view class="ai-avatar-topbar__avatar-head" />
            <view class="ai-avatar-topbar__avatar-body" />
          </view>
        </view>
      </template>
    </AppPageHeader>

    <view class="ai-avatar-page__shell">
      <MobileWorkbenchPageShell
        class="ai-avatar-page"
        eyebrow=""
        title="AI头像工作台"
        description="上传底图、生成头像、继续球衣换装，开启你的数字球员生涯。"
        :metrics="heroMetrics"
      >
        <template #heroFooter>
          <view class="avatar-flow-rail">
            <view class="avatar-flow-step avatar-flow-step--active">
              <text class="avatar-flow-step__index">1</text>
              <text class="avatar-flow-step__label">上传</text>
            </view>
            <view class="avatar-flow-line" />
            <view class="avatar-flow-step">
              <text class="avatar-flow-step__index">2</text>
              <text class="avatar-flow-step__label">生成</text>
            </view>
            <view class="avatar-flow-line" />
            <view class="avatar-flow-step">
              <text class="avatar-flow-step__index">3</text>
              <text class="avatar-flow-step__label">换装</text>
            </view>
          </view>
        </template>

        <view v-if="!isLoggedIn" class="state-wrap avatar-login-state">
          <view class="avatar-login-state__intro">
            <text class="avatar-login-state__eyebrow">Access Required</text>
            <text class="avatar-login-state__title">登录后解锁头像创作台</text>
            <text class="avatar-login-state__desc">
              生成、保存、应用头像，以及把最近作品带入球衣定制，都在同一条链路里完成。
            </text>
          </view>
          <MobileStateCard
            title="登录后继续使用"
            message="登录后可生成、保存并应用 AI 头像，也能把最近作品继续带入球衣换装。"
            button-text="去登录"
            @action="openLogin"
          />
        </view>

        <template v-else>
          <MobileWorkbenchSectionCard
            class="avatar-section avatar-section--source"
            step="底图上传"
            title="底图上传"
            description="建议选择正脸清晰、主体占比高的自拍或球场照，便于后续生成与换装。"
          >
            <view class="avatar-upload-stage" @tap="chooseImage">
              <image
                v-if="selectedImagePath"
                class="avatar-upload-stage__image"
                :src="selectedImagePath"
                mode="aspectFill"
              />
              <view v-else class="avatar-upload-stage__placeholder">
                <view class="avatar-upload-stage__icon">
                  <text>+</text>
                </view>
                <text class="avatar-upload-stage__title">上传自拍/球场照</text>
                <text class="avatar-upload-stage__desc">支持 JPG, PNG 格式，文件大小不超过 10MB</text>
              </view>
              <view v-if="selectedImagePath" class="avatar-upload-stage__overlay">
                <text class="avatar-upload-stage__overlay-title">当前底图</text>
                <text class="avatar-upload-stage__overlay-desc">已就绪，可直接进入生成流程</text>
              </view>
            </view>
            <view class="avatar-upload-stage__meta">
              <text class="avatar-upload-stage__meta-label">拍摄规范</text>
              <text class="avatar-upload-stage__meta-text">正面、清晰、无遮挡、主体占比高。</text>
            </view>
            <AiTipChipRow class="avatar-tip-row" :items="uploadTips" />
            <MobileActionButton class="avatar-primary-action" variant="soft" compact @tap="chooseImage">
              {{ selectedImagePath ? '重新选择底图' : '上传照片' }}
            </MobileActionButton>
          </MobileWorkbenchSectionCard>

          <MobileWorkbenchSectionCard
            class="avatar-section avatar-section--style"
            step="风格选择"
            title="选择创作风格"
            description="先把风格方向定下来，后续球衣页可以直接继承同一批创作基调。"
          >
            <StyleSelector class="avatar-style-selector" v-model="selectedStyle" :options="avatarStyleOptions" />
          </MobileWorkbenchSectionCard>

          <MobileWorkbenchSectionCard
            class="avatar-section avatar-section--generate"
            step="生成任务"
            title="生成任务"
            description="生成后会在当前卡片保留轻摘要，并同步沉淀到历史作品列表。"
          >
            <view class="avatar-generation-stage" @tap="latestTask ? previewLatestTask : undefined">
              <image
                class="avatar-generation-stage__image"
                :src="latestPreviewUrl"
                mode="aspectFill"
              />
              <view class="avatar-generation-stage__overlay">
                <text class="avatar-generation-stage__badge">{{ latestPreviewBadge }}</text>
                <text class="avatar-generation-stage__title">头像预览区</text>
                <text class="avatar-generation-stage__desc">{{ latestPreviewHint }}</text>
              </view>
            </view>
            <MobileActionButton
              class="avatar-primary-action avatar-primary-action--hero"
              variant="soft"
              compact
              :loading="generating"
              :disabled="generating"
              @tap="submitGenerate"
            >
              {{ generating ? '生成中...' : '开始生成 AI 头像' }}
            </MobileActionButton>
            <text class="avatar-generation-note">预计生成时间：15 - 30 秒</text>
            <text v-if="errorMessage" class="section-card__error">{{ errorMessage }}</text>
            <template v-if="latestTask">
              <MobileTaskMeta class="avatar-task-meta" :badge="latestTask.statusLabel" :line="`${latestTask.styleLabel} / ${latestTask.displayTime}`" />
              <view class="metric-box avatar-metric-box">
                <MobileMetricStrip :items="latestMetrics" />
              </view>
              <text v-if="latestTask.errorMessage" class="section-card__error">{{ latestTask.errorMessage }}</text>
            </template>
          </MobileWorkbenchSectionCard>

          <MobileWorkbenchSectionCard
            class="avatar-section avatar-section--handoff"
            step="换装"
            title="解锁专属球衣"
            description="生成头像后，可继续进入球衣换装，穿上属于你的战袍。"
          >
            <view class="extension-card">
              <view class="extension-card__top">
                <view>
                  <text class="extension-card__eyebrow">下一步</text>
                  <text class="extension-card__title">球衣定制工作台</text>
                </view>
                <text class="extension-card__badge">{{ latestCompletedTask ? '可直接带入' : '准备中' }}</text>
              </view>
              <text class="extension-card__desc">{{ jerseySourceLine }}</text>
            </view>
            <MobileActionButton class="avatar-secondary-action" variant="ghost" compact @tap="openJerseyPage">进入球衣定制</MobileActionButton>
          </MobileWorkbenchSectionCard>

          <MobileWorkbenchSectionCard
            class="avatar-section avatar-section--history"
            step="历史作品"
            title="历史作品"
            description="统一保留回看、应用头像和保存到相册等动作。"
          >
            <view v-if="loadingHistory && !avatarTasks.length" class="inline-status avatar-inline-status">
              <text>头像历史加载中...</text>
            </view>
            <view v-else-if="!avatarTasks.length" class="inline-status avatar-inline-status">
              <text>还没有生成记录。</text>
            </view>
            <view v-if="avatarTasks.length" class="avatar-history-grid">
              <AiHistoryRecordCard
                v-for="item in avatarTasks"
                :key="item.avatarId"
                class="avatar-history-card"
                :image-src="historyImageSrc(item)"
                image-size="sm"
                :title="item.styleLabel"
                :badge="item.isDemoResult ? '演示模式' : item.statusLabel"
                :lines="[`${item.displayTime} / ${item.provider}`]"
              >
                <template #actions>
                  <text class="history-record-card__action history-record-card__action--preview" @tap="previewAvatar(item)">预览</text>
                  <text
                    class="history-record-card__action history-record-card__action--primary"
                    :class="{ 'history-record-card__action--disabled': item.status !== '1' || applyingAvatarId === item.avatarId }"
                    @tap="applyAvatarToProfile(item)"
                  >
                    {{ applyingAvatarId === item.avatarId ? '应用中...' : '设为头像' }}
                  </text>
                  <text
                    class="history-record-card__action history-record-card__action--secondary"
                    :class="{ 'history-record-card__action--disabled': item.status !== '1' }"
                    @tap="saveAvatar(item)"
                  >
                    保存
                  </text>
                </template>
              </AiHistoryRecordCard>
            </view>
          </MobileWorkbenchSectionCard>
        </template>
      </MobileWorkbenchPageShell>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>

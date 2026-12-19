<script setup lang="ts">
import { computed } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import AppPageHeader from '../../../_components/AppPageHeader.vue'
import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'
import MobileWorkbenchSectionCard from '../../../_components/MobileWorkbenchSectionCard.vue'
import MobileStateCard from '../../../_components/MobileStateCard.vue'
import PoseLabIcon from '../../_components/PoseLabIcon.vue'
import MatchResultPanel from './_components/MatchResultPanel.vue'
import MatchNextActionsPanel from './_components/MatchNextActionsPanel.vue'
import { useAuthStore } from '../../../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../../../utils/auth'
import { matchPlaceholderLocalImage } from '../../../../utils/media/localGallery'
import { AI_PAGE_ROUTES, resolvePoseTrainingEntry, resolvePoseTrainingRoute } from '../../../../utils/pageRoutes'
import { usePoseMatchPage } from './usePoseMatchPage'

const authStore = useAuthStore()
const poseTrainingEntry = resolvePoseTrainingEntry()
const poseTrainingRoute = resolvePoseTrainingRoute()
const {
  selectedImagePath,
  matching,
  errorMessage,
  pageModel,
  hasResult,
  taskLine,
  chooseImage,
  clearSession,
  previewSelectedImage,
  previewTemplate,
  submitMatch,
  openReportPage
} = usePoseMatchPage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const topCandidate = computed(() => pageModel.value.candidateCards[0] || null)
const secondaryCandidates = computed(() => pageModel.value.candidateCards.slice(1, 5))
const heroStatusText = computed(() => {
  if (matching.value) {
    return '正在比对动作截图与球星模板，请稍候查看主候选结果。'
  }

  if (errorMessage.value) {
    return errorMessage.value
  }

  if (topCandidate.value) {
    return `${topCandidate.value.starName} 是当前最接近的参考模板。`
  }

  return '先上传一张完整动作截图，再执行一次姿态匹配。'
})
const heroFootnote = computed(() => {
  if (!isLoggedIn.value) {
    return `登录后即可继续姿态匹配链路，并跳转到报告或${poseTrainingEntry.title}。`
  }

  return `${heroStatusText.value} · ${
    selectedImagePath.value ? '当前截图已就绪，可直接发起匹配。' : '当前还未上传动作截图。'
  }`
})
const heroLeadLabel = computed(() => (topCandidate.value ? 'TOP 相似度' : '候选数量'))
const heroLeadValue = computed(
  () => topCandidate.value?.similarityText || pageModel.value.summaryCards[0]?.value || '--'
)
const heroNextStep = computed(() =>
  topCandidate.value
    ? '查看姿态报告，继续对照动作细节与训练建议。'
    : '上传后会返回 Top 1 模板、次候选结果和后续动作建议。'
)
const runActionLabel = computed(() => {
  if (matching.value) {
    return '姿态匹配中...'
  }

  return hasResult.value ? '重新匹配模板' : '开始姿态匹配'
})
const taskBadge = computed(() => {
  if (matching.value) {
    return '匹配中'
  }

  return hasResult.value ? '结果已生成' : '等待提交'
})
const captureBadge = computed(() => (selectedImagePath.value ? '截图已就绪' : '点击上传动作截图'))

const openLogin = () => {
  openLoginPage({ redirect: getCurrentPageUrl() })
}

const openCenter = () => {
  uni.reLaunch({ url: AI_PAGE_ROUTES.center })
}

const openAnalyzePage = () => {
  uni.navigateTo({ url: AI_PAGE_ROUTES.pose })
}

const openTrainingPage = () => {
  uni.navigateTo({ url: poseTrainingRoute })
}

const refreshPage = () => {
  authStore.bootstrap()
}

onShow(() => {
  refreshPage()
})

onPullDownRefresh(() => {
  refreshPage()
  uni.stopPullDownRefresh()
})
</script>

<template>
  <view class="pose-match-page">
    <AppPageHeader subtitle="AI 姿态匹配" :back-url="AI_PAGE_ROUTES.pose">
      <template #default>
        <view class="pose-match-header-action pose-match-header-action--ghost" @tap="openCenter">
          <PoseLabIcon name="grid" class="pose-match-header-action__icon" />
        </view>
      </template>
    </AppPageHeader>

    <view class="pose-match-page__shell">
      <MobileWorkbenchPageShell
        eyebrow="姿态匹配"
        title="球星姿态模板匹配"
        description="把参考模板匹配从姿态分析页拆成独立工作台，优先确认当前动作最值得对照的球星模板。"
        :metrics="pageModel.summaryCards"
        :footnote="heroFootnote"
      >
        <template #toolbar>
          <view class="match-hero__toolbar">
            <view class="match-hero__badge">
              <PoseLabIcon name="match" class="match-hero__badge-icon" />
              <text>球星模板</text>
            </view>
            <view class="match-hero__badge match-hero__badge--ghost">
              <PoseLabIcon name="camera" class="match-hero__badge-icon" />
              <text>{{ captureBadge }}</text>
            </view>
            <view class="match-hero__badge match-hero__badge--ghost">
              <PoseLabIcon name="spark" class="match-hero__badge-icon" />
              <text>{{ taskBadge }}</text>
            </view>
          </view>
        </template>

        <template #heroFooter>
          <view class="match-hero__overview match-hero__overview--single">
            <view class="match-hero__summary-card match-hero__summary-card--wide">
              <view class="match-hero__summary-row">
                <text class="match-hero__summary-label">任务状态</text>
                <text class="match-hero__summary-value">{{ taskBadge }}</text>
              </view>
              <view class="match-hero__summary-row">
                <text class="match-hero__summary-label">当前任务</text>
                <text class="match-hero__summary-value match-hero__summary-value--soft">{{ taskLine }}</text>
              </view>
              <view class="match-hero__summary-row match-hero__summary-row--block">
                <text class="match-hero__summary-label">下一步</text>
                <text class="match-hero__summary-text">{{ heroNextStep }}</text>
              </view>
            </view>
          </view>

        </template>

        <view v-if="!isLoggedIn" class="match-state-wrap">
          <MobileStateCard
            title="登录后继续姿态匹配"
            :message="`登录后即可上传动作截图、查看球星模板候选，并跳转到独立报告和${poseTrainingEntry.title}链路。`"
            button-text="去登录"
            @action="openLogin"
          />
        </view>

        <template v-else>
          <view v-if="errorMessage" class="match-state-wrap">
            <MobileStateCard title="匹配提示" :message="errorMessage" tone="error" />
          </view>

          <MobileWorkbenchSectionCard
            step="截图"
            title="动作截图"
            description="点击预览区上传动作截图，完成后可直接预览，再从下方发起姿态匹配。"
          >
            <view
              v-if="selectedImagePath"
              class="match-preview-card match-preview-card--compact"
              @tap="previewSelectedImage"
            >
              <view class="match-preview-card__media match-preview-card__media--compact">
                <image class="match-preview-card__image" :src="selectedImagePath" mode="aspectFit" />
                <view class="match-preview-card__mask"></view>
                <view class="match-preview-card__overlay-card">
                  <text class="match-preview-card__overlay-text">点击预览图片</text>
                </view>
              </view>
            </view>

            <view v-else class="match-preview-card match-preview-card--compact" @tap="chooseImage">
              <view class="match-preview-card__media match-preview-card__media--compact match-preview-card__media--placeholder">
                <image class="match-preview-card__placeholder-image" :src="matchPlaceholderLocalImage" mode="aspectFill" />
                <view class="match-preview-card__mask"></view>
                <view class="match-preview-card__overlay-card">
                  <text class="match-preview-card__overlay-text">点击上传动作截图</text>
                </view>
              </view>
            </view>

            <view class="match-action-row">
              <button class="match-hero__cta match-hero__cta--inline" :loading="matching" :disabled="matching" @tap="submitMatch">
                <text>{{ runActionLabel }}</text>
                <PoseLabIcon name="spark" class="match-hero__cta-icon" />
              </button>
              <button class="match-action match-action--ghost match-action--inline" :disabled="!selectedImagePath && !hasResult" @tap="clearSession">清空当前</button>
            </view>
          </MobileWorkbenchSectionCard>

          <MobileWorkbenchSectionCard
            step="结果"
            title="模板结果"
            description="主候选单独突出，后续候选压缩为轻量信息列表，避免所有结果同层堆叠。"
          >
            <MatchResultPanel
              :top-candidate="topCandidate"
              :secondary-candidates="secondaryCandidates"
              :task-line="taskLine"
              @preview-template="previewTemplate"
              @open-report="openReportPage"
            />
          </MobileWorkbenchSectionCard>

          <MobileWorkbenchSectionCard
            step="后续"
            title="后续动作"
            :description="`确认参考模板后，再分流到姿态报告、姿态分析或${poseTrainingEntry.title}页面。`"
          >
            <MatchNextActionsPanel
              :has-result="hasResult"
              :training-label="poseTrainingEntry.title"
              @open-report="openReportPage"
              @open-analyze="openAnalyzePage"
              @open-training="openTrainingPage"
            />
          </MobileWorkbenchSectionCard>
        </template>
      </MobileWorkbenchPageShell>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import AppPageHeader from '../../../_components/AppPageHeader.vue'
import MobileWorkbenchSectionCard from '../../../_components/MobileWorkbenchSectionCard.vue'
import MobileMetricStrip from '../../../_components/MobileMetricStrip.vue'
import MobileStateCard from '../../../_components/MobileStateCard.vue'
import MobileTaskMeta from '../../../_components/MobileTaskMeta.vue'
import ReidFeedbackCandidateList from '../../_components/reid/ReidFeedbackCandidateList.vue'
import ReidFeedbackHistoryList from '../../_components/reid/ReidFeedbackHistoryList.vue'
import { useAuthStore } from '../../../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../../../utils/auth'
import { AI_PAGE_ROUTES } from '../../../../utils/pageRoutes'
import { useReidFeedbackPage } from '../../../../hooks/ai/reid'
import type { ReidFeedbackCandidate } from '../../../../utils/ai'

const authStore = useAuthStore()
const {
  loading,
  searchingPlayers,
  submittingFeedbackKey,
  errorMessage,
  feedbackStats,
  feedbackRecords,
  workspace,
  activeCorrectionKey,
  correctionKeyword,
  playerSearchPerformed,
  playerOptions,
  selectedPlayer,
  loadPageData,
  previewImage,
  openPlayerDetail,
  startCorrection,
  cancelCorrection,
  updateCorrectionKeyword,
  searchPlayers,
  selectCorrectPlayer,
  confirmCandidate,
  submitIncorrectCandidate
} = useReidFeedbackPage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const heroMetrics = computed(() => [
  { value: String(feedbackStats.value.totalFeedback), label: '累计反馈', hint: '人工样本' },
  { value: feedbackStats.value.accuracyText, label: '整体准确率', hint: '历史纠偏' },
  {
    value: String(workspace.value.pendingCount),
    label: '待处理候选',
    hint: workspace.value.taskId ? `任务 ${workspace.value.taskId}` : '暂无任务'
  }
])
const workspaceMetrics = computed(() => [
  { value: String(workspace.value.totalResults), label: '任务候选', hint: '最近可纠偏任务' },
  { value: String(workspace.value.reviewedCount), label: '已处理', hint: '当前任务' },
  { value: feedbackStats.value.recentAccuracyText, label: '近 30 条准确率', hint: '滚动快照' }
])

const workspaceLine = computed(() =>
  workspace.value.taskId
    ? `任务 ${workspace.value.taskId} / ${workspace.value.taskTimeText}`
    : '当前没有待纠偏的 ReID 任务'
)

const openLogin = () => {
  openLoginPage({
    redirect: getCurrentPageUrl()
  })
}

const workspacePreviewImage = computed(
  () => workspace.value.queryImgUrl || workspace.value.candidates[0]?.queryImgUrl || ''
)
const workspaceImageFailed = ref(false)
const showWorkspaceImage = computed(() => Boolean(workspacePreviewImage.value) && !workspaceImageFailed.value)

watch(workspacePreviewImage, () => {
  workspaceImageFailed.value = false
})

const handleWorkspaceImageError = () => {
  workspaceImageFailed.value = true
}

const previewWorkspaceQuery = () => {
  previewImage(workspacePreviewImage.value)
}

const previewCandidateQuery = (candidate: ReidFeedbackCandidate) => {
  previewImage(candidate.queryImgUrl)
}

const previewCandidateResult = (candidate: ReidFeedbackCandidate) => {
  previewImage(candidate.imageUrl)
}

onShow(() => {
  authStore.bootstrap()
  if (authStore.isLoggedIn) {
    void loadPageData()
  }
})
</script>

<template>
  <view class="reid-feedback-page">
    <AppPageHeader subtitle="人工纠偏" :back-url="AI_PAGE_ROUTES.reid" />

    <view class="reid-feedback-page__body">
      <view v-if="!isLoggedIn" class="state-wrap">
        <MobileStateCard
          title="登录后继续处理纠偏"
          message="登录后可查看最近的 ReID 候选结果，并提交人工纠偏记录。"
          button-text="去登录"
          @action="openLogin"
        />
      </view>

      <template v-else>
        <view v-if="errorMessage" class="state-wrap">
          <MobileStateCard title="反馈接口当前不可用" :message="errorMessage" tone="error" />
        </view>

        <MobileWorkbenchSectionCard
          step="GUIDE"
          title="纠偏说明"
          description="默认从最近一条仍有未处理结果的图片检索任务开始。"
        >
          <MobileTaskMeta :badge="workspace.taskId ? '当前工作区' : '等待新任务'" :line="workspaceLine" />
          <view class="metric-box">
            <MobileMetricStrip :items="workspaceMetrics" />
          </view>
          <view class="workspace-query-stage" @tap="showWorkspaceImage && previewWorkspaceQuery()">
            <image
              v-if="workspacePreviewImage"
              class="workspace-query-image"
              :class="{ 'workspace-query-image--hidden': !showWorkspaceImage }"
              :src="workspacePreviewImage"
              mode="aspectFit"
              @error="handleWorkspaceImageError"
            />
            <view v-if="!showWorkspaceImage" class="workspace-query-stage__empty">
              <text class="workspace-query-stage__empty-title">等待查询样本</text>
              <text class="workspace-query-stage__empty-desc">当前工作区还没有可展示的查询原图。</text>
            </view>
          </view>
        </MobileWorkbenchSectionCard>

        <MobileWorkbenchSectionCard
          step="REVIEW"
          title="待纠偏候选"
          description="优先处理最近检索任务中尚未反馈的候选结果。"
        >
          <scroll-view class="feedback-scroll-block" scroll-y :show-scrollbar="false" enhanced>
            <ReidFeedbackCandidateList
              :candidates="workspace.candidates"
              :loading="loading"
              :active-correction-key="activeCorrectionKey"
              :correction-keyword="correctionKeyword"
              :player-search-performed="playerSearchPerformed"
              :player-options="playerOptions"
              :selected-player="selectedPlayer"
              :searching-players="searchingPlayers"
              :submitting-feedback-key="submittingFeedbackKey"
              @preview-query="previewCandidateQuery"
              @preview-result="previewCandidateResult"
              @open-player="openPlayerDetail"
              @confirm="confirmCandidate"
              @start-correction="startCorrection"
              @cancel-correction="cancelCorrection"
              @update-keyword="updateCorrectionKeyword"
              @search-players="searchPlayers"
              @select-player="selectCorrectPlayer"
              @submit-incorrect="submitIncorrectCandidate"
            />
          </scroll-view>
        </MobileWorkbenchSectionCard>

        <MobileWorkbenchSectionCard
          step="LOG"
          title="反馈历史"
          description="回看最近人工判断记录。"
        >
          <scroll-view class="feedback-scroll-block feedback-scroll-block--history" scroll-y :show-scrollbar="false" enhanced>
            <ReidFeedbackHistoryList
              :records="feedbackRecords"
              :loading="loading"
              @preview="previewImage($event.imgUrl)"
              @open-player="openPlayerDetail"
            />
          </scroll-view>
        </MobileWorkbenchSectionCard>
      </template>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>

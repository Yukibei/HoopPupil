<script setup lang="ts">
import { computed } from 'vue'
import { onLoad, onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'
import MobileWorkbenchSectionCard from '../../../_components/MobileWorkbenchSectionCard.vue'
import MobileStateCard from '../../../_components/MobileStateCard.vue'
import PoseLabIcon from '../../_components/PoseLabIcon.vue'
import TrainingCapturePanel from './_components/TrainingCapturePanel.vue'
import TrainingModeSelector from './_components/TrainingModeSelector.vue'
import TrainingPlanCard from './_components/TrainingPlanCard.vue'
import TrainingFeedbackCard from './_components/TrainingFeedbackCard.vue'
import TrainingRecentRecordCard from './_components/TrainingRecentRecordCard.vue'
import { appBrandLogo } from '../../../../utils/brand'
import { useAuthStore } from '../../../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../../../utils/auth'
import { AI_PAGE_ROUTES } from '../../../../utils/pageRoutes'
import {
  clearLobsterAgentAttachmentBundle,
  readFirstLobsterImageFromQuery,
  type LobsterAgentAttachmentQuery
} from '../../../../utils/ai/mobile-agent'
import {
  resolveMpTopBarOffsetVars,
  resolveMpTopBarRightVars
} from '../../../../utils/topbar'

import { usePoseTrainingPage } from './usePoseTrainingPage.js'

const authStore = useAuthStore()
const {
  selectedMode,
  selectedDifficulty,
  selectedImagePath,
  analyzing,
  errorMessage,
  analysis,
  workspace,
  heroMetrics,
  modeOptions,
  difficultyOptions,
  hasAnalysis,
  hasKeypoints,
  hasRecentRecord,
  recentRecord,
  previewBadge,
  previewDescription,
  captureHints,
  chooseImage,
  applyAgentImage,
  selectMode,
  selectDifficulty,
  submitTraining,
  refreshTrainingProgress
} = usePoseTrainingPage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const heroStatusText = computed(() => {
  if (hasAnalysis.value) {
    return workspace.value.evaluation.detail
  }

  if (hasRecentRecord.value && recentRecord.value) {
    return `最近一次训练已保存，${recentRecord.value.createdText} 获得 ${recentRecord.value.scoreText} 分。`
  }

  return '先选择训练模式并上传单张完整动作截图，完成本轮校验。'
})

const heroFootnote = computed(() => {
  if (!isLoggedIn.value) {
    return '登录后可继续训练校验链路，并把截图结果沉淀到训练记录里。'
  }

  if (selectedImagePath.value) {
    return `${heroStatusText.value} · 当前截图已就绪，可直接发起校验。`
  }

  if (hasRecentRecord.value && recentRecord.value) {
    return `${heroStatusText.value} · 最近记录为 ${recentRecord.value.actionLabel}，当前可继续上传新截图。`
  }

  return `${heroStatusText.value} · 当前还未上传训练截图。`
})

const openLogin = () => {
  openLoginPage({
    redirect: getCurrentPageUrl()
  })
}

const goBack = () => {
  uni.navigateBack({
    delta: 1,
    fail: () => {
      uni.redirectTo({
        url: AI_PAGE_ROUTES.pose,
        fail: () => uni.reLaunch({ url: AI_PAGE_ROUTES.pose })
      })
    }
  })
}

const openCenter = () => uni.reLaunch({ url: AI_PAGE_ROUTES.center })
const openTrainingPlan = () => uni.navigateTo({ url: AI_PAGE_ROUTES.poseTrainingPlan })
const openTrainingRecords = () => uni.navigateTo({ url: AI_PAGE_ROUTES.poseTrainingRecords })

const topBarStyle = {
  ...resolveMpTopBarOffsetVars({
    baseTopRpx: 22,
    contentHeightRpx: 80
  }),
  ...resolveMpTopBarRightVars({
    baseRightRpx: 30
  })
}

const refreshPage = () => {
  authStore.bootstrap()
  refreshTrainingProgress()
}

const handleAgentAttachmentLoad = (query: LobsterAgentAttachmentQuery | null | undefined) => {
  const { bundleId, autoRun, image } = readFirstLobsterImageFromQuery(query)
  if (!bundleId || !image?.filePath) {
    return
  }

  void applyAgentImage(image.filePath, autoRun).finally(() => clearLobsterAgentAttachmentBundle(bundleId))
}

onLoad((query) => {
  handleAgentAttachmentLoad(query as LobsterAgentAttachmentQuery)
})

onShow(() => {
  refreshPage()
})

onPullDownRefresh(() => {
  refreshPage()
  uni.stopPullDownRefresh()
})
</script>

<template>
  <view class="pose-training-page">
    <view class="pose-training-page__topbar" :style="topBarStyle">
      <view class="pose-training-topbar__button" @tap="goBack">
        <PoseLabIcon name="back" class="pose-training-topbar__button-icon" />
      </view>

      <view class="pose-training-topbar__brand">
        <image class="pose-training-topbar__logo" :src="appBrandLogo" mode="aspectFit" />
        <view class="pose-training-topbar__copy">
          <text class="pose-training-topbar__eyebrow">训练校验</text>
          <text class="pose-training-topbar__title">动作截图校验</text>
        </view>
      </view>
      <view class="pose-training-topbar__button pose-training-topbar__button--ghost" @tap="openCenter">
        <PoseLabIcon name="grid" class="pose-training-topbar__button-icon" />
      </view>
    </view>

    <view class="pose-training-page__shell">
      <MobileWorkbenchPageShell
        eyebrow="训练校验"
        :title="workspace.planTitle"
        :description="workspace.planDescription"
        :metrics="heroMetrics"
        :footnote="heroFootnote"
      >
        <template #toolbar>
          <view class="training-hero__toolbar">
            <view class="training-hero__badge">
              <PoseLabIcon name="train" class="training-hero__badge-icon" />
              <text>{{ workspace.modeLabel }}</text>
            </view>
            <view class="training-hero__badge training-hero__badge--ghost">
              <PoseLabIcon name="spark" class="training-hero__badge-icon" />
              <text>{{ workspace.difficultyLabel }}</text>
            </view>
            <view class="training-hero__badge training-hero__badge--ghost">
              <PoseLabIcon name="camera" class="training-hero__badge-icon" />
              <text>{{ selectedImagePath ? '已选截图' : '待上传' }}</text>
            </view>
          </view>
        </template>

        <template #heroFooter>
          <view class="training-hero__overview">
            <view class="training-hero__score-card">
              <text class="training-hero__score-eyebrow">{{ hasAnalysis ? '本轮得分' : '通过线' }}</text>
              <text class="training-hero__score-value">
                {{ hasAnalysis ? workspace.evaluation.scoreText : workspace.passScore }}
              </text>
              <text class="training-hero__score-desc">
                {{ hasAnalysis ? workspace.evaluation.badge : workspace.difficultyLabel + ' 训练目标' }}
              </text>
            </view>
            <view class="training-hero__summary-card">
              <view class="training-hero__summary-row">
                <text class="training-hero__summary-label">训练模式</text>
                <text class="training-hero__summary-value">
                  {{ workspace.modeLabel }} · {{ workspace.difficultyLabel }}
                </text>
              </view>
              <view class="training-hero__summary-row">
                <text class="training-hero__summary-label">目标动作</text>
                <text class="training-hero__summary-value">{{ workspace.targetActionLabel }}</text>
              </view>
              <view class="training-hero__summary-row training-hero__summary-row--block">
                <text class="training-hero__summary-label">下一步</text>
                <text class="training-hero__summary-text">
                  {{
                    hasAnalysis
                      ? workspace.nextAction.detail
                      : '上传后会返回阶段分差、动作步骤、安全提醒和训练建议。'
                  }}
                </text>
              </view>
            </view>
          </view>
        </template>
        <view v-if="!isLoggedIn" class="training-state-wrap">
          <MobileStateCard
            title="登录后使用训练校验"
            message="登录后可按训练模式上传动作截图，获得独立的训练校验和阶段反馈。"
            button-text="去登录"
            @action="openLogin"
          />
        </view>
        <template v-else>
          <view v-if="errorMessage" class="training-state-wrap">
            <MobileStateCard title="训练提示" :message="errorMessage" tone="error" />
          </view>
          <TrainingRecentRecordCard
            :has-record="hasRecentRecord"
            :created-text="recentRecord?.createdText || ''"
            :mode-label="recentRecord?.modeLabel || workspace.modeLabel"
            :difficulty-label="recentRecord?.difficultyLabel || workspace.difficultyLabel"
            :action-label="recentRecord?.actionLabel || workspace.targetActionLabel"
            :score-text="recentRecord?.scoreText || '--'"
            :evaluation-badge="recentRecord?.evaluationBadge || '待训练'"
            :detail="recentRecord?.detail || '完成本轮训练后，这里会沉淀最近一次校验结果。'"
            :next-action-label="recentRecord?.nextActionLabel || '上传训练截图'"
            :next-action-detail="recentRecord?.nextActionDetail || '先完成一轮校验，再根据结果继续训练。'"
            :top-suggestion="recentRecord?.topSuggestion || '建议先把动作完整拍清，再开始第一次训练校验。'"
          />
          <view class="training-quick-link-row">
            <view class="training-quick-link" @tap="openTrainingPlan">
              <PoseLabIcon name="train" class="training-quick-link__icon" />
              <view class="training-quick-link__copy">
                <text class="training-quick-link__title">去训练计划</text>
                <text class="training-quick-link__desc">先看今天练什么，再决定这一轮怎么练。</text>
              </view>
            </view>
            <view class="training-quick-link" @tap="openTrainingRecords">
              <PoseLabIcon name="report" class="training-quick-link__icon" />
              <view class="training-quick-link__copy">
                <text class="training-quick-link__title">去训练记录</text>
                <text class="training-quick-link__desc">把训练校验和实时互动训练的结果统一回看。</text>
              </view>
            </view>
          </view>
          <MobileWorkbenchSectionCard
            step="模式"
            title="训练模式与强度"
            description="这里切换的是当前训练模式，不会跳转新页；选好后直接在下方上传截图开始训练。"
          >
            <TrainingModeSelector
              :mode-options="modeOptions"
              :difficulty-options="difficultyOptions"
              :selected-mode="selectedMode"
              :selected-difficulty="selectedDifficulty"
              @select-mode="selectMode"
              @select-difficulty="selectDifficulty"
            />
          </MobileWorkbenchSectionCard>
          <MobileWorkbenchSectionCard
            step="计划"
            title="训练计划"
            description="把目标动作、时长、通过线和开始前检查拆成单独的训练前准备区。"
          >
            <TrainingPlanCard
              :plan-title="workspace.planTitle"
              :plan-description="workspace.planDescription"
              :target-action-label="workspace.targetActionLabel"
              :duration-minutes="workspace.durationMinutes"
              :pass-score="workspace.passScore"
              :prep-checklist="workspace.prepChecklist"
              :focus-points="workspace.focusPoints"
            />
          </MobileWorkbenchSectionCard>
          <MobileWorkbenchSectionCard
            step="截图"
            title="训练截图预览"
            description="预览区只负责确认截图质量和骨点覆盖，操作入口统一收敛成中短按钮组。"
          >
            <TrainingCapturePanel
              :selected-image-path="selectedImagePath"
              :has-analysis="hasAnalysis"
              :has-keypoints="hasKeypoints"
              :preview-description="previewDescription"
              :preview-badge="previewBadge"
              :capture-hints="captureHints"
              :keypoints="analysis.keypoints"
              :analyzing="analyzing"
              @choose-image="chooseImage"
              @submit-training="submitTraining"
            />
          </MobileWorkbenchSectionCard>
          <MobileWorkbenchSectionCard
            step="反馈"
            title="训练反馈"
            description="把达标状态、阶段差距和训练建议拆成独立结果区，方便下一轮继续练。"
          >
            <TrainingFeedbackCard
              v-if="hasAnalysis"
              :evaluation="workspace.evaluation"
              :action-steps="workspace.actionSteps"
              :stage-rows="workspace.stageRows"
              :diagnosis-notes="workspace.diagnosisNotes"
              :coach-tips="workspace.coachTips"
              :next-action="workspace.nextAction"
            />
            <view v-else class="training-empty-card training-empty-card--feedback">
              <PoseLabIcon name="report" class="training-empty-card__icon" />
              <text class="training-empty-card__title">本轮反馈将在这里生成</text>
              <text class="training-empty-card__desc">
                完成一次校验后，这里会返回达标状态、阶段分差、安全提醒和训练建议。
              </text>
            </view>
          </MobileWorkbenchSectionCard>
        </template>
      </MobileWorkbenchPageShell>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>

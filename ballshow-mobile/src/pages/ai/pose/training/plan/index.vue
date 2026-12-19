<script setup lang="ts">
import MobileWorkbenchPageShell from '../../../../_components/MobileWorkbenchPageShell.vue'
import MobileWorkbenchSectionCard from '../../../../_components/MobileWorkbenchSectionCard.vue'
import PoseLabIcon from '../../../_components/PoseLabIcon.vue'
import TrainingModeSelector from '../_components/TrainingModeSelector.vue'
import TrainingRecentRecordCard from '../_components/TrainingRecentRecordCard.vue'
import { appBrandLogo } from '../../../../../utils/brand'
import { AI_PAGE_ROUTES } from '../../../../../utils/pageRoutes'
import { usePoseTrainingPlanPage } from './usePoseTrainingPlanPage.js'

const {
  selectedMode,
  selectedDifficulty,
  modeOptions,
  difficultyOptions,
  recentRecord,
  view,
  selectMode,
  selectDifficulty
} = usePoseTrainingPlanPage()

const goBack = () => {
  uni.navigateBack({
    delta: 1,
    fail: () => {
      uni.redirectTo({
        url: AI_PAGE_ROUTES.poseTrainingReview,
        fail: () => uni.reLaunch({ url: AI_PAGE_ROUTES.poseTrainingReview })
      })
    }
  })
}

const openCenter = () => uni.reLaunch({ url: AI_PAGE_ROUTES.center })
const openRoute = (route: string) => uni.navigateTo({ url: route })
</script>

<template>
  <view class="pose-training-plan-page">
    <view class="pose-training-plan-page__topbar">
      <view class="pose-training-plan-topbar__button" @tap="goBack">
        <PoseLabIcon name="back" class="pose-training-plan-topbar__button-icon" />
      </view>

      <view class="pose-training-plan-topbar__brand">
        <image class="pose-training-plan-topbar__logo" :src="appBrandLogo" mode="aspectFit" />
        <view class="pose-training-plan-topbar__copy">
          <text class="pose-training-plan-topbar__eyebrow">训练计划</text>
          <text class="pose-training-plan-topbar__title">今天先练什么</text>
        </view>
      </view>

      <view class="pose-training-plan-topbar__button pose-training-plan-topbar__button--ghost" @tap="openCenter">
        <PoseLabIcon name="grid" class="pose-training-plan-topbar__button-icon" />
      </view>
    </view>

    <view class="pose-training-plan-page__shell">
      <MobileWorkbenchPageShell
        eyebrow="今日训练计划"
        :title="view.heroTitle"
        :description="view.heroDescription"
        :metrics="view.summaryCards"
        :footnote="view.heroFootnote"
      >
        <template #toolbar>
          <view class="training-plan-hero__toolbar">
            <view class="training-plan-hero__badge">
              <PoseLabIcon name="train" class="training-plan-hero__badge-icon" />
              <text>{{ view.planTitle }}</text>
            </view>
            <view class="training-plan-hero__badge training-plan-hero__badge--ghost">
              <PoseLabIcon name="spark" class="training-plan-hero__badge-icon" />
              <text>{{ selectedDifficulty }} 档强度</text>
            </view>
          </view>
        </template>

        <template #heroFooter>
          <view class="training-plan-hero__summary-card">
            <text class="training-plan-hero__summary-label">今日目标</text>
            <text class="training-plan-hero__summary-text">{{ view.planDescription }}</text>
          </view>
        </template>

        <TrainingRecentRecordCard
          :has-record="Boolean(recentRecord)"
          :created-text="recentRecord?.createdText || ''"
          :mode-label="recentRecord?.modeLabel || view.planTitle"
          :difficulty-label="recentRecord?.difficultyLabel || ''"
          :action-label="recentRecord?.actionLabel || '今天先开始一轮训练'"
          :score-text="recentRecord?.scoreText || '--'"
          :evaluation-badge="recentRecord?.evaluationBadge || '待训练'"
          :detail="recentRecord?.detail || '如果昨天已经完成训练校验，这里会保留最近结果，方便你今天继续练。'"
          :next-action-label="recentRecord?.nextActionLabel || '开始当前训练'"
          :next-action-detail="recentRecord?.nextActionDetail || '先完成热身与核心训练，再去做下一轮训练校验。'"
          :top-suggestion="recentRecord?.topSuggestion || '优先把动作节奏稳定下来，再开始冲击更高分。'"
        />

        <MobileWorkbenchSectionCard
          step="计划"
          title="训练模式与强度"
          description="先决定今天练哪种模式，再按强度确定通过线和节奏安排。"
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
          step="阶段"
          title="分段训练安排"
          description="先热身，再进入主训练，最后做一轮巩固，避免今天练完但没沉淀住。"
        >
          <view class="plan-stage-list">
            <view v-for="item in view.stageCards" :key="item.key" class="plan-stage-card">
              <view class="plan-stage-card__head">
                <view>
                  <text class="plan-stage-card__eyebrow">{{ item.eyebrow }}</text>
                  <text class="plan-stage-card__title">{{ item.title }}</text>
                </view>
                <text class="plan-stage-card__duration">{{ item.durationText }}</text>
              </view>
              <text class="plan-stage-card__desc">{{ item.detail }}</text>
              <view class="plan-stage-card__tips">
                <view v-for="tip in item.tips" :key="tip" class="plan-stage-tip">
                  <text class="plan-stage-tip__dot" />
                  <text class="plan-stage-tip__text">{{ tip }}</text>
                </view>
              </view>
            </view>
          </view>
        </MobileWorkbenchSectionCard>

        <MobileWorkbenchSectionCard
          step="建议"
          title="AI 推荐理由"
          description="根据你最近的训练表现，把今天最值得继续强化的点先说清楚。"
        >
          <view class="plan-insight-card">
            <PoseLabIcon name="spark" class="plan-insight-card__icon" />
            <view class="plan-insight-card__copy">
              <text class="plan-insight-card__title">{{ view.insightTitle }}</text>
              <text class="plan-insight-card__desc">{{ view.insightDetail }}</text>
            </view>
          </view>
        </MobileWorkbenchSectionCard>

        <MobileWorkbenchSectionCard
          step="节奏"
          title="本周训练节奏"
          description="把本周已经完成的天数和今天所处位置压缩成一眼可扫的节奏条。"
        >
          <view class="plan-week-track">
            <view
              v-for="item in view.weeklyTrack"
              :key="item.key"
              class="plan-week-track__item"
              :class="{
                'plan-week-track__item--completed': item.completed,
                'plan-week-track__item--active': item.active
              }"
            >
              <text class="plan-week-track__label">{{ item.label }}</text>
              <text class="plan-week-track__dot" />
            </view>
          </view>
        </MobileWorkbenchSectionCard>

        <view class="training-plan-action-row">
          <button class="training-plan-action training-plan-action--primary" @tap="openRoute(view.primaryAction.route)">
            {{ view.primaryAction.label }}
          </button>
          <button class="training-plan-action training-plan-action--ghost" @tap="openRoute(view.secondaryAction.route)">
            {{ view.secondaryAction.label }}
          </button>
        </view>
      </MobileWorkbenchPageShell>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>

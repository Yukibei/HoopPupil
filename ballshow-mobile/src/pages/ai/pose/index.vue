<script setup lang="ts">
import { onLoad } from '@dcloudio/uni-app'
import AppPageHeader from '../../_components/AppPageHeader.vue'
import PoseOverlay from '../_components/PoseOverlay.vue'
import PoseLabIcon from '../_components/PoseLabIcon.vue'
import { AI_PAGE_ROUTES, resolvePoseTrainingEntry } from '../../../utils/pageRoutes'
import { usePoseIndexView } from './usePoseIndexView'

const aiCenterRoute = AI_PAGE_ROUTES.center
const poseTrainingEntry = resolvePoseTrainingEntry()
const {
  selectedImagePath,
  selectedVideoPoster,
  analysisResult,
  errorMessage,
  analyzing,
  analysisStatus,
  isLoggedIn,
  isVideoMode,
  previewImage,
  heroImageMode,
  previewVideo,
  previewPoster,
  heroMetrics,
  heroDescription,
  heroStatusTitle,
  heroStatusValue,
  heroScore,
  heroTag,
  adviceSummary,
  adviceMeta,
  priorityIssueCard,
  diagnosisDisplayCards,
  stageSummaryCards,
  focusCards,
  focusChipList,
  quickActions,
  uploadActionLabel,
  analyzeActionLabel,
  openLogin,
  openCenter,
  handleChooseMedia,
  handleChooseImage,
  handleChooseVideo,
  handleAnalyze,
  handleOpenReport,
  handleAgentAttachmentLoad,
  handleNext
} = usePoseIndexView()

onLoad((query) => {
  handleAgentAttachmentLoad(query || {})
})
</script>

<template>
  <view class="pose-lab-page">
    <AppPageHeader subtitle="姿态分析工作台" :back-url="aiCenterRoute">
      <template #default>
        <view class="pose-header-entry" @tap="openCenter">
          <PoseLabIcon name="grid" class="pose-header-entry__icon" />
        </view>
      </template>
    </AppPageHeader>

    <view class="pose-lab-page__content">
      <view class="pose-hero">
        <view class="pose-hero__glow pose-hero__glow--one" />
        <view class="pose-hero__glow pose-hero__glow--two" />

        <text class="pose-hero__eyebrow">Pose Lab</text>

        <view class="pose-hero__headline">
          <view class="pose-hero__copy">
            <text class="pose-hero__title">把姿态识别、风险判断和训练建议收进同一个工作台</text>
            <text class="pose-hero__desc">{{ heroDescription }}</text>
          </view>

          <view class="pose-hero__score">
            <text class="pose-hero__score-value">{{ heroScore }}</text>
            <text class="pose-hero__score-label">综合评分</text>
          </view>
        </view>

        <view class="pose-hero__visual">
          <video
            v-if="isVideoMode && previewVideo"
            class="pose-hero__video"
            :src="previewVideo"
            :poster="previewPoster || selectedVideoPoster"
            controls
            object-fit="contain"
          />
          <PoseOverlay
            v-else-if="selectedImagePath && analysisResult.keypoints.length"
            class="pose-hero__overlay"
            :image-path="selectedImagePath"
            :keypoints="analysisResult.keypoints"
          />
          <image v-else class="pose-hero__image" :src="previewImage" :mode="heroImageMode" />

          <view class="pose-hero__mask" />

          <view class="pose-hero__tag">
            <PoseLabIcon name="spark" class="pose-hero__tag-icon" />
            <text>{{ heroTag }}</text>
          </view>

          <view class="pose-hero__status">
            <text class="pose-hero__status-title">{{ heroStatusTitle }}</text>
            <text class="pose-hero__status-value">{{ heroStatusValue }}</text>
          </view>
        </view>

        <view class="pose-score-grid">
          <view
            v-for="(item, index) in heroMetrics"
            :key="`${item.label}-${item.value}`"
            class="pose-score-card"
            :class="{ 'pose-score-card--accent': index === 2 }"
          >
            <text class="pose-score-card__label">{{ item.label }}</text>
            <text class="pose-score-card__value">{{ item.value }}</text>
            <text class="pose-score-card__hint">{{ item.hint }}</text>
          </view>
        </view>

        <view class="pose-hero__actions">
          <view class="pose-hero__action pose-hero__action--ghost" @tap="handleChooseMedia">
            <PoseLabIcon name="camera" class="pose-hero__action-icon" />
            <text class="pose-hero__action-text">{{ uploadActionLabel }}</text>
          </view>
          <view
            class="pose-hero__action"
            :class="{ 'pose-hero__action--disabled': analyzing || analysisStatus === 'submitting' || analysisStatus === 'polling' }"
            @tap="handleAnalyze"
          >
            <PoseLabIcon name="spark" class="pose-hero__action-icon" />
            <text class="pose-hero__action-text">{{ analyzeActionLabel }}</text>
          </view>
        </view>
      </view>

      <text v-if="errorMessage" class="page-error">{{ errorMessage }}</text>

      <view v-if="!isLoggedIn" class="pose-login-card">
        <view class="pose-login-card__glyph">
          <PoseLabIcon name="spark" class="pose-login-card__glyph-icon" />
        </view>
        <text class="pose-login-card__title">登录后保存分析记录</text>
        <text class="pose-login-card__desc">
          {{ `上传动作截图或视频后，可继续进入姿态报告、球星匹配和${poseTrainingEntry.title}链路。` }}
        </text>
        <view class="pose-login-card__button" @tap="openLogin">去登录</view>
      </view>

      <template v-else>
        <view class="pose-summary-card pose-summary-card--coach">
          <view class="pose-summary-card__header">
            <view class="pose-summary-card__badge pose-summary-card__badge--primary">
              <PoseLabIcon name="spark" class="pose-summary-card__badge-icon" />
            </view>
            <view class="pose-summary-card__copy">
              <text class="pose-summary-card__eyebrow">AI 建议</text>
              <text class="pose-summary-card__title">本轮训练重点</text>
            </view>
          </view>
          <text class="pose-summary-card__desc">{{ adviceSummary }}</text>
          <text class="pose-summary-card__meta">{{ adviceMeta }}</text>
          <view class="pose-chip-list pose-chip-list--meta">
            <text v-for="item in focusCards" :key="item.key" class="pose-chip pose-chip--meta">
              {{ item.eyebrow }}
            </text>
          </view>
          <view class="pose-chip-list">
            <text v-for="chip in focusChipList" :key="chip" class="pose-chip">{{ chip }}</text>
          </view>
        </view>

        <view v-if="priorityIssueCard" class="pose-summary-card pose-summary-card--issue" :class="`pose-summary-card--${priorityIssueCard.emphasis}`">
          <view class="pose-summary-card__header">
            <view class="pose-summary-card__badge" :class="`pose-summary-card__badge--${priorityIssueCard.emphasis}`">
              <PoseLabIcon name="joint" class="pose-summary-card__badge-icon" />
            </view>
            <view class="pose-summary-card__copy">
              <text class="pose-summary-card__eyebrow">{{ priorityIssueCard.eyebrow }}</text>
              <text class="pose-summary-card__title">{{ priorityIssueCard.title }}</text>
            </view>
            <text class="pose-summary-card__pill" :class="`pose-summary-card__pill--${priorityIssueCard.emphasis}`">{{ priorityIssueCard.badge }}</text>
          </view>
          <text class="pose-summary-card__desc">{{ priorityIssueCard.angleLine }}</text>
          <text class="pose-summary-card__hint">{{ priorityIssueCard.suggestion }}</text>
        </view>

        <view class="pose-diagnosis-grid">
          <view
            v-for="item in diagnosisDisplayCards"
            :key="item.key"
            class="pose-diagnosis-card"
            :class="`pose-diagnosis-card--${item.emphasis}`"
          >
            <view class="pose-diagnosis-card__top">
              <text class="pose-diagnosis-card__eyebrow">{{ item.eyebrow }}</text>
              <text class="pose-diagnosis-card__badge">{{ item.badge }}</text>
            </view>
            <text class="pose-diagnosis-card__title">{{ item.title }}</text>
            <text class="pose-diagnosis-card__summary">{{ item.angleLine }}</text>
            <text class="pose-diagnosis-card__suggestion">{{ item.suggestion }}</text>
          </view>
        </view>

        <view v-if="stageSummaryCards.length" class="pose-stage-card">
          <view class="pose-stage-card__header">
            <text class="pose-stage-card__eyebrow">阶段摘要</text>
            <text class="pose-stage-card__title">先看关键阶段差异</text>
          </view>
          <view class="pose-stage-list">
            <view
              v-for="item in stageSummaryCards"
              :key="item.key"
              class="pose-stage-item"
              :class="`pose-stage-item--${item.emphasis}`"
            >
              <view class="pose-stage-item__main">
                <text class="pose-stage-item__title">{{ item.title }}</text>
                <text class="pose-stage-item__suggestion">{{ item.suggestion }}</text>
              </view>
              <view class="pose-stage-item__meta">
                <text class="pose-stage-item__score">{{ item.scoreText }}</text>
                <text class="pose-stage-item__gap">{{ item.gapText }}</text>
              </view>
            </view>
          </view>
        </view>

        <view class="pose-quick-actions pose-quick-actions--compact">
          <view v-for="item in quickActions" :key="item.key" class="pose-quick-action" @tap="handleNext(item.key)">
            <view class="pose-quick-action__icon-shell">
              <PoseLabIcon :name="item.key === 'match' ? 'match' : 'spark'" class="pose-quick-action__icon" />
            </view>
            <text class="pose-quick-action__label">{{ item.label }}</text>
            <text class="pose-quick-action__desc">{{ item.description }}</text>
          </view>
        </view>

        <view class="pose-report-footer-card" @tap="handleOpenReport">
          <view class="pose-report-footer-card__copy">
            <text class="pose-report-footer-card__eyebrow">Pose Report</text>
            <text class="pose-report-footer-card__title">进入完整姿态分析报告</text>
            <text class="pose-report-footer-card__desc">从首页摘要继续查看综合评分、阶段偏差、风险诊断和训练建议。</text>
            <view class="pose-report-footer-card__meta">
              <view class="pose-report-footer-card__meta-item">
                <text class="pose-report-footer-card__meta-label">当前状态</text>
                <text class="pose-report-footer-card__meta-value">{{ heroStatusTitle }}</text>
              </view>
              <view class="pose-report-footer-card__meta-item">
                <text class="pose-report-footer-card__meta-label">综合评分</text>
                <text class="pose-report-footer-card__meta-value">{{ heroScore }}</text>
              </view>
            </view>
          </view>
          <view class="pose-report-footer-card__action">
            <PoseLabIcon name="report" class="pose-report-footer-card__action-icon" />
            <text>进入报告</text>
          </view>
        </view>
      </template>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>

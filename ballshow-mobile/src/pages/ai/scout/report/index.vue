<script setup lang="ts">
import { computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import AppPageHeader from '../../../_components/AppPageHeader.vue'
import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'
import MobileWorkbenchSectionCard from '../../../_components/MobileWorkbenchSectionCard.vue'
import MobileStateCard from '../../../_components/MobileStateCard.vue'
import MobileActionButton from '../../../_components/MobileActionButton.vue'
import { useAuthStore } from '../../../../store/auth'
import { AI_PAGE_ROUTES } from '../../../../utils/pageRoutes'
import { useScoutReportPage } from './useScoutReportPage'

interface RadarMetric {
  key: string
  label: string
  value: number
}

const {
  loading,
  emptyState,
  errorMessage,
  report,
  rawReport,
  loadReport,
  previewImage,
  copyShareLink,
  copyExternalReport
} = useScoutReportPage()
const authStore = useAuthStore()
const profileAvatar = computed(() => authStore.profile?.avatar?.trim() || '')

const normalizeScore = (value?: string) => {
  const numeric = Number(value ?? '')
  return Number.isFinite(numeric) ? Math.max(12, Math.min(numeric, 100)) : 12
}

const heroTitle = computed(() => (rawReport.value.reportId ? `球探样本 #${rawReport.value.reportId}` : '等待生成球探档案'))
const heroStatus = computed(() => rawReport.value.statusLabel || '待生成')
const heroFootnote = computed(() => {
  const lines = [rawReport.value.statusLabel, rawReport.value.displayTime, rawReport.value.costText].filter(Boolean)
  return lines.join(' · ') || '下拉可重新同步最新球探报告'
})
const overviewCards = computed(() => report.value.summaryCards)
const primaryTags = computed(() => report.value.primaryTags.slice(0, 4))
const secondaryTags = computed(() => report.value.secondaryTags.slice(0, 6))
const topStars = computed(() => report.value.topStars.slice(0, 3))
const compareBars = computed(() =>
  report.value.summaryCards.slice(0, 4).map((item) => ({
    ...item,
    numeric: normalizeScore(item.value)
  }))
)

const radarMetrics = computed<RadarMetric[]>(() => [
  { key: 'body', label: 'BODY', value: normalizeScore(report.value.summaryCards[0]?.value) },
  { key: 'tech', label: 'TECH', value: normalizeScore(report.value.summaryCards[1]?.value) },
  { key: 'style', label: 'STYLE', value: normalizeScore(report.value.summaryCards[2]?.value) },
  { key: 'court', label: 'COURT', value: normalizeScore(report.value.summaryCards[3]?.value) },
  { key: 'overall', label: 'TOTAL', value: normalizeScore(report.value.finalScore) }
])

const radarStyle = computed(() => {
  const values = radarMetrics.value.map((item) => item.value)
  return {
    clipPath: `polygon(50% ${100 - values[0]}%, ${50 + values[1] * 0.42}% 34%, ${50 + values[2] * 0.26}% ${50 + values[2] * 0.38}%, ${50 - values[3] * 0.22}% ${50 + values[3] * 0.4}%, ${50 - values[4] * 0.4}% 34%)`
  }
})

const goBack = () => {
  uni.navigateBack({
    delta: 1,
    fail: () => {
      uni.redirectTo({
        url: AI_PAGE_ROUTES.scout,
        fail: () => uni.reLaunch({ url: AI_PAGE_ROUTES.scout })
      })
    }
  })
}

const openScoutPage = () => {
  uni.navigateTo({ url: AI_PAGE_ROUTES.scout })
}

onShow(() => {
  authStore.bootstrap()
})
</script>

<template>
  <view class="scout-report-page">
    <AppPageHeader subtitle="球探报告" :back-url="AI_PAGE_ROUTES.scout">
      <template #default>
        <view class="ai-topbar__avatar">
          <image
            v-if="profileAvatar"
            class="ai-topbar__avatar-img"
            :src="profileAvatar"
            mode="aspectFill"
          />
          <view v-else class="ai-topbar__avatar-placeholder">
            <view class="ai-topbar__avatar-head" />
            <view class="ai-topbar__avatar-body" />
          </view>
        </view>
      </template>
    </AppPageHeader>

    <MobileWorkbenchPageShell
      class="scout-report-page__shell"
      eyebrow="Scout Report"
      :title="report.heroTitle"
      :description="report.heroDescription"
      :metrics="report.heroMetrics"
      :footnote="heroFootnote"
    >
      <template #toolbar>
        <view class="scout-hero__toolbar">
          <view class="scout-hero__badge">Scout Matrix</view>
          <view class="scout-hero__badge scout-hero__badge--ghost">{{ heroStatus }}</view>
        </view>
      </template>

      <template #heroFooter>
        <view class="scout-hero__overview">
          <view class="scout-hero__media" @tap="previewImage">
            <image v-if="report.imageUrl" class="scout-hero__image" :src="report.imageUrl" mode="aspectFill" />
            <view v-else class="scout-hero__placeholder">
              <text>SCOUT</text>
            </view>
            <view class="scout-hero__score-badge">
              <text>{{ report.finalScore }}</text>
            </view>
          </view>

          <view class="scout-hero__summary">
            <text class="scout-hero__eyebrow">Elite Prospect</text>
            <text class="scout-hero__title">{{ heroTitle }}</text>
            <text class="scout-hero__desc">{{ report.profileLine }}</text>
            <text class="scout-hero__task-line">{{ report.taskLine }}</text>

            <view class="scout-tag-row">
              <text v-for="item in primaryTags" :key="item" class="scout-tag-row__item">{{ item }}</text>
            </view>
          </view>
        </view>
        <view class="scout-hero__actions">
          <MobileActionButton compact variant="ghost" @tap="copyShareLink">分享报告</MobileActionButton>
          <MobileActionButton compact @tap="copyExternalReport">复制外链</MobileActionButton>
        </view>
      </template>

      <view v-if="loading" class="state-wrap">
        <MobileStateCard
          title="正在同步球探报告"
          message="正在整理球员标签、分项评分和模板球星信息，请稍候。"
        />
      </view>

      <view v-else-if="emptyState" class="state-wrap">
        <MobileStateCard
          title="还没有可展示的球探报告"
          message="先完成一次球探分析任务，报告页会自动承接对应的结构化结果。"
          button-text="返回球探页"
          @action="openScoutPage"
        />
      </view>

      <view v-else-if="errorMessage" class="state-wrap">
        <MobileStateCard
          title="球探报告加载失败"
          :message="errorMessage"
          button-text="重新加载"
          tone="error"
          @action="loadReport"
        />
      </view>

      <template v-else>
        <MobileWorkbenchSectionCard
          step="OVERVIEW"
          title="分项总览"
          description="先把本次球探报告的五个核心评分收拢成一组可快速扫读的卡片。"
        >
          <view class="summary-grid">
            <view v-for="item in overviewCards" :key="item.label" class="summary-card">
              <text class="summary-card__label">{{ item.label }}</text>
              <text class="summary-card__value">{{ item.value }}</text>
            </view>
          </view>
        </MobileWorkbenchSectionCard>

        <MobileWorkbenchSectionCard
          step="RADAR"
          title="能力雷达"
          description="用雷达图和对比条同时表达样本强项与短板，避免只堆数字。"
        >
          <view class="radar-layout">
            <view class="radar-visual">
              <view class="radar-visual__grid radar-visual__grid--outer" />
              <view class="radar-visual__grid radar-visual__grid--mid" />
              <view class="radar-visual__grid radar-visual__grid--inner" />
              <view class="radar-visual__shape" :style="radarStyle" />
              <view class="radar-visual__center">
                <text class="radar-visual__score">{{ report.finalScore }}</text>
                <text class="radar-visual__score-label">TOTAL</text>
              </view>
              <text class="radar-visual__label radar-visual__label--top">BODY</text>
              <text class="radar-visual__label radar-visual__label--right">TECH</text>
              <text class="radar-visual__label radar-visual__label--bottom-right">STYLE</text>
              <text class="radar-visual__label radar-visual__label--bottom-left">COURT</text>
              <text class="radar-visual__label radar-visual__label--left">TOTAL</text>
            </view>

            <view class="compare-stack">
              <view v-for="item in compareBars" :key="item.label" class="compare-stack__card">
                <view class="compare-stack__top">
                  <text class="compare-stack__label">{{ item.label }}</text>
                  <text class="compare-stack__value">{{ item.value }}</text>
                </view>
                <view class="compare-stack__track">
                  <view class="compare-stack__bar" :style="{ width: `${item.numeric}%` }" />
                  <view class="compare-stack__avg" />
                </view>
              </view>
            </view>
          </view>
        </MobileWorkbenchSectionCard>

        <MobileWorkbenchSectionCard
          step="INSIGHT"
          title="AI 球探解读"
          description="核心解读单独做成强视觉卡，避免长段文本和基础评分混在一起。"
        >
          <view class="insight-card">
            <text class="insight-card__eyebrow">Smart Vision</text>
            <text class="insight-card__text">{{ report.llmEvaluation }}</text>
            <text class="insight-card__meta">{{ report.llmModel }}</text>
          </view>
        </MobileWorkbenchSectionCard>

        <MobileWorkbenchSectionCard
          step="PROFILE"
          title="球风标签"
          description="主标签与补充能力拆成两组，方便快速建立球员画像。"
        >
          <view class="profile-panel">
            <view class="profile-panel__headline">
              <text class="profile-panel__eyebrow">Profile Line</text>
              <text class="profile-panel__text">{{ report.profileLine }}</text>
            </view>

            <view class="tag-group">
              <text class="tag-group__title">主要风格</text>
              <view class="scout-tag-row scout-tag-row--soft">
                <text v-for="item in primaryTags" :key="item" class="scout-tag-row__item scout-tag-row__item--solid">
                  {{ item }}
                </text>
              </view>
            </view>

            <view class="tag-group">
              <text class="tag-group__title">补充能力</text>
              <view class="scout-tag-row scout-tag-row--soft">
                <text
                  v-for="item in secondaryTags"
                  :key="item"
                  class="scout-tag-row__item scout-tag-row__item--soft-surface"
                >
                  {{ item }}
                </text>
              </view>
            </view>
          </view>
        </MobileWorkbenchSectionCard>

        <MobileWorkbenchSectionCard
          step="REFERENCE"
          title="参考球星"
          description="保留最有价值的模板候选，用于横向对标打法和轮廓。"
        >
          <scroll-view v-if="topStars.length" class="reference-scroll" scroll-x>
            <view class="reference-track">
              <view v-for="item in topStars" :key="item.key" class="reference-card">
                <image v-if="item.avatarUrl" class="reference-card__avatar" :src="item.avatarUrl" mode="aspectFill" />
                <view v-else class="reference-card__avatar reference-card__avatar--placeholder">
                  <text>{{ item.starName.slice(0, 1) }}</text>
                </view>
                <text class="reference-card__rank">{{ item.rankLabel }}</text>
                <text class="reference-card__title">{{ item.starName }}</text>
                <text class="reference-card__meta">{{ item.metaLine }}</text>
                <text class="reference-card__score">{{ item.similarityText }}</text>
              </view>
            </view>
          </scroll-view>

          <view v-else class="empty-card">
            <text class="empty-card__title">暂未返回参考球星</text>
            <text class="empty-card__desc">重新发起一次球探分析后，可在这里看到更完整的对标结果。</text>
          </view>
        </MobileWorkbenchSectionCard>

        <view class="bottom-actions">
          <MobileActionButton compact variant="ghost" @tap="goBack">返回球探页</MobileActionButton>
        </view>
      </template>
    </MobileWorkbenchPageShell>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import AppPageHeader from '../../../_components/AppPageHeader.vue'
import MobileStateCard from '../../../_components/MobileStateCard.vue'
import BasketballHubIcon from '../../_components/BasketballHubIcon.vue'
import { useAuthStore } from '../../../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../../../utils/auth'
import { buildBasketballAvatarFallbackModel } from '../../../../utils/basketball/avatar'
import { statsHeroLocalImage } from '../../../../utils/media/localGallery'
import { BASKETBALL_PAGE_ROUTES } from '../../../../utils/pageRoutes'
import { useStatsLeaderboardPage } from '../useStatsLeaderboardPage'

const authStore = useAuthStore()
const heroImage = statsHeroLocalImage

const {
  activeMode,
  loading,
  errorMessage,
  snapshot,
  modeOptions,
  activeMetricMeta,
  leaderboardEntries,
  featuredLeader,
  activeUnitLabel,
  heroMetrics,
  modeDescription,
  leaderboardDescription,
  coverageNotes,
  sourceSyncedAt,
  loadPage
} = useStatsLeaderboardPage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const podiumEntries = computed(() => leaderboardEntries.value.slice(1, 3))
const listEntries = computed(() => leaderboardEntries.value.slice(3, 10))
const activeModeLabel = computed(() => modeOptions.find((item) => item.key === activeMode.value)?.label || '--')
const heroBadgeText = computed(() => (activeMode.value === 'seasonAverage' ? '赛季榜首' : '单场峰值'))
const heroStatLabel = computed(() => `${activeMetricMeta.value.label}${activeMode.value === 'seasonAverage' ? '场均' : '纪录'}`)
const heroSupportLabel = computed(() => (featuredLeader.value ? `${featuredLeader.value.positionLabel} · ${featuredLeader.value.teamName}` : '等待同步球员与比赛样本'))
const heroSampleLabel = computed(() => (activeMode.value === 'seasonAverage' ? '样本场次' : '样本赛季'))
const heroSampleValue = computed(() =>
  !featuredLeader.value
    ? '--'
    : activeMode.value === 'seasonAverage'
      ? featuredLeader.value.badgeText.match(/\d+/)?.[0] || '--'
      : snapshot.value?.latestSeason || '--'
)
const leaderRankText = computed(() => String(featuredLeader.value?.rank || 1).padStart(2, '0'))
const footerNotes = computed(() => coverageNotes.value.slice(0, 3))
const footerTimeText = computed(() => {
  if (loading.value) {
    return '同步中'
  }
  return sourceSyncedAt.value ? `最后更新 · ${sourceSyncedAt.value}` : '最后更新 · 实时校验完成'
})
const failedAvatarPlayerIds = ref<Record<string, boolean>>({})

const refreshPage = async () => {
  authStore.bootstrap()
  authStore.setActiveTab('home')
  if (!authStore.isLoggedIn) {
    return
  }
  failedAvatarPlayerIds.value = {}
  await loadPage()
}

const openLogin = () => {
  openLoginPage({ redirect: getCurrentPageUrl() })
}

const openPlayerDetail = (playerId: string) => {
  if (!/^\d+$/.test(String(playerId || '').trim())) {
    return
  }
  uni.navigateTo({ url: `${BASKETBALL_PAGE_ROUTES.playerDetail}?playerId=${playerId}` })
}

const openShotChartPage = () => {
  uni.navigateTo({ url: BASKETBALL_PAGE_ROUTES.shotChart })
}

const openPkPage = () => {
  uni.navigateTo({ url: BASKETBALL_PAGE_ROUTES.pk })
}

const markAvatarFailed = (playerId: string) => {
  if (!playerId || failedAvatarPlayerIds.value[playerId]) {
    return
  }
  failedAvatarPlayerIds.value = { ...failedAvatarPlayerIds.value, [playerId]: true }
}

onShow(() => {
  void refreshPage()
})

onPullDownRefresh(async () => {
  await refreshPage()
  uni.stopPullDownRefresh()
})
</script>

<template>
  <view class="basketball-leaderboard-page">
    <AppPageHeader subtitle="数据榜单" />
    <view class="basketball-leaderboard-page__body">
      <view class="basketball-leaderboard-hero">
        <image class="basketball-leaderboard-hero__image" :src="heroImage" mode="aspectFill" />
        <view class="basketball-leaderboard-hero__shade" />
        <view class="basketball-leaderboard-hero__grid" />
        <view class="basketball-leaderboard-hero__spotlight" />
        <view class="basketball-leaderboard-hero__content">
          <view class="basketball-leaderboard-hero__pill">
            <text>{{ heroBadgeText }}</text>
          </view>
          <view class="basketball-leaderboard-hero__main">
            <view class="basketball-leaderboard-hero__card">
              <text class="basketball-leaderboard-hero__eyebrow">{{ heroSupportLabel }}</text>
              <text class="basketball-leaderboard-hero__name">{{ featuredLeader?.playerName || '等待榜首生成' }}</text>
              <view class="basketball-leaderboard-hero__meta-row">
                <view class="basketball-leaderboard-hero__meta-item">
                  <text class="basketball-leaderboard-hero__meta-label">排名</text>
                  <text class="basketball-leaderboard-hero__meta-value">NO.{{ leaderRankText }}</text>
                </view>
                <view class="basketball-leaderboard-hero__meta-item">
                  <text class="basketball-leaderboard-hero__meta-label">{{ heroSampleLabel }}</text>
                  <text class="basketball-leaderboard-hero__meta-value">{{ heroSampleValue }}</text>
                </view>
              </view>
            </view>
            <view class="basketball-leaderboard-hero__score">
              <text class="basketball-leaderboard-hero__score-label">{{ heroStatLabel }}</text>
              <view class="basketball-leaderboard-hero__score-line">
                <text class="basketball-leaderboard-hero__score-value">{{ featuredLeader?.valueText || '--' }}</text>
                <text class="basketball-leaderboard-hero__score-unit">{{ activeUnitLabel }}</text>
              </view>
            </view>
          </view>
          <view class="basketball-leaderboard-hero__story">
            <text class="basketball-leaderboard-hero__story-title">{{ leaderboardDescription }}</text>
            <text class="basketball-leaderboard-hero__story-desc">{{ modeDescription }}</text>
          </view>
          <view class="basketball-leaderboard-hero__insight-grid">
            <view v-for="metric in heroMetrics" :key="metric.label" class="basketball-leaderboard-hero__insight-card">
              <text class="basketball-leaderboard-hero__insight-value">{{ metric.value }}</text>
              <text class="basketball-leaderboard-hero__insight-label">{{ metric.label }}</text>
              <text class="basketball-leaderboard-hero__insight-hint">{{ metric.hint }}</text>
            </view>
          </view>
          <text class="basketball-leaderboard-hero__rank-bg">{{ leaderRankText }}</text>
        </view>
      </view>
      <view v-if="!isLoggedIn" class="basketball-leaderboard-state"><MobileStateCard title="登录后查看数据榜单" message="登录后可切换赛季榜与单场榜，并继续跳转到热区分析和球员 PK 页面。" button-text="去登录" @action="openLogin" /></view>
      <template v-else>
        <view v-if="errorMessage" class="basketball-leaderboard-state">
          <MobileStateCard title="排行榜提示" :message="errorMessage" tone="error" />
        </view>
        <template v-else>
          <view v-if="podiumEntries.length" class="basketball-leaderboard-podium">
            <view
              v-for="item in podiumEntries"
              :key="`${item.playerId}-${item.rank}`"
              class="basketball-leaderboard-podium__card"
              @tap="openPlayerDetail(item.playerId)"
            >
              <text class="basketball-leaderboard-podium__rank">{{ String(item.rank).padStart(2, '0') }}</text>
              <view class="basketball-leaderboard-podium__avatar">
                <image
                  v-if="item.avatarUrl && !failedAvatarPlayerIds[item.playerId]"
                  class="basketball-leaderboard-podium__avatar-image"
                  :src="item.avatarUrl"
                  mode="aspectFit"
                  @error="markAvatarFailed(item.playerId)"
                />
                <view
                  v-else
                  class="basketball-leaderboard-podium__avatar-fallback"
                  :style="{
                    background: buildBasketballAvatarFallbackModel(item).background,
                    color: buildBasketballAvatarFallbackModel(item).textColor
                  }"
                >
                  <text class="basketball-leaderboard-podium__avatar-fallback-text">{{ buildBasketballAvatarFallbackModel(item).label }}</text>
                </view>
              </view>
              <view class="basketball-leaderboard-podium__body">
                <view class="basketball-leaderboard-podium__meta">
                  <text class="basketball-leaderboard-podium__team">{{ item.teamName }}</text>
                  <text class="basketball-leaderboard-podium__context">{{ item.contextText }}</text>
                </view>
                <text class="basketball-leaderboard-podium__name">{{ item.playerName }}</text>
                <view class="basketball-leaderboard-podium__score-row">
                  <text class="basketball-leaderboard-podium__value">{{ item.valueText }}</text>
                  <text class="basketball-leaderboard-podium__unit">{{ activeUnitLabel }}</text>
                  <text class="basketball-leaderboard-podium__metric-tag">{{ activeMetricMeta.shortLabel }}</text>
                </view>
                <text class="basketball-leaderboard-podium__supporting">{{ item.supportingText }}</text>
              </view>
            </view>
          </view>
          <view class="basketball-leaderboard-panel">
            <view class="basketball-leaderboard-panel__head">
              <text class="basketball-leaderboard-panel__title">TOP 10 排名</text>
              <text class="basketball-leaderboard-panel__meta">{{ activeModeLabel }}</text>
            </view>
            <view v-if="listEntries.length" class="basketball-leaderboard-list">
              <view
                v-for="item in listEntries"
                :key="`${item.playerId}-${item.rank}`"
                class="basketball-leaderboard-list__item"
                @tap="openPlayerDetail(item.playerId)"
              >
                <text class="basketball-leaderboard-list__rank">{{ String(item.rank).padStart(2, '0') }}</text>
                <view class="basketball-leaderboard-list__avatar">
                  <image
                    v-if="item.avatarUrl && !failedAvatarPlayerIds[item.playerId]"
                    class="basketball-leaderboard-list__avatar-image"
                    :src="item.avatarUrl"
                    mode="aspectFit"
                    @error="markAvatarFailed(item.playerId)"
                  />
                  <view
                    v-else
                    class="basketball-leaderboard-list__avatar-fallback"
                    :style="{
                      background: buildBasketballAvatarFallbackModel(item).background,
                      color: buildBasketballAvatarFallbackModel(item).textColor
                    }"
                  >
                    <text class="basketball-leaderboard-list__avatar-fallback-text">{{ buildBasketballAvatarFallbackModel(item).label }}</text>
                  </view>
                </view>
                <view class="basketball-leaderboard-list__info">
                  <view class="basketball-leaderboard-list__name-row">
                    <text class="basketball-leaderboard-list__name">{{ item.playerName }}</text>
                    <text class="basketball-leaderboard-list__context">{{ item.contextText }}</text>
                  </view>
                  <text class="basketball-leaderboard-list__supporting">{{ item.supportingText }}</text>
                </view>
                <view class="basketball-leaderboard-list__value-stack">
                  <text class="basketball-leaderboard-list__value">{{ item.valueText }}</text>
                  <text class="basketball-leaderboard-list__value-label">{{ activeMetricMeta.shortLabel }}</text>
                </view>
              </view>
            </view>
            <view v-else class="basketball-leaderboard-panel__empty">
              <text>当前样本下暂无更多可展示榜单</text>
            </view>
          </view>
          <view class="basketball-leaderboard-actions">
            <view class="basketball-leaderboard-actions__card basketball-leaderboard-actions__card--primary" @tap="openShotChartPage">
              <view class="basketball-leaderboard-actions__orb basketball-leaderboard-actions__orb--primary" />
              <view class="basketball-leaderboard-actions__grid" />
              <text class="basketball-leaderboard-actions__eyebrow">Shot Matrix</text>
              <view class="basketball-leaderboard-actions__icon">
                <BasketballHubIcon name="stats" class="basketball-leaderboard-actions__icon-glyph basketball-leaderboard-actions__icon-glyph--white" />
              </view>
              <view class="basketball-leaderboard-actions__copy">
                <text class="basketball-leaderboard-actions__title">热力投篮图</text>
                <text class="basketball-leaderboard-actions__desc">深度解析得分区域分布</text>
              </view>
              <text class="basketball-leaderboard-actions__watermark">ARC</text>
            </view>
            <view class="basketball-leaderboard-actions__card" @tap="openPkPage">
              <view class="basketball-leaderboard-actions__orb basketball-leaderboard-actions__orb--secondary" />
              <view class="basketball-leaderboard-actions__grid basketball-leaderboard-actions__grid--light" />
              <text class="basketball-leaderboard-actions__eyebrow">Player Duel</text>
              <view class="basketball-leaderboard-actions__icon basketball-leaderboard-actions__icon--light">
                <BasketballHubIcon name="arrow" class="basketball-leaderboard-actions__icon-glyph" />
              </view>
              <view class="basketball-leaderboard-actions__copy">
                <text class="basketball-leaderboard-actions__title">球员 PK</text>
                <text class="basketball-leaderboard-actions__desc">一对一多维度对比</text>
              </view>
              <text class="basketball-leaderboard-actions__watermark basketball-leaderboard-actions__watermark--light">PK</text>
            </view>
          </view>
          <view class="basketball-leaderboard-footer">
            <view class="basketball-leaderboard-footer__head">
              <text class="basketball-leaderboard-footer__label">数据声明</text>
              <text class="basketball-leaderboard-footer__time">{{ footerTimeText }}</text>
            </view>
            <view class="basketball-leaderboard-footer__note-list">
              <view v-for="note in footerNotes" :key="note" class="basketball-leaderboard-footer__note">
                <text class="basketball-leaderboard-footer__dot" />
                <text class="basketball-leaderboard-footer__note-text">{{ note }}</text>
              </view>
            </view>
          </view>
        </template>
      </template>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>

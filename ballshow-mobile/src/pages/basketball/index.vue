<script setup lang="ts">
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import MobileCardSkeleton from '../_components/MobileCardSkeleton.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import MobileTabBar from '../_components/MobileTabBar.vue'
import AppPageHeader from '../_components/AppPageHeader.vue'
import BasketballHubIcon from './_components/BasketballHubIcon.vue'
import { useBasketballHubView } from './useBasketballHubView'

const {
  loading,
  errorMessage,
  heroImage,
  heroMeta,
  realtimeMeta,
  liveSectionEyebrow,
  liveSectionTitle,
  liveMatches,
  nearbyCourts,
  headerAvatar,
  refreshHub,
  openCourtList,
  openStats,
  openMine,
  openLiveMatch,
  openMatchDetail,
  openCourtDetail,
  openCourtBooking,
  openQuickPlayer,
  openQuickCalendar,
  handleHeroImageError,
  handleLiveTeamLogoError,
  handleCourtImageError
} = useBasketballHubView()

onShow(() => void refreshHub())

onPullDownRefresh(async () => {
  await refreshHub()
  uni.stopPullDownRefresh()
})
</script>

<template>
  <view class="basketball-page">
    <AppPageHeader subtitle="篮球中心">
      <view class="basketball-header__actions">
        <view class="basketball-header__avatar" @tap="openMine">
          <image class="basketball-header__avatar-image" :src="headerAvatar" mode="aspectFill" />
        </view>
      </view>
    </AppPageHeader>

    <view class="basketball-hero">
      <image class="basketball-hero__image" :src="heroImage" mode="aspectFill" @error="handleHeroImageError" />
      <view class="basketball-hero__glow basketball-hero__glow--main" />
      <view class="basketball-hero__glow basketball-hero__glow--side" />
      <view class="basketball-hero__shade" />
      <view class="basketball-hero__court-line basketball-hero__court-line--arc" />
      <view class="basketball-hero__court-line basketball-hero__court-line--baseline" />

      <view class="basketball-hero__content">
        <text class="basketball-hero__eyebrow">Recommended Hub</text>
        <view class="basketball-hero__title-wrap">
          <text class="basketball-hero__title">球场就在</text>
          <text class="basketball-hero__title basketball-hero__title--second">附近</text>
        </view>
        <text class="basketball-hero__meta">{{ loading ? '正在同步球场与赛况…' : heroMeta }}</text>
        <text v-if="realtimeMeta" class="basketball-hero__submeta">{{ realtimeMeta }}</text>

        <view class="basketball-hero__cta" @tap="openCourtList">
          <text class="basketball-hero__cta-text">探索球场</text>
        </view>
      </view>
    </view>

    <view class="basketball-shell">
      <view v-if="errorMessage" class="basketball-shell__state">
        <MobileStateCard title="篮球数据同步异常" :message="errorMessage" button-text="重新加载" tone="error" @action="refreshHub" />
      </view>

      <template v-else>
        <view class="basketball-section">
          <view class="basketball-section__head">
            <view>
              <text class="basketball-section__eyebrow">{{ liveSectionEyebrow }}</text>
              <text class="basketball-section__title">{{ liveSectionTitle }}</text>
            </view>

            <text class="basketball-section__link" @tap="openStats">View All</text>
          </view>

          <view v-if="loading" class="basketball-section__loading">
            <MobileCardSkeleton :count="2" />
          </view>

          <view v-else-if="liveMatches.length" class="live-rail">
            <view
              v-for="match in liveMatches"
              :key="match.matchId"
              class="live-card"
              :class="[`live-card--${match.statusKey}`]"
              @tap="openLiveMatch(match)"
            >
              <view class="live-card__top">
                <text class="live-card__badge">{{ match.badgeText }}</text>
                <BasketballHubIcon name="arrow" class="live-card__top-icon" />
              </view>

              <view class="live-card__team">
                <view class="live-card__team-mark">
                  <image
                    v-if="match.homeLogoUrl"
                    class="live-card__team-logo"
                    :src="match.homeLogoUrl"
                    mode="aspectFit"
                    @error="handleLiveTeamLogoError(match.matchId, 'home')"
                  />
                  <text v-else class="live-card__team-mark-text">{{ match.homeInitial }}</text>
                </view>
                <text class="live-card__team-name">{{ match.homeTeamName }}</text>
                <text class="live-card__score">{{ match.homeScore }}</text>
              </view>

              <view class="live-card__team">
                <view class="live-card__team-mark live-card__team-mark--muted">
                  <image
                    v-if="match.awayLogoUrl"
                    class="live-card__team-logo"
                    :src="match.awayLogoUrl"
                    mode="aspectFit"
                    @error="handleLiveTeamLogoError(match.matchId, 'away')"
                  />
                  <text v-else class="live-card__team-mark-text">{{ match.awayInitial }}</text>
                </view>
                <text class="live-card__team-name">{{ match.awayTeamName }}</text>
                <text class="live-card__score">{{ match.awayScore }}</text>
              </view>

              <text class="live-card__meta">{{ match.metaText }}</text>
            </view>
          </view>

          <MobileStateCard
            v-else
            message="今日 NBA 无比赛，近期赛程也还没有同步完成，先去联赛页查看完整赛程与榜单。"
            button-text="查看赛程"
            @action="openStats"
          />
        </view>

        <view class="basketball-section basketball-section--courts">
          <view class="basketball-section__head">
            <view>
              <text class="basketball-section__eyebrow">Local Venues</text>
              <text class="basketball-section__title">NEARBY COURTS</text>
            </view>

            <text class="basketball-section__link" @tap="openCourtList">View All</text>
          </view>

          <view class="court-list">
            <view v-for="court in nearbyCourts" :key="court.courtId" class="court-card" @tap="openCourtDetail(court.courtId)">
              <view class="court-card__media">
                <image class="court-card__image" :src="court.imageSrc" mode="aspectFill" @error="handleCourtImageError(court.courtId)" />
                <view class="court-card__price">{{ court.priceText }}</view>
              </view>

              <view class="court-card__body">
                <view class="court-card__copy">
                  <text class="court-card__title">{{ court.courtName }}</text>
                  <text class="court-card__meta">{{ `${court.distanceText} · ${court.districtLine}` }}</text>
                </view>

                <view class="court-card__cta" @tap.stop="openCourtBooking(court.courtId)">
                  <text class="court-card__cta-text">立即预约</text>
                </view>
              </view>
            </view>
          </view>
        </view>

        <view class="quick-grid">
          <view class="quick-card quick-card--primary" @tap="openQuickPlayer">
            <view class="quick-card__head">
              <view class="quick-card__icon-shell">
                <BasketballHubIcon name="stats" class="quick-card__icon" />
              </view>
              <view class="quick-card__signal" />
            </view>

            <view class="quick-card__body">
              <text class="quick-card__title">球员速查</text>
              <text class="quick-card__meta">PLAYER LOOKUP</text>
              <text class="quick-card__desc">快速查看球员榜单、关键数据与对位表现。</text>
            </view>

            <view class="quick-card__deco quick-card__deco--ball" />
          </view>

          <view class="quick-card quick-card--secondary" @tap="openQuickCalendar">
            <view class="quick-card__head">
              <view class="quick-card__icon-shell quick-card__icon-shell--secondary">
                <BasketballHubIcon name="event" class="quick-card__icon" />
              </view>
              <BasketballHubIcon name="arrow" class="quick-card__arrow" />
            </view>

            <view class="quick-card__body">
              <text class="quick-card__title">赛程日历</text>
              <text class="quick-card__meta">GAME CALENDAR</text>
              <text class="quick-card__desc">集中查看赛程节奏、开球时间和近期比赛安排。</text>
            </view>

            <view class="quick-card__deco quick-card__deco--ring" />
          </view>
        </view>
      </template>
    </view>

    <MobileTabBar />
  </view>
</template>

<style lang="scss">
@use './index.scss';
</style>

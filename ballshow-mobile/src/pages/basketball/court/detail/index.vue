<script setup lang="ts">
import { computed } from 'vue'
import AppPageHeader from '../../../_components/AppPageHeader.vue'
import MobileStateCard from '../../../_components/MobileStateCard.vue'
import { buildPageUrl } from '../../../../utils/auth'
import { BASKETBALL_PAGE_ROUTES } from '../../../../utils/pageRoutes'
import CourtDetailIcon from './CourtDetailIcon.vue'
import { useCourtDetailPage } from './useCourtDetailPage'
import { useCourtDetailView } from './useCourtDetailView'

const { courtId, selectedDateKey, errorMessage, court, dateOptions, datePlan, selectDate } = useCourtDetailPage()

const selectedDateLabel = computed(() => dateOptions.value.find((item) => item.key === selectedDateKey.value)?.label || '今天')
const availableSlotCount = computed(() => datePlan.value?.slots.filter((item) => item.status !== 'closed').length || 0)
const featuredSlot = computed(() => datePlan.value?.slots.find((item) => item.status !== 'closed') || datePlan.value?.slots[0])
const stickyDurationText = computed(() => {
  const duration = featuredSlot.value?.durationHours
  return duration ? `/ ${duration}小时` : '/ 待选时段'
})
const { infoStrip, featureCards, reviews, avatarStack, heatColumns, peakLabel, stickySummary } = useCourtDetailView({
  court,
  datePlan,
  selectedDateLabel,
  availableSlotCount
})

const openBookingPage = () => {
  uni.navigateTo({
    url: buildPageUrl(BASKETBALL_PAGE_ROUTES.courtBooking, {
      courtId: courtId.value,
      dateKey: selectedDateKey.value,
      slotId: featuredSlot.value?.slotId || ''
    })
  })
}

const openCourtList = () => uni.reLaunch({ url: BASKETBALL_PAGE_ROUTES.courtList })
</script>

<template>
  <view class="basketball-court-detail-page">
    <AppPageHeader subtitle="球场详情" />

    <template v-if="court">
      <view class="basketball-court-detail-hero">
        <image class="basketball-court-detail-hero__image" :src="court.coverImage" mode="aspectFill" />
        <view class="basketball-court-detail-hero__shade" />
        <view class="basketball-court-detail-hero__grid" />

        <view class="basketball-court-detail-hero__content">
          <view class="basketball-court-detail-hero__badges">
            <view class="basketball-court-detail-hero__badge">
              <text>营业中</text>
            </view>
            <view class="basketball-court-detail-hero__heat">
              <CourtDetailIcon name="fire" class="basketball-court-detail-hero__heat-icon" />
              <text>TOP 热门场馆</text>
            </view>
          </view>

          <text class="basketball-court-detail-hero__title">{{ court.courtName }}</text>

          <view class="basketball-court-detail-hero__meta">
            <view class="basketball-court-detail-hero__meta-item">
              <CourtDetailIcon name="location" class="basketball-court-detail-hero__meta-icon" />
              <text>{{ `${court.district} · ${court.area}` }}</text>
            </view>
            <view class="basketball-court-detail-hero__meta-item">
              <CourtDetailIcon name="location" class="basketball-court-detail-hero__meta-icon" />
              <text>{{ court.distanceText }}</text>
            </view>
            <view class="basketball-court-detail-hero__rating">
              <text class="basketball-court-detail-hero__rating-value">{{ court.ratingText.replace(' 分', '') }}</text>
              <CourtDetailIcon name="star" class="basketball-court-detail-hero__rating-icon" />
            </view>
          </view>
        </view>
      </view>

      <view class="basketball-court-detail-shell">
        <view class="basketball-court-detail-strip">
          <view v-for="item in infoStrip" :key="item.label" class="basketball-court-detail-strip__item">
            <text class="basketball-court-detail-strip__label">{{ item.label }}</text>
            <text class="basketball-court-detail-strip__value">{{ item.value }}</text>
          </view>
        </view>

        <view class="basketball-court-detail-section">
          <view class="basketball-court-detail-section__head">
            <view>
              <text class="basketball-court-detail-section__eyebrow">Elite Features</text>
              <text class="basketball-court-detail-section__title">场馆亮点</text>
            </view>
          </view>

          <view class="basketball-court-detail-feature-grid">
            <view v-for="item in featureCards" :key="item.label" class="basketball-court-detail-feature-card">
              <CourtDetailIcon :name="item.icon" class="basketball-court-detail-feature-card__icon" />
              <text class="basketball-court-detail-feature-card__label">{{ item.label }}</text>
            </view>
          </view>
        </view>

        <view class="basketball-court-detail-section">
          <view class="basketball-court-detail-section__head">
            <view>
              <text class="basketball-court-detail-section__title">热门时段</text>
            </view>
            <text class="basketball-court-detail-section__meta">{{ `${selectedDateLabel} · ${court.openHours}` }}</text>
          </view>

          <view class="basketball-court-detail-chart">
            <view class="basketball-court-detail-chart__bars">
              <view
                v-for="(item, index) in heatColumns"
                :key="`${selectedDateKey}-${index}`"
                class="basketball-court-detail-chart__bar"
                :class="{ 'basketball-court-detail-chart__bar--peak': item.highlight }"
                :style="{ height: `${Math.max(item.height * 100, 18)}%` }"
              >
                <view v-if="item.highlight" class="basketball-court-detail-chart__peak">PEAK</view>
              </view>
            </view>
            <view class="basketball-court-detail-chart__axis">
              <text>09:00</text>
              <text>14:00</text>
              <text>{{ peakLabel }}</text>
              <text>22:00</text>
            </view>
          </view>
        </view>

        <view class="basketball-court-detail-section">
          <view class="basketball-court-detail-section__head">
            <view>
              <text class="basketball-court-detail-section__eyebrow">Vibe Check</text>
              <text class="basketball-court-detail-section__title">球友氛围</text>
            </view>

            <view class="basketball-court-detail-avatar-stack">
              <image
                v-for="(item, index) in avatarStack.slice(0, 3)"
                :key="`${item}-${index}`"
                class="basketball-court-detail-avatar-stack__item"
                :src="item"
                mode="aspectFill"
              />
              <view class="basketball-court-detail-avatar-stack__more">+12</view>
            </view>
          </view>

          <view class="basketball-court-detail-review-list">
            <view v-for="item in reviews" :key="item.id" class="basketball-court-detail-review-card">
              <image class="basketball-court-detail-review-card__avatar" :src="item.avatarUrl" mode="aspectFill" />
              <view class="basketball-court-detail-review-card__body">
                <view class="basketball-court-detail-review-card__top">
                  <text class="basketball-court-detail-review-card__name">{{ item.author }}</text>
                  <text class="basketball-court-detail-review-card__time">{{ item.timeText }}</text>
                </view>
                <text class="basketball-court-detail-review-card__text">{{ item.content }}</text>
              </view>
            </view>
          </view>
        </view>

        <view class="basketball-court-detail-section basketball-court-detail-section--slots">
          <view class="basketball-court-detail-section__head">
            <view>
              <text class="basketball-court-detail-section__eyebrow">Booking Windows</text>
              <text class="basketball-court-detail-section__title">预约时段</text>
            </view>
            <text class="basketball-court-detail-section__meta">{{ stickySummary }}</text>
          </view>

          <view class="basketball-court-detail-date-row">
            <text
              v-for="item in dateOptions"
              :key="item.key"
              class="basketball-court-detail-date-chip"
              :class="{ 'basketball-court-detail-date-chip--active': selectedDateKey === item.key }"
              @tap="selectDate(item.key)"
            >
              {{ item.label }}
            </text>
          </view>

          <view v-if="datePlan?.slots.length" class="basketball-court-detail-slot-list">
            <view v-for="slot in datePlan.slots" :key="slot.slotId" class="basketball-court-detail-slot-card">
              <view class="basketball-court-detail-slot-card__main">
                <text class="basketball-court-detail-slot-card__time">{{ `${slot.startTime}-${slot.endTime}` }}</text>
                <text class="basketball-court-detail-slot-card__meta">{{ `¥${slot.price} / ${slot.durationHours} 小时` }}</text>
              </view>
              <view class="basketball-court-detail-slot-card__side">
                <text
                  class="basketball-court-detail-slot-card__badge"
                  :class="`basketball-court-detail-slot-card__badge--${slot.status}`"
                >
                  {{ slot.statusLabel }}
                </text>
                <text class="basketball-court-detail-slot-card__note">{{ slot.remainingText }}</text>
              </view>
            </view>
          </view>

          <MobileStateCard v-else message="当前日期暂无可展示时段，换个日期再看看。" />
        </view>

        <view class="basketball-court-detail-section basketball-court-detail-section--info">
          <text class="basketball-court-detail-copy">{{ court.intro }}</text>
          <text class="basketball-court-detail-copy basketball-court-detail-copy--muted">{{ court.address }}</text>
          <view class="basketball-court-detail-tag-row">
            <text v-for="item in court.tagList" :key="item" class="basketball-court-detail-tag">{{ item }}</text>
          </view>
        </view>
      </view>

      <view class="basketball-court-detail-sticky">
        <view class="basketball-court-detail-sticky__price">
          <view class="basketball-court-detail-sticky__price-line">
            <text class="basketball-court-detail-sticky__value">{{ `¥${featuredSlot?.price || court.priceFrom}` }}</text>
            <text class="basketball-court-detail-sticky__duration">{{ stickyDurationText }}</text>
          </view>
          <text class="basketball-court-detail-sticky__meta">{{ stickySummary }}</text>
        </view>
        <button class="basketball-court-detail-sticky__button" @tap="openBookingPage">立即预约</button>
      </view>
    </template>

    <view v-else class="basketball-court-detail-page__state">
      <MobileStateCard
        title="未找到对应球场"
        :message="errorMessage || '请返回球场列表重新选择。'"
        tone="error"
        button-text="返回列表"
        @action="openCourtList"
      />
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>

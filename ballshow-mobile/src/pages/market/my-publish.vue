<script setup lang="ts">
/**
 * 我的发布 — 卖家商品管理列表页
 *
 * 管理自己发布的球鞋，支持状态筛选和上下架操作
 * 使用 MobileListShell 壳层 + MobileStateCard/MobileCardSkeleton 状态组件
 */
import { computed } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import MobileCardSkeleton from '../_components/MobileCardSkeleton.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import MobileListShell from '../_components/shells/MobileListShell.vue'
import { useAuthStore } from '../../store/auth'
import { buildPageUrl, getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { resolveDisplayImageUrl } from '../../utils/media/display'
import { MARKET_PAGE_ROUTES } from '../../utils/pageRoutes'
import { useMyPublishPage } from '../../hooks/market/useMyPublishPage'
import MarketIcon from './_components/MarketIcon.vue'

const authStore = useAuthStore()
const {
  loading,
  errorMessage,
  actionShoeId,
  selectedStatus,
  filteredShoes,
  summaryCards,
  statusOptions,
  loadPublishedShoes,
  selectStatus,
  toggleShoeStatus
} = useMyPublishPage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const resolveShoeImage = (value: string) => {
  const normalizedValue = String(value || '').trim()
  return normalizedValue ? resolveDisplayImageUrl(normalizedValue) : ''
}
const publishListSignals = computed(() =>
  summaryCards.value.slice(0, 3).map((item) => ({
    label: item.label,
    value: String(item.value)
  }))
)

const openLogin = () => {
  openLoginPage({ redirect: getCurrentPageUrl() })
}

const openDetail = (shoeId: string) => {
  uni.navigateTo({ url: buildPageUrl(MARKET_PAGE_ROUTES.detail, { shoeId }) })
}

const openPublish = () => {
  uni.navigateTo({ url: MARKET_PAGE_ROUTES.publish })
}

const refreshPage = async () => {
  authStore.bootstrap()
  if (!authStore.isLoggedIn) {
    return
  }

  await loadPublishedShoes()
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
  <MobileListShell class="my-publish-shell" title="我的发布" :subtitle="`${summaryCards[0]?.value || 0} 款`">
    <template #actions>
      <text v-if="isLoggedIn" class="topbar-action" @tap="openPublish">发布</text>
    </template>

    <template v-if="isLoggedIn" #filters>
      <text
        v-for="item in statusOptions"
        :key="item.value"
        class="chip"
        :class="{ 'chip--active': selectedStatus === item.value }"
        @tap="selectStatus(item.value)"
      >
        {{ item.label }}
      </text>
    </template>

    <view class="publish-summary">
      <view class="publish-summary__head">
        <text class="publish-summary__eyebrow">发布总览</text>
        <MarketIcon name="bars" class="publish-summary__icon" />
      </view>
      <view class="publish-summary__grid">
        <view v-for="item in publishListSignals" :key="item.label" class="publish-summary__item">
          <text class="publish-summary__label">{{ item.label }}</text>
          <text class="publish-summary__value">{{ item.value }}</text>
        </view>
      </view>
    </view>

    <!-- 未登录 -->
    <view v-if="!isLoggedIn" class="state-wrap">
      <MobileStateCard
        title="登录后管理发布内容"
        message="登录后可查看自己发布的球鞋状态，并直接完成上下架"
        button-text="去登录"
        @action="openLogin"
      />
    </view>

    <!-- 已登录内容区 -->
    <template v-else>
      <!-- 加载中 -->
      <MobileCardSkeleton v-if="loading && !filteredShoes.length" :count="3" />

      <!-- 加载失败 -->
      <view v-else-if="errorMessage" class="state-wrap">
        <MobileStateCard
          title="加载失败"
          :message="errorMessage"
          tone="error"
          button-text="重试"
          @action="loadPublishedShoes"
        />
      </view>

      <!-- 空数据 -->
      <view v-else-if="!filteredShoes.length" class="state-wrap">
        <MobileStateCard message="当前筛选下暂无球鞋" />
      </view>

      <!-- 商品列表 -->
      <view v-for="shoe in filteredShoes" :key="shoe.shoeId" class="shoe-card" @tap="openDetail(shoe.shoeId)">
        <image v-if="resolveShoeImage(shoe.coverImg)" class="shoe-card__cover" :src="resolveShoeImage(shoe.coverImg)" mode="aspectFill" />
        <view v-else class="shoe-card__cover shoe-card__cover--placeholder">
          <text class="shoe-card__cover-text">{{ shoe.brand.slice(0, 1) }}</text>
        </view>

        <view class="shoe-card__body">
          <view class="shoe-card__top-row">
            <view class="shoe-card__title-wrap">
              <text class="shoe-card__tagline">{{ shoe.brand }}</text>
              <text class="shoe-card__name">{{ shoe.shoeName }}</text>
            </view>
            <text class="shoe-card__status-pill">{{ shoe.statusLabel }}</text>
          </view>
          <text class="shoe-card__meta">{{ shoe.brand }} / {{ shoe.model }} / {{ shoe.size }}</text>
          <text class="shoe-card__meta">{{ shoe.conditionLabel }}</text>
          <view class="shoe-card__bottom">
            <text class="shoe-card__price">{{ shoe.priceText }}</text>
            <view class="shoe-card__actions">
              <button
                v-if="shoe.status !== '2'"
                class="btn btn--ghost btn--sm"
                :loading="actionShoeId === shoe.shoeId"
                @tap.stop="toggleShoeStatus(shoe)"
              >
                {{ shoe.status === '0' ? '下架' : '上架' }}
              </button>
              <view class="shoe-card__icon-btn">
                <MarketIcon name="arrow-right" class="shoe-card__icon-svg" />
              </view>
            </view>
          </view>
        </view>
      </view>
    </template>
  </MobileListShell>
</template>

<style scoped lang="scss">
@use '../_components/mobile-ios.scss' as ios;
@use '../_components/shells/_shell-base.scss' as shell;

/* #ifdef APP-PLUS */
.my-publish-shell :deep(.list-shell__topbar) {
  padding-left: 24rpx;
  padding-right: calc(24rpx + var(--app-safe-topbar-right-offset));
}

.my-publish-shell :deep(.list-shell__back) {
  transform: translateY(-6rpx);
}

.my-publish-shell :deep(.list-shell__actions) {
  padding-right: 6rpx;
}
/* #endif */

.state-wrap {
  margin-top: 20rpx;
}

.topbar-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 92rpx;
  height: 58rpx;
  padding: 0 22rpx;
  border-radius: 999rpx;
  font-size: 24rpx;
  font-weight: 700;
  color: #ffffff;
  background: linear-gradient(135deg, #4b7cff, #7fa9ff);
  box-shadow: 0 10rpx 22rpx rgba(75, 124, 255, 0.18);
}

.chip {
  @include shell.shell-chip();
}

.chip--active {
  @include shell.shell-chip-active();
}

.publish-summary {
  position: relative;
  overflow: hidden;
  margin-bottom: 20rpx;
  padding: 28rpx;
  border-radius: 28rpx;
  background: #ffffff;
  box-shadow: 0 20rpx 40rpx rgba(0, 47, 167, 0.06);
}

.publish-summary__head,
.publish-summary__grid,
.shoe-card__actions {
  display: flex;
}

.publish-summary__head {
  align-items: center;
  justify-content: space-between;
}

.publish-summary__icon {
  width: 28rpx;
  height: 28rpx;
  color: shell.$shell-accent;
}

.publish-summary__eyebrow,
.publish-summary__label,
.publish-summary__value,
.shoe-card__tagline {
  display: block;
}

.publish-summary__eyebrow {
  font-size: 20rpx;
  font-weight: 800;
  letter-spacing: 2rpx;
  color: shell.$shell-text-muted;
}

.publish-summary__grid {
  gap: 22rpx;
  margin-top: 20rpx;
}

.publish-summary__item {
  flex: 1;
  min-width: 0;
}

.publish-summary__label {
  font-size: 18rpx;
  font-weight: 700;
  color: shell.$shell-text-muted;
}

.publish-summary__value {
  margin-top: 10rpx;
  font-family: var(--app-display-font, 'Space Grotesk', sans-serif);
  font-size: 34rpx;
  font-weight: 800;
  color: shell.$shell-text-strong;
}

/* --- 球鞋卡片 --- */

.shoe-card {
  display: flex;
  gap: 20rpx;
  margin-bottom: 18rpx;
  padding: 22rpx;
  border-radius: 28rpx;
  background: #ffffff;
  box-shadow: 0 20rpx 40rpx rgba(0, 47, 167, 0.06);
}

.shoe-card__cover {
  flex-shrink: 0;
  width: 180rpx;
  height: 180rpx;
  border-radius: 28rpx;
  background: rgba(241, 245, 249, 0.82);
  object-fit: cover;
}

.shoe-card__cover--placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
}

.shoe-card__cover-text {
  font-size: 40rpx;
  font-weight: 700;
  color: shell.$shell-text-muted;
}

.shoe-card__body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.shoe-card__top-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10rpx;
  min-width: 0;
}

.shoe-card__title-wrap {
  flex: 1;
  min-width: 0;
  overflow: hidden;
}

.shoe-card__tagline {
  font-size: 16rpx;
  font-weight: 800;
  letter-spacing: 2rpx;
  color: shell.$shell-accent;
}

.shoe-card__name {
  flex: 1;
  min-width: 0;
  margin-top: 6rpx;
  font-size: 28rpx;
  font-weight: 700;
  color: shell.$shell-text-strong;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.shoe-card__status-pill {
  @include shell.shell-pill();

  flex: none;
}

.shoe-card__meta {
  font-size: 22rpx;
  color: shell.$shell-text-muted;
  line-height: 1.5;
}

.shoe-card__bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
  margin-top: auto;
  padding-top: 8rpx;
}

.shoe-card__price {
  font-family: var(--app-display-font, 'Space Grotesk', sans-serif);
  font-size: 34rpx;
  font-weight: 800;
  color: shell.$shell-accent;
}

.shoe-card__actions {
  align-items: center;
  gap: 10rpx;
}

.shoe-card__icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  background: rgba(8, 70, 237, 0.06);
  color: shell.$shell-text-muted;
  @include ios.press-feedback();
}

.shoe-card__icon-svg {
  width: 24rpx;
  height: 24rpx;
}

/* --- 按钮 --- */

.btn {
  border: none;
  font-size: 24rpx;
  font-weight: 600;
}

.btn::after {
  border: none;
}

.btn--ghost {
  border-radius: shell.$shell-radius-pill;
  border: 2rpx solid rgba(8, 70, 237, 0.14);
  background: rgba(8, 70, 237, 0.06);
  color: shell.$shell-accent;

  &:active {
    transform: scale(0.97);
    opacity: 0.88;
  }
}

.btn--sm {
  height: 56rpx;
  padding: 0 20rpx;
  font-size: 22rpx;
  line-height: 56rpx;
}
</style>

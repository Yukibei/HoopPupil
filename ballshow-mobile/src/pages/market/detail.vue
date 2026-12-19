<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import AppPageHeader from '../_components/AppPageHeader.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import { useAuthStore } from '../../store/auth'
import { buildPageUrl, getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { resolveDisplayImageUrl } from '../../utils/media/display'
import { MARKET_PAGE_ROUTES } from '../../utils/pageRoutes'
import { useShoeDetailPage } from '../../hooks/market/useShoeDetailPage'
import MarketIcon from './_components/MarketIcon.vue'

const authStore = useAuthStore()
const {
  currentShoe,
  sellerInfo,
  reviews,
  averageRating,
  favoriteCount,
  favorited,
  loading,
  actionLoading,
  errorMessage,
  isSeller,
  canCreateTrade,
  setShoeId,
  loadShoeDetail,
  toggleFavoriteStatus
} = useShoeDetailPage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const galleryImages = computed(() => currentShoe.value?.images.length ? currentShoe.value.images : [])
const galleryRenderImages = computed(() => {
  if (galleryImages.value.length) {
    return galleryImages.value
      .map((item) => resolveDisplayImageUrl(item))
      .filter((item) => item.length > 0)
  }

  return currentShoe.value?.coverImg ? [resolveDisplayImageUrl(currentShoe.value.coverImg)] : []
})
const sellerAvatar = computed(() => {
  const avatar = String(sellerInfo.value?.avatar || '').trim()
  return avatar ? resolveDisplayImageUrl(avatar) : ''
})
const activeGalleryIndex = ref(0)
const trendHeights = ['40%', '55%', '45%', '70%', '65%', '85%', '100%']
const parsePriceValue = (text: string) => Number(String(text).replace(/[^\d.]/g, '')) || 0
const trustNotes = [
  { key: 'verify', title: '正品保障' },
  { key: 'clean', title: '专业清理' },
  { key: 'ship', title: '极速发货' }
]
const trendDeltaText = computed(() => {
  if (!currentShoe.value) {
    return '查看走势'
  }

  const currentPrice = parsePriceValue(currentShoe.value.priceText)
  const originalPrice = parsePriceValue(currentShoe.value.originalPriceText)
  if (!currentPrice || !originalPrice) {
    return '进入走势页'
  }

  const delta = ((currentPrice - originalPrice) / Math.max(1, originalPrice)) * 100
  return `${delta >= 0 ? '+' : ''}${delta.toFixed(1)}%`
})
const keySpecs = computed(() => {
  if (!currentShoe.value) {
    return []
  }

  return [
    { label: '核心科技', value: currentShoe.value.model || '未标注' },
    { label: '发布日期', value: currentShoe.value.createTime || '待同步' },
    { label: '鞋面材质', value: currentShoe.value.description || '卖家暂未补充更多说明' }
  ]
})

const openLogin = () => {
  openLoginPage({ redirect: getCurrentPageUrl() })
}

const goBack = () => {
  uni.navigateBack({
    delta: 1,
    fail: () => {
      uni.switchTab({
        url: MARKET_PAGE_ROUTES.center,
        fail: () => uni.reLaunch({ url: MARKET_PAGE_ROUTES.center })
      })
    }
  })
}

const openVerifyPage = () => {
  uni.navigateTo({ url: MARKET_PAGE_ROUTES.verify })
}

const openTrendPage = () => {
  if (!currentShoe.value) return
  uni.navigateTo({
    url: buildPageUrl(MARKET_PAGE_ROUTES.trend, {
      shoeId: currentShoe.value.shoeId,
      shoeName: currentShoe.value.shoeName,
      brand: currentShoe.value.brand,
      basePrice: currentShoe.value.priceText.replace(/[^\d.]/g, ''),
      originalPrice: currentShoe.value.originalPriceText.replace(/[^\d.]/g, '')
    })
  })
}

const handleShare = () => {
  uni.setClipboardData({
    data: getCurrentPageUrl(),
    success: () => {
      uni.showToast({ title: '链接已复制', icon: 'success' })
    }
  })
}

const openSeller = () => {
  uni.showToast({ title: '店铺页待接入', icon: 'none' })
}

const handlePrimaryAction = () => {
  if (!isLoggedIn.value) {
    openLogin()
    return
  }

  if (canCreateTrade.value) {
    uni.navigateTo({
      url: buildPageUrl(MARKET_PAGE_ROUTES.checkout, {
        shoeId: currentShoe.value?.shoeId || ''
      })
    })
    return
  }

  uni.navigateTo({ url: MARKET_PAGE_ROUTES.trades })
}

const refreshPage = async () => {
  authStore.bootstrap()
  if (!authStore.isLoggedIn) {
    return
  }

  await loadShoeDetail()
}

const handleGalleryChange = (event: { detail?: { current?: number } }) => {
  activeGalleryIndex.value = Number(event.detail?.current || 0)
}

onLoad((options) => {
  setShoeId(String(options?.shoeId || ''))
  void refreshPage()
})
</script>

<template>
  <view class="market-detail-page">
    <AppPageHeader subtitle="球鞋详情" :back-url="MARKET_PAGE_ROUTES.center">
      <view class="market-detail-header__action" @tap="handleShare">
        <MarketIcon name="share" class="market-detail-header__action-icon" />
      </view>
    </AppPageHeader>

    <view class="market-detail-main">
      <view v-if="!isLoggedIn" class="market-detail-state">
        <MobileStateCard
          title="登录后查看商品详情"
          message="登录后可查看价格、卖家信息、趋势、收藏状态并继续发起交易。"
          button-text="去登录"
          @action="openLogin"
        />
      </view>

      <view v-else-if="loading" class="market-detail-state">
        <MobileStateCard message="球鞋详情加载中..." />
      </view>

      <view v-else-if="errorMessage" class="market-detail-state">
        <MobileStateCard :title="errorMessage" message="请稍后重试" tone="error" />
      </view>

      <template v-else-if="currentShoe">
        <section class="market-gallery">
          <swiper
            class="market-gallery__swiper"
            circular
            :current="activeGalleryIndex"
            :indicator-dots="false"
            @change="handleGalleryChange"
          >
            <swiper-item v-for="image in galleryRenderImages" :key="image">
              <view class="market-gallery__slide">
                <image class="market-gallery__image" :src="image" mode="aspectFill" />
                <view class="market-gallery__badge">Verified</view>
              </view>
            </swiper-item>
          </swiper>
          <view class="market-gallery__dots">
            <view
              v-for="(_, index) in galleryRenderImages"
              :key="index"
              class="market-gallery__dot"
              :class="{ 'market-gallery__dot--active': index === activeGalleryIndex }"
            />
          </view>
        </section>

        <section class="market-detail-info">
          <text class="market-detail-info__tag">{{ currentShoe.conditionLabel }}</text>
          <text class="market-detail-info__name">{{ currentShoe.shoeName }}</text>
          <view class="market-detail-info__price-row">
            <text class="market-detail-info__price">{{ currentShoe.priceText }}</text>
            <text class="market-detail-info__price-note">最低售价</text>
          </view>
        </section>

        <section class="market-detail-trust">
          <view class="market-detail-trust__icon">
            <MarketIcon name="shield" class="market-detail-trust__icon-svg" />
          </view>
          <view class="market-detail-trust__body">
            <text class="market-detail-trust__title">平台已鉴定 · 100% 正品保障</text>
            <text class="market-detail-trust__desc">由 HOOP PUPIL 实验室提供多重交叉鉴别</text>
          </view>
        </section>

        <section class="market-seller-card">
          <view class="market-seller-card__left">
            <image v-if="sellerAvatar" class="market-seller-card__avatar" :src="sellerAvatar" mode="aspectFill" />
            <view v-else class="market-seller-card__avatar market-seller-card__avatar--placeholder">
              <text>{{ (sellerInfo?.nickName || 'S').slice(0, 1) }}</text>
            </view>
            <view class="market-seller-card__copy">
              <text class="market-seller-card__name">{{ sellerInfo?.nickName || 'HypeVault_SH' }}</text>
              <text class="market-seller-card__meta">评分 {{ averageRating }} · {{ sellerInfo?.onSaleCount || '0' }} 件在售</text>
            </view>
          </view>
          <button class="market-seller-card__button" @tap="openSeller">查看店铺</button>
        </section>

        <section class="market-price-trend">
          <view class="market-price-trend__head">
            <text class="market-price-trend__title">价格走势 · 30 天</text>
            <text class="market-price-trend__delta">{{ trendDeltaText }}</text>
          </view>
          <view class="market-price-trend__chart" @tap="openTrendPage">
            <view class="market-price-trend__bars">
              <view v-for="height in trendHeights" :key="height" class="market-price-trend__bar" :style="{ height }" />
            </view>
            <view class="market-price-trend__labels">
              <text>7D</text>
              <text>30D</text>
              <text>90D</text>
            </view>
          </view>
        </section>

        <section class="market-spec-grid">
          <view v-for="item in keySpecs.slice(0, 2)" :key="item.label" class="market-spec-card">
            <text class="market-spec-card__label">{{ item.label }}</text>
            <text class="market-spec-card__value">{{ item.value }}</text>
          </view>
          <view class="market-spec-card market-spec-card--wide">
            <text class="market-spec-card__label">{{ keySpecs[2]?.label || '鞋面材质' }}</text>
            <text class="market-spec-card__value">{{ keySpecs[2]?.value || '卖家暂未补充更多说明' }}</text>
          </view>
        </section>

        <section class="market-trust-notes">
          <view v-for="item in trustNotes" :key="item.key" class="market-trust-notes__item">
            <view class="market-trust-notes__icon">
              <MarketIcon
                :name="item.key === 'verify' ? 'verify' : item.key === 'clean' ? 'clean' : 'ship'"
                class="market-trust-notes__icon-svg"
              />
            </view>
            <text class="market-trust-notes__text">{{ item.title }}</text>
          </view>
        </section>

        <section class="market-review-card">
          <view class="market-review-card__head">
            <text class="market-review-card__title">买家评价</text>
            <text class="market-review-card__meta">{{ reviews.length }} 条 · 收藏 {{ favoriteCount }}</text>
          </view>
          <view v-if="!reviews.length" class="market-review-card__empty">
            <text>当前暂无评价记录</text>
          </view>
          <view v-for="review in reviews.slice(0, 3)" :key="review.reviewId" class="market-review-item">
            <view class="market-review-item__top">
              <text class="market-review-item__name">{{ review.userName }}</text>
              <text class="market-review-item__rating">{{ review.ratingText }}</text>
            </view>
            <text class="market-review-item__time">{{ review.createTime }}</text>
            <text class="market-review-item__content">{{ review.content }}</text>
          </view>
        </section>
      </template>
    </view>

    <view v-if="isLoggedIn && currentShoe && !loading" class="market-detail-footer">
      <button class="market-detail-footer__button market-detail-footer__button--ghost" :loading="actionLoading" @tap="toggleFavoriteStatus">
        {{ favorited ? '取消收藏' : '加入收藏' }}
      </button>
      <button class="market-detail-footer__button market-detail-footer__button--primary" :loading="actionLoading" @tap="handlePrimaryAction">
        {{ canCreateTrade ? '立即购买' : (isSeller ? '查看我的交易' : '前往我的交易') }}
      </button>
    </view>
  </view>
</template>

<style scoped src="./detail.scss" lang="scss"></style>

<script setup lang="ts">
import { computed } from 'vue'
import { onPullDownRefresh, onReachBottom, onShow } from '@dcloudio/uni-app'
import AppPageHeader from '../_components/AppPageHeader.vue'
import MobileCardSkeleton from '../_components/MobileCardSkeleton.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import { useAuthStore } from '../../store/auth'
import { buildPageUrl, getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { resolveDisplayImageUrl } from '../../utils/media/display'
import { MARKET_PAGE_ROUTES } from '../../utils/pageRoutes'
import { useMarketPage } from '../../hooks/market/useMarketPage'
import { marketGuideEntries, marketLiveUpdates, marketTrustPoints } from './content'
import type { NormalizedMarketShoe } from '../../utils/market'
import MarketIcon from './_components/MarketIcon.vue'

interface QuickEntry {
  key: string
  label: string
  icon: 'publish' | 'verify' | 'trade' | 'favorite'
  url: string
  requiresLogin: boolean
}

const quickEntries: QuickEntry[] = [
  { key: 'publish', label: '发布出售', icon: 'publish', url: MARKET_PAGE_ROUTES.publish, requiresLogin: true },
  { key: 'verify', label: '球鞋鉴定', icon: 'verify', url: MARKET_PAGE_ROUTES.verify, requiresLogin: true },
  { key: 'trade', label: '我的交易', icon: 'trade', url: MARKET_PAGE_ROUTES.trades, requiresLogin: true },
  { key: 'favorite', label: '心愿单', icon: 'favorite', url: MARKET_PAGE_ROUTES.favorites, requiresLogin: true }
]

const trendHeights = ['40%', '55%', '50%', '70%', '65%', '85%', '75%', '100%']
const parsePriceValue = (text: string) => Number(String(text).replace(/[^\d.]/g, '')) || 0

const authStore = useAuthStore()
const {
  keyword,
  selectedBrand,
  selectedCondition,
  loading,
  loadingMore,
  errorMessage,
  shoes,
  hasMore,
  brandOptions,
  conditionOptions,
  refreshPage,
  applySearch,
  selectBrand,
  selectCondition,
  loadMore,
  clearState
} = useMarketPage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const heroShoe = computed(() => shoes.value[0] || null)
const featuredShoes = computed(() => shoes.value.slice(0, 6))
const activeBrandLabel = computed(() => brandOptions.find((item) => item.value === selectedBrand.value)?.label || '全部品牌')
const activeConditionLabel = computed(
  () => conditionOptions.find((item) => item.value === selectedCondition.value)?.label || '全部成色'
)
const trendPriceText = computed(() => heroShoe.value?.priceText || '¥4,299')
const trendDeltaText = computed(() => {
  if (!heroShoe.value) return '查看走势'

  const basePrice = parsePriceValue(heroShoe.value.priceText)
  const originalPrice = parsePriceValue(heroShoe.value.originalPriceText)
  if (!basePrice || !originalPrice) return '进入走势页'

  const delta = ((basePrice - originalPrice) / Math.max(1, originalPrice)) * 100
  return `${delta >= 0 ? '+' : ''}${delta.toFixed(1)}%`
})
const marketHeroName = computed(() => heroShoe.value?.shoeName || 'AIR JORDAN XXXVIII')
const marketHeroTitleLines = computed(() => {
  const normalized = marketHeroName.value.trim().replace(/\s+/g, ' ')
  const words = normalized.split(' ')

  if (words.length <= 2) {
    return [normalized]
  }

  return [words.slice(0, -1).join(' '), words[words.length - 1]]
})
const marketHeroMeta = computed(() =>
  heroShoe.value
    ? `${heroShoe.value.brand} · ${heroShoe.value.conditionLabel} · ${heroShoe.value.size}`
    : '体验运动市集里最具动力感的一条球鞋成交主线。'
)
const marketHeroImage = computed(() => resolveDisplayImageUrl(heroShoe.value?.coverImg || '', ''))
const resolveShoeImage = (value: string) => resolveDisplayImageUrl(value, '')
const resolveOptionalImage = (value: string) => {
  const normalizedValue = String(value || '').trim()
  return normalizedValue ? resolveDisplayImageUrl(normalizedValue) : ''
}

const openLogin = () => openLoginPage({ redirect: getCurrentPageUrl() })

const buildTrendRoute = (shoe?: NormalizedMarketShoe | null) =>
  buildPageUrl(MARKET_PAGE_ROUTES.trend, {
    shoeId: shoe?.shoeId || '',
    shoeName: shoe?.shoeName || '球鞋价格趋势',
    brand: shoe?.brand || '',
    basePrice: shoe?.priceText.replace(/[^\d.]/g, '') || '',
    originalPrice: shoe?.originalPriceText.replace(/[^\d.]/g, '') || ''
  })

const openEntry = (item: QuickEntry) => {
  if (item.requiresLogin && !isLoggedIn.value) {
    openLogin()
    return
  }

  uni.navigateTo({ url: item.url })
}

const openDetail = (shoeId: string) => {
  uni.navigateTo({ url: buildPageUrl(MARKET_PAGE_ROUTES.detail, { shoeId }) })
}

const openShoeTrend = (shoe?: NormalizedMarketShoe | null) => {
  if (!isLoggedIn.value) {
    openLogin()
    return
  }

  uni.navigateTo({ url: buildTrendRoute(shoe) })
}

const openHeroPrimaryAction = () => {
  if (!isLoggedIn.value) {
    openLogin()
    return
  }

  if (heroShoe.value?.shoeId) {
    openDetail(heroShoe.value.shoeId)
    return
  }

  uni.navigateTo({ url: MARKET_PAGE_ROUTES.center })
}

const openTrendPage = () => {
  openShoeTrend(heroShoe.value)
}

const openRefunds = () => {
  if (!isLoggedIn.value) {
    openLogin()
    return
  }

  uni.navigateTo({ url: MARKET_PAGE_ROUTES.refunds })
}

const reloadPage = async () => {
  authStore.bootstrap()

  if (!authStore.isLoggedIn) {
    clearState()
    return
  }

  await refreshPage()
}

onShow(() => {
  void reloadPage()
})

onPullDownRefresh(async () => {
  await reloadPage()
  uni.stopPullDownRefresh()
})

onReachBottom(() => {
  if (isLoggedIn.value) {
    void loadMore()
  }
})
</script>

<template>
  <view class="market-page">
    <AppPageHeader subtitle="球鞋市集">
      <view class="market-header__action" @tap="applySearch">
        <MarketIcon name="search" class="market-header__action-icon" />
      </view>
    </AppPageHeader>

    <view class="market-main">
      <section class="market-hero">
        <view class="market-hero__media">
          <image v-if="marketHeroImage" class="market-hero__image" :src="marketHeroImage" mode="aspectFill" />
          <view v-else class="market-hero__placeholder">
            <text class="market-hero__placeholder-main">AIR JORDAN</text>
            <text class="market-hero__placeholder-sub">XXXVIII</text>
          </view>
          <view class="market-hero__overlay" />
        </view>

        <view class="market-hero__content">
          <view class="market-hero__intro">
            <text class="market-hero__eyebrow">FEATURED RELEASE</text>
            <text v-for="line in marketHeroTitleLines" :key="line" class="market-hero__title">{{ line }}</text>
          </view>
          <text class="market-hero__desc">{{ marketHeroMeta }}</text>
          <view class="market-hero__actions">
            <button class="market-hero__button market-hero__button--primary" @tap="openHeroPrimaryAction">
              <text class="market-hero__button-icon">◎</text>
              <text class="market-hero__button-text">立即选购</text>
            </button>
            <button class="market-hero__button market-hero__button--ghost" @tap="openEntry(quickEntries[1])">
              <text class="market-hero__button-icon market-hero__button-icon--ghost">◌</text>
              <text class="market-hero__button-text market-hero__button-text--ghost">球鞋鉴定</text>
            </button>
          </view>
        </view>
      </section>

      <section class="market-quick-grid">
        <view v-for="item in quickEntries" :key="item.key" class="market-quick-card" @tap="openEntry(item)">
          <view class="market-quick-card__icon" :class="`market-quick-card__icon--${item.icon}`">
            <MarketIcon :name="item.icon" class="market-quick-card__icon-svg" />
          </view>
          <text class="market-quick-card__label">{{ item.label }}</text>
        </view>

        <view class="market-trend-card" @tap="openTrendPage">
          <view class="market-trend-card__head">
            <text class="market-trend-card__title">价格指数</text>
            <text class="market-trend-card__tag">{{ activeBrandLabel }}</text>
          </view>
          <view class="market-trend-card__stats">
            <text class="market-trend-card__price">{{ trendPriceText }}</text>
            <text class="market-trend-card__delta">{{ trendDeltaText }}</text>
          </view>
          <view class="market-trend-card__bars">
            <view v-for="height in trendHeights" :key="height" class="market-trend-card__bar" :style="{ height }" />
          </view>
          <text class="market-trend-card__hint">{{ activeConditionLabel }}</text>
        </view>
      </section>

      <section class="market-search-panel">
        <view class="market-search">
          <MarketIcon name="search" class="market-search__icon" />
          <input
            v-model.trim="keyword"
            class="market-search__input"
            type="text"
            confirm-type="search"
            placeholder="搜索球鞋名称、配色、货号"
            @confirm="applySearch"
          />
        </view>

        <scroll-view class="market-filter-scroll" scroll-x :show-scrollbar="false">
          <view class="market-filter-row">
            <text
              v-for="item in brandOptions"
              :key="item.value"
              class="market-filter-chip"
              :class="{ 'market-filter-chip--active': selectedBrand === item.value }"
              @tap="selectBrand(item.value)"
            >
              {{ item.label }}
            </text>
          </view>
        </scroll-view>

        <scroll-view class="market-filter-scroll market-filter-scroll--secondary" scroll-x :show-scrollbar="false">
          <view class="market-filter-row">
            <text
              v-for="item in conditionOptions"
              :key="item.value"
              class="market-filter-chip"
              :class="{ 'market-filter-chip--active': selectedCondition === item.value }"
              @tap="selectCondition(item.value)"
            >
              {{ item.label }}
            </text>
          </view>
        </scroll-view>
      </section>

      <section class="market-section">
        <view class="market-section__head">
          <text class="market-section__title">热门推荐</text>
          <text class="market-section__action">HOT DROPS</text>
        </view>

        <view v-if="!isLoggedIn" class="market-state">
          <MobileStateCard
            title="登录后浏览在售球鞋"
            message="登录后即可搜索、筛选、收藏并进入球鞋详情与交易链路。"
            button-text="去登录"
            @action="openLogin"
          />
        </view>

        <view v-else-if="errorMessage" class="market-state">
          <MobileStateCard title="加载失败" :message="errorMessage" tone="error" button-text="重试" @action="reloadPage" />
        </view>

        <MobileCardSkeleton v-else-if="loading && !featuredShoes.length" :count="3" />

        <view v-else-if="!featuredShoes.length" class="market-state">
          <MobileStateCard message="当前筛选条件下暂无在售球鞋" />
        </view>

        <scroll-view v-else class="market-strip" scroll-x :show-scrollbar="false">
          <view class="market-strip__track">
            <view v-for="shoe in featuredShoes" :key="shoe.shoeId" class="market-product-card" @tap="openDetail(shoe.shoeId)">
              <view class="market-product-card__media">
                <image v-if="resolveShoeImage(shoe.coverImg)" class="market-product-card__image" :src="resolveShoeImage(shoe.coverImg)" mode="aspectFill" />
                <view v-else class="market-product-card__placeholder">
                  <text>{{ shoe.brand.slice(0, 1) }}</text>
                </view>
                <view class="market-product-card__badge">Pro-Verified</view>
              </view>
              <text class="market-product-card__name">{{ shoe.shoeName }}</text>
              <text class="market-product-card__meta">{{ shoe.brand }} · {{ shoe.conditionLabel }}</text>
              <view class="market-product-card__footer">
                <text class="market-product-card__price">{{ shoe.priceText }}</text>
                <text class="market-product-card__trend-link" @tap.stop="openShoeTrend(shoe)">看走势</text>
              </view>
            </view>
          </view>
        </scroll-view>
      </section>

      <view v-if="hasMore && isLoggedIn" class="market-load-more" @tap="loadMore">
        <text>{{ loadingMore ? '加载中...' : '加载更多球鞋' }}</text>
      </view>

      <section class="market-section market-section--trust">
        <view class="market-section__head">
          <text class="market-section__title">正品保障</text>
          <text class="market-section__action">ASSURANCE</text>
        </view>

        <view class="market-trust-card">
          <view class="market-trust-card__grid">
            <view v-for="item in marketTrustPoints" :key="item.key" class="market-trust-point">
              <view class="market-trust-point__glyph">{{ item.glyph }}</view>
              <text class="market-trust-point__title">{{ item.title }}</text>
              <text class="market-trust-point__desc">{{ item.description }}</text>
            </view>
          </view>
        </view>
      </section>

      <section class="market-section market-section--live">
        <view class="market-section__head">
          <text class="market-section__title">实时动态</text>
          <text class="market-section__action">LIVE FEED</text>
        </view>

        <view class="market-live-card">
          <view class="market-live-card__head">
            <view class="market-live-card__signal">
              <view class="market-live-card__signal-core" />
            </view>
            <text class="market-live-card__head-title">实时动态</text>
          </view>

          <view
            v-for="(item, index) in marketLiveUpdates"
            :key="item.key"
            class="market-live-item"
            :class="{ 'market-live-item--muted': index > 0 }"
          >
            <view class="market-live-item__avatar">
              <image
                v-if="resolveOptionalImage(item.avatarUrl || '')"
                class="market-live-item__avatar-image"
                :src="resolveOptionalImage(item.avatarUrl || '')"
                mode="aspectFill"
              />
              <text v-else class="market-live-item__avatar-text">{{ item.initial }}</text>
            </view>
            <view class="market-live-item__copy">
              <text class="market-live-item__title">
                <text class="market-live-item__actor">用户 {{ item.actor }}</text>
                {{ item.action }}
                <text class="market-live-item__accent">{{ item.target }}</text>
              </text>
            </view>
            <text class="market-live-item__time">{{ item.time }}</text>
          </view>
        </view>
      </section>

      <section class="market-section market-section--utility">
        <view class="market-section__head">
          <text class="market-section__title">工具与售后</text>
          <text class="market-section__action">UTILITY</text>
        </view>
        <view class="market-utility-row">
          <view class="market-utility-item" @tap="openTrendPage">
            <view class="market-utility-item__head">
              <text class="market-utility-item__label">走势参考</text>
              <text class="market-utility-item__badge">TREND</text>
            </view>
            <text class="market-utility-item__value">先看近 7 / 30 / 90 天价格区间，快速判断当前挂单位置。</text>
            <view class="market-utility-item__foot">
              <text class="market-utility-item__hint">查看轻量走势页</text>
              <text class="market-utility-item__arrow">↗</text>
            </view>
          </view>
          <view class="market-utility-item" @tap="openRefunds">
            <view class="market-utility-item__head">
              <text class="market-utility-item__label">售后处理</text>
              <text class="market-utility-item__badge">SERVICE</text>
            </view>
            <text class="market-utility-item__value">退款申请、审核进度和问题单都放在一个售后中心里继续处理。</text>
            <view class="market-utility-item__foot">
              <text class="market-utility-item__hint">进入售后中心</text>
              <text class="market-utility-item__arrow">↗</text>
            </view>
          </view>
        </view>

        <view class="market-guide-list">
          <view class="market-guide-caption">
            <text class="market-guide-caption__title">售后说明</text>
            <text class="market-guide-caption__meta">先把关键规则直接讲清楚</text>
          </view>

          <view v-for="item in marketGuideEntries" :key="item.key" class="market-guide-card">
            <view class="market-guide-card__head">
              <text class="market-guide-card__tag">{{ item.tag }}</text>
              <text class="market-guide-card__meta">{{ item.meta }}</text>
            </view>
            <text class="market-guide-card__title">{{ item.title }}</text>
            <text class="market-guide-card__desc">{{ item.description }}</text>
          </view>
        </view>
      </section>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use './index.scss';
</style>

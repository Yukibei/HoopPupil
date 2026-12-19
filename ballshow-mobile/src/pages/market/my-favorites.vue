<script setup lang="ts">
import { computed, ref } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import MobileCardSkeleton from '../_components/MobileCardSkeleton.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import MobileListShell from '../_components/shells/MobileListShell.vue'
import { useAuthStore } from '../../store/auth'
import { buildPageUrl, getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { resolveDisplayImageUrl } from '../../utils/media/display'
import { MARKET_PAGE_ROUTES } from '../../utils/pageRoutes'
import { useFavoritePage } from '../../hooks/market/useFavoritePage'
import type { NormalizedMarketShoe } from '../../utils/market'
import MarketIcon from './_components/MarketIcon.vue'

type FavoriteFilterValue = 'all' | 'sale' | 'fresh' | 'sold'

interface FavoriteCardView extends NormalizedMarketShoe {
  eyebrow: string
  detailLine: string
  insightLine: string
  statusBadge: string
  tags: string[]
}

const favoriteFilterOptions: { label: string; value: FavoriteFilterValue }[] = [
  { label: '全部', value: 'all' },
  { label: '在售', value: 'sale' },
  { label: '近新', value: 'fresh' },
  { label: '已售', value: 'sold' }
]

const formatCount = (value: number) => String(value).padStart(2, '0')
const parseViewCount = (value: string) => Number(String(value).replace(/[^\d]/g, '')) || 0
const isFreshFavorite = (shoe: NormalizedMarketShoe) => ['new', 'like_new'].includes(shoe.condition)

const resolveEyebrow = (shoe: NormalizedMarketShoe) => {
  if (shoe.statusTone === 'sold') return 'ARCHIVE PICK'
  if (shoe.condition === 'new') return 'DEADSTOCK DROP'
  if (shoe.condition === 'like_new') return 'CURATED FAVORITE'
  return 'PERFORMANCE ELITE'
}

const resolveStatusBadge = (shoe: NormalizedMarketShoe) => {
  if (shoe.statusTone === 'sold') return '已售'
  if (shoe.statusTone === 'busy') return '暂缓'
  return '有货'
}

const authStore = useAuthStore()
const { loading, errorMessage, actionShoeId, favorites, loadFavoriteShoes, removeFavoriteShoe } =
  useFavoritePage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const resolveShoeImage = (value: string) => {
  const normalizedValue = String(value || '').trim()
  return normalizedValue ? resolveDisplayImageUrl(normalizedValue) : ''
}
const selectedFilter = ref<FavoriteFilterValue>('all')
const listSubtitle = computed(() => `${favorites.value.length} 款`)
const availableCount = computed(() => favorites.value.filter((shoe) => shoe.statusTone !== 'sold').length)
const freshCount = computed(() => favorites.value.filter((shoe) => isFreshFavorite(shoe)).length)
const soldCount = computed(() => favorites.value.filter((shoe) => shoe.statusTone === 'sold').length)
const heroSpotlight = computed(
  () => favorites.value.find((shoe) => shoe.statusTone === 'sale') || favorites.value[0] || null
)

const favoriteSignals = computed(() => [
  { label: '在售', value: formatCount(availableCount.value) },
  { label: '近新', value: formatCount(freshCount.value) },
  { label: '已售', value: formatCount(soldCount.value) }
])

const heroSummaryText = computed(() => {
  if (!heroSpotlight.value) {
    return '把想买的鞋先放进这里，后续比价、回看和下单都会更顺手。'
  }

  return `${heroSpotlight.value.brand} · ${heroSpotlight.value.conditionLabel} · ${heroSpotlight.value.priceText}`
})

const filteredFavorites = computed(() =>
  favorites.value.filter((shoe) => {
    if (selectedFilter.value === 'sale') {
      return shoe.statusTone !== 'sold'
    }

    if (selectedFilter.value === 'fresh') {
      return isFreshFavorite(shoe)
    }

    if (selectedFilter.value === 'sold') {
      return shoe.statusTone === 'sold'
    }

    return true
  })
)

const favoriteCards = computed<FavoriteCardView[]>(() =>
  filteredFavorites.value.map((shoe) => {
    const viewCount = parseViewCount(shoe.viewCount)

    return {
      ...shoe,
      eyebrow: resolveEyebrow(shoe),
      detailLine: [shoe.brand, shoe.model].filter(Boolean).join(' · '),
      insightLine: viewCount > 0 ? `${viewCount} 人围观` : `${shoe.createTime} 更新`,
      statusBadge: resolveStatusBadge(shoe),
      tags: [shoe.size, shoe.color, shoe.conditionLabel].filter(Boolean).slice(0, 3)
    }
  })
)

const openLogin = () => {
  openLoginPage({ redirect: getCurrentPageUrl() })
}

const openDetail = (shoeId: string) => {
  uni.navigateTo({ url: buildPageUrl(MARKET_PAGE_ROUTES.detail, { shoeId }) })
}

const openMarketCenter = () => {
  uni.navigateTo({ url: MARKET_PAGE_ROUTES.center })
}

const selectFilter = (value: FavoriteFilterValue) => {
  selectedFilter.value = value
}

const refreshPage = async () => {
  authStore.bootstrap()
  if (!authStore.isLoggedIn) {
    return
  }

  await loadFavoriteShoes()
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
  <MobileListShell title="心愿单" :subtitle="listSubtitle">
    <template #actions>
      <text class="topbar-action" @tap="openMarketCenter">市场</text>
    </template>

    <template v-if="isLoggedIn" #filters>
      <text
        v-for="item in favoriteFilterOptions"
        :key="item.value"
        class="filter-chip"
        :class="{ 'filter-chip--active': selectedFilter === item.value }"
        @tap="selectFilter(item.value)"
      >
        {{ item.label }}
      </text>
    </template>

    <view class="wishlist-hero">
      <text class="wishlist-hero__eyebrow">ATHLETIC VAULT</text>
      <text class="wishlist-hero__title">你的私人装备库</text>
      <view class="wishlist-hero__count-row">
        <text class="wishlist-hero__count">{{ formatCount(favorites.length) }}</text>
        <text class="wishlist-hero__count-label">ITEMS SAVED</text>
      </view>
      <text class="wishlist-hero__summary">{{ heroSummaryText }}</text>

      <view class="wishlist-hero__signals">
        <view v-for="item in favoriteSignals" :key="item.label" class="wishlist-hero__signal">
          <text class="wishlist-hero__signal-value">{{ item.value }}</text>
          <text class="wishlist-hero__signal-label">{{ item.label }}</text>
        </view>
      </view>
    </view>

    <view v-if="!isLoggedIn" class="state-wrap">
      <MobileStateCard
        title="登录后查看心愿单"
        message="登录后可集中查看收藏球鞋，并继续比价或进入商品详情。"
        button-text="去登录"
        @action="openLogin"
      />
    </view>

    <MobileCardSkeleton v-else-if="loading && !favorites.length" :count="3" />

    <view v-else-if="errorMessage" class="state-wrap">
      <MobileStateCard
        title="加载失败"
        :message="errorMessage"
        tone="error"
        button-text="重试"
        @action="loadFavoriteShoes"
      />
    </view>

    <view v-else-if="!favorites.length" class="wishlist-empty">
      <view class="wishlist-empty__icon">
        <MarketIcon name="heart-outline" class="wishlist-empty__icon-svg" />
      </view>
      <text class="wishlist-empty__title">暂无收藏</text>
      <text class="wishlist-empty__description">你的愿望单还是空的，去市场挑下一双真正想要的鞋。</text>
      <button class="wishlist-empty__button" @tap="openMarketCenter">去逛逛</button>
    </view>

    <template v-else>
      <view
        v-for="shoe in favoriteCards"
        :key="shoe.shoeId"
        class="wishlist-card"
        @tap="openDetail(shoe.shoeId)"
      >
        <image v-if="resolveShoeImage(shoe.coverImg)" class="wishlist-card__cover" :src="resolveShoeImage(shoe.coverImg)" mode="aspectFill" />
        <view v-else class="wishlist-card__cover wishlist-card__cover--placeholder">
          <text class="wishlist-card__cover-text">{{ shoe.brand.slice(0, 1) }}</text>
        </view>

        <view class="wishlist-card__body">
          <view class="wishlist-card__head">
            <view class="wishlist-card__title-wrap">
              <text class="wishlist-card__eyebrow">{{ shoe.eyebrow }}</text>
              <text class="wishlist-card__name">{{ shoe.shoeName }}</text>
              <text class="wishlist-card__subline">{{ shoe.detailLine }}</text>
            </view>
            <text class="wishlist-card__status" :class="`wishlist-card__status--${shoe.statusTone}`">
              {{ shoe.statusBadge }}
            </text>
          </view>

          <view class="wishlist-card__tags">
            <text v-for="tag in shoe.tags" :key="tag" class="wishlist-card__tag">{{ tag }}</text>
          </view>

          <text class="wishlist-card__insight">{{ shoe.insightLine }}</text>

          <view class="wishlist-card__bottom">
            <text class="wishlist-card__price">{{ shoe.priceText }}</text>
            <view class="wishlist-card__actions">
              <view class="wishlist-card__icon-btn" @tap.stop="openDetail(shoe.shoeId)">
                <MarketIcon name="arrow-right" class="wishlist-card__icon-svg" />
              </view>
              <button
                class="wishlist-card__cta"
                :loading="actionShoeId === shoe.shoeId"
                @tap.stop="removeFavoriteShoe(shoe)"
              >
                移出
              </button>
            </view>
          </view>
        </view>
      </view>
    </template>
  </MobileListShell>
</template>

<style scoped lang="scss">
@use './my-favorites.scss';
</style>

<script setup lang="ts">
import { computed } from 'vue'
import { onPullDownRefresh } from '@dcloudio/uni-app'
import AppPageHeader from '../../../_components/AppPageHeader.vue'
import BasketballHubIcon from '../../_components/BasketballHubIcon.vue'
import CourtDetailIcon from '../detail/CourtDetailIcon.vue'
import { buildPageUrl } from '../../../../utils/auth'
import { BASKETBALL_PAGE_ROUTES } from '../../../../utils/pageRoutes'
import { courtExplorerHeroLocalImage } from '../../../../utils/media/localGallery'
import { basketballCourtListPageCopy } from './page-copy'
import { useCourtListPage } from './useCourtListPage'

const {
  keyword,
  selectedDistrict,
  selectedSurface,
  availableOnly,
  districtOptions,
  surfaceOptions,
  courts,
  setDistrict,
  setSurface,
  toggleAvailableOnly
} = useCourtListPage()

const featuredCourt = computed(() => courts.value[0] || null)
const otherCourts = computed(() => courts.value.slice(featuredCourt.value ? 1 : 0, 4))
const availableCourtCount = computed(() => courts.value.filter((item) => item.availableSlotCount > 0).length)

const resolveSurfaceLabel = (surface: 'all' | 'indoor' | 'outdoor') => {
  if (surface === 'indoor') {
    return basketballCourtListPageCopy.toolbarIndoor
  }
  if (surface === 'outdoor') {
    return basketballCourtListPageCopy.toolbarOutdoor
  }
  return basketballCourtListPageCopy.toolbarAllSurface
}

const selectedDistrictLabel = computed(() =>
  selectedDistrict.value === 'all' ? basketballCourtListPageCopy.toolbarAllDistrict : selectedDistrict.value
)

const heroBadgeList = computed(() => {
  const badges: string[] = [basketballCourtListPageCopy.heroBadgePrimary]
  if (featuredCourt.value?.tagList.some((tag) => tag.includes('室内'))) {
    badges.push('室内优先')
  } else if (featuredCourt.value?.tagList.some((tag) => tag.includes('室外'))) {
    badges.push('室外优先')
  } else {
    badges.push(featuredCourt.value ? '热门推荐' : '球场筛选')
  }
  badges.push(availableOnly.value ? basketballCourtListPageCopy.toolbarAvailableOnly : '更多备选')
  return badges
})
const heroMetaLine = computed(() => `附近 ${courts.value.length} 个球场，${availableCourtCount.value} 个当前可约`)

const heroSupportingLine = computed(() => {
  if (!featuredCourt.value) {
    return basketballCourtListPageCopy.heroDescription
  }
  return `${featuredCourt.value.districtLine} · ${featuredCourt.value.distanceText} · ${featuredCourt.value.ratingText}`
})

const footerSummary = computed(() => {
  const filters = [selectedDistrictLabel.value, resolveSurfaceLabel(selectedSurface.value)]
  if (availableOnly.value) {
    filters.push(basketballCourtListPageCopy.toolbarAvailableOnly)
  }
  return `当前筛选：${filters.join(' · ')}`
})

const formatAvailabilityText = (count: number) => {
  if (count >= 6) {
    return '时段充足'
  }
  if (count >= 3) {
    return `余 ${count} 档`
  }
  if (count >= 1) {
    return '几乎满场'
  }
  return '暂不可约'
}

const openCenter = () => uni.reLaunch({ url: BASKETBALL_PAGE_ROUTES.center })

const openCourtDetail = (courtId: string) => {
  uni.navigateTo({
    url: buildPageUrl(BASKETBALL_PAGE_ROUTES.courtDetail, { courtId })
  })
}

const openCourtBooking = (courtId: string) => {
  uni.navigateTo({
    url: buildPageUrl(BASKETBALL_PAGE_ROUTES.courtBooking, { courtId })
  })
}

const resetFilters = () => {
  keyword.value = ''
  setDistrict('all')
  setSurface('all')
  if (availableOnly.value) {
    toggleAvailableOnly()
  }
}

const scrollToFilters = () => {
  uni.pageScrollTo({
    selector: '.court-explorer-filter-anchor',
    duration: 260
  })
}

onPullDownRefresh(() => {
  uni.stopPullDownRefresh()
})
</script>

<template>
  <view class="court-explorer-page">
    <AppPageHeader subtitle="球场探索" :back-url="BASKETBALL_PAGE_ROUTES.center">
      <view class="court-explorer-header__group">
        <view class="court-explorer-icon-button" @tap="scrollToFilters">
          <BasketballHubIcon name="search" class="court-explorer-icon-button__icon" />
        </view>
        <view class="court-explorer-icon-button" @tap="resetFilters">
          <BasketballHubIcon name="grid" class="court-explorer-icon-button__icon" />
        </view>
      </view>
    </AppPageHeader>

    <view class="court-explorer-page__content">
      <view class="court-explorer-hero">
        <image class="court-explorer-hero__image" :src="courtExplorerHeroLocalImage" mode="aspectFill" />
        <view class="court-explorer-hero__overlay" />
        <view class="court-explorer-hero__body">
          <view class="court-explorer-hero__badges">
            <text v-for="item in heroBadgeList" :key="item" class="court-explorer-hero__badge">{{ item }}</text>
          </view>
          <view class="court-explorer-hero__copy">
            <text class="court-explorer-hero__title">{{ basketballCourtListPageCopy.heroTitle }}</text>
            <text class="court-explorer-hero__desc">{{ basketballCourtListPageCopy.heroDescription }}</text>
            <text class="court-explorer-hero__meta">{{ heroSupportingLine }}</text>
          </view>
          <view class="court-explorer-hero__stats">
            <CourtDetailIcon name="location" class="court-explorer-hero__stats-icon" />
            <text>{{ heroMetaLine }}</text>
          </view>
        </view>
      </view>

      <view class="court-explorer-filter-anchor">
        <scroll-view scroll-x class="court-explorer-chip-strip" show-scrollbar="false">
          <view class="court-explorer-chip-strip__inner">
            <view
              v-for="item in districtOptions"
              :key="item"
              class="court-explorer-chip"
              :class="{ 'court-explorer-chip--active': selectedDistrict === item }"
              @tap="setDistrict(item)"
            >
              <text>{{ item === 'all' ? basketballCourtListPageCopy.toolbarAllDistrict : item }}</text>
            </view>
          </view>
        </scroll-view>

        <scroll-view scroll-x class="court-explorer-chip-strip court-explorer-chip-strip--compact" show-scrollbar="false">
          <view class="court-explorer-chip-strip__inner">
            <view
              v-for="item in surfaceOptions"
              :key="item"
              class="court-explorer-chip court-explorer-chip--soft"
              :class="{ 'court-explorer-chip--active': selectedSurface === item }"
              @tap="setSurface(item)"
            >
              <text>{{ resolveSurfaceLabel(item) }}</text>
            </view>
            <view
              class="court-explorer-chip court-explorer-chip--soft"
              :class="{ 'court-explorer-chip--active': availableOnly }"
              @tap="toggleAvailableOnly"
            >
              <text>{{ basketballCourtListPageCopy.toolbarAvailableOnly }}</text>
            </view>
            <view class="court-explorer-chip court-explorer-chip--ghost" @tap="resetFilters">
              <text>{{ basketballCourtListPageCopy.resetLabel }}</text>
            </view>
          </view>
        </scroll-view>

        <view class="court-explorer-search">
          <BasketballHubIcon name="search" class="court-explorer-search__icon" />
          <input
            v-model.trim="keyword"
            class="court-explorer-search__input"
            type="text"
            :placeholder="basketballCourtListPageCopy.searchPlaceholder"
          />
        </view>
      </view>

      <view v-if="featuredCourt" class="court-explorer-section">
        <view class="court-explorer-section__head">
          <text class="court-explorer-section__eyebrow">{{ basketballCourtListPageCopy.featuredEyebrow }}</text>
          <text class="court-explorer-section__title">{{ basketballCourtListPageCopy.featuredTitle }}</text>
        </view>

        <view class="court-explorer-featured-card">
          <image class="court-explorer-featured-card__image" :src="featuredCourt.coverImage" mode="aspectFill" />
          <view class="court-explorer-featured-card__body">
            <view class="court-explorer-featured-card__topline">
              <text class="court-explorer-featured-card__badge">{{ basketballCourtListPageCopy.featuredBadge }}</text>
              <view class="court-explorer-rating-pill">
                <CourtDetailIcon name="star" class="court-explorer-rating-pill__icon" />
                <text>{{ featuredCourt.ratingText }}</text>
              </view>
            </view>
            <text class="court-explorer-featured-card__title">{{ featuredCourt.courtName }}</text>
            <view class="court-explorer-featured-card__meta">
              <CourtDetailIcon name="location" class="court-explorer-featured-card__meta-icon" />
              <text>{{ featuredCourt.districtLine }} · {{ featuredCourt.distanceText }}</text>
            </view>
            <text class="court-explorer-featured-card__desc">{{ featuredCourt.intro }}</text>
            <view class="court-explorer-tag-row">
              <text v-for="tag in featuredCourt.tagList.slice(0, 3)" :key="tag" class="court-explorer-tag">{{ tag }}</text>
            </view>
            <view class="court-explorer-featured-card__footer">
              <view>
                <text class="court-explorer-featured-card__price">{{ featuredCourt.priceText }}</text>
                <text class="court-explorer-featured-card__status">
                  {{ formatAvailabilityText(featuredCourt.availableSlotCount) }}
                </text>
              </view>
              <view class="court-explorer-action-row">
                <button class="court-explorer-action court-explorer-action--ghost" @tap="openCourtDetail(featuredCourt.courtId)">
                  {{ basketballCourtListPageCopy.detailButton }}
                </button>
                <button class="court-explorer-action" @tap="openCourtBooking(featuredCourt.courtId)">
                  {{ basketballCourtListPageCopy.bookButton }}
                </button>
              </view>
            </view>
          </view>
        </view>
      </view>

      <view v-if="otherCourts.length" class="court-explorer-section">
        <view class="court-explorer-section__head court-explorer-section__head--inline">
          <view>
            <text class="court-explorer-section__eyebrow">{{ basketballCourtListPageCopy.listEyebrow }}</text>
            <text class="court-explorer-section__title">{{ basketballCourtListPageCopy.listTitle }}</text>
          </view>
          <text class="court-explorer-section__link" @tap="resetFilters">{{ basketballCourtListPageCopy.seeAllLabel }}</text>
        </view>

        <view class="court-explorer-reco-list">
          <view v-for="item in otherCourts" :key="item.courtId" class="court-explorer-reco-card" @tap="openCourtDetail(item.courtId)">
            <image class="court-explorer-reco-card__image" :src="item.coverImage" mode="aspectFill" />
            <view class="court-explorer-reco-card__body">
              <view class="court-explorer-reco-card__topline">
                <text class="court-explorer-reco-card__title">{{ item.courtName }}</text>
                <text class="court-explorer-reco-card__rating">{{ item.ratingText }}</text>
              </view>
              <text class="court-explorer-reco-card__meta">{{ item.districtLine }} · {{ item.distanceText }}</text>
              <view class="court-explorer-reco-card__footer">
                <text class="court-explorer-reco-card__price">{{ item.priceText }}</text>
                <text class="court-explorer-reco-card__status">{{ formatAvailabilityText(item.availableSlotCount) }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>

      <view v-else-if="!featuredCourt" class="court-explorer-empty">
        <text class="court-explorer-empty__title">{{ basketballCourtListPageCopy.emptyTitle }}</text>
        <text class="court-explorer-empty__desc">{{ basketballCourtListPageCopy.emptyMessage }}</text>
        <button class="court-explorer-action" @tap="resetFilters">{{ basketballCourtListPageCopy.resetLabel }}</button>
      </view>

      <view class="court-explorer-footer">
        <text class="court-explorer-footer__title">{{ basketballCourtListPageCopy.footerTitle }}</text>
        <text class="court-explorer-footer__desc">{{ basketballCourtListPageCopy.footerDescription }}</text>
        <text class="court-explorer-footer__summary">{{ footerSummary }}</text>
        <button class="court-explorer-action court-explorer-action--wide" @tap="resetFilters">
          {{ basketballCourtListPageCopy.footerPrimaryButton }}
        </button>
        <text class="court-explorer-footer__link" @tap="openCenter">{{ basketballCourtListPageCopy.footerSecondaryButton }}</text>
      </view>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>

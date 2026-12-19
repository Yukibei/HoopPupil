<script setup lang="ts">
import { computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import AppPageHeader from '../../_components/AppPageHeader.vue'
import { buildPageUrl } from '../../../utils/auth'
import { MARKET_PAGE_ROUTES } from '../../../utils/pageRoutes'
import MarketIcon from '../_components/MarketIcon.vue'
import MarketTrendLineChart from './_components/MarketTrendLineChart.vue'
import { useShoePriceTrendPage } from './useShoePriceTrendPage.js'

interface TrendTipView {
  title: string
  detail: string
  tone: 'primary' | 'secondary' | 'ghost'
  icon: 'scan' | 'tag' | 'zoom'
}

const parsePriceValue = (text: string) => Number(String(text).replace(/[^\d.]/g, '')) || 0
const toPriceText = (value: number) => `￥${Math.round(value)}`

const { query, pageModel, historyLoading, historyError, historyNotice, hydrate, selectRange } = useShoePriceTrendPage()

const selectedRangeLabel = computed(
  () => pageModel.value.rangeOptions.find((item) => item.key === pageModel.value.selectedRange)?.label || '30天'
)

const latestPriceText = computed(() => pageModel.value.summaryCards[0]?.value || toPriceText(query.value.basePrice))

const premiumPercent = computed(() => {
  const latestPrice = parsePriceValue(latestPriceText.value)
  return ((latestPrice - query.value.originalPrice) / Math.max(1, query.value.originalPrice)) * 100
})

const premiumSummaryText = computed(() => {
  const absDelta = Math.abs(premiumPercent.value).toFixed(1)
  return premiumPercent.value >= 0
    ? `当前参考价高于发售价 ${absDelta}%`
    : `当前参考价低于发售价 ${absDelta}%`
})

const heroTitleLines = computed(() => {
  const normalized = query.value.shoeName.trim().replace(/\s+/g, ' ')
  if (!normalized) {
    return ['球鞋']
  }

  const words = normalized.split(' ')
  if (words.length <= 2) {
    return [normalized]
  }

  if (words.length === 3) {
    return [words.slice(0, 2).join(' '), words[2]]
  }

  const pivot = Math.ceil(words.length / 2)
  return [words.slice(0, pivot).join(' '), words.slice(pivot).join(' ')]
})

const trendInsightText = computed(() => {
  const deltaValue = Number(pageModel.value.marketSignals[0]?.value.replace('%', '') || 0)
  return deltaValue >= 0
    ? `近 ${selectedRangeLabel.value} 价格震荡后抬升`
    : `近 ${selectedRangeLabel.value} 价格高位回落后趋稳`
})

const tipViews = computed<TrendTipView[]>(() =>
  pageModel.value.tradeTips.map((item) => ({
    ...item,
    icon: item.tone === 'primary' ? 'scan' : item.tone === 'secondary' ? 'tag' : 'zoom'
  }))
)

const hasDetailTarget = computed(
  () => Boolean(query.value.shoeId) && query.value.shoeId !== 'market-benchmark'
)

const primaryActionLabel = computed(() => (hasDetailTarget.value ? '查看商品' : '返回市场'))
const headerActionLabel = computed(() => (hasDetailTarget.value ? '商品' : '市场'))

const openDetail = () => {
  if (!hasDetailTarget.value) {
    uni.redirectTo({ url: MARKET_PAGE_ROUTES.center })
    return
  }

  uni.redirectTo({
    url: buildPageUrl(MARKET_PAGE_ROUTES.detail, { shoeId: query.value.shoeId })
  })
}

const openMarketCenter = () => {
  uni.redirectTo({ url: MARKET_PAGE_ROUTES.center })
}

const openPrimaryAction = () => {
  if (hasDetailTarget.value) {
    openDetail()
    return
  }

  openMarketCenter()
}

onLoad((options) => {
  void hydrate(options || {})
})
</script>

<template>
  <view class="trend-page">
    <AppPageHeader subtitle="走势参考">
      <view class="trend-header-action" @tap="openPrimaryAction">{{ headerActionLabel }}</view>
    </AppPageHeader>

    <view class="trend-page__body">
      <section class="trend-hero">
        <text class="trend-hero__eyebrow">TRENDING ANALYSIS</text>

        <view class="trend-hero__title-group">
          <text v-for="line in heroTitleLines" :key="line" class="trend-hero__title-line">{{ line }}</text>
          <text class="trend-hero__title-line trend-hero__title-line--accent">价格走势</text>
        </view>

        <view class="trend-hero__price-wrap">
          <text class="trend-hero__price">{{ latestPriceText }}</text>
          <text class="trend-hero__premium">{{ premiumSummaryText }}</text>
        </view>

        <view class="trend-hero__facts">
          <view class="trend-hero__fact">
            <text class="trend-hero__fact-label">发售价</text>
            <text class="trend-hero__fact-value">{{ toPriceText(query.originalPrice) }}</text>
          </view>
          <view class="trend-hero__fact">
            <text class="trend-hero__fact-label">品牌</text>
            <text class="trend-hero__fact-value">{{ query.brand }}</text>
          </view>
          <view class="trend-hero__fact">
            <text class="trend-hero__fact-label">观察周期</text>
            <text class="trend-hero__fact-value">{{ selectedRangeLabel }}</text>
          </view>
        </view>

        <text class="trend-hero__brand-mark">{{ query.brand }}</text>
        <view class="trend-hero__shape trend-hero__shape--primary" />
        <view class="trend-hero__shape trend-hero__shape--secondary" />
      </section>

      <section class="trend-range">
        <text
          v-for="item in pageModel.rangeOptions"
          :key="item.key"
          class="trend-range__chip"
          :class="{ 'trend-range__chip--active': item.key === pageModel.selectedRange }"
          @tap="selectRange(item.key)"
        >
          {{ item.label }}
        </text>
      </section>

      <section class="trend-chart-card">
        <MarketTrendLineChart :candles="pageModel.candles" />
        <view class="trend-chart-card__summary">
          <text class="trend-chart-card__summary-label">MARKET SENTIMENT</text>
          <text class="trend-chart-card__summary-text">{{ trendInsightText }}</text>
          <text class="trend-chart-card__summary-source">
            {{ historyLoading ? '真实成交同步中...' : `${pageModel.dataSourceLabel} · 样本 ${pageModel.sampleCount}` }}
          </text>
          <text v-if="historyNotice" class="trend-chart-card__summary-notice">{{ historyNotice }}</text>
          <text v-if="historyError" class="trend-chart-card__summary-error">{{ historyError }}</text>
        </view>
      </section>

      <section class="trend-signal-grid">
        <view
          v-for="item in pageModel.marketSignals"
          :key="item.label"
          class="trend-signal-card"
          :class="`trend-signal-card--${item.tone}`"
        >
          <text class="trend-signal-card__label">{{ item.label }}</text>
          <text class="trend-signal-card__value">{{ item.value }}</text>
        </view>
      </section>

      <section class="trend-tips">
        <view class="trend-tips__head">
          <text class="trend-tips__title">当前建议</text>
          <view class="trend-tips__icon">
            <MarketIcon name="scan" class="trend-tips__icon-svg" />
          </view>
        </view>

        <view
          v-for="item in tipViews"
          :key="item.title"
          class="trend-tip-card"
          :class="`trend-tip-card--${item.tone}`"
        >
          <view class="trend-tip-card__glyph">
            <MarketIcon :name="item.icon" class="trend-tip-card__glyph-icon" />
          </view>
          <view class="trend-tip-card__copy">
            <text class="trend-tip-card__title">{{ item.title }}</text>
            <text class="trend-tip-card__detail">{{ item.detail }}</text>
          </view>
        </view>
      </section>
    </view>

    <view class="trend-footer">
      <button class="trend-footer__primary" @tap="openPrimaryAction">{{ primaryActionLabel }}</button>
      <button class="trend-footer__ghost" @tap="openMarketCenter">返回市场</button>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use './index.scss';
</style>

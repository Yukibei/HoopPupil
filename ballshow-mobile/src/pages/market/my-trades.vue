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
import { useMyTradePage } from '../../hooks/market/useMyTradePage'
import type { NormalizedMarketTrade } from '../../utils/market'

type TradeFilterValue = 'all' | 'buy' | 'sell' | 'support'
type TradeStatusTone = 'pending' | 'active' | 'done' | 'closed'

const tradeFilterOptions: { label: string; value: TradeFilterValue }[] = [
  { label: '全部', value: 'all' },
  { label: '买入', value: 'buy' },
  { label: '卖出', value: 'sell' },
  { label: '售后/退款', value: 'support' }
]

const formatSummaryCount = (value: number) => String(value).padStart(2, '0')
const buildTradeSpecText = (trade: NormalizedMarketTrade) => {
  const parts: string[] = []

  if (trade.brand && trade.brand !== '未知品牌') {
    parts.push(trade.brand)
  }

  if (trade.size && trade.size !== '未标注尺码') {
    parts.push(`尺码 ${trade.size}`)
  }

  if (trade.conditionLabel && trade.conditionLabel !== '未知成色') {
    parts.push(trade.conditionLabel)
  }

  return parts.join(' / ') || '真实商品信息待补充'
}

const buildTradeProgressText = (trade: NormalizedMarketTrade) => {
  if (trade.status === '0') {
    return trade.isBuyer ? '待完成支付，支付成功后卖家会收到发货提醒。' : '等待买家完成支付后继续处理发货。'
  }

  if (trade.status === '1') {
    return trade.isBuyer ? '订单已付款，正在等待卖家发货。' : '买家已完成支付，请尽快补物流单号并发货。'
  }

  if (trade.status === '2') {
    return trade.isBuyer ? '卖家已发货，确认收货后即可评价。' : '物流已同步，等待买家确认收货。'
  }

  if (trade.status === '3') {
    return '交易已完成，后续可继续查看评价与售后记录。'
  }

  return '当前订单已关闭，如有争议可继续查看售后处理记录。'
}

const buildTradeCoverFallback = (trade: NormalizedMarketTrade) =>
  (trade.brand || trade.shoeName || '鞋').slice(0, 1).toUpperCase()

const authStore = useAuthStore()
const {
  loading,
  errorMessage,
  trades,
  actionTradeId,
  reviewTradeId,
  reviewRating,
  reviewContent,
  ratingOptions,
  loadTradeList,
  closeReviewEditor,
  handleTradeAction,
  submitReview
} = useMyTradePage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const resolveTradeImage = (value: string) => {
  const normalizedValue = String(value || '').trim()
  return normalizedValue ? resolveDisplayImageUrl(normalizedValue) : ''
}
const selectedFilter = ref<TradeFilterValue>('all')

const tradeSummaryItems = computed(() => {
  if (!isLoggedIn.value) {
    return [
      { label: '待付款', value: '00' },
      { label: '进行中', value: '00' },
      { label: '已完成', value: '00' }
    ]
  }

  const pendingCount = trades.value.filter((trade) => trade.status === '0').length
  const activeCount = trades.value.filter((trade) => ['1', '2'].includes(trade.status)).length
  const doneCount = trades.value.filter((trade) => trade.status === '3').length

  return [
    { label: '待付款', value: formatSummaryCount(pendingCount) },
    { label: '进行中', value: formatSummaryCount(activeCount) },
    { label: '已完成', value: formatSummaryCount(doneCount) }
  ]
})

const filteredTrades = computed(() =>
  trades.value.filter((trade) => {
    if (selectedFilter.value === 'buy') return trade.isBuyer
    if (selectedFilter.value === 'sell') return trade.isSeller
    if (selectedFilter.value === 'support') return trade.actions.some((action) => action.key === 'refund') || trade.status === '4'
    return true
  })
)

const tradeCards = computed(() =>
  filteredTrades.value.map((trade) => {
    const primaryAction = trade.actions.find((action) => action.tone === 'primary') || null
    const secondaryActions = trade.actions.filter((action) => action.key !== primaryAction?.key).slice(0, 2)

    const statusTone: TradeStatusTone =
      trade.status === '0' ? 'pending' : ['1', '2'].includes(trade.status) ? 'active' : trade.status === '3' ? 'done' : 'closed'

    return {
      ...trade,
      primaryAction,
      secondaryActions,
      statusTone,
      specText: buildTradeSpecText(trade),
      progressText: buildTradeProgressText(trade),
      coverFallback: buildTradeCoverFallback(trade),
      logisticsText: trade.shipNo === '待填写' ? '物流待更新' : `物流 ${trade.shipNo}`
    }
  })
)

const openLogin = () => {
  openLoginPage({ redirect: getCurrentPageUrl() })
}

const openDetail = (shoeId: string) => {
  uni.navigateTo({ url: buildPageUrl(MARKET_PAGE_ROUTES.detail, { shoeId }) })
}

const openRefundCenter = () => {
  uni.navigateTo({ url: MARKET_PAGE_ROUTES.refunds })
}

const selectFilter = (value: TradeFilterValue) => {
  selectedFilter.value = value
}

const refreshPage = async () => {
  authStore.bootstrap()
  if (!authStore.isLoggedIn) {
    return
  }

  await loadTradeList()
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
  <MobileListShell class="my-trades-shell" title="我的交易">
    <template #actions>
      <text v-if="isLoggedIn" class="topbar-action" @tap="openRefundCenter">售后</text>
    </template>

    <template v-if="isLoggedIn" #filters>
      <text
        v-for="item in tradeFilterOptions"
        :key="item.value"
        class="filter-chip"
        :class="{ 'filter-chip--active': selectedFilter === item.value }"
        @tap="selectFilter(item.value)"
      >
        {{ item.label }}
      </text>
    </template>

    <view class="trade-summary">
      <view v-for="item in tradeSummaryItems" :key="item.label" class="trade-summary__item">
        <text class="trade-summary__value">{{ item.value }}</text>
        <text class="trade-summary__label">{{ item.label }}</text>
      </view>
    </view>

    <!-- 未登录 -->
    <view v-if="!isLoggedIn" class="state-wrap">
      <MobileStateCard
        title="登录后查看交易记录"
        message="登录后可查看买卖双方订单，并继续处理支付、发货和评价"
        button-text="去登录"
        @action="openLogin"
      />
    </view>

    <!-- 加载中 -->
    <MobileCardSkeleton v-else-if="loading && !trades.length" :count="3" />

    <!-- 加载失败 -->
    <view v-else-if="errorMessage" class="state-wrap">
      <MobileStateCard title="加载失败" :message="errorMessage" tone="error" button-text="重试" @action="loadTradeList" />
    </view>

    <!-- 空数据 -->
    <view v-else-if="!trades.length" class="state-wrap">
      <MobileStateCard message="当前还没有交易记录" />
    </view>

    <!-- 交易列表 -->
    <view v-for="trade in tradeCards" :key="trade.tradeId" class="trade-card" :class="`trade-card--${trade.statusTone}`">
      <view class="trade-card__topline">
        <text class="trade-card__order">订单号：{{ trade.orderNo }}</text>
        <text class="trade-card__status-pill" :class="`trade-card__status-pill--${trade.statusTone}`">
          {{ trade.statusLabel }}
        </text>
      </view>

      <view class="trade-card__body">
        <image
          v-if="resolveTradeImage(trade.coverImg)"
          class="trade-card__cover"
          :class="{ 'trade-card__cover--muted': trade.statusTone === 'closed' }"
          :src="resolveTradeImage(trade.coverImg)"
          mode="aspectFill"
        />
        <view v-else class="trade-card__cover trade-card__cover--placeholder" :class="{ 'trade-card__cover--muted': trade.statusTone === 'closed' }">
          <text>{{ trade.coverFallback }}</text>
        </view>
        <view class="trade-card__content">
          <text class="trade-card__title">{{ trade.shoeName }}</text>
          <text class="trade-card__spec">{{ trade.specText }}</text>
          <view class="trade-card__person">
            <view class="trade-card__avatar trade-card__avatar--placeholder">
              <text>{{ trade.isBuyer ? '买' : trade.isSeller ? '卖' : '单' }}</text>
            </view>
            <text class="trade-card__person-text">{{ trade.progressText }}</text>
          </view>
        </view>
      </view>

      <view class="trade-card__footer">
        <view class="trade-card__footer-meta">
          <text class="trade-card__footer-label">交易时间</text>
          <text class="trade-card__footer-time">{{ trade.createTime }}</text>
        </view>
        <text class="trade-card__price">{{ trade.priceText }}</text>
      </view>

      <view class="trade-card__notes">
        <text class="trade-card__note">{{ trade.roleLabel }} / {{ trade.payChannelLabel }}</text>
        <text class="trade-card__note">{{ trade.logisticsText }}</text>
      </view>

      <view class="trade-card__actions">
        <button class="btn btn--ghost" @tap="openDetail(trade.shoeId)">查看商品</button>
        <button
          v-for="action in trade.secondaryActions"
          :key="action.key"
          class="btn"
          :class="action.tone === 'primary' ? 'btn--primary' : 'btn--ghost'"
          :loading="actionTradeId === trade.tradeId && action.key !== 'review'"
          @tap="handleTradeAction(trade, action.key)"
        >
          {{ action.label }}
        </button>
        <button
          v-if="trade.primaryAction"
          class="btn btn--primary"
          :loading="actionTradeId === trade.tradeId && trade.primaryAction.key !== 'review'"
          @tap="handleTradeAction(trade, trade.primaryAction.key)"
        >
          {{ trade.primaryAction.label }}
        </button>
      </view>

      <!-- 评价编辑器 -->
      <view v-if="reviewTradeId === trade.tradeId" class="review-editor">
        <text class="review-editor__title">成交评价</text>
        <view class="review-editor__row">
          <text
            v-for="rating in ratingOptions"
            :key="rating"
            class="chip"
            :class="{ 'chip--active': reviewRating === rating }"
            @tap="reviewRating = rating"
          >
            {{ rating }} 星
          </text>
        </view>
        <textarea
          v-model="reviewContent"
          class="review-editor__textarea"
          maxlength="200"
          placeholder="补充成色、发货速度和到手体验"
        />
        <view class="review-editor__footer">
          <button class="btn btn--ghost" @tap="closeReviewEditor">取消</button>
          <button class="btn btn--primary" :loading="actionTradeId === trade.tradeId" @tap="submitReview(trade)">
            提交评价
          </button>
        </view>
      </view>
    </view>

    <view v-if="isLoggedIn" class="trade-support-link" @tap="openRefundCenter">
      <text class="trade-support-link__text">争议与售后</text>
      <text class="trade-support-link__icon">●</text>
    </view>
  </MobileListShell>
</template>

<style scoped lang="scss">
@use './my-trades.scss';

/* #ifdef APP-PLUS */
.my-trades-shell :deep(.list-shell__topbar) {
  padding-left: 24rpx;
  padding-right: calc(24rpx + var(--app-safe-topbar-right-offset));
}

.my-trades-shell :deep(.list-shell__back) {
  transform: translateY(-6rpx);
}

.my-trades-shell :deep(.list-shell__actions) {
  padding-right: 6rpx;
}
/* #endif */
</style>

<script setup lang="ts">
import { computed } from 'vue'
import { onLoad, onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import MobileListShell from '../_components/shells/MobileListShell.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import { buildPageUrl, getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { MARKET_PAGE_ROUTES, SUPPORT_PAGE_ROUTES } from '../../utils/pageRoutes'
import { useAuthStore } from '../../store/auth'
import { useRefundPage } from '../../hooks/market/useRefundPage'
import type { NormalizedMarketRefund } from '../../utils/market'

type RefundTimelineState = 'done' | 'active' | 'pending'
type RefundHeroTone = 'default' | 'pending' | 'processing' | 'success' | 'danger'

interface RefundTimelineStep {
  key: string
  title: string
  detail: string
  state: RefundTimelineState
}

interface RefundDetailRow {
  label: string
  value: string
  mono?: boolean
}

const refundFaqEntries = [
  { key: 'arrival', title: '退款一般多久到账？' },
  { key: 'reject', title: '如果卖家拒绝申请怎么办？' }
]

const authStore = useAuthStore()
const {
  loading,
  submitting,
  actionRefundId,
  errorMessage,
  selectedStatus,
  currentShoeName,
  refundReason,
  hasApplyContext,
  filteredRefunds,
  summaryCards,
  statusOptions,
  setApplyContext,
  selectStatus,
  loadRefundList,
  submitRefund,
  auditRefund
} = useRefundPage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const refundSignals = computed(() =>
  summaryCards.value.slice(0, 3).map((item) => ({
    label: item.label,
    value: String(item.value)
  }))
)

const focusedRefund = computed<NormalizedMarketRefund | null>(() => {
  const processing = filteredRefunds.value.find((item) => item.status === '1')
  if (processing) return processing

  const pending = filteredRefunds.value.find((item) => item.status === '0')
  if (pending) return pending

  return filteredRefunds.value[0] || null
})

const refundHeroTone = computed<RefundHeroTone>(() => {
  if (!focusedRefund.value) {
    return hasApplyContext.value ? 'pending' : 'default'
  }

  if (focusedRefund.value.status === '3') return 'success'
  if (focusedRefund.value.status === '2') return 'danger'
  if (focusedRefund.value.status === '1') return 'processing'
  if (focusedRefund.value.status === '0') return 'pending'
  return 'default'
})

const refundHeroTitle = computed(() => {
  if (!focusedRefund.value) {
    return hasApplyContext.value ? '准备提交退款申请' : '售后处理中心'
  }

  if (focusedRefund.value.status === '3') return '退款已完成'
  if (focusedRefund.value.status === '2') return '申请未通过'
  if (focusedRefund.value.status === '1') return '退款处理中'
  return '退款待审核'
})

const refundHeroDescription = computed(() => {
  if (!focusedRefund.value) {
    return hasApplyContext.value
      ? '先补充退款原因并提交申请，后续处理进度会继续回到这里同步。'
      : '把退款申请、审核状态和处理记录集中收在一个售后中心里查看。'
  }

  if (focusedRefund.value.status === '3') return '退款已经通过并进入原路退回阶段，请留意支付账户到账提醒。'
  if (focusedRefund.value.status === '2') return '当前申请未通过，建议先查看审核备注，再补充凭证或联系客服处理。'
  if (focusedRefund.value.status === '1') return '卖家审核已通过，平台正在继续处理退款，请耐心等待。'
  return '申请已经提交，等待卖家或平台继续审核当前售后单。'
})

const refundAmountText = computed(() => focusedRefund.value?.amountText || '待确认')
const refundStatusText = computed(() => focusedRefund.value?.statusLabel || (hasApplyContext.value ? '待提交' : '暂无进行中'))
const refundFocusName = computed(() => focusedRefund.value?.shoeName || currentShoeName.value || '当前售后交易')

const refundTimelineSteps = computed<RefundTimelineStep[]>(() => {
  if (!focusedRefund.value) {
    return [
      { key: 'submit', title: '提交申请', detail: hasApplyContext.value ? '填写退款原因并发起申请' : '从交易页发起售后', state: hasApplyContext.value ? 'active' : 'pending' },
      { key: 'review', title: '审核确认', detail: '等待卖家或平台介入审核', state: 'pending' },
      { key: 'process', title: '平台处理', detail: '平台确认退款方案并同步状态', state: 'pending' },
      { key: 'finish', title: '原路退款', detail: '资金退回后本单完成', state: 'pending' }
    ]
  }

  if (focusedRefund.value.status === '3') {
    return [
      { key: 'submit', title: '提交申请', detail: focusedRefund.value.createTime, state: 'done' },
      { key: 'review', title: '审核确认', detail: focusedRefund.value.auditTime || '审核已完成', state: 'done' },
      { key: 'process', title: '平台处理', detail: '售后已处理完成', state: 'done' },
      { key: 'finish', title: '原路退款', detail: focusedRefund.value.refundTime || '等待到账提醒', state: 'active' }
    ]
  }

  if (focusedRefund.value.status === '2') {
    return [
      { key: 'submit', title: '提交申请', detail: focusedRefund.value.createTime, state: 'done' },
      { key: 'review', title: '审核确认', detail: focusedRefund.value.auditRemark || '申请暂未通过', state: 'active' },
      { key: 'process', title: '平台处理', detail: '可补充凭证后再次申请', state: 'pending' },
      { key: 'finish', title: '原路退款', detail: '当前未进入退款阶段', state: 'pending' }
    ]
  }

  if (focusedRefund.value.status === '1') {
    return [
      { key: 'submit', title: '提交申请', detail: focusedRefund.value.createTime, state: 'done' },
      { key: 'review', title: '审核确认', detail: focusedRefund.value.auditTime || '审核已通过', state: 'done' },
      { key: 'process', title: '平台处理', detail: '处理中，请耐心等待', state: 'active' },
      { key: 'finish', title: '原路退款', detail: '预计 1-3 个工作日到账', state: 'pending' }
    ]
  }

  return [
    { key: 'submit', title: '提交申请', detail: focusedRefund.value.createTime, state: 'done' },
    { key: 'review', title: '审核确认', detail: '等待卖家或平台继续审核', state: 'active' },
    { key: 'process', title: '平台处理', detail: '审核通过后进入处理阶段', state: 'pending' },
    { key: 'finish', title: '原路退款', detail: '资金退回后本单完成', state: 'pending' }
  ]
})

const refundDetailRows = computed<RefundDetailRow[]>(() => {
  if (!focusedRefund.value) {
    return [
      { label: '商品名称', value: refundFocusName.value },
      { label: '订单编号', value: '待提交后生成', mono: true },
      { label: '退款原因', value: refundReason.value.trim() || '待填写退款原因' },
      { label: '申请时间', value: '提交后生成' }
    ]
  }

  return [
    { label: '商品名称', value: focusedRefund.value.shoeName },
    { label: '订单编号', value: focusedRefund.value.orderNo, mono: true },
    { label: '退款原因', value: focusedRefund.value.reason },
    { label: '申请时间', value: focusedRefund.value.createTime }
  ]
})

const openLogin = () => {
  openLoginPage({ redirect: getCurrentPageUrl() })
}

const openMyTrades = () => {
  uni.navigateTo({ url: MARKET_PAGE_ROUTES.trades })
}

const openSupportHelp = () => {
  uni.navigateTo({ url: buildPageUrl(SUPPORT_PAGE_ROUTES.center, { mode: 'help' }) })
}

const openSupportFeedback = () => {
  uni.navigateTo({ url: buildPageUrl(SUPPORT_PAGE_ROUTES.center, { mode: 'feedback' }) })
}

const decodeRouteText = (value: unknown) => {
  const raw = String(value || '')
  if (!raw) return ''
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

const refreshPage = async () => {
  authStore.bootstrap()
  if (!authStore.isLoggedIn) return
  await loadRefundList()
}

onLoad((options) => {
  const shoeName = decodeRouteText(options?.shoeName)
  setApplyContext(String(options?.tradeId || ''), shoeName)
})

onShow(() => {
  void refreshPage()
})

onPullDownRefresh(async () => {
  await refreshPage()
  uni.stopPullDownRefresh()
})
</script>

<template>
  <MobileListShell class="refunds-shell" title="退款/售后">
    <template #actions>
      <text v-if="isLoggedIn" class="topbar-action" @tap="openSupportHelp">帮助</text>
    </template>

    <template v-if="isLoggedIn" #filters>
      <text
        v-for="item in statusOptions"
        :key="item.value"
        class="filter-chip"
        :class="{ 'filter-chip--active': selectedStatus === item.value }"
        @tap="selectStatus(item.value)"
      >
        {{ item.label }}
      </text>
    </template>

    <view v-if="!isLoggedIn" class="state-wrap">
      <MobileStateCard
        title="登录后查看退款记录"
        message="登录后可发起退款申请，并继续处理卖家审核和售后状态。"
        button-text="去登录"
        @action="openLogin"
      />
    </view>

    <template v-else>
      <view class="refund-hero" :class="`refund-hero--${refundHeroTone}`">
        <text class="refund-hero__title">{{ refundHeroTitle }}</text>
        <text class="refund-hero__desc">{{ refundHeroDescription }}</text>
        <view class="refund-hero__amount-block">
          <text class="refund-hero__amount-label">REFUND AMOUNT</text>
          <text class="refund-hero__amount-value">{{ refundAmountText }}</text>
        </view>
        <view class="refund-hero__meta">
          <text class="refund-hero__status">{{ refundStatusText }}</text>
          <text class="refund-hero__shoe">{{ refundFocusName }}</text>
        </view>

        <view class="refund-hero__stats">
          <view v-for="item in refundSignals" :key="item.label" class="refund-hero__stat">
            <text class="refund-hero__stat-label">{{ item.label }}</text>
            <text class="refund-hero__stat-value">{{ item.value }}</text>
          </view>
        </view>
      </view>

      <view v-if="hasApplyContext" class="apply-card">
        <view class="apply-card__head">
          <text class="apply-card__title">提交退款申请</text>
          <text class="apply-card__shoe">{{ currentShoeName || '当前交易球鞋' }}</text>
        </view>
        <textarea
          v-model="refundReason"
          class="apply-card__textarea"
          maxlength="200"
          placeholder="请填写退款原因，例如成色不符、卖家长时间未发货或与描述不一致。"
        />
        <view class="apply-card__actions">
          <button class="btn-ghost" @tap="openMyTrades">查看交易</button>
          <button class="btn-primary" :loading="submitting" @tap="submitRefund">提交退款</button>
        </view>
      </view>

      <view v-if="loading" class="state-wrap">
        <MobileStateCard message="售后记录加载中..." />
      </view>

      <view v-else-if="errorMessage" class="state-wrap">
        <MobileStateCard title="加载失败" :message="errorMessage" tone="error" button-text="重试" @action="loadRefundList" />
      </view>

      <template v-else>
        <view class="refund-timeline">
          <view v-for="item in refundTimelineSteps" :key="item.key" class="refund-timeline__item">
            <view class="refund-timeline__rail">
              <view class="refund-timeline__dot" :class="`refund-timeline__dot--${item.state}`" />
              <view
                v-if="item.key !== refundTimelineSteps[refundTimelineSteps.length - 1]?.key"
                class="refund-timeline__line"
                :class="`refund-timeline__line--${item.state}`"
              />
            </view>
            <view class="refund-timeline__body">
              <text class="refund-timeline__title" :class="`refund-timeline__title--${item.state}`">{{ item.title }}</text>
              <text class="refund-timeline__detail" :class="`refund-timeline__detail--${item.state}`">{{ item.detail }}</text>
            </view>
          </view>
        </view>

        <view class="refund-detail-card">
          <text class="refund-detail-card__title">问题详情</text>
          <view v-for="row in refundDetailRows" :key="row.label" class="refund-detail-card__row">
            <text class="refund-detail-card__label">{{ row.label }}</text>
            <text class="refund-detail-card__value" :class="{ 'refund-detail-card__value--mono': row.mono }">
              {{ row.value }}
            </text>
          </view>
          <view v-if="focusedRefund?.auditRemark" class="refund-detail-card__remark">
            <text class="refund-detail-card__remark-label">审核备注</text>
            <text class="refund-detail-card__remark-text">{{ focusedRefund.auditRemark }}</text>
          </view>
        </view>

        <view class="refund-guard-card">
          <view class="refund-guard-card__icon">护</view>
          <text class="refund-guard-card__text">智瞳保障：平台已先行锁定资金，售后处理结果会同步给买卖双方。</text>
        </view>

        <view v-if="filteredRefunds.length" class="refund-records">
          <view class="refund-records__head">
            <text class="refund-records__title">售后记录</text>
            <text class="refund-records__meta">{{ filteredRefunds.length }} 条</text>
          </view>

          <view v-for="refund in filteredRefunds" :key="refund.refundId" class="refund-card">
            <view class="refund-card__head">
              <text class="refund-card__name">{{ refund.shoeName }}</text>
              <text class="refund-pill" :class="`refund-pill--${refund.status}`">{{ refund.statusLabel }}</text>
            </view>
            <text class="refund-line">{{ refund.roleLabel }} / {{ refund.amountText }}</text>
            <text class="refund-line">订单号 {{ refund.orderNo }}</text>
            <text class="refund-line">退款原因 {{ refund.reason }}</text>
            <text class="refund-line">交易状态 {{ refund.tradeStatusLabel }}</text>
            <text v-if="refund.auditRemark" class="refund-line">审核备注 {{ refund.auditRemark }}</text>
            <text class="refund-line refund-line--muted">
              申请 {{ refund.createTime }}
              <template v-if="refund.auditTime"> / 审核 {{ refund.auditTime }}</template>
              <template v-if="refund.refundTime"> / 退款 {{ refund.refundTime }}</template>
            </text>

            <view v-if="refund.canAudit" class="refund-card__actions">
              <button class="btn-ghost" :loading="actionRefundId === refund.refundId" @tap="auditRefund(refund, 'reject')">
                拒绝退款
              </button>
              <button class="btn-primary" :loading="actionRefundId === refund.refundId" @tap="auditRefund(refund, 'approve')">
                通过退款
              </button>
            </view>
          </view>
        </view>

        <view v-else-if="!hasApplyContext" class="state-wrap">
          <MobileStateCard message="当前筛选下暂无售后记录" />
        </view>

        <view class="refund-faq">
          <view class="refund-faq__head">
            <text class="refund-faq__title">常见问题</text>
            <text class="refund-faq__action" @tap="openSupportHelp">查看全部</text>
          </view>

          <view v-for="item in refundFaqEntries" :key="item.key" class="refund-faq__item" @tap="openSupportHelp">
            <text class="refund-faq__item-title">{{ item.title }}</text>
            <text class="refund-faq__item-arrow">›</text>
          </view>
        </view>

        <view class="refund-footer">
          <button class="refund-footer__ghost" @tap="openSupportFeedback">联系客服</button>
          <button class="refund-footer__primary" @tap="openMyTrades">查看交易</button>
        </view>
      </template>
    </template>
  </MobileListShell>
</template>

<style scoped lang="scss">
@use './refunds.scss';

/* #ifdef APP-PLUS */
.refunds-shell :deep(.list-shell__topbar) {
  padding-left: 24rpx;
  padding-right: calc(24rpx + var(--app-safe-topbar-right-offset));
}

.refunds-shell :deep(.list-shell__back) {
  transform: translateY(-6rpx);
}

.refunds-shell :deep(.list-shell__actions) {
  padding-right: 6rpx;
}
/* #endif */
</style>

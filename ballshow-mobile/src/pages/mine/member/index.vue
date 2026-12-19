<script setup lang="ts">
import { computed, ref } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import AppPageHeader from '../../_components/AppPageHeader.vue'
import MobileSubpageIntroCard from '../../_components/shells/MobileSubpageIntroCard.vue'
import MobileStateCard from '../../_components/MobileStateCard.vue'
import { useAuthStore } from '../../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../../utils/auth'
import { useMemberPage } from '../../../hooks/mine'

type PayChannel = 'mock' | 'alipay' | 'transfer'
const checkoutChannelOptions: Array<{ key: PayChannel; label: string; tag: string; logoSrc: string }> = [
  {
    key: 'mock',
    label: '微信支付',
    tag: '沙箱',
    logoSrc: 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/market/payment-logos/wechat-pay.svg'
  },
  {
    key: 'alipay',
    label: '支付宝',
    tag: '联调',
    logoSrc: 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/market/payment-logos/alipay.svg'
  },
  {
    key: 'transfer',
    label: '银行卡',
    tag: '转账',
    logoSrc: 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/market/payment-logos/unionpay.png'
  }
]

const authStore = useAuthStore()
const { loading, opening, errorMessage, status, plans, isLoggedIn, activeVipLabel, loadMemberPage, openVipPlan } =
  useMemberPage()
const paymentSheetVisible = ref(false)
const pendingPlanCode = ref('')
const selectedPayChannel = ref<PayChannel>('mock')

const introStats = computed(() => [
  { label: '当前身份', value: activeVipLabel.value },
  { label: '会员状态', value: status.value?.isVipActive ? '已激活' : '未开通' },
  { label: '到期时间', value: status.value?.vipExpireTime || '--' }
])

const privilegeList = computed(() => [
  '会员身份标识与独立会员中心',
  '后续商城、社区、训练权益从这里继续扩展',
  '当前版本统一走沙箱模拟支付，不接真实网关'
])
const selectedPlan = computed(() => plans.value.find((item) => item.code === pendingPlanCode.value) || null)
const isSubmittingSelectedPlan = computed(() => opening.value === pendingPlanCode.value)
const confirmButtonLabel = computed(() => {
  if (!selectedPlan.value) {
    return '确认开通'
  }

  return `确认支付 ¥${selectedPlan.value.price}`
})

const openLogin = () => openLoginPage({ redirect: getCurrentPageUrl() })
const openPaymentSheet = (planCode: string) => {
  pendingPlanCode.value = planCode
  selectedPayChannel.value = 'mock'
  paymentSheetVisible.value = true
}
const closePaymentSheet = () => {
  if (isSubmittingSelectedPlan.value) {
    return
  }

  paymentSheetVisible.value = false
}
const confirmOpenPlan = async () => {
  if (!selectedPlan.value) {
    return
  }

  const success = await openVipPlan(selectedPlan.value.code, selectedPayChannel.value)
  if (success) {
    paymentSheetVisible.value = false
  }
}

onShow(() => {
  authStore.bootstrap()
  void loadMemberPage()
})

onPullDownRefresh(async () => {
  await loadMemberPage()
  uni.stopPullDownRefresh()
})
</script>

<template>
  <view class="member-page">
    <AppPageHeader subtitle="会员中心" />

    <view class="member-page__content">
      <MobileSubpageIntroCard
        eyebrow="MEMBER PASS"
        title="先把会员主链路跑通"
        :description="isLoggedIn ? '当前版本只做沙箱模拟支付，重点是把状态、套餐和开通闭环跑通。' : '登录后可查看会员状态并通过沙箱模拟开通。'"
        :stats="introStats"
      />

      <view v-if="!isLoggedIn" class="state-wrap">
        <MobileStateCard
          title="登录后查看会员状态"
          message="登录后可查看当前身份、到期时间，并通过沙箱支付完成会员开通。"
          button-text="去登录"
          @action="openLogin"
        />
      </view>

      <view v-else-if="loading" class="state-wrap">
        <MobileStateCard message="会员信息加载中..." />
      </view>

      <view v-else-if="errorMessage" class="state-wrap">
        <MobileStateCard title="会员中心加载失败" :message="errorMessage" tone="error" button-text="重试" @action="loadMemberPage" />
      </view>

      <template v-else>
        <view class="member-hero">
          <view class="member-hero__glow member-hero__glow--primary" />
          <view class="member-hero__glow member-hero__glow--secondary" />
          <view class="member-hero__badge">VIP {{ status?.vipLevel || 0 }}</view>
          <text class="member-hero__title">{{ activeVipLabel }}</text>
          <text class="member-hero__desc">
            {{ status?.isVipActive ? '会员已激活，当前走沙箱支付闭环，可继续管理身份状态与到期时间。' : '当前还未开通会员，选择支付方式后再确认开通，更接近真实支付链路。' }}
          </text>
          <view class="member-hero__meta">
            <view class="member-hero__meta-item">
              <text class="member-hero__meta-label">到期时间</text>
              <text class="member-hero__meta-value">{{ status?.vipExpireTime || '未开通' }}</text>
            </view>
            <view class="member-hero__meta-item">
              <text class="member-hero__meta-label">资深用户</text>
              <text class="member-hero__meta-value">{{ status?.isSeniorUser ? '已解锁' : '未解锁' }}</text>
            </view>
          </view>
        </view>

        <text class="group-label">会员权益</text>
        <view class="privilege-card">
          <view v-for="item in privilegeList" :key="item" class="privilege-row">
            <view class="privilege-row__dot" />
            <text class="privilege-row__text">{{ item }}</text>
          </view>
        </view>

        <text class="group-label">会员套餐</text>
        <view class="plan-list">
          <view v-for="plan in plans" :key="plan.code" class="plan-card">
            <view class="plan-card__top">
              <view>
                <text class="plan-card__title">{{ plan.title }}</text>
                <text class="plan-card__desc">{{ plan.description }}</text>
              </view>
              <text class="plan-card__badge">{{ plan.badge || '推荐' }}</text>
            </view>
            <view class="plan-card__price-row">
              <text class="plan-card__price">¥{{ plan.price }}</text>
              <text class="plan-card__cycle">{{ plan.durationDays }} 天</text>
            </view>
            <button
              class="plan-card__btn"
              hover-class="none"
              :disabled="Boolean(opening)"
              @tap="openPaymentSheet(plan.code)"
            >
              <view class="plan-card__btn-copy">
                <text class="plan-card__btn-label">选择支付方式</text>
                <text class="plan-card__btn-hint">确认后再开通</text>
              </view>
              <text class="plan-card__btn-arrow">去支付</text>
            </button>
          </view>
        </view>

        <view v-if="paymentSheetVisible" class="member-pay-mask" @tap="closePaymentSheet">
          <view class="member-pay-sheet" @tap.stop>
            <view class="member-pay-sheet__header">
              <text class="member-pay-sheet__title">选择支付方式</text>
              <text class="member-pay-sheet__subtitle">
                {{ selectedPlan ? `${selectedPlan.title} · ${selectedPlan.durationDays} 天` : '确认后再发起会员开通' }}
              </text>
            </view>

            <view v-if="selectedPlan" class="member-pay-sheet__summary">
              <text class="member-pay-sheet__summary-label">应付金额</text>
              <text class="member-pay-sheet__summary-price">¥{{ selectedPlan.price }}</text>
              <text class="member-pay-sheet__summary-note">当前仍为沙箱支付流程，仅模拟支付方式选择与结果回写。</text>
            </view>

            <view class="member-pay-sheet__channels">
              <view
                v-for="item in checkoutChannelOptions"
                :key="item.key"
                class="member-pay-option"
                :class="[`member-pay-option--${item.key}`, { 'member-pay-option--active': selectedPayChannel === item.key }]"
                @tap="selectedPayChannel = item.key"
              >
                <view class="member-pay-option__logo-box">
                  <image class="member-pay-option__logo" :class="`member-pay-option__logo--${item.key}`" :src="item.logoSrc" mode="aspectFit" />
                  <text v-if="item.key === 'mock'" class="member-pay-option__logo-en">WeChat Pay</text>
                </view>
                <view class="member-pay-option__content">
                  <text class="member-pay-option__label">{{ item.label }}</text>
                  <text class="member-pay-option__hint">{{ item.tag }}支付流程</text>
                </view>
                <view class="member-pay-option__check">
                  <text>{{ selectedPayChannel === item.key ? '✓' : '' }}</text>
                </view>
              </view>
            </view>

            <view class="member-pay-sheet__actions">
              <button class="member-pay-sheet__button member-pay-sheet__button--ghost" hover-class="none" @tap="closePaymentSheet">
                取消
              </button>
              <button
                class="member-pay-sheet__button member-pay-sheet__button--primary"
                hover-class="none"
                :loading="isSubmittingSelectedPlan"
                @tap="confirmOpenPlan"
              >
                {{ confirmButtonLabel }}
              </button>
            </view>
          </view>
        </view>
      </template>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>

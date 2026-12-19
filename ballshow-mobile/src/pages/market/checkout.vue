<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import AppPageHeader from '../_components/AppPageHeader.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import {
  createMarketTrade,
  getMarketShoe,
  getMarketTradeToken,
  prepareTradePayment,
  queryTradePaymentStatus,
  type MarketTradePaymentStatus
} from '../../api/market'
import { buildPageUrl } from '../../utils/auth'
import { extractErrorMessage, resolveErrorMessage } from '../../utils/format'
import { MARKET_PAGE_ROUTES } from '../../utils/pageRoutes'
import { normalizeMarketShoe, type NormalizedMarketShoe } from '../../utils/market'
import {
  checkoutChannelOptions,
  composeCheckoutAddress,
  createEmptyCheckoutAddressForm,
  parseCheckoutAddress,
  type PayChannel
} from './checkout-local'
import { resolveDisplayImageUrl } from '../../utils/media/display'

type CheckoutStage = 'idle' | 'creating' | 'paying' | 'paid' | 'failed'
type CheckoutStatusRow = {
  label: string
  value: string
  mono?: boolean
}

const shoeId = ref('')
const shoe = ref<NormalizedMarketShoe | null>(null)
const loading = ref(false)
const submitting = ref(false)
const errorMessage = ref('')
const stage = ref<CheckoutStage>('idle')
const payChannel = ref<PayChannel>('mock')
const tradeId = ref('')
const paymentStatus = ref<MarketTradePaymentStatus | null>(null)
const historyNotice = ref('')
const addressForm = reactive(createEmptyCheckoutAddressForm())
const checkoutHeroImage = computed(() => {
  const coverImg = String(shoe.value?.coverImg || '').trim()
  return coverImg ? resolveDisplayImageUrl(coverImg) : ''
})

const normalizePayChannel = (value: unknown): PayChannel => {
  if (value === 'alipay' || value === 'transfer') {
    return value
  }

  return 'mock'
}

const stageItems = computed(() => [
  { key: 'create', label: '创建交易', active: Boolean(tradeId.value) || ['creating', 'paying', 'paid'].includes(stage.value) },
  { key: 'pay', label: '沙箱支付', active: ['paying', 'paid'].includes(stage.value) },
  { key: 'sync', label: '状态回写', active: stage.value === 'paid' }
])

const hasTrade = computed(() => Boolean(tradeId.value))
const isAddressReadonly = computed(() => hasTrade.value || stage.value === 'paid')
const addressSummary = computed(() => {
  if (paymentStatus.value?.address) {
    return paymentStatus.value.address
  }

  const draft = composeCheckoutAddress(addressForm)
  return draft.replace(/｜/g, ' · ')
})

const primaryLabel = computed(() => {
  if (submitting.value) return stage.value === 'creating' ? '创建交易中' : '沙箱支付中'
  if (stage.value === 'paid') return '查看我的交易'
  if (hasTrade.value) return payChannel.value === 'mock' ? '继续沙箱支付' : '继续支付'
  return payChannel.value === 'mock' ? '确认并模拟支付' : '创建交易'
})

const flowNote = computed(() => {
  if (stage.value === 'failed') {
    return errorMessage.value || '当前交易未完成，请重新发起支付或返回商品页。'
  }

  if (paymentStatus.value?.paid) {
    return `订单 ${paymentStatus.value.orderNo || tradeId.value} 已完成支付回写。`
  }

  if (hasTrade.value) {
    return '当前交易已创建，可继续通过沙箱支付查看订单状态流转。'
  }

  return '模拟支付会调用真实交易接口，只替换第三方支付网关。'
})

const statusRows = computed<CheckoutStatusRow[]>(() => {
  const rows: CheckoutStatusRow[] = [
    {
      label: '当前阶段',
      value:
        stage.value === 'paid'
          ? '支付成功'
          : stage.value === 'paying'
            ? '等待支付结果'
            : stage.value === 'creating'
              ? '创建交易中'
              : stage.value === 'failed'
                ? '支付失败'
                : '待创建'
    }
  ]

  if (tradeId.value) {
    rows.push({ label: '交易编号', value: tradeId.value, mono: true })
  }

  if (paymentStatus.value?.orderNo) {
    rows.push({ label: '订单编号', value: String(paymentStatus.value.orderNo), mono: true })
  }

  rows.push({
    label: '支付方式',
    value: checkoutChannelOptions.find((item) => item.key === payChannel.value)?.label || '微信支付'
  })

  if (paymentStatus.value?.expireTime) {
    rows.push({
      label: '支付截止',
      value: String(paymentStatus.value.expireTime)
    })
  }

  if (addressSummary.value.trim()) {
    rows.push({
      label: '收货信息',
      value: addressSummary.value
    })
  }

  return rows
})

const applyAddressForm = (value?: string) => {
  const nextForm = parseCheckoutAddress(value)
  addressForm.recipientName = nextForm.recipientName
  addressForm.recipientPhone = nextForm.recipientPhone
  addressForm.regionText = nextForm.regionText
  addressForm.addressDetail = nextForm.addressDetail
}

const resolveCheckoutMessage = (error: unknown, fallback: string) => {
  if (extractErrorMessage(error).includes('状态码：404')) {
    return '当前结算服务暂未联通，请稍后再试。'
  }
  return resolveErrorMessage(error, fallback)
}

const validateAddressForm = () => {
  if (!addressForm.recipientName.trim()) {
    return '请填写收货人姓名'
  }

  if (!/^1\d{10}$/.test(addressForm.recipientPhone.trim())) {
    return '请填写正确的手机号'
  }

  if (!addressForm.regionText.trim()) {
    return '请填写所在地区'
  }

  if (!addressForm.addressDetail.trim()) {
    return '请填写详细地址'
  }

  return ''
}

const loadShoe = async () => {
  if (!shoeId.value) {
    errorMessage.value = '缺少商品信息，无法进入结算'
    return
  }

  loading.value = true
  errorMessage.value = ''

  try {
    const response = await getMarketShoe(shoeId.value)
    shoe.value = normalizeMarketShoe(response.data || {})
  } catch (error) {
    errorMessage.value = resolveCheckoutMessage(error, '结算商品加载失败')
  } finally {
    loading.value = false
  }
}

const syncTradeStatus = async () => {
  if (!tradeId.value) {
    return
  }

  const response = await queryTradePaymentStatus(tradeId.value)
  paymentStatus.value = response.data || null
  payChannel.value = normalizePayChannel(paymentStatus.value?.payChannel)
  stage.value = paymentStatus.value?.paid ? 'paid' : 'paying'
  applyAddressForm(paymentStatus.value?.address)
}

const hydrateCheckout = async () => {
  await loadShoe()

  if (!shoe.value || !tradeId.value) {
    return
  }

  try {
    await syncTradeStatus()
  } catch (error) {
    stage.value = 'failed'
    errorMessage.value = resolveCheckoutMessage(error, '交易状态加载失败')
  }
}

const openTrades = () => {
  uni.redirectTo({ url: MARKET_PAGE_ROUTES.trades })
}

const openDetail = () => {
  if (!shoeId.value) return
  uni.redirectTo({ url: buildPageUrl(MARKET_PAGE_ROUTES.detail, { shoeId: shoeId.value }) })
}

const submitCheckout = async () => {
  if (!shoe.value || submitting.value) return

  if (stage.value === 'paid') {
    openTrades()
    return
  }

  if (!hasTrade.value) {
    const validationMessage = validateAddressForm()
    if (validationMessage) {
      uni.showToast({ title: validationMessage, icon: 'none' })
      return
    }
  }

  submitting.value = true
  stage.value = hasTrade.value ? 'paying' : 'creating'
  errorMessage.value = ''
  historyNotice.value = ''

  try {
    if (!tradeId.value) {
      const tokenResponse = await getMarketTradeToken()
      const tradeResponse = await createMarketTrade(
        {
          shoeId: shoe.value.shoeId,
          payChannel: payChannel.value,
          address: composeCheckoutAddress(addressForm)
        },
        tokenResponse.token
      )

      const createdTradeId = String(tradeResponse.data?.tradeId || '')
      if (!createdTradeId) {
        throw new Error('交易创建成功但缺少交易编号')
      }

      tradeId.value = createdTradeId
    }

    stage.value = 'paying'

    const payResponse = await prepareTradePayment({
      tradeId: tradeId.value,
      payChannel: payChannel.value
    })
    const latestStatus = await queryTradePaymentStatus(tradeId.value)
    paymentStatus.value = latestStatus.data || payResponse.data || null
    payChannel.value = normalizePayChannel(paymentStatus.value?.payChannel || payChannel.value)
    stage.value = paymentStatus.value?.paid ? 'paid' : 'paying'
    applyAddressForm(paymentStatus.value?.address)

    uni.showToast({
      title: paymentStatus.value?.paid ? '沙箱支付成功' : paymentStatus.value?.message || '交易已创建',
      icon: paymentStatus.value?.paid ? 'success' : 'none'
    })
  } catch (error) {
    stage.value = 'failed'
    errorMessage.value = resolveCheckoutMessage(error, '沙箱结算失败')
    uni.showToast({ title: errorMessage.value, icon: 'none' })
  } finally {
    submitting.value = false
  }
}

onLoad((options) => {
  shoeId.value = String(options?.shoeId || '')
  tradeId.value = String(options?.tradeId || '')
  if (!tradeId.value) {
    addressForm.recipientName = '演示用户'
    addressForm.recipientPhone = '13800138000'
    addressForm.regionText = '上海市 / 浦东新区'
    addressForm.addressDetail = '张江路 88 号 BallShow 球鞋实验室 3 层'
  }
  void hydrateCheckout()
})
</script>

<template>
  <view class="checkout-page">
    <AppPageHeader subtitle="沙箱结算">
      <view class="checkout-header-action" @tap="openDetail">商品</view>
    </AppPageHeader>

    <view class="checkout-body">
      <view v-if="loading" class="checkout-state">
        <MobileStateCard message="正在加载结算商品..." />
      </view>
      <view v-else-if="errorMessage && !shoe" class="checkout-state">
        <MobileStateCard title="结算不可用" :message="errorMessage" tone="error" button-text="返回商品" @action="openDetail" />
      </view>

      <template v-else-if="shoe">
        <section class="checkout-hero">
          <image v-if="checkoutHeroImage" class="checkout-hero__image" :src="checkoutHeroImage" mode="aspectFill" />
          <view class="checkout-hero__copy">
            <text class="checkout-hero__eyebrow">SANDBOX CHECKOUT</text>
            <text class="checkout-hero__title">{{ shoe.shoeName }}</text>
            <text class="checkout-hero__meta">{{ shoe.brand }} · {{ shoe.conditionLabel }} · {{ shoe.size }}</text>
            <text class="checkout-hero__price">{{ shoe.priceText }}</text>
          </view>
        </section>

        <section class="checkout-card">
          <text class="checkout-card__title">支付方式</text>
          <view class="checkout-channel-list">
            <view
              v-for="item in checkoutChannelOptions"
              :key="item.key"
              class="checkout-channel"
              :class="[`checkout-channel--${item.key}`, { 'checkout-channel--active': payChannel === item.key }]"
              @tap="payChannel = item.key"
            >
              <view class="checkout-channel__logo-box">
                <image class="checkout-channel__logo" :class="`checkout-channel__logo--${item.key}`" :src="item.logoSrc" mode="aspectFit" />
                <text v-if="item.key === 'mock'" class="checkout-channel__logo-en">WeChat Pay</text>
              </view>
              <view class="checkout-channel__copy">
                <text class="checkout-channel__label">{{ item.label }}</text>
              </view>
              <text class="checkout-channel__tag">{{ item.tag }}</text>
              <view class="checkout-channel__check">
                <text>{{ payChannel === item.key ? '✓' : '' }}</text>
              </view>
            </view>
          </view>
        </section>

        <section class="checkout-card">
          <view class="checkout-card__head">
            <text class="checkout-card__title">收货信息</text>
            <text class="checkout-card__hint">
              {{ isAddressReadonly ? '当前订单已锁定收货信息' : '请按电商收件信息格式填写' }}
            </text>
          </view>
          <view class="checkout-form-grid">
            <view class="checkout-field">
              <text class="checkout-field__label">收货人</text>
              <input
                v-model.trim="addressForm.recipientName"
                class="checkout-field__input"
                :disabled="isAddressReadonly"
                maxlength="16"
                placeholder="填写收货人姓名"
              />
            </view>
            <view class="checkout-field">
              <text class="checkout-field__label">手机号</text>
              <input
                v-model.trim="addressForm.recipientPhone"
                class="checkout-field__input"
                :disabled="isAddressReadonly"
                maxlength="11"
                type="number"
                placeholder="填写 11 位手机号"
              />
            </view>
            <view class="checkout-field checkout-field--full">
              <text class="checkout-field__label">所在地区</text>
              <input
                v-model.trim="addressForm.regionText"
                class="checkout-field__input"
                :disabled="isAddressReadonly"
                maxlength="30"
                placeholder="例如：上海市 / 浦东新区"
              />
            </view>
            <view class="checkout-field checkout-field--full">
              <text class="checkout-field__label">详细地址</text>
              <textarea
                v-model.trim="addressForm.addressDetail"
                class="checkout-field__textarea"
                :disabled="isAddressReadonly"
                maxlength="80"
                placeholder="填写街道门牌、楼栋房间等详细信息"
              />
            </view>
          </view>
        </section>

        <section class="checkout-card checkout-flow">
          <text class="checkout-card__title">状态流转</text>
          <view class="checkout-flow__steps">
            <view v-for="item in stageItems" :key="item.key" class="checkout-flow__step" :class="{ 'checkout-flow__step--active': item.active }">
              <view class="checkout-flow__dot" />
              <text class="checkout-flow__label">{{ item.label }}</text>
            </view>
          </view>
          <text class="checkout-flow__note">{{ flowNote }}</text>
        </section>

        <section class="checkout-card">
          <text class="checkout-card__title">订单状态</text>
          <view class="checkout-status-list">
            <view v-for="item in statusRows" :key="item.label" class="checkout-status-row">
              <text class="checkout-status-row__label">{{ item.label }}</text>
              <text class="checkout-status-row__value" :class="{ 'checkout-status-row__value--mono': item.mono }">
                {{ item.value }}
              </text>
            </view>
          </view>
          <text v-if="historyNotice" class="checkout-status-message">{{ historyNotice }}</text>
          <text v-if="errorMessage" class="checkout-status-message checkout-status-message--error">{{ errorMessage }}</text>
        </section>
      </template>
    </view>

    <view v-if="shoe" class="checkout-footer">
      <button class="checkout-footer__ghost" :disabled="submitting" @tap="openTrades">我的交易</button>
      <button class="checkout-footer__primary" :loading="submitting" @tap="submitCheckout">{{ primaryLabel }}</button>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use './checkout.scss';
</style>

<script setup lang="ts">
import { computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import AppFloatingLayer from '../../components/app-floating/AppFloatingLayer.vue'
import VerifyResultShowcase from './_components/verify/VerifyResultShowcase.vue'
import VerifyStaticShowcase from './_components/verify/VerifyStaticShowcase.vue'
import { useAuthStore } from '../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { MARKET_PAGE_ROUTES } from '../../utils/pageRoutes'
import {
  resolveMpTopBarOffsetVars,
  resolveMpTopBarRightVars
} from '../../utils/topbar'
import { useVerifyPage } from '../../hooks/market/useVerifyPage'
import { uploadGuides, verifyHeroImage, verifyRecentCases } from './verify.data'
import MarketIcon from './_components/MarketIcon.vue'

type InsightGroup = {
  key: string
  title: string
  tone: 'safe' | 'info' | 'danger'
  items: string[]
}

const authStore = useAuthStore()
const { pickedImages, verifying, errorMessage, result, remainingCount, chooseImages, removeImage, submitVerify } =
  useVerifyPage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const firstImage = computed(() => pickedImages.value[0]?.path || '')
const heroImage = computed(() => (result.value && firstImage.value ? firstImage.value : verifyHeroImage))
const heroTitle = computed(() => {
  if (result.value) {
    return '鉴定结果已生成'
  }

  if (pickedImages.value.length > 0) {
    return '样本已就绪，开始鉴定'
  }

  return '先上传关键角度'
})
const heroDescription = computed(() => {
  if (!isLoggedIn.value) {
    return '登录后上传鞋标、鞋垫、中底线和鞋面细节，系统会给出真假判断与风险提示。'
  }

  if (result.value) {
    return `${result.value.styleName} · ${result.value.authenticitySummary}`
  }

  return '建议尽量补齐四个关键角度，样本越完整，结果越稳定。'
})
const heroButtonText = computed(() => {
  if (!isLoggedIn.value) {
    return '去登录开始鉴定'
  }

  if (verifying.value) {
    return '鉴定中...'
  }

  return pickedImages.value.length > 0 ? '开始鉴定' : '上传样本开始'
})
const heroStatusText = computed(() => {
  if (!isLoggedIn.value) {
    return '登录'
  }

  if (verifying.value) {
    return '鉴定中'
  }

  if (result.value) {
    return result.value.verdictLabel
  }

  return `${pickedImages.value.length}/4`
})
const heroStatusClass = computed(() => {
  if (result.value) {
    return `verify-hero__status--${result.value.verdictTone}`
  }

  return verifying.value ? 'verify-hero__status--active' : 'verify-hero__status--idle'
})
const isHeroStatusCompact = computed(() => isLoggedIn.value && !verifying.value && !result.value)
const heroTags = computed(() =>
  result.value
    ? [result.value.verdictLabel, result.value.confidenceText, result.value.referenceCatalogLabel]
    : ['鞋标', '鞋垫', '中底线', '鞋面细节']
)
const uploadCards = computed(() =>
  uploadGuides.map((item, index) => ({
    ...item,
    image: pickedImages.value[index] || null
  }))
)
const resultFacts = computed(() => {
  if (!result.value) {
    return []
  }

  return [
    { label: '识别鞋款', value: result.value.styleName },
    { label: '参考目录', value: result.value.matchedCatalog },
    { label: '分析模型', value: result.value.serviceModel },
    { label: '样本数量', value: `${result.value.imageCount} 张` }
  ]
})
const featureBars = computed(() => result.value?.features.slice(0, 3) || [])
const candidateCards = computed(() => result.value?.candidates.slice(0, 3) || [])
const insightGroups = computed<InsightGroup[]>(() => {
  if (!result.value) {
    return []
  }

  return [
    { key: 'safe', title: '正品参考点', tone: 'safe' as const, items: result.value.referencePoints.slice(0, 3) },
    { key: 'info', title: '图像亮点', tone: 'info' as const, items: result.value.observedHighlights.slice(0, 3) },
    { key: 'danger', title: '风险提示', tone: 'danger' as const, items: result.value.riskPoints.slice(0, 3) }
  ].filter((item) => item.items.length > 0)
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

const openPublish = () => {
  if (!authStore.isLoggedIn) {
    openLogin()
    return
  }

  uni.navigateTo({ url: MARKET_PAGE_ROUTES.publish })
}

const handleHeroAction = () => {
  if (!isLoggedIn.value) {
    openLogin()
    return
  }

  if (!pickedImages.value.length) {
    chooseImages()
    return
  }

  void submitVerify()
}

const handleGuideTap = (hasImage: boolean) => {
  if (hasImage) {
    return
  }

  if (!isLoggedIn.value) {
    openLogin()
    return
  }

  chooseImages()
}

const openFaq = () => {
  uni.showToast({ title: '常见问题整理中', icon: 'none' })
}

const resolveVerifySafeTopStyle = (): Record<string, string> => {
  try {
    const statusBarHeight = Number(uni.getSystemInfoSync().statusBarHeight || 0)
    return statusBarHeight > 0
      ? { '--market-verify-runtime-safe-top': `${statusBarHeight}px` }
      : {}
  } catch {
    return {}
  }
}

const verifyPageStyle = resolveVerifySafeTopStyle()
const topBarStyle = {
  ...resolveMpTopBarOffsetVars({
    baseTopRpx: 14,
    contentHeightRpx: 72
  }),
  ...resolveMpTopBarRightVars({
    baseRightRpx: 24
  })
}

onShow(() => {
  authStore.bootstrap()
})
</script>

<template>
  <view class="verify-page" :style="verifyPageStyle">
    <header class="verify-topbar" :style="topBarStyle">
      <view class="verify-topbar__back" @tap="goBack">
        <MarketIcon name="back" class="verify-topbar__icon" />
      </view>
      <view class="verify-topbar__center">
        <text class="verify-topbar__eyebrow">智瞳鉴定</text>
        <text class="verify-topbar__title">球鞋鉴定</text>
      </view>
      <view class="verify-topbar__mark">
        <MarketIcon name="stamp" class="verify-topbar__icon" />
      </view>
    </header>

    <view class="verify-main">
      <section class="verify-hero">
        <view class="verify-hero__ring verify-hero__ring--primary" />
        <view class="verify-hero__ring verify-hero__ring--secondary" />

        <view class="verify-hero__copy">
          <text class="verify-hero__eyebrow">鉴定工作流</text>
          <text class="verify-hero__title">{{ heroTitle }}</text>
          <text class="verify-hero__desc">{{ heroDescription }}</text>
          <view class="verify-tag-row">
            <text v-for="item in heroTags" :key="item" class="verify-tag-row__item">{{ item }}</text>
          </view>
        </view>

        <view class="verify-hero__stage">
          <view class="verify-hero__image-shell">
            <image class="verify-hero__image" :src="heroImage" mode="aspectFit" />
          </view>
          <view class="verify-hero__overlay" />
          <view class="verify-hero__scan" :class="{ 'verify-hero__scan--active': verifying || !!result }" />
          <view class="verify-hero__status" :class="[heroStatusClass, { 'verify-hero__status--compact': isHeroStatusCompact }]">
            <text>{{ heroStatusText }}</text>
          </view>
        </view>

        <button class="verify-primary-button" :loading="verifying" @tap="handleHeroAction">
          <text class="verify-primary-button__text">{{ heroButtonText }}</text>
          <view class="verify-primary-button__icon">
            <MarketIcon name="scan" class="verify-primary-button__icon-svg" />
          </view>
        </button>
      </section>

      <section class="verify-section">
        <view class="verify-section__head">
          <view>
            <text class="verify-section__eyebrow">UPLOAD</text>
            <text class="verify-section__title">上传实拍图</text>
          </view>
          <text class="verify-section__link">{{ isLoggedIn ? `还可补 ${remainingCount} 张` : '登录后上传' }}</text>
        </view>

        <view class="verify-upload-grid">
          <view
            v-for="item in uploadCards"
            :key="item.key"
            class="verify-upload-card"
            :class="{ 'verify-upload-card--filled': !!item.image }"
            @tap="handleGuideTap(!!item.image)"
          >
            <image v-if="item.image" class="verify-upload-card__image" :src="item.image.path" mode="aspectFill" />
            <view v-else class="verify-upload-card__icon">
              <MarketIcon
                :name="item.key === 'label' ? 'tag' : item.key === 'insole' ? 'insole' : item.key === 'midsole' ? 'midsole' : 'zoom'"
                class="verify-upload-card__icon-svg"
              />
            </view>
            <view class="verify-upload-card__shade" :class="{ 'verify-upload-card__shade--static': !item.image }" />
            <view class="verify-upload-card__meta">
              <text class="verify-upload-card__label">{{ item.label }}</text>
              <text class="verify-upload-card__hint">{{ item.hint }}</text>
            </view>
            <text v-if="item.image" class="verify-upload-card__remove" @tap.stop="removeImage(item.image.path)">移除</text>
          </view>
        </view>
      </section>

      <view v-if="errorMessage" class="verify-alert">{{ errorMessage }}</view>

      <VerifyResultShowcase
        v-if="result"
        :result="result"
        :result-facts="resultFacts"
        :feature-bars="featureBars"
        :candidate-cards="candidateCards"
        :insight-groups="insightGroups"
      />

      <VerifyStaticShowcase @faq="openFaq" @publish="openPublish" />
    </view>
    <AppFloatingLayer />
  </view>
</template>

<style scoped src="./verify.scss" lang="scss"></style>

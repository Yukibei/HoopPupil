<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { useAuthStore } from '../../store/auth'
import { MARKET_PAGE_ROUTES } from '../../utils/pageRoutes'
import { resolveDisplayImageUrl } from '../../utils/media/display'
import { marketFallbackLocalImage } from '../../utils/media/localGallery'
import type { MarketPublishAgentDraftQuery } from '../../utils/market'
import {
  resolveMpTopBarOffsetVars,
  resolveMpTopBarRightVars
} from '../../utils/topbar'
import { usePublishShoePage } from '../../hooks/market/usePublishShoePage'

const authStore = useAuthStore()
const imagePreviewFailures = ref<Record<string, boolean>>({})
const {
  formState,
  uploading,
  submitting,
  prefillLabel,
  uploadedImages,
  isLoggedIn,
  remainingImageCount,
  brandOptions,
  conditionOptions,
  openLogin,
  chooseImages,
  removeImage,
  handlePageLoad,
  submit
} = usePublishShoePage()

const displayBrandOptions = computed(() => brandOptions.value.slice(0, 4))
const displaySizeOptions = computed(() => {
  const baseOptions = ['9.0', '9.5', '10.0', '10.5']
  return formState.size && !baseOptions.includes(formState.size)
    ? [formState.size, ...baseOptions.slice(0, 3)]
    : baseOptions
})
const imageSlots = computed(() => {
  const filled = uploadedImages.value.slice(0, 4).map((item) => ({
    key: item.url,
    url: item.url,
    displayUrl: item.displayUrl || resolveDisplayImageUrl(item.url, marketFallbackLocalImage)
  }))
  const placeholders = Array.from({ length: Math.max(0, 4 - uploadedImages.value.length) }, (_, index) => ({
    key: `placeholder-${index}`,
    url: '',
    displayUrl: ''
  }))
  return [...filled, ...placeholders]
})

watch(
  () => uploadedImages.value.map((item) => item.url).join('|'),
  () => {
    const nextUrls = new Set(uploadedImages.value.map((item) => item.url))
    imagePreviewFailures.value = Object.fromEntries(
      Object.entries(imagePreviewFailures.value).filter(([url, failed]) => failed && nextUrls.has(url))
    )
  }
)

const markImagePreviewFailed = (url: string) => {
  imagePreviewFailures.value = {
    ...imagePreviewFailures.value,
    [url]: true
  }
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

const handleTopAction = () => {
  if (!isLoggedIn.value) {
    openLogin()
    return
  }

  void submit()
}

const handlePrimaryAction = () => {
  if (!isLoggedIn.value) {
    openLogin()
    return
  }

  void submit()
}

const setSize = (value: string) => {
  formState.size = value
}

const resolvePublishSafeTopStyle = (): Record<string, string> => {
  try {
    const statusBarHeight = Number(uni.getSystemInfoSync().statusBarHeight || 0)
    return statusBarHeight > 0
      ? { '--market-publish-runtime-safe-top': `${statusBarHeight}px` }
      : {}
  } catch {
    return {}
  }
}

const publishPageStyle = resolvePublishSafeTopStyle()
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

onLoad((query) => {
  handlePageLoad(query as MarketPublishAgentDraftQuery)
})
</script>

<template>
  <view class="publish-page" :style="publishPageStyle">
    <header class="publish-topbar" :style="topBarStyle">
      <view class="publish-topbar__side">
        <view class="publish-topbar__back" @tap="goBack">
          <text class="publish-topbar__icon">×</text>
        </view>
      </view>
      <view class="publish-topbar__center">
        <text class="publish-topbar__eyebrow">MARKET</text>
        <text class="publish-topbar__title">发布出售</text>
      </view>
      <view class="publish-topbar__side publish-topbar__side--action">
        <view class="publish-topbar__action-pill" @tap="handleTopAction">
          <text class="publish-topbar__action">{{ isLoggedIn ? '下一步' : '登录' }}</text>
        </view>
      </view>
    </header>

    <view class="publish-main">
      <view class="publish-progress">
        <view class="publish-progress__steps">
          <text class="publish-progress__step publish-progress__step--muted">1. 图片</text>
          <view class="publish-progress__line" />
          <text class="publish-progress__step publish-progress__step--muted">2. 详情</text>
          <view class="publish-progress__line" />
          <text class="publish-progress__step publish-progress__step--active">3. 预览</text>
        </view>
        <view class="publish-progress__bar">
          <view class="publish-progress__bar-fill" />
        </view>
      </view>

      <view v-if="prefillLabel" class="publish-agent-draft">
        <view class="publish-agent-draft__mark">
          <text>AI</text>
        </view>
        <view class="publish-agent-draft__copy">
          <text class="publish-agent-draft__title">小龙虾已创建出售草稿</text>
          <text class="publish-agent-draft__desc">{{ prefillLabel }}，图片上传和最终发布仍由你确认。</text>
        </view>
      </view>

      <section class="publish-upload">
        <view class="publish-upload__hero" @tap="isLoggedIn ? chooseImages() : openLogin()">
          <view class="publish-upload__hero-shell">
            <view class="publish-upload__camera">
              <view class="publish-upload__camera-top" />
              <view class="publish-upload__camera-body">
                <view class="publish-upload__camera-lens" />
              </view>
            </view>
          </view>
          <text class="publish-upload__hero-title">{{ uploading ? '上传中...' : '上传商品图' }}</text>
          <text class="publish-upload__hero-note">最多展示 4 张，当前还可添加 {{ remainingImageCount }} 张</text>
        </view>

        <view class="publish-upload__thumbs">
          <view
            v-for="slot in imageSlots"
            :key="slot.key || slot.url"
            class="publish-upload__thumb"
            :class="{ 'publish-upload__thumb--filled': !!slot.url }"
            @tap="slot.url ? removeImage(slot.url) : (isLoggedIn ? chooseImages() : openLogin())"
          >
            <image
              v-if="slot.url && !imagePreviewFailures[slot.url]"
              class="publish-upload__thumb-image"
              :src="slot.displayUrl"
              mode="aspectFill"
              @error="markImagePreviewFailed(slot.url)"
            />
            <view v-else-if="slot.url" class="publish-upload__thumb-fallback">
              <text>图片未加载</text>
            </view>
            <text v-else class="publish-upload__thumb-icon">▣</text>
          </view>
        </view>
      </section>

      <section class="publish-card">
        <view class="publish-card__head">
          <view class="publish-card__accent" />
          <text class="publish-card__title">基本信息</text>
        </view>

        <view class="publish-field-group">
          <text class="publish-field-group__label">商品标题</text>
          <input
            v-model.trim="formState.shoeName"
            class="publish-input"
            type="text"
            placeholder="输入品牌、型号、配色"
          />
        </view>

        <view class="publish-select-row">
          <text class="publish-select-row__label">选择类目</text>
          <view class="publish-select-row__value">
            <text>{{ brandOptions.find((item) => item.value === formState.brand)?.label || '篮球鞋' }}</text>
            <text class="publish-select-row__arrow">›</text>
          </view>
        </view>

        <view class="publish-chip-row">
          <text
            v-for="item in displayBrandOptions"
            :key="item.value"
            class="publish-chip"
            :class="{ 'publish-chip--active': formState.brand === item.value }"
            @tap="formState.brand = item.value"
          >
            {{ item.label }}
          </text>
        </view>
      </section>

      <section class="publish-card">
        <view class="publish-card__head">
          <view class="publish-card__accent" />
          <text class="publish-card__title">商品详情</text>
        </view>

        <view class="publish-field-group">
          <text class="publish-field-group__label">尺码选择 (US)</text>
          <view class="publish-size-grid">
            <view
              v-for="item in displaySizeOptions"
              :key="item"
              class="publish-size-option"
              :class="{ 'publish-size-option--active': formState.size === item }"
              @tap="setSize(item)"
            >
              {{ item }}
            </view>
          </view>
        </view>

        <view class="publish-field-group">
          <text class="publish-field-group__label">成色描述</text>
          <textarea
            v-model="formState.description"
            class="publish-textarea"
            maxlength="400"
            placeholder="描述使用痕迹、瑕疵、原盒情况等..."
          />
        </view>

        <view class="publish-chip-row publish-chip-row--condition">
          <text
            v-for="item in conditionOptions"
            :key="item.value"
            class="publish-chip publish-chip--small"
            :class="{ 'publish-chip--active': formState.condition === item.value }"
            @tap="formState.condition = item.value"
          >
            {{ item.label }}
          </text>
        </view>
      </section>

      <section class="publish-card">
        <view class="publish-card__head">
          <view class="publish-card__accent" />
          <text class="publish-card__title">价格与物流</text>
        </view>

        <view class="publish-price-grid">
          <view class="publish-field-group publish-field-group--compact">
            <text class="publish-field-group__label">售价 (¥)</text>
            <input v-model.trim="formState.price" class="publish-input publish-input--price" type="digit" placeholder="0.00" />
          </view>

          <view class="publish-field-group publish-field-group--compact">
            <text class="publish-field-group__label">运费</text>
            <view class="publish-select-row publish-select-row--compact">
              <text class="publish-select-row__label publish-select-row__label--strong">顺丰到付</text>
              <text class="publish-select-row__arrow">‹›</text>
            </view>
          </view>
        </view>
      </section>

      <section class="publish-trust">
        <view class="publish-trust__icon-shell">
          <text class="publish-trust__icon">✓</text>
        </view>
        <view class="publish-trust__copy">
          <text class="publish-trust__title">智瞳鉴定</text>
          <text class="publish-trust__desc">智瞳鉴定确保每一件商品均为正品</text>
        </view>
      </section>
    </view>

    <footer class="publish-footer">
      <button class="publish-footer__button" :loading="submitting" @tap="handlePrimaryAction">
        {{ !isLoggedIn ? '去登录后发布' : submitting ? '发布中...' : '立即发布' }}
      </button>
    </footer>
  </view>
</template>

<style scoped src="./publish.scss" lang="scss"></style>

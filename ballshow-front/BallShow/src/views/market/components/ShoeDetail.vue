<template>
  <el-dialog
    v-model="visible"
    class="shoe-detail-dialog"
    header-class="shoe-detail-dialog__header"
    :title="shoe?.shoeName || '球鞋详情'"
    width="820px"
    destroy-on-close
    @opened="onOpened"
  >
    <template v-if="shoe">
      <div class="detail-layout">
        <div class="detail-gallery">
          <el-carousel
            v-if="imageList.length"
            height="340px"
            indicator-position="outside"
            @change="handleGalleryChange"
          >
            <el-carousel-item
              v-for="(img, idx) in imageList"
              :key="`${shoe.shoeId || 'shoe'}-${idx}`"
            >
              <el-image :src="img" fit="contain" class="gallery-img" />
            </el-carousel-item>
          </el-carousel>

          <div v-else class="gallery-empty">
            <el-icon :size="56"><Goods /></el-icon>
            <span>暂无图片</span>
          </div>

          <div class="gallery-tool-row">
            <div class="gallery-tool-hint">点击保存预览图片</div>
            <div class="toy-camera-container">
              <button
                type="button"
                class="toy-camera-wrapper"
                :class="{ 'is-printing': cameraTriggered }"
                title="保存当前展示图"
                @click="handleSaveCurrentImage"
              >
                <div class="toy-camera-body">
                  <div class="toy-camera-button"></div>
                  <div class="toy-camera-lens"></div>
                  <div class="toy-camera-photo">
                    <div class="photo-image" :style="cameraPreviewStyle"></div>
                    <div class="photo-text"></div>
                    <div class="photo-text photo-text--short"></div>
                  </div>
                </div>
                <div class="toy-camera-shadow"></div>
              </button>
            </div>
          </div>
        </div>

        <div class="detail-info">
          <div class="info-brand">{{ shoe.brand }}</div>
          <div class="info-name">{{ shoe.shoeName }}</div>

          <div class="info-price-row">
            <span class="info-price">
              <span class="price-sym">¥</span>
              <em>{{ shoe.price }}</em>
            </span>
            <span
              v-if="shoe.originalPrice && shoe.originalPrice > shoe.price"
              class="info-orig"
            >
              ¥{{ shoe.originalPrice }}
            </span>
          </div>

          <div class="info-actions">
            <span class="fav-btn" @click="handleToggleFav">
              <el-icon
                :size="18"
                :color="isFavorited ? 'var(--bs-error, #f56c6c)' : 'var(--bs-text-tertiary)'"
              >
                <Star />
              </el-icon>
              <span>{{ favCount }}</span>
            </span>

            <span v-if="avgRating > 0" class="rating-wrap">
              <el-rate :model-value="avgRating" disabled allow-half :size="14" />
              <span class="rating-num">{{ avgRating }}</span>
            </span>
          </div>

          <el-divider />

          <el-descriptions :column="1" size="small">
            <el-descriptions-item label="型号">{{ shoe.model || '-' }}</el-descriptions-item>
            <el-descriptions-item label="尺码">{{ shoe.size || '-' }}</el-descriptions-item>
            <el-descriptions-item label="配色">{{ shoe.color || '-' }}</el-descriptions-item>
            <el-descriptions-item label="成色">
              <el-tag :type="conditionType" size="small">{{ conditionLabel }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="浏览">{{ shoe.viewCount || 0 }} 次</el-descriptions-item>
          </el-descriptions>

          <el-divider />

          <div v-if="shoe.description" class="info-desc">{{ shoe.description }}</div>

          <el-input
            v-model="deliveryAddress"
            placeholder="选填：收货地址，创建交易时会一并带给卖家"
            class="address-input"
            aria-label="收货地址"
            maxlength="256"
            show-word-limit
          />

          <button
            type="button"
            class="buy-btn golden-button"
            data-agent-key="buy-shoe"
            @click="handleBuy"
          >
            <span class="golden-text">立即购买</span>
          </button>
        </div>
      </div>

      <section class="detail-trend" aria-label="球鞋成交价格走势">
        <PriceTrend :shoe-id="shoe.shoeId" />
      </section>

      <div v-if="sellerInfo.nickName" class="seller-card">
        <el-avatar :src="sellerInfo.avatar" :size="44" />
        <div class="seller-body">
          <div class="seller-name">{{ sellerInfo.nickName }}</div>
          <div class="seller-stat">在售 {{ sellerInfo.onSaleCount || 0 }} 件</div>
        </div>
      </div>

      <div v-if="reviewList.length" class="review-section">
        <h4 class="section-head">买家评价 ({{ reviewList.length }})</h4>
        <div v-for="review in reviewList" :key="review.reviewId" class="review-item">
          <div class="review-top">
            <el-avatar :src="review.avatar" :size="28" />
            <span class="review-user">{{ review.userName || '匿名' }}</span>
            <el-rate :model-value="review.rating" disabled :size="12" />
            <span class="review-time">{{ review.createTime }}</span>
          </div>

          <div v-if="review.content" class="review-body">{{ review.content }}</div>

          <div v-if="review.images" class="review-imgs">
            <el-image
              v-for="(img, idx) in review.images.split(',').filter(Boolean)"
              :key="idx"
              :src="img"
              :preview-src-list="review.images.split(',').filter(Boolean)"
              class="review-thumb"
              fit="cover"
            />
          </div>
        </div>
      </div>
    </template>

    <PaymentDialog
      v-model="paymentVisible"
      :trade="paymentTrade"
      @success="handlePaymentSuccess"
    />
  </el-dialog>
</template>

<script setup>
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { Goods, Star } from '@element-plus/icons-vue'
import PaymentDialog from './PaymentDialog.vue'
import PriceTrend from './PriceTrend.vue'
import {
  addTrade,
  checkShoeFavorite,
  getAvgRating,
  getFavoriteCount,
  getSellerInfo,
  getTradeToken,
  listReviews,
  toggleShoeFavorite
} from '@/api/market/shoe'
import { getResourceUrl } from '@/utils/common'
import { CONDITION_MAP } from '../constants'

const { proxy } = getCurrentInstance()

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  shoe: { type: Object, default: null }
})

const emit = defineEmits(['update:modelValue', 'traded'])

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const conditionLabel = computed(() => CONDITION_MAP[props.shoe?.condition]?.label || '全新')
const conditionType = computed(() => CONDITION_MAP[props.shoe?.condition]?.type || 'success')

const imageList = computed(() => {
  const list = []

  if (props.shoe?.coverImg) {
    list.push(props.shoe.coverImg)
  }

  if (props.shoe?.images) {
    props.shoe.images
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .forEach((url) => {
        if (!list.includes(url)) {
          list.push(url)
        }
      })
  }

  return list
})

const currentImageIndex = ref(0)
const cameraTriggered = ref(false)
const isFavorited = ref(false)
const favCount = ref(0)
const sellerInfo = ref({})
const reviewList = ref([])
const avgRating = ref(0)
const deliveryAddress = ref('')
const paymentVisible = ref(false)
const paymentTrade = ref(null)

const resolvedCurrentImage = computed(() => {
  const target = imageList.value[currentImageIndex.value] || imageList.value[0] || ''
  return resolveImageUrl(target)
})

const cameraPreviewStyle = computed(() =>
  resolvedCurrentImage.value
    ? {
        backgroundImage: `url("${resolvedCurrentImage.value}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }
    : {}
)

let cameraTimer = 0

watch(
  () => props.shoe?.shoeId,
  () => {
    currentImageIndex.value = 0
    cameraTriggered.value = false
    deliveryAddress.value = ''
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  window.clearTimeout(cameraTimer)
})

function resolveImageUrl(url) {
  if (!url) return ''
  if (/^(blob:|data:|https?:\/\/)/i.test(url)) return url
  return getResourceUrl(url)
}

function resolveDownloadFileName(url) {
  const baseName = String(props.shoe?.shoeName || 'shoe')
    .replace(/[\\/:*?"<>|]+/g, '_')
    .trim() || 'shoe'
  const cleanUrl = url.split('?')[0]
  const extMatch = cleanUrl.match(/\.([a-zA-Z0-9]+)$/)
  const ext = extMatch?.[1] || 'png'
  return `${baseName}_${currentImageIndex.value + 1}.${ext}`
}

function triggerCameraPrint() {
  window.clearTimeout(cameraTimer)
  cameraTriggered.value = false

  void nextTick(() => {
    cameraTriggered.value = true
    cameraTimer = window.setTimeout(() => {
      cameraTriggered.value = false
    }, 820)
  })
}

async function loadFavState() {
  if (!props.shoe?.shoeId) return

  try {
    const [checkRes, countRes] = await Promise.all([
      checkShoeFavorite(props.shoe.shoeId),
      getFavoriteCount(props.shoe.shoeId)
    ])

    isFavorited.value = checkRes.data?.favorited || false
    favCount.value = typeof countRes.data === 'number' ? countRes.data : 0
  } catch {}
}

function handleToggleFav() {
  if (!props.shoe?.shoeId) return

  toggleShoeFavorite(props.shoe.shoeId)
    .then((res) => {
      isFavorited.value = res.data?.favorited || false
      favCount.value = Math.max(0, favCount.value + (isFavorited.value ? 1 : -1))
    })
    .catch(() => {})
}

async function loadSellerInfo() {
  if (!props.shoe?.sellerId) return

  try {
    const res = await getSellerInfo(props.shoe.sellerId)
    sellerInfo.value = res.data || {}
  } catch {}
}

async function loadReviews() {
  if (!props.shoe?.shoeId) return

  try {
    const [listRes, ratingRes] = await Promise.all([
      listReviews(props.shoe.shoeId),
      getAvgRating(props.shoe.shoeId)
    ])

    reviewList.value = listRes.data || []
    avgRating.value = typeof ratingRes.data === 'number' ? ratingRes.data : 0
  } catch {}
}

function onOpened() {
  currentImageIndex.value = 0
  void loadFavState()
  void loadSellerInfo()
  void loadReviews()
}

function handleGalleryChange(index) {
  currentImageIndex.value = index
}

async function handleSaveCurrentImage() {
  const target = resolvedCurrentImage.value

  if (!target) {
    proxy?.$modal?.msgWarning?.('当前没有可保存的图片')
    return
  }

  triggerCameraPrint()

  const fileName = resolveDownloadFileName(target)

  try {
    const response = await fetch(target, { credentials: 'include' })
    if (!response.ok) {
      throw new Error(`download failed: ${response.status}`)
    }

    const blob = await response.blob()
    const objectUrl = window.URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = objectUrl
    anchor.download = fileName
    anchor.click()
    window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 1000)
    proxy?.$modal?.msgSuccess?.('已开始保存当前球鞋图片')
  } catch {
    const anchor = document.createElement('a')
    anchor.href = target
    anchor.download = fileName
    anchor.target = '_blank'
    anchor.rel = 'noopener noreferrer'
    anchor.click()
    proxy?.$modal?.msgSuccess?.('已为你打开图片下载')
  }
}

function handleBuy() {
  if (!props.shoe?.shoeId) return

  proxy.$modal
    .confirm('确认购买此球鞋吗？将创建交易订单。')
    .then(() => getTradeToken())
    .then((tokenRes) =>
      addTrade(
        {
          shoeId: props.shoe.shoeId,
          price: props.shoe.price,
          address: deliveryAddress.value
        },
        tokenRes.token
      )
    )
    .then((res) => {
      paymentTrade.value = {
        ...(res.data || {}),
        shoeName: props.shoe?.shoeName,
        price: props.shoe?.price
      }
      paymentVisible.value = true
      emit('traded')
    })
    .catch(() => {})
}

function handlePaymentSuccess() {
  emit('traded')
}
</script>

<style scoped src="./shoe-detail.scss"></style>

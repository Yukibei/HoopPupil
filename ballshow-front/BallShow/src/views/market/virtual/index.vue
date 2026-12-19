<template>
  <main :class="['virtual-store', { 'is-ready': ready }]">
    <canvas ref="canvasRef" class="virtual-store__canvas" tabindex="0" aria-label="篮途三维虚拟商城"></canvas>

    <label class="product-finder">
      <span>快速查找商品</span>
      <select data-agent-key="virtual-store-product" data-agent-options-limit="64" aria-label="选择要查看的商品" v-model="selectedCatalogProduct" @change="openCatalogProduct">
        <option value="">选择商品</option>
        <option v-for="product in catalogProducts" :key="`${product.type}:${product.index}`" :value="`${product.type}:${product.index}`">{{ product.name }} · ¥{{ product.price }}</option>
      </select>
    </label>

    <header class="brand" aria-label="篮途">
      <img class="brand__logo" src="/favicon.ico" alt="篮途虚拟商城" />
      <span class="brand__name">篮途</span>
      <span class="brand__subtitle">VIRTUAL STORE</span>
    </header>

    <button :class="['bag', { 'bag--bump': bagBump }]" type="button" aria-label="订单" @click="toggleBag">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>
      <i :class="{ 'has-items': bagCount > 0 }">{{ bagCount }}</i>
    </button>

    <div v-if="bagOpen" class="bag-popover">
      <strong>我的订单</strong>
      <span v-if="!storeOrders.length">暂无商城订单</span>
      <div v-for="order in storeOrders" :key="order.orderNo" class="bag-order">
        <span>{{ order.productName }} × {{ order.quantity }}<small>{{ order.size || '均码' }} · ¥{{ order.amount }}</small></span>
        <button v-if="order.orderStatus === 0" type="button" @click="payOrder(order)">去支付</button>
        <em>{{ order.orderStatus === 1 ? '已支付' : order.orderStatus === 2 ? '已关闭' : '待支付' }}</em>
      </div>
    </div>

    <nav class="tabs" aria-label="商城区域">
      <span class="tabs__pill" :style="pillStyle"></span>
      <button v-for="tab in tabs" :key="tab.key" :ref="el => setTabRef(el, tab.key)"
        :class="['tabs__tab', { active: activeTab === tab.key }]" type="button"
        @click="changeView(tab.key)">{{ tab.label }}</button>
      <span class="tabs__divider"></span>
      <button class="tabs__info" type="button" aria-label="商城信息">i</button>
    </nav>

    <div v-if="captionVisible" class="caption" :style="captionStyle">
      <strong>{{ selectedJacket.name }}</strong><span>¥{{ selectedJacket.price }}</span>
    </div>

    <button v-if="arrowsVisible" class="arrow arrow--prev" type="button" aria-label="上一件" @click="scene?.step(-1)">
      <svg viewBox="0 0 16 16"><path d="m10 3-5 5 5 5"/></svg>
    </button>
    <button v-if="arrowsVisible" class="arrow arrow--next" type="button" aria-label="下一件" @click="scene?.step(1)">
      <svg viewBox="0 0 16 16"><path d="m6 3 5 5-5 5"/></svg>
    </button>

    <aside :class="['product-card', { 'product-card--open': Boolean(activeProduct), 'product-card--sheet': isPhone }]" aria-live="polite">
      <button class="product-card__close" type="button" aria-label="关闭商品详情" @click="closeProduct">×</button>
      <span class="product-card__category">{{ activeProduct?.category }}</span>
      <h2>{{ activeProduct?.name }}</h2>
      <strong class="product-card__price">¥{{ activeProduct?.price }}</strong>
      <p class="product-card__color">颜色：{{ activeProduct?.color }}</p>
      <template v-if="activeProduct?.sizes?.length">
        <label class="product-card__label">选择尺码</label>
        <div class="sizes" role="radiogroup" aria-label="选择尺码">
          <button v-for="size in activeProduct.sizes" :key="size" :data-agent-key="`virtual-store-size-${size}`"
            :value="size"
            :class="{ selected: selectedSize === size }" type="button" role="radio"
            :aria-checked="selectedSize === size" @click="selectedSize = size">{{ size }}</button>
        </div>
      </template>
      <div class="quantity"><span>数量</span><div class="stepper">
        <button type="button" aria-label="减少数量" @click="quantity = Math.max(1, quantity - 1)">−</button>
        <input v-model.number="quantity" data-agent-key="virtual-store-quantity" type="number"
          aria-label="商品数量" min="1" max="9" step="1"
          @change="quantity = Math.min(9, Math.max(1, Number(quantity) || 1))" />
        <button type="button" aria-label="增加数量" @click="quantity = Math.min(9, quantity + 1)">＋</button>
      </div></div>
      <button data-agent-key="virtual-store-create-order" :class="['add-button', { added }]" type="button"
        :disabled="submittingOrder" @click="addToBag">{{ submittingOrder ? '正在创建订单…' : added ? '订单已创建 ✓' : '提交订单' }}</button>
    </aside>

    <el-dialog v-model="paymentVisible" title="商城订单" width="420px" append-to-body>
      <div v-if="paymentOrder" class="store-payment">
        <strong>{{ paymentOrder.productName }}</strong>
        <span>{{ paymentOrder.size || '均码' }} · {{ paymentOrder.quantity }} 件</span>
        <span>收货信息：{{ paymentOrder.address }}</span>
        <b>¥{{ paymentOrder.amount }}</b>
        <el-tag :type="paymentOrder.orderStatus === 1 ? 'success' : 'warning'">{{ paymentOrder.orderStatus === 1 ? '已支付' : '待支付' }}</el-tag>
      </div>
      <template #footer>
        <el-button @click="paymentVisible = false">关闭</el-button>
        <el-button v-if="paymentOrder?.orderStatus === 0" type="primary" :loading="payingOrder" @click="confirmPay">模拟支付并写回订单</el-button>
      </template>
    </el-dialog>

    <button class="bs-back-button store-back" type="button" aria-label="返回商城" title="返回商城" @click="router.push('/market')">
      <span class="bs-back-button-box">
        <span class="bs-back-button-elem">
          <svg viewBox="0 0 46 40" xmlns="http://www.w3.org/2000/svg">
            <path d="M46 20.038c0-.7-.3-1.5-.8-2.1l-16-17c-1.1-1-3.2-1.4-4.4-.3-1.2 1.1-1.2 3.3 0 4.4l11.3 11.9H3c-1.7 0-3 1.3-3 3s1.3 3 3 3h33.1l-11.3 11.9c-1 1-1.2 3.3 0 4.4 1.2 1.1 3.3.8 4.4-.3l16-17c.5-.5.8-1.1.8-1.9z"></path>
          </svg>
        </span>
        <span class="bs-back-button-elem">
          <svg viewBox="0 0 46 40">
            <path d="M46 20.038c0-.7-.3-1.5-.8-2.1l-16-17c-1.1-1-3.2-1.4-4.4-.3-1.2 1.1-1.2 3.3 0 4.4l11.3 11.9H3c-1.7 0-3 1.3-3 3s1.3 3 3 3h33.1l-11.3 11.9c-1 1-1.2 3.3 0 4.4 1.2 1.1 3.3.8 4.4-.3l16-17c.5-.5.8-1.1.8-1.9z"></path>
          </svg>
        </span>
      </span>
    </button>
    <div v-if="ghostVisible" class="product-ghost" :style="ghostStyle"></div>
  </main>
</template>

<script setup>
import { computed, getCurrentInstance, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { createVirtualStoreScene } from './scene'
import { jackets, jacketCrops, wallProducts } from './catalog'
import { getStoreCatalog } from '@/api/market/store'
import { useStoreOrders } from './useStoreOrders'
import './virtual-store.scss'

const tabs = [
  { key: 'store', label: 'Store' }, { key: 'clothing', label: 'Clothing' },
  { key: 'caps', label: 'Caps' }, { key: 'bags', label: 'Bags' }, { key: 'shoes', label: 'Shoes' }
]
const router = useRouter()
const { proxy } = getCurrentInstance()
const canvasRef = ref(null)
const ready = ref(false)
const activeTab = ref('store')
const focusedIndex = ref(4)
const activeProduct = ref(null)
const selectedSize = ref('M')
const quantity = ref(1)
const bagBump = ref(false)
const {
  bagCount, bagOpen, storeOrders, paymentOrder, paymentVisible, payingOrder, submittingOrder,
  refreshStoreOrders, createOrder, toggleBag, payOrder, confirmPay
} = useStoreOrders(proxy?.$modal)
const added = ref(false)
const ghostVisible = ref(false)
const isPhone = ref(window.innerWidth <= 820)
const tabRefs = new Map()
const pillStyle = ref({})
const captionVisible = ref(false)
const captionStyle = ref({})
const selectedJacket = computed(() => jackets[focusedIndex.value])
const catalogProducts = computed(() => [
  ...jackets.map((product, index) => ({ ...product, type: 'jacket', index })),
  ...Object.entries(wallProducts).flatMap(([type, products]) => products.map((product, index) => ({ ...product, type, index })))
])
const selectedCatalogProduct = ref('')
const arrowsVisible = computed(() => Boolean(activeProduct.value))
const ghostStyle = ref({})
let scene
let addTimer
let bagTimer
let previousBodyOverflow
let resizeListener

function applyStoreCatalog(items) {
  const index = new Map(items.map(product => [`${product.type}:${product.index}`, product]))
  jackets.forEach((product, itemIndex) => Object.assign(product, index.get(`jacket:${itemIndex}`)))
  Object.entries(wallProducts).forEach(([type, products]) => {
    products.forEach((product, itemIndex) => Object.assign(product, index.get(`${type}:${itemIndex}`)))
  })
}

function setTabRef(element, key) {
  if (element) tabRefs.set(key, element)
}
function updatePill() {
  nextTick(() => {
    const active = tabRefs.get(activeTab.value)
    const nav = active?.parentElement
    if (!active || !nav) return
    const tab = active.getBoundingClientRect()
    const parent = nav.getBoundingClientRect()
    const range = document.createRange()
    range.selectNodeContents(active)
    const unit = Number.parseFloat(getComputedStyle(document.querySelector('.virtual-store')).getPropertyValue('--u'))
    const width = Math.min(range.getBoundingClientRect().width + 43 * unit, tab.width + 6)
    pillStyle.value = { width: `${width}px`, transform: `translateX(${tab.left - parent.left + (tab.width - width) / 2}px)` }
  })
}
function openCatalogProduct(event) {
  const [type, index] = event.target.value.split(':')
  if (type && Number.isInteger(Number(index))) scene?.openProduct(type, Number(index))
  selectedCatalogProduct.value = ''
}
function changeView(view) {
  activeTab.value = view
  activeProduct.value = null
  captionVisible.value = false
  scene?.setView(view)
  updatePill()
}
function closeProduct() {
  activeProduct.value = null
  scene?.closeProduct()
  captionVisible.value = false
}
function receiveProduct({ type, product, index }) {
  activeProduct.value = { ...product, type, index }
  selectedSize.value = product.sizes?.[Math.floor((product.sizes.length - 1) / 2)] || ''
  quantity.value = 1
  captionVisible.value = false
}
function receiveState({ view, wall, index, closeProduct: closed }) {
  activeTab.value = view === 'item' ? wall : view
  if (closed) activeProduct.value = null
  if (index !== undefined) focusedIndex.value = index
  if (closed) captionVisible.value = false
  updatePill()
}

function receiveOverlay({ visible, left, top }) {
  captionVisible.value = visible
  if (visible) captionStyle.value = { left: `${left}px`, top: `${top}px` }
}
async function addToBag() {
  if (!activeProduct.value || submittingOrder.value) return
  const product = activeProduct.value
  if (product.sizes?.length && !selectedSize.value) {
    proxy?.$modal?.msgWarning?.('请先选择尺码')
    return
  }
  let order
  try {
    order = await createOrder(product, selectedSize.value, quantity.value)
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') proxy?.$modal?.msgError?.(error?.message || '订单创建失败')
    return
  }
  if (!order) return
  const bag = document.querySelector('.bag')
  const rect = bag?.getBoundingClientRect()
  const startX = window.innerWidth * (isPhone.value ? 0.5 : 0.43)
  const startY = window.innerHeight * (isPhone.value ? 0.42 : 0.47)
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && rect) {
    try {
      const imageUrl = await makeProductImage(product)
      ghostStyle.value = { left: `${startX}px`, top: `${startY}px`, backgroundImage: `url(${imageUrl})`, '--fly-x': `${rect.left + rect.width / 2 - startX}px`, '--fly-y': `${rect.top + rect.height / 2 - startY}px` }
      ghostVisible.value = true
      window.setTimeout(() => { ghostVisible.value = false; bagCount.value += order.quantity; bumpBag() }, 820)
    } catch {
      bagCount.value += order.quantity
      bumpBag()
    }
  } else { bagCount.value += order.quantity; bumpBag() }
  added.value = true
  paymentOrder.value = order
  paymentVisible.value = true
  window.clearTimeout(addTimer)
  addTimer = window.setTimeout(() => { added.value = false }, 1600)
}
function bumpBag() {
  bagBump.value = true
  window.clearTimeout(bagTimer)
  bagTimer = window.setTimeout(() => { bagBump.value = false }, 380)
}
async function makeProductImage(product) {
  const type = product.type
  const image = new Image()
  image.src = type === 'jacket' ? '/market/virtual/assets/front.webp' : '/market/virtual/assets/walls.webp'
  const box = type === 'jacket' ? jacketCrops[product.index][1] : wallProducts[type][product.index].box
  const canvas = document.createElement('canvas')
  canvas.width = box[2]
  canvas.height = box[3]
  const context = canvas.getContext('2d')
  if (!image.complete || !image.naturalWidth) await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject })
  context.drawImage(image, ...box, 0, 0, box[2], box[3])
  return canvas.toDataURL('image/png')
}
onMounted(async () => {
  previousBodyOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  const scaleUnit = () => {
    const width = window.innerWidth
    const height = window.innerHeight
    const unit = width <= 820 ? Math.max(.82, Math.min(1, width / 430)) : Math.max(.62, Math.min(1.45, width / 1440, height / 900))
    document.querySelector('.virtual-store')?.style.setProperty('--u', `${unit}px`)
  }
  resizeListener = () => { isPhone.value = window.innerWidth <= 820; scaleUnit(); updatePill() }
  window.addEventListener('resize', resizeListener)
  scaleUnit()
  try {
    void getStoreCatalog()
      .then(catalog => applyStoreCatalog(catalog.data || []))
      .catch(error => console.warn('商品目录暂不可用，使用页面商品信息', error))
    void refreshStoreOrders().catch(() => {})
    scene = await createVirtualStoreScene(canvasRef.value, receiveProduct, receiveState, receiveOverlay)
  } catch (error) {
    console.error('虚拟商城初始化失败', error)
  } finally { ready.value = true }
  updatePill()
})
onUnmounted(() => {
  scene?.dispose()
  window.removeEventListener('resize', resizeListener)
  window.clearTimeout(addTimer)
  window.clearTimeout(bagTimer)
  document.body.style.overflow = previousBodyOverflow || ''
})
</script>

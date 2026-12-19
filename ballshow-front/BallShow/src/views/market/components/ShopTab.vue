<template>
  <div class="shop-tab">
    <!-- 居中浮动标签搜索框 -->
    <div class="search-row">
      <div class="input-group">
        <input
          v-model="keyword"
          required
          type="text"
          name="marketKeyword"
          autocomplete="off"
          class="floating-input"
          @keyup.enter="handleQuery"
        />
        <label class="user-label">搜索球鞋名称、品牌、型号</label>
        <button
          v-if="keyword"
          type="button"
          class="clear-btn"
          @click="keyword = ''; handleQuery()"
        >
          清空
        </button>
      </div>
    </div>

    <!-- 品牌胶囊 -->
    <div class="capsule-row">
      <button :class="['capsule', { active: !brandFilter.length }]" @click="clearBrand">
        <span>全部</span>
      </button>
      <button
        v-for="b in BRANDS" :key="b"
        :class="['capsule', { active: brandFilter.includes(b) }]"
        @click="toggleBrand(b)"
      >
        <span>{{ b }}</span>
      </button>
    </div>

    <!-- 筛选栏 -->
    <div class="filter-bar">
      <div class="filter-box filter-box--glow filter-box--size">
        <span class="filter-title">尺码</span>
        <el-select v-model="sizeFilter" clearable placeholder="请选择" class="filter-control" @change="handleQuery">
          <el-option v-for="s in SIZES" :key="s" :label="s" :value="s" />
        </el-select>
        <span class="filter-shine"></span>
        <span class="filter-border filter-border--tl"></span>
        <span class="filter-border filter-border--tr"></span>
        <span class="filter-border filter-border--bl"></span>
        <span class="filter-border filter-border--br"></span>
      </div>

      <div class="filter-box filter-box--glow filter-box--price">
        <span class="filter-title">价格</span>
        <div class="price-range">
          <el-input-number v-model="priceMin" :min="0" :precision="0" placeholder="最低价" controls-position="right" class="price-control" />
          <span class="range-sep">&mdash;</span>
          <el-input-number v-model="priceMax" :min="0" :precision="0" placeholder="最高价" controls-position="right" class="price-control" />
        </div>
        <span class="filter-shine"></span>
        <span class="filter-border filter-border--tl"></span>
        <span class="filter-border filter-border--tr"></span>
        <span class="filter-border filter-border--bl"></span>
        <span class="filter-border filter-border--br"></span>
      </div>

      <div class="filter-box filter-box--glow filter-box--sort">
        <span class="filter-title">排序</span>
        <el-select v-model="sortBy" class="filter-control" @change="handleQuery">
          <el-option label="最新发布" value="latest" />
          <el-option label="价格升序" value="priceAsc" />
          <el-option label="价格降序" value="priceDesc" />
        </el-select>
        <span class="filter-shine"></span>
        <span class="filter-border filter-border--tl"></span>
        <span class="filter-border filter-border--tr"></span>
        <span class="filter-border filter-border--bl"></span>
        <span class="filter-border filter-border--br"></span>
      </div>

      <div class="filter-actions">
        <button class="filter-btn" @click="handleQuery">
          筛选
        </button>
        <button class="filter-btn" @click="handleReset">
          重置
        </button>
      </div>
    </div>

    <!-- 商品网格 -->
    <el-skeleton v-if="loading" :rows="6" animated />
    <el-empty v-else-if="!shoeList.length" description="暂无球鞋商品" />
    <div v-else class="shoe-grid">
      <ShoeCard v-for="item in shoeList" :key="item.shoeId" :shoe="item" @detail="$emit('detail', item)" />
    </div>
    <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="fetchShoes" />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { listShoe } from '@/api/market/shoe'
import ShoeCard from './ShoeCard.vue'
import { BRANDS, SIZES } from '../constants'

defineEmits(['detail'])

const loading = ref(false)
const shoeList = ref([])
const total = ref(0)
const keyword = ref('')
const brandFilter = ref([])
const sizeFilter = ref('')
const priceMin = ref(undefined)
const priceMax = ref(undefined)
const sortBy = ref('latest')
const queryParams = reactive({ pageNum: 1, pageSize: 10 })

function toggleBrand(b) {
  const idx = brandFilter.value.indexOf(b)
  if (idx >= 0) brandFilter.value.splice(idx, 1)
  else brandFilter.value.push(b)
  handleQuery()
}

function clearBrand() { brandFilter.value = []; handleQuery() }

function buildQuery() {
  const p = { ...queryParams }
  if (keyword.value) p.shoeName = keyword.value
  if (brandFilter.value.length) p.brand = brandFilter.value.join(',')
  if (sizeFilter.value) p.size = sizeFilter.value
  if (priceMin.value != null) p.priceMin = priceMin.value
  if (priceMax.value != null) p.priceMax = priceMax.value
  if (sortBy.value === 'priceAsc') { p.orderByColumn = 'price'; p.isAsc = 'asc' }
  else if (sortBy.value === 'priceDesc') { p.orderByColumn = 'price'; p.isAsc = 'desc' }
  else { p.orderByColumn = 'create_time'; p.isAsc = 'desc' }
  return p
}

function fetchShoes() {
  loading.value = true
  listShoe(buildQuery()).then(res => {
    shoeList.value = res.rows || []
    total.value = res.total || 0
  }).finally(() => { loading.value = false })
}

function handleQuery() { queryParams.pageNum = 1; fetchShoes() }

function handleReset() {
  keyword.value = ''; brandFilter.value = []; sizeFilter.value = ''
  priceMin.value = undefined; priceMax.value = undefined
  sortBy.value = 'latest'; queryParams.pageNum = 1; fetchShoes()
}

function selectBrand(b) { brandFilter.value = [b]; handleQuery() }

defineExpose({ selectBrand })
onMounted(() => fetchShoes())
</script>

<style scoped>
.search-row {
  margin-bottom: 16px;
  display: flex;
  justify-content: center;
}

.input-group {
  position: relative;
  width: min(760px, 100%);
}

.floating-input {
  width: 100%;
  border: 1.5px solid var(--bs-border);
  border-radius: 1rem;
  background: var(--bs-bg-dark);
  padding: 1rem;
  padding-right: 64px;
  font-size: 1rem;
  color: var(--bs-text-primary);
  transition: border 150ms cubic-bezier(0.4, 0, 0.2, 1);
}

.user-label {
  position: absolute;
  left: 15px;
  color: var(--bs-text-secondary);
  pointer-events: none;
  transform: translateY(1rem);
  transition: 150ms cubic-bezier(0.4, 0, 0.2, 1);
  background: transparent;
}

.floating-input:focus,
.floating-input:valid {
  outline: none;
  border: 1.5px solid var(--bs-primary);
}

.floating-input:focus ~ .user-label,
.floating-input:valid ~ .user-label {
  transform: translateY(-50%) scale(0.8);
  background-color: var(--bs-bg-dark);
  padding: 0 0.25em;
  color: var(--bs-primary);
}

.clear-btn {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  height: 28px;
  padding: 0 10px;
  border-radius: 99px;
  border: 1px solid var(--bs-border);
  background: var(--bs-bg-dark-hover);
  color: var(--bs-text-secondary);
  font-size: 12px;
  cursor: pointer;
  transition: all 200ms cubic-bezier(0.4, 0, 0.2, 1);
}

.clear-btn:hover {
  color: var(--bs-primary);
  border-color: var(--bs-primary);
}

.capsule-row {
  width: 70%;
  margin: 10px auto 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.capsule {
  position: relative;
  height: 44px;
  padding: 0 24px;
  border: 2px solid #000;
  background: #fff;
  user-select: none;
  white-space: nowrap;
  transition: all .05s linear;
  font-family: inherit;
}

.capsule::before,
.capsule::after {
  content: '';
  position: absolute;
  background: #fff;
  transition: all .2s linear;
}

.capsule::before {
  width: calc(100% + 6px);
  height: calc(100% - 16px);
  top: 8px;
  left: -3px;
}

.capsule::after {
  width: calc(100% - 16px);
  height: calc(100% + 6px);
  top: -3px;
  left: 8px;
}

.capsule:hover {
  cursor: crosshair;
}

.capsule:active {
  transform: scale(0.95);
}

.capsule:hover::before {
  height: calc(100% - 32px);
  top: 16px;
}

.capsule:hover::after {
  width: calc(100% - 32px);
  left: 16px;
}

.capsule span {
  font-size: 14px;
  z-index: 3;
  position: relative;
  font-weight: 600;
  color: #000;
}

.capsule.active {
  border-color: #185ee0;
}

.capsule.active span {
  color: #185ee0;
}

.filter-bar {
  width: 70%;
  margin: 0 auto 24px;
  display: grid;
  grid-template-columns: minmax(160px, 1fr) minmax(280px, 1.4fr) minmax(180px, 1fr) auto;
  align-items: center;
  gap: 24px;
}

.filter-box {
  position: relative;
  min-height: 60px;
  padding: 8px 12px 10px;
  border: 2px solid #000;
  border-radius: 10px;
  background: #fff;
  overflow: hidden;
  transition: transform 300ms ease-in-out;
}

.filter-box--glow:active {
  transform: scale(0.98);
}

.filter-shine {
  position: absolute;
  left: -75%;
  top: 0;
  width: 50%;
  height: 100%;
  background: rgba(255, 255, 255, 0.35);
  transform: rotate(12deg);
  z-index: 10;
  filter: blur(8px);
  transition: all 1000ms ease-in-out;
}

.filter-box--glow:hover .filter-shine {
  left: 125%;
}

.filter-border {
  width: 50%;
  transition: all 300ms ease;
  display: block;
  border-color: #d4edf9;
  position: absolute;
  z-index: 12;
}

.filter-border--tl {
  height: 20%;
  border-left: 2px solid #d4edf9;
  border-top: 2px solid #d4edf9;
  border-top-left-radius: 10px;
  top: 0;
  left: 0;
}

.filter-border--tr {
  height: 60%;
  border-right: 2px solid #d4edf9;
  border-top: 2px solid #d4edf9;
  border-top-right-radius: 10px;
  top: 0;
  right: 0;
}

.filter-border--bl {
  height: 60%;
  border-left: 2px solid #d4edf9;
  border-bottom: 2px solid #d4edf9;
  border-bottom-left-radius: 10px;
  left: 0;
  bottom: 0;
}

.filter-border--br {
  height: 20%;
  border-right: 2px solid #d4edf9;
  border-bottom: 2px solid #d4edf9;
  border-bottom-right-radius: 10px;
  right: 0;
  bottom: 0;
}

.filter-box--glow:hover .filter-border--tr,
.filter-box--glow:hover .filter-border--bl {
  height: 90%;
}

.filter-box--size,
.filter-box--price,
.filter-box--sort { width: 100%; }

.filter-title {
  position: relative;
  z-index: 20;
  display: block;
  margin-bottom: 6px;
  font-size: 12px;
  font-weight: 600;
  color: #000;
}

.filter-control {
  position: relative;
  z-index: 20;
  width: 100%;
}

.filter-control :deep(.el-select__wrapper) {
  min-height: 34px;
  border-radius: 0;
  border: 1px solid #000;
  box-shadow: none;
  background: #fff;
}

.filter-control :deep(.el-select__placeholder) {
  color: #666;
}

.price-range {
  position: relative;
  z-index: 20;
  display: flex;
  align-items: center;
  gap: 6px;
}

.price-control {
  width: 120px;
}

.price-control :deep(.el-input__wrapper) {
  border-radius: 0;
  border: 1px solid #000;
  box-shadow: none;
  background: #fff;
}

.range-sep {
  color: #000;
  font-weight: 600;
}

.filter-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 18px;
}

.filter-btn {
  background-color: #fff;
  color: #000;
  border-radius: 10em;
  font-size: 16px;
  font-weight: 600;
  padding: 0.75em 1.8em;
  min-width: 96px;
  cursor: pointer;
  transition: all 0.3s ease-in-out;
  border: 1px solid #000;
  box-shadow: 0 0 0 0 #000;
}

.filter-btn:hover {
  transform: translateY(-4px) translateX(-2px);
  box-shadow: 2px 5px 0 0 #000;
}

.filter-btn:active {
  transform: translateY(2px) translateX(1px);
  box-shadow: 0 0 0 0 #000;
}

.shoe-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 240px));
  justify-content: center;
  max-width: 1312px;
  margin: 0 auto 16px;
  gap: 28px;
}

@media (max-width: 1400px) {
  .shoe-grid {
    grid-template-columns: repeat(4, minmax(0, 240px));
    max-width: 1044px;
  }
}

@media (max-width: 1200px) {
  .capsule-row,
  .filter-bar {
    width: 85%;
  }

  .filter-bar {
    grid-template-columns: repeat(2, minmax(240px, 1fr));
  }

  .filter-actions {
    justify-content: flex-start;
  }

  .shoe-grid {
    grid-template-columns: repeat(3, minmax(0, 240px));
    max-width: 776px;
  }
}

@media (max-width: 768px) {
  .capsule-row {
    width: 100%;
    justify-content: center;
    gap: 14px;
  }

  .filter-bar {
    width: 100%;
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }

  .shoe-grid {
    grid-template-columns: minmax(0, 1fr);
    max-width: 100%;
  }
}
</style>

<!-- 暗黑模式覆盖 -->
<style lang="scss">
html.dark,
html.theme-dark,
body.theme-dark,
.theme-dark {
  .shop-tab .capsule {
    border-color: rgba(255, 255, 255, 0.94) !important;
    background: #050505 !important;
  }

  .shop-tab .capsule::before,
  .shop-tab .capsule::after {
    background: #050505 !important;
  }

  .shop-tab .capsule span {
    color: #fff !important;
  }

  .shop-tab .capsule.active {
    border-color: #e53935 !important;
  }

  .shop-tab .capsule.active span {
    color: #e53935 !important;
  }

  .shoe-card {
    color: var(--bs-text-primary) !important;
  }
  .shoe-card .shoe-name,
  .shoe-card .shoe-price,
  .shoe-card .shoe-brand {
    color: var(--bs-text-primary) !important;
  }
  .tab-switcher .tab-item {
    color: var(--bs-text-secondary) !important;
  }
  .tab-switcher .tab-item.active {
    color: var(--bs-primary) !important;
  }
  /* 浅蓝装饰边框 → 暗色系 */
  .shoe-card [style*="border"],
  .shoe-card::before,
  .shoe-card::after {
    border-color: var(--bs-border) !important;
  }
}
</style>

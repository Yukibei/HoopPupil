<template>
  <div class="market-page" :class="{ 'is-lookbook': activeTab === 'lookbook' }" ref="pageRootRef" data-agent-key="market-root">
    <HeroBanner v-if="activeTab !== 'lookbook'" :active-brand="heroBrand" @brand="handleHeroBrand" />

    <!-- 商城功能导航 -->
    <div v-if="activeTab !== 'lookbook'" class="market-tab-bar" data-agent-key="tab-bar">
      <nav class="market-tabs" aria-label="商城功能导航">
        <template v-for="(t, i) in tabs" :key="t.key">
          <router-link v-if="t.to" :to="t.to" class="market-tab">
            <el-icon><component :is="t.icon" /></el-icon>
            <span>{{ t.label }}</span>
          </router-link>
          <template v-else>
            <input
              :id="`market-tab-${i}`"
              class="market-tab-radio"
              type="radio"
              name="market-tabs"
              :checked="activeTab === t.key"
              @change="switchTab(t.key)"
            />
            <label
              :for="`market-tab-${i}`"
              :ref="el => setTabRef(el, i)"
              :class="['market-tab', { active: activeTab === t.key }]"
            >
              <el-icon><component :is="t.icon" /></el-icon>
              <span>{{ t.label }}</span>
            </label>
          </template>
        </template>
        <span class="market-tab-glider" :style="{ left: sliderLeft, width: sliderWidth }"></span>
      </nav>
    </div>

    <!-- 功能内容区 -->
    <div class="market-content">
      <div v-show="activeTab === 'shop'" data-agent-key="shop-area"><ShopTab ref="shopTabRef" @detail="openDetail" /></div>
      <div v-show="activeTab === 'publish'" data-agent-key="publish-area"><PublishTab ref="publishTabRef" @publish="openPublish" @edit="handleEdit" /></div>
      <div v-show="activeTab === 'trades'" data-agent-key="trades-area"><TradeTab ref="tradeTabRef" /></div>
      <div v-show="activeTab === 'verify'" class="verify-area" data-agent-key="verify-area"><ShoeVerify /></div>
      <div v-show="activeTab === 'lookbook'" data-agent-key="lookbook-area"><LookbookTab :active="activeTab === 'lookbook'" @back="switchTab('shop')" /></div>
    </div>

    <ShoeDetail v-model="detailVisible" :shoe="currentShoe" @traded="onTraded" data-agent-key="detail-dialog" />
    <ShoeForm v-model="publishVisible" :edit-data="editData" @success="onPublished" data-agent-key="publish-form" />
  </div>
</template>

<script setup name="MarketShoe">
import { ref, watch, markRaw, nextTick, onMounted, onUnmounted } from 'vue'
import { ShoppingBag, Sell, Wallet, CircleCheck, Star } from '@element-plus/icons-vue'
import { createMarketPageContext } from '@/components/ai-agent/page-contexts/marketPageContext'
import { registerAgentPageContext, unregisterAgentPageContext } from '@/components/ai-agent/support/agentPageContextRegistry'
import HeroBanner from './components/HeroBanner.vue'
import ShopTab from './components/ShopTab.vue'
import ShoeDetail from './components/ShoeDetail.vue'
import ShoeForm from './components/ShoeForm.vue'
import TradeTab from './components/TradeTab.vue'
import ShoeVerify from './components/ShoeVerify.vue'
import PublishTab from './components/PublishTab.vue'
import LookbookTab from './components/LookbookTab.vue'

const tabs = [
  { key: 'shop', label: '球鞋商城', icon: markRaw(ShoppingBag) },
  { key: 'virtual', label: '虚拟商城', icon: markRaw(ShoppingBag), to: '/market/virtual' },
  { key: 'lookbook', label: '穿搭灵感', icon: markRaw(Star) },
  { key: 'verify', label: 'AI鉴定', icon: markRaw(CircleCheck) },
  { key: 'trades', label: '我的交易', icon: markRaw(Wallet) },
  { key: 'publish', label: '我的发布', icon: markRaw(Sell) }
]

/* ---- Tab 滑块 ---- */
const pageRootRef = ref(null)
const activeTab = ref('shop')
const tabElMap = {}
const sliderLeft = ref('0px')
const sliderWidth = ref('0px')

function setTabRef(el, idx) { if (el) tabElMap[idx] = el }

function updateSlider(idx) {
  nextTick(() => {
    const el = tabElMap[idx]
    if (!el) return
    sliderLeft.value = el.offsetLeft + 'px'
    sliderWidth.value = el.offsetWidth + 'px'
  })
}

function switchTab(key) { activeTab.value = key }

onMounted(() => updateSlider(0))

/* ---- 业务逻辑 ---- */
const detailVisible = ref(false)
const publishVisible = ref(false)
const currentShoe = ref(null)
const editData = ref(null)
const tradeTabRef = ref(null)
const publishTabRef = ref(null)
const shopTabRef = ref(null)
const heroBrand = ref('')

function openDetail(shoe) { currentShoe.value = shoe; detailVisible.value = true }
function openPublish() { editData.value = null; publishVisible.value = true }
function handleEdit(row) { editData.value = { ...row }; publishVisible.value = true }
function onPublished() { publishTabRef.value?.fetchMyShoes() }
function onTraded() { if (activeTab.value === 'trades') tradeTabRef.value?.fetchTrades() }

function handleHeroBrand(brand) {
  heroBrand.value = brand
  activeTab.value = 'shop'
  nextTick(() => shopTabRef.value?.selectBrand(brand))
}

watch(activeTab, (val) => {
  const idx = tabs.findIndex(t => t.key === val)
  if (idx >= 0) updateSlider(idx)
  if (val === 'publish') publishTabRef.value?.fetchMyShoes()
  else if (val === 'trades') tradeTabRef.value?.fetchTrades()
})

/* ---- Agent 接线 ---- */
const pageContext = createMarketPageContext({
  rootRef: pageRootRef,
  activeTab,
  switchTab,
  shopTabRef,
  publishTabRef,
  tradeTabRef,
  openPublish,
  detailVisible,
  publishVisible
})

onMounted(() => {
  registerAgentPageContext('market', pageContext)
})

onUnmounted(() => {
  unregisterAgentPageContext('market')
})
</script>

<style lang="scss" scoped>
.market-page { padding-bottom: 40px; }
.market-page.is-lookbook { padding-bottom: 0; }

/* ---- 商城功能导航 ---- */
.market-tab-bar { margin-bottom: 24px; }

.market-tabs {
  position: relative;
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 10px;
  padding: 12px;
  border-radius: 999px;
  border: 1px solid var(--bs-border);
  background: var(--bs-bg-dark);
  box-shadow: 0 0 1px 0 rgba(var(--bs-primary-rgb, 22, 119, 255), 0.2),
              0 6px 12px 0 rgba(var(--bs-primary-rgb, 22, 119, 255), 0.18);
}

.market-tab-radio {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
  pointer-events: none;
}

.market-tab {
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 34px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 500;
  color: var(--bs-text-secondary);
  cursor: pointer;
  white-space: nowrap;
  transition: color 200ms cubic-bezier(0.4, 0, 0.2, 1);

  .el-icon { font-size: 15px; }
}

.market-tab.active {
  color: var(--bs-primary);
}

.market-tab-glider {
  position: absolute;
  z-index: 1;
  top: 12px;
  height: 34px;
  border-radius: 999px;
  background: rgba(var(--bs-primary-rgb, 22, 119, 255), 0.14);
  transition: left 250ms ease-out, width 250ms ease-out;
}

@media (max-width: 900px) {
  .market-tabs {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    border-radius: 16px;
  }

  .market-tab-glider {
    display: none;
  }

  .market-tab.active {
    background: rgba(var(--bs-primary-rgb, 22, 119, 255), 0.14);
  }
}

.verify-area {
  width: 100%;
  max-width: 1180px;
  margin: 0 auto;
}
</style>

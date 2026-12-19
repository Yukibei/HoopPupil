<template>
  <div class="sidebar-card trending-list" :class="{ 'is-dark-mode': settingsStore.isDark }">
    <div class="trending-title">
      <div class="trending-title-main">
        <el-icon><TrendCharts /></el-icon>
        <span>{{ labels.title }}</span>
      </div>
      <div
        class="trend-switch"
        role="tablist"
        :aria-label="labels.aria"
        :style="{ '--trend-active-index': category === 'deep' ? 1 : 0 }"
      >
        <button
          type="button"
          class="trend-tab trend-tab--left"
          :class="{ 'is-active': category === 'realtime' }"
          :aria-pressed="category === 'realtime'"
          @click="switchCategory('realtime')"
        >
          {{ labels.realtime }}
        </button>
        <button
          type="button"
          class="trend-tab trend-tab--right"
          :class="{ 'is-active': category === 'deep' }"
          :aria-pressed="category === 'deep'"
          @click="switchCategory('deep')"
        >
          {{ labels.deep }}
        </button>
      </div>
    </div>

    <div class="trending-list-scroll">
      <el-skeleton v-if="loading" :rows="4" animated />
      <el-empty v-else-if="!list.length" :description="labels.empty" :image-size="48" />

      <template v-else>
        <div
          v-for="(item, idx) in list"
          :key="item.trendId || idx"
          class="trending-item"
          @click="handleClick(item)"
        >
          <span :class="['trending-rank', { 'trending-rank-top': idx < 3 }]">
            {{ idx + 1 }}
          </span>
          <span class="trending-text">{{ item.keyword || item.title }}</span>
          <span class="trending-heat">{{ formatHeat(item.heat) }}</span>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup name="TrendingList">
import { TrendCharts } from '@element-plus/icons-vue'
import { listTrending, listDeepTrending } from '@/api/community/trending'
import useSettingsStore from '@/store/modules/settings'

const router = useRouter()
const settingsStore = useSettingsStore()
const loading = ref(false)
const list = ref([])
const category = ref('realtime')
const labels = {
  title: '\u70ed\u641c\u699c',
  aria: '\u70ed\u641c\u699c\u5206\u7c7b',
  realtime: '\u5b9e\u65f6',
  deep: '\u4e13\u680f',
  empty: '\u6682\u65e0\u70ed\u641c'
}

function switchCategory(nextCategory) {
  if (category.value === nextCategory) return
  category.value = nextCategory
  loadTrending()
}

function formatHeat(val) {
  const n = Number(val || 0)
  if (n >= 10000) return `${(n / 10000).toFixed(1)}w`
  return String(n)
}

function handleClick(item) {
  if (item.postId) {
    router.push({ name: 'CommunityPostDetail', params: { postId: String(item.postId) } })
  }
}

function loadTrending() {
  loading.value = true
  const api = category.value === 'deep' ? listDeepTrending : listTrending
  api({ pageSize: 10 })
    .then((res) => {
      list.value = res.rows || res.data || []
    })
    .catch(() => {})
    .finally(() => {
      loading.value = false
    })
}

onMounted(() => {
  loadTrending()
})
</script>

<style scoped>
.trending-title-main {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.trending-list {
  --trend-switch-bg: #eef3ff;
  --trend-switch-border: rgba(37, 99, 235, 0.14);
  --trend-switch-shadow: 0 8px 20px rgba(15, 23, 42, 0.08);
  --trend-indicator-bg: linear-gradient(180deg, #ffffff, #f8fbff);
  --trend-indicator-border: rgba(37, 99, 235, 0.18);
  --trend-indicator-shadow:
    0 4px 10px rgba(37, 99, 235, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.92);
  --trend-tab-text: #5b6884;
  --trend-tab-text-hover: #31405f;
  --trend-tab-text-active: #2563eb;
  --trend-tab-outline: rgba(37, 99, 235, 0.22);
}

.trend-switch {
  --trend-active-index: 0;
  display: inline-flex;
  align-items: center;
  margin-left: auto;
  position: relative;
  padding: 3px;
  border-radius: 12px;
  background: var(--trend-switch-bg);
  box-shadow:
    inset 0 0 0 1px var(--trend-switch-border),
    var(--trend-switch-shadow);
  isolation: isolate;
}

.trend-switch::before {
  content: '';
  position: absolute;
  top: 3px;
  left: 3px;
  width: calc((100% - 6px) / 2);
  height: calc(100% - 6px);
  border-radius: 9px;
  background: var(--trend-indicator-bg);
  box-shadow:
    inset 0 0 0 1px var(--trend-indicator-border),
    var(--trend-indicator-shadow);
  transform: translateX(calc(var(--trend-active-index) * 100%));
  transition:
    transform 0.22s ease,
    box-shadow 0.22s ease,
    background-color 0.22s ease;
  z-index: 0;
}

.trend-tab {
  font: inherit;
  min-width: 58px;
  padding: 0.6rem 0.95rem;
  border: none;
  background: transparent;
  color: var(--trend-tab-text);
  font-size: 12px;
  font-weight: 700;
  line-height: 1;
  cursor: pointer;
  position: relative;
  z-index: 1;
  transition:
    color 0.18s ease,
    transform 0.18s ease;
}

.trend-tab--left {
  border-top-left-radius: 9px;
  border-bottom-left-radius: 9px;
}

.trend-tab--right {
  border-top-right-radius: 9px;
  border-bottom-right-radius: 9px;
}

.trend-tab:hover,
.trend-tab:focus-visible {
  color: var(--trend-tab-text-hover);
}

.trend-tab:focus-visible {
  outline: 2px solid var(--trend-tab-outline);
  outline-offset: 2px;
}

.trend-tab.is-active {
  color: var(--trend-tab-text-active);
}

.trend-tab:active {
  transform: translateY(1px);
}

@media (max-width: 768px) {
  .trend-switch {
    margin-left: 0;
  }

  .trend-tab {
    min-width: 52px;
    padding: 0.52rem 0.8rem;
  }
}

.trending-list:not(.is-dark-mode) {
  --trend-switch-bg: #eef3ff;
  --trend-switch-border: rgba(37, 99, 235, 0.14);
  --trend-switch-shadow: 0 8px 20px rgba(15, 23, 42, 0.08);
  --trend-indicator-bg: linear-gradient(180deg, #ffffff, #f8fbff);
  --trend-indicator-border: rgba(37, 99, 235, 0.18);
  --trend-indicator-shadow:
    0 4px 10px rgba(37, 99, 235, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.92);
  --trend-tab-text: #5b6884;
  --trend-tab-text-hover: #31405f;
  --trend-tab-text-active: #2563eb;
  --trend-tab-outline: rgba(37, 99, 235, 0.22);
}

.trending-list.is-dark-mode {
  --trend-switch-bg: rgba(255, 255, 255, 0.04);
  --trend-switch-border: rgba(255, 255, 255, 0.08);
  --trend-switch-shadow: 0 10px 24px rgba(5, 8, 14, 0.24);
  --trend-indicator-bg: linear-gradient(180deg, rgba(18, 22, 31, 0.96), rgba(11, 14, 20, 0.96));
  --trend-indicator-border: rgba(255, 77, 77, 0.22);
  --trend-indicator-shadow:
    0 6px 16px rgba(5, 8, 14, 0.32),
    inset 0 1px 0 rgba(255, 255, 255, 0.04);
  --trend-tab-text: rgba(230, 237, 243, 0.62);
  --trend-tab-text-hover: rgba(230, 237, 243, 0.84);
  --trend-tab-text-active: #ff4d4d;
  --trend-tab-outline: rgba(255, 77, 77, 0.24);
}
</style>

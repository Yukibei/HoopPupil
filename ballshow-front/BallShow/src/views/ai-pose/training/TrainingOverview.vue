<template>
  <main class="feature-page training-overview">
    <header class="training-hero">
      <div class="training-hero__title">
        <el-icon aria-hidden="true"><Calendar /></el-icon>
        <h1>训练计划</h1>
      </div>
      <nav class="training-overview__nav" aria-label="训练计划页面导航">
        <router-link v-for="tab in tabs" :key="tab.id" custom :to="{ name: 'TrainingProgress', query: tab.query }"
          v-slot="{ href, navigate }">
          <a :href="href" :aria-current="activeTab === tab.id ? 'page' : undefined" @click="navigate">
            <el-icon aria-hidden="true"><component :is="tab.icon" /></el-icon>{{ tab.label }}
          </a>
        </router-link>
      </nav>
      <router-link class="training-hero__back" :to="{ name: 'PoseTraining' }">
        互动训练<el-icon aria-hidden="true"><ArrowRight /></el-icon>
      </router-link>
    </header>

    <TrainingPlansPanel v-if="activeTab === 'plans'" />
    <TrainingProgressPanel v-else />
  </main>
</template>

<script setup name="TrainingProgress">
import { computed, defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowRight, Calendar, List, TrendCharts } from '@element-plus/icons-vue'

const TrainingPlansPanel = defineAsyncComponent(() => import('./plans/index.vue'))
const TrainingProgressPanel = defineAsyncComponent(() => import('./progress/index.vue'))
const route = useRoute()
const activeTab = computed(() => route.query.tab === 'plans' ? 'plans' : 'progress')
const tabs = [
  { id: 'progress', label: '训练进度', icon: TrendCharts, query: {} },
  { id: 'plans', label: '计划库', icon: List, query: { tab: 'plans' } }
]
</script>

<style scoped>
.training-overview {
  --training-blue: #3fa3e8;
  --training-deep: #055897;
  --training-paper: #eef6fc;
  --training-line: #e6eef4;
  --training-muted: #566575;
  --training-lime: #d2e659;
  --training-shadow: 0 .25rem 1.5rem rgba(21, 71, 110, .045);
  max-width: 1368px;
  padding: clamp(10px, 2vw, 24px) clamp(10px, 2vw, 24px) 112px;
  border-radius: 32px;
  background: #f0f8fc;
  color: #000;
}

.training-hero {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
  padding: clamp(16px, 3vw, 28px);
  border: 1px solid #d4eaf8;
  border-radius: 28px;
  background: #e3f3ff;
}

.training-hero__title { display: flex; align-items: center; gap: clamp(10px, 2vw, 18px); }
.training-hero__title h1 { margin: 0; font-size: clamp(29px, 4vw, 52px); letter-spacing: -.05em; font-weight: 600; }
.training-hero__title .el-icon {
  width: clamp(42px, 5vw, 62px);
  height: clamp(42px, 5vw, 62px);
  border-radius: 18px;
  background: #fff;
  box-shadow: var(--training-shadow);
  color: var(--training-deep);
  font-size: clamp(22px, 2.8vw, 30px);
}

.training-overview__nav {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  grid-row: 2;
  grid-column: 1 / -1;
  justify-self: start;
  padding: 4px;
  border: 1px solid #fff;
  border-radius: 24px;
  background: #f6fbff;
}

.training-overview__nav a,
.training-hero__back {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 42px;
  padding-inline: 14px;
  border-radius: 20px;
  color: #000;
  font-weight: 600;
}

.training-hero__back { grid-row: 1; grid-column: 2; background: #fff; font-size: 13px; }
.training-overview__nav a:hover,
.training-hero__back:hover { background: #d9edfb; }
.training-overview__nav a[aria-current='page'] { background: var(--training-blue); color: #fff; }
.training-overview :deep(:is(a, button):focus-visible) { outline: 2px solid #0179da; outline-offset: 3px; }

@media (max-width: 380px) {
  .training-hero { column-gap: 8px; }
  .training-hero__back { padding-inline: 9px; }
}
</style>

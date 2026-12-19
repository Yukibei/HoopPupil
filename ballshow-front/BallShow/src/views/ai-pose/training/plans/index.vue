<template>
  <div class="plans-dashboard" :aria-busy="loading">
    <AssistantPlans />
    <div v-if="loadError" class="plans-notice" role="status">
      <span>{{ loadError }}</span>
      <el-button round @click="loadPlans">重新加载</el-button>
    </div>

    <TrainingCalendar v-if="plansReady" :plans="activePlans" @browse="browsePlans" />

    <section v-if="myPlans.length" aria-labelledby="my-training-plans">
      <header class="plans-heading">
        <el-icon aria-hidden="true"><Calendar /></el-icon>
        <h2 id="my-training-plans">我的计划</h2>
        <span>{{ myPlans.length }} 项</span>
      </header>
      <div class="plan-grid">
        <TrainingPlanCard v-for="plan in myPlans" :key="plan.templateId" :plan="plan" />
      </div>
    </section>

    <section class="plan-library" aria-labelledby="training-plan-library">
      <header class="plans-heading">
        <el-icon aria-hidden="true"><Collection /></el-icon>
        <h2 id="training-plan-library" ref="libraryTitle" tabindex="-1">可加入的计划</h2>
        <span v-if="availablePlans">{{ filteredPlans.length }} 项</span>
      </header>

      <div v-if="availablePlans" class="category-list" role="group" aria-label="计划分类">
        <button v-for="category in categories" :key="category.key" type="button"
          :aria-pressed="activeCategory === category.key" @click="activeCategory = category.key">
          <el-icon aria-hidden="true"><component :is="category.icon" /></el-icon>
          {{ category.label }}<span>{{ category.count }}</span>
        </button>
      </div>

      <el-skeleton v-if="loading" :rows="5" animated />
      <div v-else-if="filteredPlans.length" class="plan-grid">
        <TrainingPlanCard v-for="plan in filteredPlans" :key="plan.templateId" :plan="plan"
          :joining="joiningId === plan.templateId" :join-disabled="joiningId !== null"
          @join="handleJoin(plan.templateId)" />
      </div>
      <p v-else-if="availablePlans" class="plans-empty">{{ activeCategory === 'all' ? '暂无可加入的计划。' : '当前分类暂无可加入的计划。' }}</p>
    </section>
  </div>
</template>

<script setup name="TrainingPlansPanel">
import { computed, onMounted, ref } from 'vue'
import { Calendar, Collection, Grid } from '@element-plus/icons-vue'
import { ElMessage } from '@/utils/element-message'
import { getTrainingPlans, getMyActivePlans, joinTrainingPlan } from '@/api/training'
import { getTrainingPlanCategoryLabel, normalizePlanProgress, normalizePlanTemplate } from '../trainingPlanView.js'
import TrainingPlanCard from './TrainingPlanCard.vue'
import AssistantPlans from './AssistantPlans.vue'
import TrainingCalendar from './calendar/TrainingCalendar.vue'
import { categoryIcons, planCategory } from './planCategories.js'

const activeCategory = ref('all')
const loading = ref(true)
const loadError = ref('')
const joiningId = ref(null)
const templates = ref(null)
const activePlans = ref([])
const plansReady = ref(false)
const libraryTitle = ref(null)

const myPlans = computed(() => {
  const plans = new Map((templates.value ?? []).filter(plan => plan.joined).map(plan => [plan.templateId, plan]))
  for (const progress of activePlans.value) {
    const template = plans.get(progress.templateId)
    plans.set(progress.templateId, { ...template, ...progress, joined: true, progressStatus: progress.status })
  }
  return [...plans.values()].sort((left, right) => Number(right.progressStatus === 'active') - Number(left.progressStatus === 'active'))
})

const availablePlans = computed(() => {
  if (!templates.value) return null
  const myPlanIds = new Set(myPlans.value.map(plan => plan.templateId))
  return templates.value.filter(plan => !myPlanIds.has(plan.templateId))
})

const categories = computed(() => Object.entries({ all: Grid, ...categoryIcons }).map(([key, icon]) => ({
  key, icon, label: getTrainingPlanCategoryLabel(key),
  count: key === 'all' ? availablePlans.value.length : availablePlans.value.filter(plan => planCategory(plan.category) === key).length,
})))

const filteredPlans = computed(() => {
  const plans = availablePlans.value ?? []
  return activeCategory.value === 'all' ? plans : plans.filter(plan => planCategory(plan.category) === activeCategory.value)
})

async function loadPlans() {
  loading.value = true
  loadError.value = ''
  const [catalogResponse, activeResponse] = await Promise.allSettled([getTrainingPlans(), getMyActivePlans()])
  const catalog = catalogResponse.status === 'fulfilled' ? catalogResponse.value?.data : null
  const active = activeResponse.status === 'fulfilled' ? activeResponse.value?.data : null
  templates.value = Array.isArray(catalog) ? catalog.map(normalizePlanTemplate) : null
  activePlans.value = Array.isArray(active) ? active.map(normalizePlanProgress) : []
  plansReady.value = Array.isArray(active)

  if (!plansReady.value) {
    loadError.value = '训练计划暂时无法加载。'
  } else if (!templates.value) {
    loadError.value = '计划库暂时无法加载。'
  }

  loading.value = false
}

function browsePlans() {
  libraryTitle.value?.focus({ preventScroll: true })
  libraryTitle.value?.scrollIntoView({ block: 'center' })
}

async function handleJoin(templateId) {
  joiningId.value = templateId
  try {
    await joinTrainingPlan(templateId)
    await loadPlans()
    ElMessage.success('已加入训练计划')
  } catch (error) {
    ElMessage.error(error?.message || '加入训练计划失败，请稍后重试')
  } finally {
    joiningId.value = null
  }
}

onMounted(loadPlans)
</script>

<style scoped>
.plans-dashboard { display: grid; gap: 18px; }
.plans-heading { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
.plans-heading .el-icon { width: 38px; height: 38px; border-radius: 13px; background: #e2f2fe; color: var(--training-deep); font-size: 20px; }
.plans-heading h2 { margin: 0; font-size: 20px; font-weight: 600; }
.plans-heading > span { margin-inline-start: auto; color: var(--training-muted); font-size: 13px; }
.plan-library { padding: clamp(14px, 2vw, 22px); border: 1px solid #dcecf7; border-radius: 26px; background: #eaf5fd; }
.plan-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 270px), 1fr)); gap: 12px; }
.category-list { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.category-list button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 42px;
  padding: 0 12px;
  border: 1px solid #dcecf7;
  border-radius: 22px;
  background: #fff;
  color: #000;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.category-list .el-icon { font-size: 16px; }
.category-list button span { min-width: 19px; padding-inline: 4px; border-radius: 10px; background: #eef6fc; color: var(--training-deep); text-align: center; }
.category-list button:hover { border-color: var(--training-blue); }
.category-list button[aria-pressed='true'] { border-color: var(--training-blue); background: var(--training-blue); color: #fff; font-weight: 600; }
.plans-empty { margin: 0; padding: 30px 0; color: var(--training-muted); text-align: center; }
.plans-notice { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; padding: 10px 16px; border-radius: 18px; background: #e3f3ff; color: var(--training-deep); }

@media (prefers-reduced-motion: reduce) {
  .plan-library :deep(.el-skeleton__item) { animation: none; }
}
</style>

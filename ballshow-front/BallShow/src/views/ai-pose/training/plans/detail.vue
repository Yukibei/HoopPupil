<template>
  <div class="feature-page plan-detail-page" :class="{ 'is-dark': isDark }">
    <div class="feature-page-header plan-detail-header">
      <el-button text class="back-btn" @click="$router.back()">
        <el-icon><ArrowLeft /></el-icon>
        返回计划列表
      </el-button>
    </div>

    <div v-if="loading" class="plan-loading">
      <el-skeleton :rows="8" animated />
    </div>

    <div v-else-if="!plan" class="plan-empty">
      <p>计划不存在或已下架</p>
      <el-button round @click="$router.push({ name: 'TrainingPlans' })">查看全部计划</el-button>
    </div>

    <div v-else class="plan-detail-content">
      <section class="plan-overview">
        <div class="plan-overview__left">
          <span class="plan-overview__icon">{{ plan.coverIcon || getCategoryIcon(plan.category) }}</span>
          <div class="plan-overview__copy">
            <h2 class="plan-overview__name">{{ plan.name }}</h2>
            <p class="plan-overview__desc">{{ plan.description }}</p>
            <div class="plan-overview__meta">
              <span>{{ plan.durationDays }}天</span>
              <span>{{ categoryLabel }}</span>
              <span>{{ difficultyStars }}</span>
              <span v-if="progress">{{ getStatusLabel(progress.status) }}</span>
            </div>
          </div>
        </div>

        <div class="plan-overview__right">
          <div class="progress-ring">
            <svg viewBox="0 0 80 80">
              <circle cx="40" cy="40" r="34" class="progress-ring__bg" />
              <circle
                cx="40"
                cy="40"
                r="34"
                class="progress-ring__fg"
                :stroke-dasharray="circumference"
                :stroke-dashoffset="circumference * (1 - progressPct / 100)"
              />
            </svg>
            <span>{{ progressPct }}%</span>
          </div>
          <div class="plan-overview__day">
            <strong>{{ currentDayDisplay }}</strong>
            <span>/ {{ plan.durationDays }} 天</span>
          </div>
        </div>
      </section>

      <section v-if="progress?.status === 'active' && todayDrills.length > 0" class="plan-section">
        <div class="section-head">
          <div>
            <p class="section-eyebrow">TODAY'S DRILLS</p>
            <h3 class="section-title">{{ todayTitle || `Day ${currentDayDisplay}` }}</h3>
          </div>
          <span v-if="todayAllDone" class="section-badge">今日已清空</span>
        </div>

        <div class="drill-list">
          <article
            v-for="(drill, index) in todayDrills"
            :key="`${drill.mode}-${index}`"
            class="drill-card"
            :class="{ 'drill-card--done': drill.completed }"
          >
            <div class="drill-card__left">
              <span class="drill-card__index">{{ index + 1 }}</span>
              <div class="drill-card__copy">
                <strong>{{ getModeLabel(drill.mode) }}</strong>
                <span>难度 {{ drill.difficulty || 1 }} · 目标 {{ drill.targetScore || 0 }} 分</span>
                <span v-if="drill.description">{{ drill.description }}</span>
              </div>
            </div>
            <div class="drill-card__right">
              <span v-if="drill.completed" class="drill-card__done">已完成</span>
              <el-button v-else type="primary" round @click="startDrill(drill)">开始训练</el-button>
            </div>
          </article>
        </div>
      </section>

      <section class="plan-section">
        <div class="section-head">
          <div>
            <p class="section-eyebrow">STAGE OVERVIEW</p>
            <h3 class="section-title">按阶段查看整套计划</h3>
          </div>
          <span class="section-hint">{{ stages.length }} 个阶段</span>
        </div>

        <div class="stage-tabs">
          <span
            v-for="(stage, index) in stages"
            :key="`${stage.name}-${index}`"
            class="stage-tab"
            :class="{ active: activeStage === index, current: index === (progress?.currentStage || 0) }"
            @click="activeStage = index"
          >
            {{ stage.name }}
          </span>
        </div>

        <div v-if="stages[activeStage]?.days?.length" class="days-grid">
          <button
            v-for="dayItem in stages[activeStage].days"
            :key="dayItem.day"
            type="button"
            class="day-cell"
            :class="{
              'day-cell--done': isDayCompleted(dayItem.day),
              'day-cell--today': dayItem.day === currentDayDisplay,
              'day-cell--future': dayItem.day > currentDayDisplay,
            }"
            @click="previewDay(dayItem)"
          >
            <span class="day-cell__num">Day {{ dayItem.day }}</span>
            <span class="day-cell__title">{{ dayItem.title || '训练日' }}</span>
          </button>
        </div>
      </section>

      <section v-if="previewDayItem" class="plan-section">
        <div class="section-head">
          <div>
            <p class="section-eyebrow">DAY PREVIEW</p>
            <h3 class="section-title">{{ previewDayItem.title || `Day ${previewDayItem.day}` }}</h3>
          </div>
          <span class="section-hint">阶段 {{ previewDayItem.stageName || stages[activeStage]?.name || '--' }}</span>
        </div>

        <div class="preview-list">
          <div
            v-for="(drill, index) in previewDayItem.drills || []"
            :key="`${previewDayItem.day}-${drill.mode}-${index}`"
            class="preview-item"
          >
            <span>{{ index + 1 }}. {{ getModeLabel(drill.mode) }}</span>
            <span>难度 {{ drill.difficulty || 1 }} · 目标 {{ drill.targetScore || 0 }} 分</span>
          </div>
        </div>
      </section>

      <section class="plan-actions">
        <template v-if="!progress">
          <el-button type="primary" round size="large" @click="handleJoin">加入计划</el-button>
        </template>
        <template v-else-if="progress.status === 'active'">
          <el-button round @click="handlePause">暂停计划</el-button>
          <el-button round type="danger" plain @click="handleAbandon">放弃计划</el-button>
        </template>
      </section>
    </div>
  </div>
</template>

<script setup name="TrainingPlanDetail">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft } from '@element-plus/icons-vue'
import useSettingsStore from '@/store/modules/settings'
import {
  abandonPlan,
  getPlanProgress,
  getPlanTodayDrills,
  getTrainingPlan,
  joinTrainingPlan,
  pausePlan,
} from '@/api/training'
import { ElMessage, ElMessageBox } from '@/utils/element-message'
import {
  getTrainingPlanCategoryIcon,
  getTrainingPlanCategoryLabel,
  normalizePlanProgress,
  parsePlanStages,
} from '../trainingPlanView.js'
import { getTrainingModeLabel } from '../trainingModeConfig.js'

const route = useRoute()
const router = useRouter()
const settingsStore = useSettingsStore()
const isDark = computed(() => settingsStore.sideTheme === 'theme-dark' || settingsStore.isDark)

const circumference = 2 * Math.PI * 34
const templateId = computed(() => Number(route.params.templateId || 0))
const loading = ref(true)
const plan = ref(null)
const progress = ref(null)
const todayDrills = ref([])
const todayTitle = ref('')
const activeStage = ref(0)
const previewDayItem = ref(null)

const categoryLabel = computed(() => getTrainingPlanCategoryLabel(plan.value?.category))
const progressPct = computed(() => Number(progress.value?.progressPercent ?? plan.value?.progressPercent ?? 0))
const currentDayDisplay = computed(() => Number(progress.value?.currentDay || 0))
const stages = computed(() => parsePlanStages(plan.value?.stagesJson))
const difficultyStars = computed(() => {
  const difficulty = Math.max(1, Number(plan.value?.difficulty || 1))
  return '★'.repeat(difficulty) + '☆'.repeat(Math.max(0, 3 - difficulty))
})
const completedDays = computed(() => {
  const raw = progress.value?.completedDaysJson
  if (!raw) {
    return {}
  }
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : raw
  } catch {
    return {}
  }
})
const todayAllDone = computed(() => todayDrills.value.length > 0 && todayDrills.value.every(drill => drill.completed))

function getCategoryIcon(category) {
  return getTrainingPlanCategoryIcon(category)
}

function getModeLabel(mode) {
  return getTrainingModeLabel(mode)
}

function getStatusLabel(status) {
  if (status === 'completed') return '已完成'
  if (status === 'paused') return '已暂停'
  if (status === 'abandoned') return '已放弃'
  return '进行中'
}

function isDayCompleted(day) {
  return Boolean(completedDays.value[String(day)])
}

function buildPreviewDay(stageIndex) {
  const currentStage = stages.value[stageIndex]
  if (!currentStage?.days?.length) {
    previewDayItem.value = null
    return
  }

  const currentDay = currentStage.days.find(day => day.day === currentDayDisplay.value)
  previewDayItem.value = currentDay || currentStage.days[0]
}

function previewDay(dayItem) {
  previewDayItem.value = {
    ...dayItem,
    stageName: stages.value[activeStage.value]?.name || '',
  }
}

async function fetchData() {
  loading.value = true
  previewDayItem.value = null
  todayDrills.value = []
  todayTitle.value = ''

  try {
    const planRes = await getTrainingPlan(templateId.value)
    if (!(planRes?.code === 200 && planRes.data)) {
      plan.value = null
      progress.value = null
      return
    }
    plan.value = planRes.data

    let nextProgress = null
    if (planRes.data.joined) {
      try {
        const progressRes = await getPlanProgress(templateId.value)
        if (progressRes?.code === 200 && progressRes.data) {
          nextProgress = normalizePlanProgress(progressRes.data)
        }
      } catch {
        nextProgress = null
      }
    }

    progress.value = nextProgress
    activeStage.value = nextProgress?.currentStage || 0
    buildPreviewDay(activeStage.value)

    if (nextProgress?.status === 'active') {
      try {
        const todayRes = await getPlanTodayDrills(templateId.value)
        if (todayRes?.code === 200 && todayRes.data) {
          todayDrills.value = Array.isArray(todayRes.data.drills) ? todayRes.data.drills : []
          todayTitle.value = todayRes.data.title || nextProgress.todayTitle || ''
          if (Number.isInteger(todayRes.data.stageIndex)) {
            activeStage.value = todayRes.data.stageIndex
            buildPreviewDay(activeStage.value)
          }
        } else {
          todayDrills.value = nextProgress.todayDrills || []
          todayTitle.value = nextProgress.todayTitle || ''
        }
      } catch {
        todayDrills.value = nextProgress.todayDrills || []
        todayTitle.value = nextProgress.todayTitle || ''
      }
    }
  } catch {
    plan.value = null
    progress.value = null
  } finally {
    loading.value = false
  }
}

function startDrill(drill) {
  router.push({
    name: 'PoseTraining',
    query: {
      mode: drill.mode,
      difficulty: drill.difficulty,
      planId: templateId.value,
      day: currentDayDisplay.value || 1,
    },
  })
}

async function handleJoin() {
  try {
    await joinTrainingPlan(templateId.value)
    ElMessage.success('已加入训练计划')
    await fetchData()
  } catch (error) {
    ElMessage.error(error?.message || '加入训练计划失败，请稍后重试')
  }
}

async function handlePause() {
  try {
    await ElMessageBox.confirm('确认暂停当前训练计划？后续仍可继续。', '暂停计划')
    await pausePlan(templateId.value)
    ElMessage.success('训练计划已暂停')
    await fetchData()
  } catch {
    // Ignore cancelled confirmation.
  }
}

async function handleAbandon() {
  try {
    await ElMessageBox.confirm('确认放弃当前训练计划？进度将不会继续推进。', '放弃计划', { type: 'warning' })
    await abandonPlan(templateId.value)
    ElMessage.success('训练计划已放弃')
    router.push({ name: 'TrainingPlans' })
  } catch {
    // Ignore cancelled confirmation.
  }
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped lang="scss">
.plan-detail-page {
  min-height: 100vh;
}

.plan-detail-header {
  margin-bottom: 20px;
}

.back-btn {
  font-weight: 700;
}

.plan-loading,
.plan-empty {
  max-width: 960px;
  margin: 0 auto;
}

.plan-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 72px 0;
  color: var(--bs-text-tertiary, #94a3b8);
}

.plan-detail-content {
  max-width: 960px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.plan-overview,
.plan-section {
  padding: 26px 28px;
  border-radius: 28px;
  border: 1px solid color-mix(in srgb, var(--bs-border, rgba(148, 163, 184, 0.24)) 100%, transparent);
  background:
    radial-gradient(circle at top left, color-mix(in srgb, var(--bs-primary, #2563eb) 10%, transparent), transparent 24%),
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--bs-bg-dark, #ffffff) 96%, #ffffff 4%),
      color-mix(in srgb, var(--bs-bg-dark-hover, #f8fafc) 92%, #ffffff 8%)
    );
  box-shadow:
    0 20px 44px rgba(15, 23, 42, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.55);
}

.plan-overview {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.plan-overview__left {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  flex: 1;
}

.plan-overview__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 58px;
  height: 58px;
  border-radius: 18px;
  font-size: 28px;
  background: rgba(37, 99, 235, 0.1);
}

.plan-overview__copy {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.plan-overview__name {
  margin: 0;
  font-size: 26px;
  font-weight: 800;
  color: var(--bs-text-primary, #0f172a);
}

.plan-overview__desc {
  margin: 0;
  font-size: 14px;
  line-height: 1.75;
  color: var(--bs-text-secondary, #64748b);
}

.plan-overview__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
  font-weight: 700;
  color: var(--bs-text-secondary, #64748b);
}

.plan-overview__meta span {
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(37, 99, 235, 0.08);
}

.plan-overview__right {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.progress-ring {
  position: relative;
  width: 84px;
  height: 84px;
}

.progress-ring svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.progress-ring span {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 800;
  color: var(--bs-text-primary, #0f172a);
}

.progress-ring__bg,
.progress-ring__fg {
  fill: none;
  stroke-width: 5;
}

.progress-ring__bg {
  stroke: rgba(148, 163, 184, 0.2);
}

.progress-ring__fg {
  stroke: var(--bs-primary, #2563eb);
  stroke-linecap: round;
}

.plan-overview__day {
  font-size: 13px;
  color: var(--bs-text-secondary, #64748b);
}

.plan-overview__day strong {
  font-size: 20px;
  color: var(--bs-text-primary, #0f172a);
}

.section-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.section-eyebrow {
  margin: 0 0 4px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.22em;
  color: color-mix(in srgb, var(--bs-primary, #2563eb) 78%, #ffffff 22%);
}

.section-title {
  margin: 0;
  font-size: 20px;
  font-weight: 800;
  color: var(--bs-text-primary, #0f172a);
}

.section-hint {
  font-size: 12px;
  color: var(--bs-text-tertiary, #94a3b8);
}

.section-badge {
  padding: 6px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 800;
  color: #ffffff;
  background: linear-gradient(135deg, #22c55e, #16a34a);
}

.drill-list,
.preview-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.drill-card,
.preview-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 16px 18px;
  border-radius: 18px;
  border: 1px solid rgba(148, 163, 184, 0.14);
  background: color-mix(in srgb, var(--bs-bg-dark, rgba(255, 255, 255, 0.92)) 92%, transparent);
}

.drill-card--done {
  opacity: 0.72;
}

.drill-card__left {
  display: flex;
  align-items: center;
  gap: 14px;
}

.drill-card__index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 14px;
  font-weight: 800;
  color: #ffffff;
  background: linear-gradient(135deg, var(--bs-primary, #2563eb), #38bdf8);
}

.drill-card__copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: var(--bs-text-secondary, #64748b);
}

.drill-card__copy strong {
  font-size: 15px;
  color: var(--bs-text-primary, #0f172a);
}

.drill-card__done {
  font-size: 12px;
  font-weight: 700;
  color: #16a34a;
}

.stage-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 18px;
}

.stage-tab {
  padding: 10px 14px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 700;
  color: var(--bs-text-secondary, #64748b);
  background: rgba(148, 163, 184, 0.08);
  cursor: pointer;
}

.stage-tab.active {
  color: #ffffff;
  background: linear-gradient(135deg, var(--bs-primary, #2563eb), #38bdf8);
}

.stage-tab.current {
  box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.16);
}

.days-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 10px;
}

.day-cell {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px;
  border: 0;
  border-radius: 18px;
  text-align: left;
  cursor: pointer;
  background: color-mix(in srgb, var(--bs-bg-dark, rgba(255, 255, 255, 0.92)) 92%, transparent);
  border: 1px solid rgba(148, 163, 184, 0.14);
}

.day-cell--done {
  border-color: rgba(34, 197, 94, 0.26);
}

.day-cell--today {
  border-color: rgba(37, 99, 235, 0.24);
}

.day-cell--future {
  opacity: 0.72;
}

.day-cell__num {
  font-size: 13px;
  font-weight: 800;
  color: var(--bs-text-primary, #0f172a);
}

.day-cell__title {
  font-size: 12px;
  color: var(--bs-text-secondary, #64748b);
}

.preview-item {
  font-size: 13px;
  color: var(--bs-text-secondary, #64748b);
}

.plan-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  padding-bottom: 12px;
}

@media (max-width: 768px) {
  .plan-overview,
  .section-head {
    flex-direction: column;
    align-items: flex-start;
  }

  .plan-overview,
  .plan-section {
    padding: 22px 20px;
  }

  .plan-actions {
    flex-direction: column;
  }
}
</style>

<template>
  <article class="training-plan-card" :class="{ 'training-plan-card--joined': plan.joined }">
    <div class="plan-card__head">
      <el-icon class="plan-card__icon" aria-hidden="true"><component :is="categoryIcon" /></el-icon>
      <span class="plan-card__category">{{ getTrainingPlanCategoryLabel(plan.category) }}</span>
      <span v-if="plan.joined" class="plan-card__status">{{ status }}</span>
    </div>
    <h3>{{ plan.name }}</h3>
    <p v-if="plan.description" class="plan-card__description">{{ plan.description }}</p>

    <div class="plan-card__data">
      <div class="plan-card__facts">
        <span v-if="plan.totalDays > 0"><el-icon aria-hidden="true"><Clock /></el-icon><strong>{{ plan.totalDays }}</strong> 天周期</span>
        <span v-if="plan.difficulty"><el-icon aria-hidden="true"><TrendCharts /></el-icon>{{ difficulty }}</span>
        <span v-if="plan.progressStatus === 'active' && plan.currentDay > 0"><el-icon aria-hidden="true"><Flag /></el-icon>第 {{ plan.currentDay }} 天</span>
      </div>
      <el-progress v-if="plan.joined" class="plan-card__ring" type="circle" :percentage="percentage"
        :width="76" :stroke-width="6" color="#3fa3e8" aria-label="计划完成度" />
    </div>

    <footer class="plan-card__actions">
      <router-link class="plan-card__detail" :to="{ name: 'TrainingPlanDetail', params: { templateId: plan.templateId } }">
        {{ plan.progressStatus === 'active' ? '查看任务' : '查看详情' }}<el-icon aria-hidden="true"><ArrowRight /></el-icon>
      </router-link>
      <el-button v-if="!plan.joined" round class="plan-card__join" :loading="joining" :disabled="joinDisabled && !joining"
        @click="$emit('join')">加入计划</el-button>
    </footer>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { ArrowRight, Clock, Compass, Flag, TrendCharts } from '@element-plus/icons-vue'
import { getTrainingPlanCategoryLabel } from '../trainingPlanView.js'
import { categoryIcons, planCategory } from './planCategories.js'

const props = defineProps({
  plan: { type: Object, required: true },
  joining: Boolean,
  joinDisabled: Boolean,
})
defineEmits(['join'])

const statusLabels = { active: '进行中', completed: '已完成', paused: '已暂停', abandoned: '已放弃' }
const difficultyLabels = { 1: '入门', 2: '进阶', 3: '挑战' }
const categoryIcon = computed(() => categoryIcons[planCategory(props.plan.category)] ?? Compass)
const percentage = computed(() => Math.max(0, Math.min(100, props.plan.progressPercent || 0)))
const status = computed(() => statusLabels[props.plan.progressStatus] ?? '已加入')
const difficulty = computed(() => difficultyLabels[props.plan.difficulty] ?? `难度 ${props.plan.difficulty}`)
</script>

<style scoped>
.training-plan-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  padding: 18px;
  border: 1px solid var(--training-line);
  border-radius: 23px;
  background: #fff;
  box-shadow: var(--training-shadow);
  transition: border-color .2s ease, box-shadow .2s ease;
}
.training-plan-card--joined { border-color: #cde5f6; }
.training-plan-card:hover { border-color: #a5d4f4; box-shadow: 0 5px 20px rgba(21, 71, 110, .07); }
.plan-card__head,
.plan-card__data,
.plan-card__actions { display: flex; align-items: center; gap: 8px; }
.plan-card__icon { flex-shrink: 0; width: 43px; height: 43px; border-radius: 15px; background: #e3f3ff; color: var(--training-deep); font-size: 23px; }
.plan-card__category { color: var(--training-deep); font-size: 13px; }
.plan-card__status { margin-inline-start: auto; padding: 5px 9px; border-radius: 14px; background: #eef6fc; color: var(--training-deep); font-size: 12px; }
.training-plan-card h3 { margin: 0; font-size: 19px; font-weight: 600; overflow-wrap: anywhere; }
.plan-card__description { margin: 0; color: var(--training-muted); font-size: 13px; line-height: 1.55; }
.plan-card__data { min-height: 52px; margin-top: auto; justify-content: space-between; }
.plan-card__facts { display: flex; flex-wrap: wrap; gap: 6px 10px; color: var(--training-muted); font-size: 13px; }
.plan-card__facts span { display: inline-flex; align-items: center; gap: 4px; }
.plan-card__facts .el-icon { color: var(--training-deep); font-size: 16px; }
.plan-card__facts strong { color: #0b2e47; font-size: 23px; font-weight: 500; font-variant-numeric: tabular-nums; }
.plan-card__ring { flex: none; }
.plan-card__ring :deep(.el-progress__text) { color: var(--training-deep); font-weight: 600; font-variant-numeric: tabular-nums; }
.plan-card__ring :deep(.el-progress-circle__track) { stroke: #e7f1f9; }
.plan-card__actions { flex-wrap: wrap; justify-content: space-between; border-top: 1px solid var(--training-line); padding-top: 10px; }
.plan-card__detail { display: inline-flex; align-items: center; gap: 5px; min-height: 40px; padding: 0 9px; border-radius: 20px; color: var(--training-deep); font-size: 13px; font-weight: 600; }
.plan-card__detail:hover { background: #eef6fc; }
.plan-card__join { --el-button-bg-color: var(--training-lime); --el-button-border-color: var(--training-lime); --el-button-text-color: #273400; --el-button-hover-bg-color: #e0ef8b; --el-button-hover-border-color: #d6e76c; --el-button-hover-text-color: #273400; min-height: 40px; }

@media (prefers-reduced-motion: reduce) {
  .training-plan-card, .plan-card__ring :deep(path), .plan-card__join { transition: none; }
}
</style>

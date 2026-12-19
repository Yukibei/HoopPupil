<script setup lang="ts">
import { computed } from 'vue'
import { ElOption, ElSelect } from 'element-plus'
import { ArrowRight, Basketball, Check } from '@element-plus/icons-vue'
import { TRAINING_MODE_ORDER, getTrainingModeLabel } from '@/views/ai-pose/training/trainingModeConfig'
import type { Period, Resource, TrainingDay } from './daily.types'

const props = defineProps<{ trend: Resource<TrainingDay[]>; minutes: number; sessions: number; mode: string; period: Period; days: TrainingDay[] }>()
const emit = defineEmits<{ 'update:mode': [value: string]; 'update:period': [value: Period] }>()
const ranges: Period[] = ['D', 'W', 'M']
const periodLabel = computed(() => ({ D: '今天', W: '近 7 天', M: '近 30 天' })[props.period])
const status = computed(() => ({ loading: '正在读取你的训练记录…', error: '训练记录读取失败，请刷新重试。', forbidden: '当前账号没有查看训练统计的权限。', ready: props.sessions ? `${periodLabel.value}完成 ${props.sessions} 次训练` : `${periodLabel.value}还没有训练记录，从今天开始。` })[props.trend.state])
const marks = computed(() => {
  const recent = props.days.slice(-24)
  return Array.from({ length: 24 }, (_, index) => Boolean(recent[index - (24 - recent.length)]?.sessions))
})
function changeMode(value: string) { emit('update:mode', value) }
</script>

<template>
  <section class="practice-status" aria-label="我的训练状态">
    <div class="practice-status__heading"><h3>我的训练状态</h3><router-link to="/ai-pose/training/progress" aria-label="查看训练记录"><ArrowRight /></router-link></div>
    <div class="practice-status__controls">
      <p class="practice-status__intro">把热爱变成日常。<br />记录每一次出手，让努力有迹可循。</p>
      <ElSelect :model-value="mode" class="practice-status__mode" aria-label="训练模式" popper-class="practice-mode-menu" :show-arrow="false" @update:model-value="changeMode">
        <ElOption v-for="item in TRAINING_MODE_ORDER" :key="item" :label="getTrainingModeLabel(item)" :value="item"><span>{{ getTrainingModeLabel(item) }}</span><Check v-if="mode === item" class="practice-mode-menu__check" /></ElOption>
      </ElSelect>
    </div>
    <div class="practice-status__metrics">
      <div class="practice-status__marks" aria-hidden="true"><Basketball v-for="(on, index) in marks" :key="index" :class="{ 'is-on': trend.state === 'ready' && on }" /></div>
      <div class="practice-status__amount"><div><strong>{{ trend.state === 'ready' ? minutes : '—' }}</strong><span>分钟</span></div><small>{{ periodLabel }} · {{ getTrainingModeLabel(mode) }}</small></div>
    </div>
    <div class="practice-status__footer">
      <p class="practice-status__message" role="status">{{ status }}</p>
      <div class="practice-status__periods" aria-label="训练统计周期"><button v-for="range in ranges" :key="range" type="button" :aria-pressed="period === range" :aria-label="({ D: '今天', W: '近七天', M: '近三十天' })[range]" @click="$emit('update:period', range)">{{ range }}</button></div>
    </div>
  </section>
</template>

<style scoped>
.practice-status { margin: 0 0 .75rem; padding: .875rem; border-radius: 1.125rem; color: #fff; background: linear-gradient(145deg, #3199e5 0%, #3ea2e8 46%, #43a6ea 100%); font-family: 'Inter', 'Segoe UI', system-ui, sans-serif; }
.practice-status__heading { display: flex; align-items: center; justify-content: space-between; gap: .75rem; }
.practice-status__heading h3 { margin: 0; color: #fff; font-size: .875rem; font-weight: 600; }
.practice-status__heading a { display: grid; place-items: center; width: 1.5rem; height: 1.5rem; color: #fff; }
.practice-status__heading svg { width: 1rem; height: 1rem; }
.practice-status__controls { display: flex; flex-wrap: wrap; align-items: center; gap: .625rem .75rem; margin-top: .5rem; }
.practice-status .practice-status__intro { flex: 1 1 10rem; margin: 0; font-size: .75rem; line-height: 1.6; color: rgb(255 255 255 / .9); }
.practice-status__mode { flex: 0 0 7.25rem; width: 7.25rem; max-width: 100%; --el-select-input-focus-border-color: transparent; }
.practice-status__mode :deep(.el-select__wrapper) { min-height: 2rem; padding: .375rem .75rem; border-radius: 2rem; background: #d2e659; box-shadow: none; transition: background .18s; }
.practice-status__mode :deep(.el-select__wrapper:hover), .practice-status__mode :deep(.el-select__wrapper.is-focused) { background: #def08a; box-shadow: inset 0 0 0 1px rgb(22 24 12 / .15); }
.practice-status__mode :deep(.el-select__selected-item), .practice-status__mode :deep(.el-select__caret) { color: #16180c; font-size: .75rem; font-weight: 600; }
.practice-status__metrics { display: flex; align-items: center; justify-content: space-between; gap: .75rem; margin-block: .75rem; }
.practice-status__marks { display: grid; grid-template-columns: repeat(6, 1fr); gap: .3125rem; width: 42%; max-width: 6rem; }
.practice-status__marks svg { display: block; width: 100%; height: auto; aspect-ratio: 1; color: rgb(255 255 255 / .75); }
.practice-status__marks .is-on { color: #055897; }
.practice-status__amount { text-align: right; min-width: 0; }
.practice-status__amount strong { font-size: 2.75rem; font-weight: 300; line-height: 1; letter-spacing: -.05em; font-variant-numeric: tabular-nums; }
.practice-status__amount span { margin-left: .25rem; font-size: .75rem; }
.practice-status__amount small { display: block; margin-top: .375rem; font-size: .5625rem; color: rgb(255 255 255 / .85); }
.practice-status__footer { display: flex; align-items: center; justify-content: space-between; gap: .75rem; }
.practice-status .practice-status__message { flex: 1; margin: 0; color: rgb(255 255 255 / .9); font-size: .625rem; line-height: 1.6; }
.practice-status__periods { display: flex; flex-shrink: 0; gap: .3125rem; }
.practice-status__periods button { width: 1.875rem; height: 1.875rem; padding: 0; border: 0; border-radius: 50%; background: rgb(255 255 255 / .16); color: #fff; font: 500 .6875rem 'Inter', sans-serif; cursor: pointer; transition: background .18s, color .18s; }
.practice-status__periods button:hover { background: rgb(255 255 255 / .3); }
.practice-status__periods button[aria-pressed='true'] { background: #fff; color: #000; }
.workspace-shell .practice-status :focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
@media (prefers-reduced-motion: reduce) { .practice-status__periods button, .practice-status__mode :deep(.el-select__wrapper) { transition: none; } }
</style>

<style>
.practice-mode-menu.el-popper { padding: .375rem; border: 1px solid #e6eef4; border-radius: 1rem; background: #fff; box-shadow: 0 .75rem 2rem rgb(21 71 110 / .14); --el-fill-color-light: #f0f8fc; --el-color-primary: #667400; --el-text-color-regular: #3f4045; }
.practice-mode-menu .el-select-dropdown__list { padding: 0; }
.practice-mode-menu .el-select-dropdown__item { display: flex; align-items: center; justify-content: space-between; gap: 1rem; height: 2.25rem; margin: .125rem 0; padding: 0 .75rem; border-radius: .625rem; color: #3f4045; font: 400 .75rem/2.25rem 'Inter', 'Segoe UI', system-ui, sans-serif; }
.practice-mode-menu .el-select-dropdown__item.is-hovering { background: #eef6fc; }
.practice-mode-menu .el-select-dropdown__item.is-selected { background: #eef4cf; color: #4e5900; font-weight: 600; }
.practice-mode-menu__check { width: .875rem; height: .875rem; flex-shrink: 0; color: #7d8c08; }
</style>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Aim, ArrowLeft, ArrowRight, Basketball, DataLine, VideoCamera } from '@element-plus/icons-vue'
import DailyTrend from './DailyTrend.vue'
import { getTrainingModeLabel } from '@/views/ai-pose/training/trainingModeConfig'
import type { ReidDay, Resource, ServiceHealth, TrainingDay, TrainingSummary } from './daily.types'

const props = defineProps<{ training: Resource<TrainingSummary>; trend: Resource<TrainingDay[]>; reid: Resource<ReidDay[]>; health: Resource<ServiceHealth>; days: TrainingDay[]; mode: string }>()
const guides = [
  { title: '从稳定的出手，找到自己的投篮节奏', label: '投篮训练', text: '先站稳，再举球。关注起手、抬升与跟手的连续轨迹，在重复练习中建立稳定的出手习惯。' },
  { title: '把控球的主动权，留在自己手里', label: '运球触点', text: '从低运球开始，逐步练习提拉与换手。让双手熟悉篮球的落点，再把节奏带入每一次变向。' },
  { title: '好的防守，从每一步横移开始', label: '防守脚步', text: '保持低重心，沿目标完成横移、站稳与回收。先控制身体，再逐步提高脚步移动的速度。' }
]
const page = ref(0)
const guide = computed(() => guides[page.value])
const total = computed(() => props.reid.data?.reduce((sum, day) => sum + Number(day.count), 0) || 0)
const success = computed(() => props.reid.data?.reduce((sum, day) => sum + Number(day.successCount), 0) || 0)
const ratio = computed(() => total.value ? Math.min(100, Math.round(success.value / total.value * 100)) : null)
const litBars = computed(() => ratio.value == null ? 0 : Math.round(ratio.value * .3))
function message(state: string) { return state === 'loading' ? '正在读取数据…' : state === 'forbidden' ? '当前账号暂无查看权限' : '数据读取失败，请刷新重试' }
const services = computed(() => {
  if (props.health.state !== 'ready' || !props.health.data) return [{ label: props.health.state === 'forbidden' ? '服务状态无查看权限' : props.health.state === 'loading' ? '正在检测服务' : '服务状态检测失败', ok: false }]
  const h = props.health.data
  return [{ label: h.reidMockMode ? 'ReID · 模拟模式' : h.reidAvailable ? 'ReID · 可用' : 'ReID · 不可用', ok: h.reidAvailable && !h.reidMockMode }, { label: h.actionAvailable ? '动作识别 · 可用' : '动作识别 · 不可用', ok: h.actionAvailable }]
})
</script>

<template>
  <article class="daily-card daily-guide">
    <div class="daily-guide__symbols" aria-hidden="true"><span><Basketball /></span><span><Aim /></span><span><DataLine /></span></div>
    <h2>{{ guide.title }}</h2>
    <router-link to="/ai-pose/training" class="daily-guide__tag"><Basketball />{{ guide.label }}</router-link>
    <p>{{ guide.text }}</p>
    <footer><div><strong>{{ page + 1 }}</strong><span>/{{ guides.length }}</span></div><div class="daily-pager"><button type="button" aria-label="上一条训练指导" @click="page = (page + guides.length - 1) % guides.length"><ArrowLeft /></button><button type="button" aria-label="下一条训练指导" @click="page = (page + 1) % guides.length"><ArrowRight /></button></div></footer>
  </article>
  <article class="daily-card daily-recognition">
    <header class="daily-stat-heading"><span class="daily-stat-icon"><VideoCamera /></span><h2>识别概览</h2><span class="daily-scope">平台</span></header>
    <div class="daily-stat-caption"><span>近 7 天识别任务</span><span>真实任务统计</span></div>
    <template v-if="reid.state === 'ready'">
      <div class="daily-stat-number"><strong>{{ success }}</strong><span>/ {{ total }} 次</span></div>
      <div class="daily-bar-labels"><span>已完成</span><span>{{ ratio == null ? '暂无任务' : `${ratio}%` }}</span></div>
      <div class="daily-bars" role="img" :aria-label="`近七天共 ${total} 次识别任务，完成 ${success} 次`"><i v-for="bar in 30" :key="bar" :class="{ on: bar <= litBars }" /></div>
      <div class="daily-recognition__totals"><div><strong>{{ total }}</strong><span>全部任务</span></div><div><strong>{{ success }}</strong><span>已完成</span></div><div><strong>{{ Math.max(0, total - success) }}</strong><span>未完成</span></div></div>
    </template>
    <p v-else class="daily-empty" role="status">{{ message(reid.state) }}</p>
    <div class="daily-service-list"><span v-for="service in services" :key="service.label" :class="{ 'is-ok': service.ok }"><i />{{ service.label }}</span></div>
  </article>
  <article class="daily-card daily-progress">
    <header class="daily-stat-heading"><span class="daily-stat-icon"><DataLine /></span><h2>训练趋势</h2><router-link to="/ai-pose/training/progress" aria-label="查看全部训练记录"><ArrowRight /></router-link></header>
    <div class="daily-stat-caption"><span>{{ getTrainingModeLabel(mode) }} · 时长 / 分钟</span><span>个人</span></div>
    <DailyTrend v-if="trend.state === 'ready' && days.some(day => day.sessions > 0)" :days="days" />
    <div v-else class="daily-trend-empty" role="status"><DataLine /><p>{{ trend.state === 'ready' ? '还没有训练记录，期待你的第一条曲线。' : message(trend.state) }}</p></div>
    <footer class="daily-streak"><div><strong>{{ training.state === 'ready' ? training.data?.currentStreak : '—' }}</strong><span>天</span></div><p>全部模式<br />连续训练<span>{{ training.state === 'ready' ? (training.data?.currentStreak ? '保持你的节奏！' : '今天就是开始。') : message(training.state) }}</span></p></footer>
  </article>
</template>

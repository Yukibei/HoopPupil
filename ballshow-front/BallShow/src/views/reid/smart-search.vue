<template>
  <div class="reid-smart-page" data-agent-key="smart-search-root">
    <header class="page-header">
      <div>
        <ReidAnimatedTitle text="智能检索" size="2.5rem" />
        <p class="page-desc">基于 ReID 的图片/视频球员识别工作台</p>
      </div>
      <router-link to="/reid/insights" class="search-history-link">查看检索洞察<ArrowRight /></router-link>
    </header>

    <div class="reid-search-content">
      <section class="search-metrics" aria-label="检索数据概览">
        <article v-for="item in metricCards" :key="item.key" class="search-metric">
          <span class="search-metric__label">{{ item.label }}</span>
          <span class="search-metric__icon"><component :is="item.icon" /></span>
          <strong class="search-metric__value">{{ item.value }}</strong>
          <span class="search-metric__helper">{{ item.helper }}</span>
        </article>
      </section>

      <section class="search-intro" aria-labelledby="search-intro-title">
        <div class="search-intro__copy">
          <span class="search-intro__eyebrow">PLAYER RE-IDENTIFICATION</span>
          <h2 id="search-intro-title">{{ activeMode === 'image' ? '从一张截图，找到场上的他。' : '沿着比赛时间线，找到他的身影。' }}</h2>
          <p>{{ activeMode === 'image' ? '上传球员图片，查看相似样本与身份匹配；结合球员档案，对结果进行确认或纠正。' : '上传比赛片段，查看球员出现的时间区间，在视频回看中核对识别结果。' }}</p>
        </div>
        <ol class="search-intro__flow">
          <li v-for="(step, index) in searchSteps" :key="step.title"><span>0{{ index + 1 }}</span><strong>{{ step.title }}</strong><small>{{ step.description }}</small></li>
        </ol>
      </section>

      <section class="reid-search-workspace" data-agent-key="workspace-shell" aria-labelledby="search-workspace-title">
        <div class="search-workspace-heading">
          <div><h2 id="search-workspace-title">开始一次检索</h2><p>{{ activeMode === 'image' ? '选择球员截图，设置范围后开始匹配。' : '选择比赛视频，按需要调整抽帧间隔。' }}</p></div>
          <div class="search-mode-switch" role="group" aria-label="检索模式" data-agent-key="mode-switch">
            <button v-for="mode in modeOptions" :key="mode.key" type="button" :class="{ 'is-active': activeMode === mode.key }" :aria-pressed="activeMode === mode.key" @click="activeMode = mode.key"><component :is="mode.icon" />{{ mode.label }}</button>
          </div>
        </div>
        <div v-if="activeMode === 'video'" class="search-lightweight-notice" role="note"><strong>轻量分析模式</strong><span>演示服务器已降低抽帧密度与任务并发，仍可查看核心时间线与 ReID 结果。</span></div>
        <ReidQuery v-if="activeMode === 'image'" ref="imageSearchRef" embedded :show-history="false" />
        <VideoSearch v-else ref="videoSearchRef" embedded />
      </section>

      <section class="search-recent" aria-labelledby="search-recent-title">
        <div class="search-recent-heading"><div><h2 id="search-recent-title">最近检索</h2><p>继续查看最近的任务，或载入结果进行复核。</p></div><span>RECENT ACTIVITY</span></div>
        <HistoryTable v-if="activeMode === 'image'" :page-size="4" view-all-path="/reid/insights?tab=tasks&mode=image" @load-result="handleImageResult" />
        <ReidVideoTaskTable v-else compact :page-size="4" :show-pagination="false" title="最近视频任务" view-all-path="/reid/insights?tab=tasks&mode=video" @open-task="handleVideoTask" />
      </section>

      <BaselineComparePanel />
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, DataAnalysis, PictureFilled, TrendCharts, VideoCamera } from '@element-plus/icons-vue'
import { getReidTrend, getSummary } from '@/api/dashboard'
import ReidAnimatedTitle from './components/ReidAnimatedTitle.vue'
import HistoryTable from './components/HistoryTable.vue'
import ReidVideoTaskTable from './components/ReidVideoTaskTable.vue'
import ReidQuery from './query.vue'
import VideoSearch from './video-search.vue'
import BaselineComparePanel from './components/BaselineComparePanel.vue'

const route = useRoute()
const router = useRouter()
const imageSearchRef = ref(null)
const videoSearchRef = ref(null)
const activeMode = computed({
  get: () => route.query.mode === 'video' ? 'video' : 'image',
  set(mode) {
    if (mode === activeMode.value) return
    const query = { ...route.query, mode }
    delete query.taskId
    router.replace({ query })
  }
})
const summary = ref(null)
const trendData = ref(null)

const modeOptions = [
  { key: 'image', label: '图片检索', icon: PictureFilled },
  { key: 'video', label: '视频检索', icon: VideoCamera }
]
const searchSteps = computed(() => activeMode.value === 'image' ? [
  { title: '上传图片', description: '选择清晰的球员截图' },
  { title: '匹配身份', description: '查看 Top-K 相似结果' },
  { title: '确认结果', description: '核对档案，反馈纠偏' }
] : [
  { title: '上传视频', description: '选择需要分析的片段' },
  { title: '等待分析', description: '跟踪抽帧与识别进度' },
  { title: '回看核对', description: '沿时间线定位球员' }
])
const successRate = computed(() => {
  if (!trendData.value) return '—'
  const total = trendData.value.reduce((sum, item) => sum + Number(item.count || 0), 0)
  const success = trendData.value.reduce((sum, item) => sum + Number(item.successCount || 0), 0)
  return total ? `${Math.min(100, Math.round((success / total) * 100))}%` : '—'
})
const metricCards = computed(() => [
  { key: 'today', label: '今日检索', value: formatCount('todaySearchCount'), helper: '今日提交的检索任务', icon: DataAnalysis },
  { key: 'success', label: '近 7 天成功率', value: successRate.value, helper: '图片检索任务统计 · 无记录时不计算', icon: TrendCharts },
  { key: 'image', label: '图片任务', value: formatCount('reidTaskCount'), helper: '累计图片检索任务', icon: PictureFilled },
  { key: 'video', label: '视频任务', value: formatCount('videoTaskCount'), helper: '累计视频检索任务', icon: VideoCamera }
])

function formatCount(key) {
  return summary.value ? new Intl.NumberFormat('zh-CN').format(Number(summary.value[key] || 0)) : '—'
}
function loadOverview() {
  getSummary({ silentError: true }).then(res => {
    summary.value = res?.data || null
  }).catch(() => {})
  getReidTrend({ days: 7 }).then(res => {
    trendData.value = res?.data || []
  }).catch(() => {})
}
function handleImageResult(taskId) {
  openTask('image', taskId)
}
function handleVideoTask(taskId) {
  openTask('video', taskId)
}
function openTask(mode, taskId) {
  if (!taskId) return
  const id = String(taskId)
  if (activeMode.value === mode && route.query.taskId === id) {
    restoreTask(mode, id)
    return
  }
  router.replace({ query: { ...route.query, mode, taskId: id } })
}
async function restoreTask(mode, taskId) {
  await nextTick()
  if (mode === 'video') videoSearchRef.value?.openTask?.(taskId)
  else imageSearchRef.value?.loadTaskResult?.(taskId)
}
watch(
  () => [activeMode.value, route.query.taskId],
  ([mode, taskId]) => {
    if (taskId) restoreTask(mode, taskId)
  },
  { immediate: true }
)
loadOverview()
</script>

<style scoped src="./smart-search/smart-search.css"></style>
<style scoped src="./smart-search/search-panels.css"></style>
<style src="./smart-search/search-select.css"></style>

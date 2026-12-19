<template>
  <div class="progress-dashboard" :aria-busy="loading">
    <el-skeleton v-if="loading" :rows="5" animated class="dashboard-card" />
    <div v-if="!loading && unavailable" class="dashboard-notice" role="status">
      <span>有训练数据暂时无法加载。</span>
      <el-button round @click="loadDashboard">重新加载</el-button>
    </div>

    <template v-if="!loading">
      <section class="metric-grid" aria-label="训练概览">
        <article v-for="metric in metrics" :key="metric.label" class="dashboard-card metric-card" :class="metric.theme">
          <h2 class="card-heading"><el-icon aria-hidden="true"><component :is="metric.icon" /></el-icon>{{ metric.label }}</h2>
          <div class="metric-card__value">{{ metric.value }}<small v-if="metric.unit">{{ metric.unit }}</small></div>
          <div class="metric-card__foot">
            <span>{{ metric.detail }}</span>
            <span v-if="metric.bars?.length" class="metric-bars" aria-hidden="true">
              <i v-for="(height, index) in metric.bars" :key="index" :style="{ '--bar-height': `${height}%` }" />
            </span>
          </div>
        </article>
      </section>

      <div class="dashboard-grid">
        <section class="dashboard-card trend-card">
          <div class="card-toolbar">
            <div>
              <h2 class="card-heading"><el-icon aria-hidden="true"><TrendCharts /></el-icon>训练趋势</h2>
              <p class="card-caption">最近 30 天</p>
            </div>
            <div class="metric-switch" role="group" aria-label="趋势指标">
              <button v-for="metric in TREND_METRICS" :key="metric.key" type="button"
                :aria-pressed="selectedMetric.key === metric.key" @click="selectedMetric = metric">{{ metric.label }}</button>
            </div>
          </div>
          <div v-if="trendRows.some(day => day.sessions > 0)" ref="trendChart" class="trend-chart" />
          <p v-else class="dashboard-empty">{{ trendAvailable ? '最近 30 天暂无训练记录。' : '训练趋势暂不可用。' }}</p>
        </section>

        <section class="dashboard-card calendar-card">
          <h2 class="card-heading"><el-icon aria-hidden="true"><Calendar /></el-icon>训练打卡</h2>
          <p class="card-caption">最近 12 周</p>
          <template v-if="trendAvailable">
            <div class="calendar-count">{{ activeDays }}<small>天有训练</small></div>
            <div class="calendar-layout">
              <div class="calendar-weekdays" aria-hidden="true"><span>一</span><span>三</span><span>五</span><span>日</span></div>
              <div class="calendar-grid" role="list" aria-label="每日训练次数">
                <span v-for="(day, index) in calendarDays" :key="index" class="calendar-cell" role="listitem"
                  :aria-hidden="day.empty || undefined" :aria-label="day.label" :title="day.label"
                  :style="{ opacity: day.empty ? 0 : day.opacity }" />
              </div>
            </div>
            <div class="calendar-scale" aria-hidden="true"><span>少</span><i v-for="level in [.08, .35, .65, 1]" :key="level" :style="{ opacity: level }" /><span>多</span></div>
          </template>
          <p v-else class="dashboard-empty">训练打卡暂不可用。</p>
        </section>

        <section class="dashboard-card">
          <div class="card-toolbar">
            <h2 class="card-heading"><el-icon aria-hidden="true"><Aim /></el-icon>模式表现</h2>
            <span class="section-label">历史最佳</span>
          </div>
          <div v-if="modeBreakdown.length" class="mode-grid">
            <article v-for="mode in modeBreakdown" :key="mode.mode" class="mode-card">
              <div class="mode-card__heading"><el-icon aria-hidden="true"><component :is="modeIcons[mode.mode]" /></el-icon>{{ mode.label }}</div>
              <strong>{{ mode.bestScore > 0 ? mode.bestScore.toLocaleString('zh-CN') : '—' }}</strong>
              <span>{{ mode.totalSessions }} 次训练<span v-if="mode.title"> · {{ mode.title.label }}</span></span>
            </article>
          </div>
          <p v-else class="dashboard-empty">模式表现暂不可用。</p>
        </section>

        <section class="dashboard-card">
          <h2 class="card-heading"><el-icon aria-hidden="true"><DataAnalysis /></el-icon>能力对比</h2>
          <template v-if="radarHasScores">
            <p class="card-caption">各模式月最佳得分换算至 0–100</p>
            <div class="radar-legend"><span>本月</span><span>上月</span></div>
            <div ref="radarChart" class="radar-chart" />
          </template>
          <p v-else class="dashboard-empty">{{ radarSeries ? '近两个月暂无可比较的成绩。' : '能力对比暂不可用。' }}</p>
        </section>
      </div>
    </template>

    <ShotAnalysisPanel mode="spot_shooting" :is-dark="false" />
  </div>
</template>

<script setup name="TrainingProgressPanel">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { Aim, Basketball, Calendar, Clock, DataAnalysis, Lightning, Odometer, Stopwatch, TrendCharts } from '@element-plus/icons-vue'
import ShotAnalysisPanel from '@/views/ai-pose/components/training/ShotAnalysisPanel.vue'
import { getTrainingSummary, getTrainingTrends, getBestRecords, getMonthlyBest } from '@/api/training'
import { getHistory } from '../trainingRecords.js'
import { TRAINING_MODE_ORDER, getTrainingModeLabel } from '../trainingModeConfig.js'
import {
  aggregateTrendRows, buildBestScoreMap, buildCalendarDays, buildModeBreakdown, buildRadarSeries,
  collectLocalComboStats, formatDuration, getMonthString, summarizeRecentWeek, TREND_METRICS,
} from './progressView.js'
import { radarOptions, trendOptions, useDashboardChart } from './dashboardCharts.js'

const modeIcons = {
  dribble_touch: Basketball,
  shooting_form: Aim,
  defense_slide: Odometer,
  spot_shooting: DataAnalysis,
  free_throw: Stopwatch,
  crossover_drill: Lightning,
}

const loading = ref(true)
const dashboard = shallowRef(null)
const selectedMetric = ref(TREND_METRICS[0])
const trendChart = ref(null)
const radarChart = ref(null)
const trendAvailable = computed(() => Array.isArray(dashboard.value?.dailyRows))
const trendRows = computed(() => dashboard.value?.dailyRows?.slice(-30) ?? [])
const calendarDays = computed(() => buildCalendarDays(dashboard.value?.dailyRows ?? []))
const activeDays = computed(() => calendarDays.value.filter(day => day.sessions > 0).length)
const modeBreakdown = computed(() => dashboard.value?.modes ?? [])
const radarSeries = computed(() => dashboard.value?.radar)
const radarHasScores = computed(() => radarSeries.value && [...radarSeries.value.current, ...radarSeries.value.prev].some(Boolean))
const unavailable = computed(() => dashboard.value && (!dashboard.value.summary || !dashboard.value.dailyRows || !dashboard.value.modes || !dashboard.value.radar))

function recentBars(rows, key) {
  const values = rows.map(day => day[key])
  const maximum = Math.max(1, ...values)
  return values.map(value => Math.max(8, 100 * value / maximum))
}

const metrics = computed(() => {
  const { summary, dailyRows, combo } = dashboard.value
  const recent = dailyRows?.slice(-7) ?? []
  const week = dailyRows ? summarizeRecentWeek(recent) : null
  return [
    { label: '累计训练', icon: Basketball, theme: 'metric-card--blue', value: summary?.totalSessions?.toLocaleString('zh-CN') ?? '—',
      unit: summary ? '次' : '', detail: week ? `近 7 天 ${week.sessions} 次` : '近 7 天数据暂不可用', bars: recentBars(recent, 'sessions') },
    { label: '训练时长', icon: Clock, value: summary?.totalDurationMin?.toLocaleString('zh-CN') ?? '—', unit: summary ? '分钟' : '',
      detail: week ? `近 7 天 ${formatDuration(week.durationSec)}` : '近 7 天数据暂不可用', bars: recentBars(recent, 'durationSec') },
    { label: '连续训练', icon: Calendar, value: summary?.currentStreak ?? '—', unit: summary ? '天' : '',
      detail: week ? `近 7 天训练 ${recent.filter(day => day.sessions > 0).length} 天` : '近 7 天数据暂不可用', bars: recent.map(day => day.sessions > 0 ? 100 : 8) },
    { label: '最高连击', icon: Lightning, theme: 'metric-card--lime', value: combo.maxCombo || '—',
      detail: combo.maxComboMode ? `${getTrainingModeLabel(combo.maxComboMode)} · 本机记录` : '本机暂无连击记录' },
  ]
})

async function readData(request) {
  try {
    const response = await request()
    return response?.code === 200 ? response.data ?? null : null
  } catch {
    return null
  }
}

async function loadDashboard() {
  loading.value = true
  const [summary, best, current, previous, trends] = await Promise.all([
    readData(() => getTrainingSummary({ silentError: true })),
    readData(getBestRecords),
    readData(() => getMonthlyBest({ month: getMonthString() })),
    readData(() => getMonthlyBest({ month: getMonthString(-1) })),
    Promise.all(TRAINING_MODE_ORDER.map(mode => readData(() => getTrainingTrends({ mode, days: 84 }, { silentError: true })))),
  ])

  dashboard.value = {
    summary,
    dailyRows: trends.every(Array.isArray)
      ? aggregateTrendRows(Object.fromEntries(TRAINING_MODE_ORDER.map((mode, index) => [mode, trends[index]])), 84)
      : null,
    modes: Array.isArray(best) || summary ? buildModeBreakdown({ bestRecords: best ?? [], summaryModeStats: summary?.modeStats ?? [] }) : null,
    radar: Array.isArray(current) && Array.isArray(previous) && Array.isArray(best) ? buildRadarSeries({
      currentMonthMap: buildBestScoreMap(current),
      prevMonthMap: buildBestScoreMap(previous),
      allTimeBestMap: buildBestScoreMap(best),
    }) : null,
    combo: collectLocalComboStats(Object.fromEntries(TRAINING_MODE_ORDER.map(mode => [mode, getHistory(mode)]))),
  }
  loading.value = false
}

useDashboardChart(trendChart, () => trendOptions(trendRows.value, selectedMetric.value))
useDashboardChart(radarChart, () => radarOptions(radarSeries.value))
onMounted(loadDashboard)
</script>

<style scoped src="./dashboard.css"></style>

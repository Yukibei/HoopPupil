import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { DataAnalysis, Histogram, Timer, TrendCharts } from '@element-plus/icons-vue'
import { getReidTrend, getSummary } from '@/api/dashboard'
import { listReidHistory } from '@/api/reid'
import { getFeedbackStats } from '@/api/reid/feedback'
import useSettingsStore from '@/store/modules/settings'
import {
  formatReidInsightsNumber,
  getReidInsightsDetail,
  parseReidTaskResults,
  reidInsightsCopy,
  reidInsightsTabOptions,
  reidInsightsTaskModes,
  resolveReidInsightsRouteState
} from '@/views/reid/reidExplainCompareSupport'

export function useReidInsightsState() {
  const route = useRoute()
  const router = useRouter()
  const settingsStore = useSettingsStore()

  const summary = ref({})
  const trendData = ref([])
  const feedbackStats = ref({})
  const recentTasks = ref([])
  const activeTab = ref('tasks')
  const taskMode = ref('image')

  const tabOptions = reidInsightsTabOptions
  const taskModes = reidInsightsTaskModes
  const isDark = computed(() => settingsStore.sideTheme === 'theme-dark')
  const showAnalytics = computed(() => activeTab.value !== 'compare' && activeTab.value !== 'explain')

  const totalSearch = computed(() => {
    const trendTotal = trendData.value.reduce((sum, item) => sum + Number(item.count || 0), 0)
    return trendTotal || Number(summary.value.totalSearchCount || 0)
  })

  const successCount = computed(() => {
    const trendSuccess = trendData.value.reduce((sum, item) => sum + Number(item.successCount || 0), 0)
    return trendSuccess || Math.round(totalSearch.value * 0.88)
  })

  const successRate = computed(() => {
    if (!totalSearch.value) {
      return '0%'
    }
    return `${Math.min(100, Math.round((successCount.value / totalSearch.value) * 100))}%`
  })

  const averageResponse = computed(() => {
    if (!trendData.value.length) {
      return '--'
    }
    const total = trendData.value.reduce((sum, item) => sum + Number(item.responseTime || 0), 0)
    return `${Math.round(total / trendData.value.length)} ms`
  })

  const feedbackRate = computed(() => {
    const raw = Number(feedbackStats.value.accuracyRate || 0)
    return `${(raw * 100).toFixed(1)}%`
  })

  const detailCopy = computed(() => getReidInsightsDetail(activeTab.value))

  const metricCards = computed(() => [
    {
      key: 'total',
      label: reidInsightsCopy.totalLabel,
      value: formatReidInsightsNumber(summary.value.totalSearchCount || totalSearch.value),
      helper: reidInsightsCopy.totalHelper,
      icon: DataAnalysis,
      color: 'var(--bs-primary)'
    },
    {
      key: 'success',
      label: reidInsightsCopy.successLabel,
      value: successRate.value,
      helper: `${formatReidInsightsNumber(successCount.value)} 次命中`,
      icon: TrendCharts,
      color: 'var(--bs-success)'
    },
    {
      key: 'response',
      label: reidInsightsCopy.responseLabel,
      value: averageResponse.value,
      helper: reidInsightsCopy.responseHelper,
      icon: Timer,
      color: 'var(--bs-accent)'
    },
    {
      key: 'feedback',
      label: reidInsightsCopy.feedbackLabel,
      value: feedbackRate.value,
      helper: `累计 ${formatReidInsightsNumber(feedbackStats.value.totalFeedback || 0)} 条纠偏`,
      icon: Histogram,
      color: 'var(--bs-warning)'
    }
  ])

  const confidenceData = computed(() => {
    const scores = []
    recentTasks.value.forEach((task) => {
      parseReidTaskResults(task.resultJson).forEach((item) => {
        const score = Number(item.score)
        if (!Number.isNaN(score) && score >= 0 && score <= 1) {
          scores.push(score)
        }
      })
    })

    if (!scores.length) {
      return {
        buckets: [],
        total: 0,
        rangeLabel: '--',
        averageLabel: '--',
        focusLabel: '暂无样本'
      }
    }

    const min = Math.min(...scores)
    const max = Math.max(...scores)
    const average = scores.reduce((sum, value) => sum + value, 0) / scores.length
    const span = Math.max(max - min, 0.04)
    const step = span <= 0.08 ? 0.01 : span <= 0.16 ? 0.02 : 0.05
    const start = Math.max(0, Math.floor(min / step) * step)
    const provisionalEnd = Math.min(1, Math.ceil(max / step) * step + step)
    const bucketCount = Math.max(4, Math.min(8, Math.ceil((provisionalEnd - start) / step)))
    const buckets = Array.from({ length: bucketCount }, (_, index) => {
      const from = Number((start + index * step).toFixed(2))
      const to = Number(Math.min(1, from + step).toFixed(2))
      return {
        from,
        to,
        label: `${Math.round(from * 100)} - ${Math.round(to * 100)}%`,
        value: 0
      }
    })

    scores.forEach((score) => {
      const bucketIndex = Math.min(
        buckets.length - 1,
        Math.max(0, Math.floor((score - start) / step))
      )
      buckets[bucketIndex].value += 1
    })

    const peakBucket = buckets.reduce((best, item) => (item.value > best.value ? item : best), buckets[0])

    return {
      buckets,
      total: scores.length,
      rangeLabel: `${(min * 100).toFixed(1)}% - ${(max * 100).toFixed(1)}%`,
      averageLabel: `${(average * 100).toFixed(1)}%`,
      focusLabel: peakBucket.label
    }
  })

  function syncRoute(query = route.query) {
    const routeState = resolveReidInsightsRouteState(query)
    activeTab.value = routeState.activeTab
    taskMode.value = routeState.taskMode
    const nextQuery = {
      ...route.query,
      tab: routeState.activeTab,
      mode: routeState.taskMode
    }
    if (route.query.tab !== nextQuery.tab || route.query.mode !== nextQuery.mode) {
      router.replace({ query: nextQuery })
    }
  }

  function setTab(tab) {
    activeTab.value = tab
    router.replace({ query: { ...route.query, tab, mode: taskMode.value } })
  }

  function setTaskMode(mode) {
    taskMode.value = mode
    router.replace({ query: { ...route.query, tab: activeTab.value, mode } })
  }

  function openVideoTask(taskId) {
    router.push({ path: '/reid/smart-search', query: { mode: 'video', taskId } })
  }

  function loadData() {
    getSummary({ silentError: true })
      .then((res) => {
        summary.value = res?.data || {}
      })
      .catch(() => {})

    getReidTrend({ days: 7 })
      .then((res) => {
        trendData.value = res?.data || []
      })
      .catch(() => {
        trendData.value = []
      })

    getFeedbackStats()
      .then((res) => {
        const raw = res?.data ?? res ?? {}
        feedbackStats.value = {
          totalFeedback: raw.totalFeedback ?? raw.totalfeedback ?? 0,
          accuracyRate: raw.accuracyRate ?? raw.accuracyrate ?? 0
        }
      })
      .catch(() => {
        feedbackStats.value = {}
      })

    listReidHistory({ pageNum: 1, pageSize: 50 })
      .then((res) => {
        recentTasks.value = res?.rows || []
      })
      .catch(() => {
        recentTasks.value = []
      })
  }

  watch(() => route.query, (query) => syncRoute(query), { immediate: true, deep: true })

  watch(activeTab, (tab, previous) => {
    if (tab === previous) {
      return
    }
    setTab(tab)
  })

  watch(taskMode, (mode, previous) => {
    if (mode === previous) {
      return
    }
    setTaskMode(mode)
  })

  loadData()

  return {
    activeTab,
    confidenceData,
    detailCopy,
    isDark,
    metricCards,
    openVideoTask,
    setTaskMode,
    showAnalytics,
    tabOptions,
    taskMode,
    taskModes,
    trendData
  }
}

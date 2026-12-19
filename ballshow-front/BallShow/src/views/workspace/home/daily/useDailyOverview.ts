import { computed, onActivated, onDeactivated, onUnmounted, ref, watch, type Ref } from 'vue'
import { getTrainingSummary, getTrainingTrends } from '@/api/training'
import { getReidTrend, getServiceHealth } from '@/api/dashboard'
import useUserStore from '@/store/modules/user'
import auth from '@/plugins/auth'
import type { Period, ReidDay, Resource, ServiceHealth, TrainingDay, TrainingSummary } from './daily.types'

const OPTIONS = { silentError: true, timeout: 15000 }
const INTERVAL = 60000

export function useDailyOverview() {
  const user = useUserStore()
  const mode = ref('shooting_form')
  const period = ref<Period>('W')
  const training = ref<Resource<TrainingSummary>>({ state: 'loading', data: null })
  const trend = ref<Resource<TrainingDay[]>>({ state: 'loading', data: null })
  const reid = ref<Resource<ReidDay[]>>({ state: 'loading', data: null })
  const health = ref<Resource<ServiceHealth>>({ state: 'loading', data: null })
  const refreshing = ref(false)
  const permissions = computed(() => (user.permissions || []).join('|'))
  let generation = 0
  let timer: ReturnType<typeof setInterval> | undefined
  let lastRead = 0

  async function refresh() {
    const ticket = ++generation
    refreshing.value = true
    lastRead = Date.now()
    async function read<T>(target: Ref<Resource<T>>, allowed: boolean, fetcher: () => Promise<{ data: T }>) {
      target.value = { state: allowed ? 'loading' : 'forbidden', data: null }
      if (!allowed) return
      try {
        const response = await fetcher()
        if (response.data == null) throw new Error('未返回统计数据')
        if (ticket === generation) target.value = { state: 'ready', data: response.data }
      } catch {
        if (ticket === generation) target.value = { state: 'error', data: null }
      }
    }
    const canTrain = auth.hasPermi('training:record:query')
    const canViewDashboard = auth.hasPermi('dashboard:view')
    await Promise.all([
      read(training, canTrain, () => getTrainingSummary(OPTIONS)),
      read(trend, canTrain, () => getTrainingTrends({ mode: mode.value, days: 30 }, OPTIONS)),
      read(reid, canViewDashboard, () => getReidTrend({ days: 7 }, OPTIONS)),
      read(health, canViewDashboard, () => getServiceHealth(OPTIONS))
    ])
    if (ticket === generation) refreshing.value = false
  }

  const days = computed(() => {
    if (!trend.value.data) return []
    const duration = period.value === 'D' ? 1 : period.value === 'W' ? 7 : 30
    return Array.from({ length: duration }, (_, index) => {
      const day = new Date()
      day.setDate(day.getDate() - duration + index + 1)
      const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
      return trend.value.data!.find(row => row.date.slice(0, 10) === key)
        || { date: key, sessions: 0, totalDurationSec: 0, avgAccuracy: 0, bestScore: 0 }
    })
  })
  const minutes = computed(() => Math.round(days.value.reduce((sum, day) => sum + day.totalDurationSec, 0) / 60))
  const sessions = computed(() => days.value.reduce((sum, day) => sum + day.sessions, 0))
  function startTimer() {
    clearInterval(timer)
    timer = setInterval(() => { if (!document.hidden && !refreshing.value) refresh() }, INTERVAL)
  }
  watch([permissions, mode], refresh, { immediate: true })
  startTimer()
  onActivated(() => { if (Date.now() - lastRead > INTERVAL) refresh(); startTimer() })
  onDeactivated(() => clearInterval(timer))
  onUnmounted(() => { generation++; clearInterval(timer) })
  return { mode, period, training, trend, reid, health, days, minutes, sessions, refreshing, refresh }
}

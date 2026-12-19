import { getReidVideoTask, getReidVideoTimeline } from '../../../../api/ai/index.js'
import { resolveErrorMessage, sleep } from '../../../../utils/format.js'
import {
  normalizeReidVideoSegments,
  normalizeReidVideoTask,
  type NormalizedReidVideoSegment,
  type NormalizedReidVideoTask
} from '../../../../utils/ai/reid-video.js'

const POLL_INTERVAL_MS = 3000
const MAX_POLL_TIMES = 120

interface ReidVideoTaskRunnerOptions {
  beginPolling: () => number
  isPollingActive: (token: number) => boolean
  latestTask: { value: NormalizedReidVideoTask | null }
  latestSegments: { value: NormalizedReidVideoSegment[] }
  loadingTimeline: { value: boolean }
  setErrorMessage: (message: string) => void
  loadHistory: () => Promise<void>
}

export const useReidVideoTaskRunner = (options: ReidVideoTaskRunnerOptions) => {
  const loadTimeline = async (taskId: string) => {
    options.loadingTimeline.value = true
    try {
      const response = await getReidVideoTimeline(taskId)
      options.latestSegments.value = normalizeReidVideoSegments(response.data?.segments || [])
    } catch (error) {
      options.latestSegments.value = []
      options.setErrorMessage(resolveErrorMessage(error, '视频时间轴加载失败'))
    } finally {
      options.loadingTimeline.value = false
    }
  }

  const pollTask = async (taskId: string) => {
    const pollingToken = options.beginPolling()

    for (let index = 0; index < MAX_POLL_TIMES; index += 1) {
      await sleep(POLL_INTERVAL_MS)
      if (!options.isPollingActive(pollingToken)) {
        return options.latestTask.value
      }

      const response = await getReidVideoTask(taskId)
      if (!options.isPollingActive(pollingToken)) {
        return options.latestTask.value
      }

      const normalizedTask = normalizeReidVideoTask(response.data || {})
      options.latestTask.value = normalizedTask

      if (normalizedTask.status === '2') {
        await loadTimeline(taskId)
        await options.loadHistory()
        return normalizedTask
      }

      if (normalizedTask.status === '3') {
        options.latestSegments.value = []
        await options.loadHistory()
        return normalizedTask
      }
    }

    if (!options.isPollingActive(pollingToken)) {
      return options.latestTask.value
    }

    const message = '视频检索任务轮询超时，请稍后到历史记录查看'
    options.setErrorMessage(message)
    uni.showToast({ title: message, icon: 'none' })
    return options.latestTask.value
  }

  const viewTask = async (task: NormalizedReidVideoTask) => {
    if (!task.taskId) {
      return
    }

    try {
      const response = await getReidVideoTask(task.taskId)
      const normalizedTask = normalizeReidVideoTask(response.data || {})
      options.latestTask.value = normalizedTask

      if (normalizedTask.status === '2') {
        await loadTimeline(normalizedTask.taskId)
        return
      }

      options.latestSegments.value = []
      if (normalizedTask.status === '0' || normalizedTask.status === '1') {
        await pollTask(normalizedTask.taskId)
      }
    } catch (error) {
      uni.showToast({ title: resolveErrorMessage(error, '任务详情加载失败'), icon: 'none' })
    }
  }

  return {
    loadTimeline,
    pollTask,
    viewTask
  }
}

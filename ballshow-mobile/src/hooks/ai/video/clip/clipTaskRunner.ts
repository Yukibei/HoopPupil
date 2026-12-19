import { getClipTaskStatus } from '../../../../api/ai/clip.js'
import { resolveErrorMessage, sleep } from '../../../../utils/format.js'
import { normalizeClipTask, type NormalizedClipTask } from '../../../../utils/ai/clip.js'

const POLL_INTERVAL_MS = 3000
const MAX_POLL_TIMES = 120

interface ClipTaskRunnerOptions {
  beginPolling: () => number
  isPollingActive: (token: number) => boolean
  latestTask: { value: NormalizedClipTask | null }
  setErrorMessage: (message: string) => void
  loadHistory: () => Promise<void>
}

export const useClipTaskRunner = (options: ClipTaskRunnerOptions) => {
  const pollTask = async (taskId: string) => {
    const pollingToken = options.beginPolling()

    for (let index = 0; index < MAX_POLL_TIMES; index += 1) {
      await sleep(POLL_INTERVAL_MS)
      if (!options.isPollingActive(pollingToken)) {
        return options.latestTask.value
      }

      const response = await getClipTaskStatus(taskId)
      if (!options.isPollingActive(pollingToken)) {
        return options.latestTask.value
      }

      const normalizedTask = normalizeClipTask(response.data || {})
      options.latestTask.value = normalizedTask

      if (normalizedTask.status === '2' || normalizedTask.status === '3') {
        await options.loadHistory()
        return normalizedTask
      }
    }

    if (!options.isPollingActive(pollingToken)) {
      return options.latestTask.value
    }

    const message = '智能剪辑任务轮询超时，请稍后到历史记录查看'
    options.setErrorMessage(message)
    uni.showToast({ title: message, icon: 'none' })
    return options.latestTask.value
  }

  const viewTask = async (task: NormalizedClipTask) => {
    if (!task.taskId) {
      return
    }

    try {
      const response = await getClipTaskStatus(task.taskId)
      const normalizedTask = normalizeClipTask(response.data || {})
      options.latestTask.value = normalizedTask
      if (normalizedTask.status === '0' || normalizedTask.status === '1') {
        await pollTask(normalizedTask.taskId)
      }
    } catch (error) {
      const message = resolveErrorMessage(error, '任务详情加载失败')
      options.setErrorMessage(message)
      uni.showToast({ title: message, icon: 'none' })
    }
  }

  return {
    pollTask,
    viewTask
  }
}

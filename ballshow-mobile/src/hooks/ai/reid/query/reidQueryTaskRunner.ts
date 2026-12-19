import { getReidTask } from '../../../../api/ai/reid.js'
import { sleep } from '../../../../utils/format.js'
import { normalizeReidTask, type NormalizedReidTask } from '../../../../utils/ai/insights.js'

const POLL_INTERVAL_MS = 2500
const MAX_POLL_TIMES = 20

interface ReidQueryTaskRunnerOptions {
  beginPolling: () => number
  isPollingActive: (token: number) => boolean
  latestTask: { value: NormalizedReidTask | null }
  setErrorMessage: (message: string) => void
  loadHistory: () => Promise<void>
}

export const useReidQueryTaskRunner = (options: ReidQueryTaskRunnerOptions) => {
  const pollTask = async (taskId: string) => {
    const pollingToken = options.beginPolling()

    for (let index = 0; index < MAX_POLL_TIMES; index += 1) {
      await sleep(POLL_INTERVAL_MS)
      if (!options.isPollingActive(pollingToken)) {
        return options.latestTask.value
      }

      const response = await getReidTask(taskId)
      if (!options.isPollingActive(pollingToken)) {
        return options.latestTask.value
      }

      const normalizedTask = normalizeReidTask(response.data || {})
      options.latestTask.value = normalizedTask

      if (normalizedTask.status !== '0') {
        await options.loadHistory()
        return normalizedTask
      }
    }

    if (!options.isPollingActive(pollingToken)) {
      return options.latestTask.value
    }

    const message = 'ReID 任务轮询超时，请稍后查看历史记录'
    options.setErrorMessage(message)
    uni.showToast({ title: message, icon: 'none' })
    return options.latestTask.value
  }

  return {
    pollTask
  }
}

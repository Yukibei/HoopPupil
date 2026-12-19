import type { ReidQuerySubmission } from '../../../../api/ai/reid.js'
import { normalizeReidTask } from '../../../../utils/ai/insights.js'

export const resolveReidQueryTaskId = (data?: ReidQuerySubmission) => {
  if (typeof data === 'number' || typeof data === 'string') {
    return String(data)
  }

  if (data && typeof data === 'object' && data.taskId !== undefined && data.taskId !== null) {
    return String(data.taskId)
  }

  return ''
}

export const createPendingReidQueryTask = (taskId: string, imagePath: string, topK: number) =>
  normalizeReidTask({
    taskId,
    queryImgUrl: imagePath,
    topK,
    status: '0'
  })

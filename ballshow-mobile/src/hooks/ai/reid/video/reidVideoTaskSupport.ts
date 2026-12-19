import { normalizeReidVideoTask } from '../../../../utils/ai/reid-video.js'
import type { ReidVideoTaskSubmission } from '../../../../api/ai/reid-video.js'

export const extractReidVideoName = (filePath: string) => {
  if (!filePath) {
    return ''
  }

  const parts = filePath.split(/[\\/]/)
  return parts[parts.length - 1] || filePath
}

export const resolveReidVideoTaskId = (data?: ReidVideoTaskSubmission) => {
  if (typeof data === 'number' || typeof data === 'string') {
    return String(data)
  }

  if (data && typeof data === 'object' && data.taskId !== undefined && data.taskId !== null) {
    return String(data.taskId)
  }

  return ''
}

export const createPendingReidVideoTask = (
  taskId: string,
  filePath: string,
  frameInterval: number
) =>
  normalizeReidVideoTask({
    taskId,
    videoUrl: filePath,
    videoName: extractReidVideoName(filePath) || '视频检索任务',
    frameInterval,
    status: '1',
    totalFrames: 0,
    processedFrames: 0,
    progress: 0
  })

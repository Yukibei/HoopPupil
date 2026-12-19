import type { ClipTaskCreateSubmission } from '../../../../api/ai/clip.js'
import { normalizeClipTask } from '../../../../utils/ai/clip.js'

export const extractClipVideoName = (filePath: string) => {
  if (!filePath) {
    return ''
  }

  const parts = filePath.split(/[\\/]/)
  return parts[parts.length - 1] || filePath
}

export const resolveClipTaskId = (data?: ClipTaskCreateSubmission) => {
  if (typeof data === 'number' || typeof data === 'string') {
    return String(data)
  }

  if (data && typeof data === 'object' && data.taskId !== undefined && data.taskId !== null) {
    return String(data.taskId)
  }

  return ''
}

export const createPendingClipTask = (taskId: string, filePath: string) =>
  normalizeClipTask({
    taskId,
    title: extractClipVideoName(filePath) || '智能剪辑任务',
    inputVideoUrl: filePath,
    status: '0',
    phase: 'queued',
    progress: 0,
    segmentCount: 0,
    eventCount: 0,
    events: []
  })

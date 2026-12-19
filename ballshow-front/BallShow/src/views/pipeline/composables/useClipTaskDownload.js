import { ElMessage } from '@/utils/element-message'
import { downloadClipTask } from '@/api/ai/video'

export function useClipTaskDownload() {
  async function downloadTask(task) {
    const taskId = task?.taskId || task
    if (!taskId) {
      ElMessage.warning('暂无可下载的成片')
      return
    }

    const response = await downloadClipTask(taskId)
    const blob = response instanceof Blob ? response : response?.data
    if (!blob) {
      ElMessage.warning('下载响应为空')
      return
    }

    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = resolveFileName(task)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  }

  return { downloadTask }
}

function resolveFileName(task) {
  const raw = task?.title || task?.taskId || 'ballshow-clip'
  return `${String(raw).replace(/[\\/:*?"<>|]+/g, '-')}.mp4`
}

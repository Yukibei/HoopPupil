import { computed, onMounted, onScopeDispose, ref } from 'vue'
import { ElMessage } from '@/utils/element-message'
import { ElMessageBox } from 'element-plus'
import { saveAs } from 'file-saver'
import { downloadVideo, getAiVideoStatus, listMyAiVideo, removeAiVideo } from '@/api/ai/video'

const PAGE_SIZE = 6
const isPending = task => ['0', '1'].includes(String(task?.status))
const isPlayable = task => String(task?.status) === '2' && Boolean(task.videoUrl)

export function useVideoTasks() {
  const rows = ref([])
  const page = ref(1)
  const total = ref(0)
  const loading = ref(false)
  const error = ref('')
  const submitted = ref(null)
  const statusFilter = ref('')
  const previewTask = ref(null)
  const pageCount = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))
  const latestReady = computed(() => isPlayable(submitted.value) ? submitted.value : previewTask.value)
  let active = true
  let version = 0
  let timer

  async function refresh(background = false, taskId = submitted.value?.videoId) {
    if (!active) return
    clearTimeout(timer)
    const current = ++version
    loading.value = !background
    if (!background) error.value = ''
    try {
      const response = await listMyAiVideo({
        pageNum: page.value,
        pageSize: PAGE_SIZE,
        status: statusFilter.value || undefined
      }, { silentError: true })
      if (current !== version) return
      rows.value = response.rows || []
      total.value = response.total || 0
      if (page.value > pageCount.value) return changePage(pageCount.value)
      const playable = rows.value.find(isPlayable)
      if (playable && (page.value === 1 || !previewTask.value)) previewTask.value = playable
      error.value = ''
      if (taskId) {
        const match = rows.value.find(task => String(task.videoId) === String(taskId))
        if (match) submitted.value = match
        else if (!submitted.value || isPending(submitted.value)) {
          const detail = await getAiVideoStatus(taskId)
          if (current === version) submitted.value = detail.data || null
        }
      }
    } catch {
      if (current === version) error.value = '生成记录暂时无法刷新。'
    } finally {
      if (current === version) {
        loading.value = false
        if (rows.value.some(isPending) || isPending(submitted.value)) timer = setTimeout(() => refresh(true), 5000)
      }
    }
  }

  function changePage(next) {
    page.value = Math.min(Math.max(next, 1), pageCount.value)
    return refresh()
  }

  function changeStatus(status) {
    statusFilter.value = status
    rows.value = []
    total.value = 0
    return changePage(1)
  }

  async function taskCreated(taskId) {
    submitted.value = taskId ? { videoId: taskId, status: '0' } : null
    statusFilter.value = ''
    page.value = 1
    await refresh(false, taskId)
  }

  async function download(task) {
    try {
      const blob = await downloadVideo(task.videoId)
      if (!blob?.size || blob.type === 'application/json') throw new Error('视频文件不可用')
      const title = (task.title || '篮球短片').replace(/[\\/:*?"<>|]/g, '-')
      saveAs(blob, `${title}.mp4`)
    } catch {
      ElMessage.error('视频下载失败。')
    }
  }

  async function remove(task) {
    try {
      await ElMessageBox.confirm(`删除「${task.title || '未命名短片'}」的生成记录？`, '删除生成记录', { type: 'warning' })
    } catch {
      return
    }
    try {
      await removeAiVideo(task.videoId)
      if (String(submitted.value?.videoId) === String(task.videoId)) submitted.value = null
      if (String(previewTask.value?.videoId) === String(task.videoId)) previewTask.value = null
      await changePage(rows.value.length === 1 ? page.value - 1 : page.value)
    } catch {
      ElMessage.error('记录删除失败。')
    }
  }

  onMounted(() => refresh())
  onScopeDispose(() => {
    active = false
    ++version
    clearTimeout(timer)
  })

  return { rows, loading, error, total, page, pageCount, latestReady, submitted, statusFilter,
    refresh, changePage, changeStatus, taskCreated, download, remove }
}

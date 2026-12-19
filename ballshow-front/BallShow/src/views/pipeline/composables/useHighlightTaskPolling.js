import { computed, onScopeDispose, ref } from 'vue'
import { analyzeClipTask, composeClipTask, getClipTaskStatus } from '@/api/ai/video'

const PHASE_LABELS = {
  queued: '等待处理',
  uploading: '上传比赛原片',
  detecting: '识别进球与出手球员',
  scoring: '核对进球证据',
  composing: '拼接已确认片段',
  packaging: '封装视频'
}

export function useHighlightTaskPolling(state) {
  const pollingError = ref('')
  const busy = computed(() => ['analyzing', 'composing'].includes(state.highlightStatus))
  const phaseLabel = computed(() => PHASE_LABELS[state.highlightPhase] || '处理中')
  let active = true
  let timer
  let failures = 0

  function startPolling(delay = 0) {
    clearTimeout(timer)
    if (active && busy.value && state.highlightTaskId) timer = setTimeout(poll, delay)
  }

  async function poll() {
    const taskId = state.highlightTaskId
    try {
      const response = await getClipTaskStatus(taskId)
      if (!active || taskId !== state.highlightTaskId) return
      const task = response.data
      failures = 0
      state.highlightPhase = task.phase
      state.highlightProgress = Math.min(100, Math.max(0, Number(task.progress) || 0))

      if (String(task.status) === '3') {
        state.highlightStatus = 'failed'
        state.highlightError = task.errorMsg || '任务处理失败，请重新识别片段。'
      } else if (task.phase === 'editing' && state.highlightStatus === 'analyzing') {
        state.highlightEvents = task.events || []
        state.highlightStatus = 'reviewing'
      } else if (String(task.status) === '2') {
        if (!task.outputVideoUrl) {
          state.highlightStatus = 'failed'
          state.highlightError = '导出任务没有返回视频。'
          return
        }
        state.highlightVideoUrl = task.outputVideoUrl
        state.highlightDurationSec = (task.events || []).reduce(
          (total, event) => total + (Number(event.duration_sec) || 0), 0
        )
        state.highlightStatus = 'done'
      } else {
        startPolling(2500)
      }
    } catch (error) {
      if (!active || taskId !== state.highlightTaskId) return
      failures += 1
      if (failures < 3) startPolling(4000)
      else pollingError.value = error?.message || '暂时无法读取任务状态。'
    }
  }

  async function analyze(file, config) {
    if (busy.value) return
    state.highlightStatus = 'analyzing'
    state.highlightPhase = 'queued'
    state.highlightProgress = 0
    state.highlightError = ''
    state.highlightTaskId = null
    state.highlightEvents = []
    state.highlightEdits = {}
    state.highlightVideoUrl = null
    state.reviewedClips = []
    state.highlightDurationSec = 0
    const formData = new FormData()
    formData.append('video', file)
    formData.append('clipType', 'trim')
    formData.append('config', JSON.stringify(config))

    try {
      const response = await analyzeClipTask(formData)
      state.highlightTaskId = response.data?.taskId ?? response.data
      if (!state.highlightTaskId) throw new Error('识别任务没有返回任务编号。')
      resume()
    } catch (error) {
      state.highlightStatus = 'failed'
      state.highlightError = error?.message || '识别提交失败。'
    }
  }

  async function compose(segments, reviewedClips) {
    if (state.highlightStatus !== 'reviewing' || !segments.length) return
    state.highlightStatus = 'composing'
    state.highlightPhase = 'composing'
    state.highlightProgress = 60
    state.highlightError = ''
    try {
      await composeClipTask(state.highlightTaskId, { mode: 'segments', segments })
      state.reviewedClips = reviewedClips
      resume()
    } catch (error) {
      state.highlightStatus = 'reviewing'
      state.highlightError = error?.message || '导出提交失败，请重试。'
    }
  }

  function resume() {
    pollingError.value = ''
    failures = 0
    startPolling()
  }

  onScopeDispose(() => {
    active = false
    clearTimeout(timer)
  })

  return { analyze, compose, busy, phaseLabel, pollingError, resume }
}

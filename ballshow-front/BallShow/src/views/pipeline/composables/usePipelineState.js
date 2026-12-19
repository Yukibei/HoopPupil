import { reactive, computed } from 'vue'

const STEP_LABELS = [
  { key: 'source', label: '素材与球员' },
  { key: 'highlight', label: '审核片段' },
  { key: 'review', label: '成片复盘' },
  { key: 'report', label: '报告分享' }
]

export function usePipelineState() {
  const state = reactive({
    currentStep: 0,
    maxReachedStep: 0,

    uploadFile: null,
    uploadFileName: '',
    previewFile: null,
    previewUrl: '',
    previewStatus: 'idle',
    previewError: '',
    frameInterval: 30,

    videoTaskId: null,
    detectStatus: 'idle',
    detectProgress: 0,
    timeline: null,
    detectedPlayers: [],

    selectedPlayer: null,

    highlightStatus: 'idle',
    highlightVideoUrl: null,
    reviewedClips: [],
    highlightTaskId: null,
    highlightEvents: [],
    highlightEdits: {},
    highlightDurationSec: 0,
    highlightProgress: 0,
    highlightPhase: 'idle',
    highlightError: null,

    heatmap: { status: 'idle' },

    loading: false,
    error: null
  })

  const canGoNext = computed(() => {
    switch (state.currentStep) {
      case 0: return state.previewStatus === 'ready' && state.detectStatus === 'done' && Boolean(state.selectedPlayer)
      case 1:
      case 2: return state.highlightStatus === 'done' && Boolean(state.highlightVideoUrl)
      default: return false
    }
  })

  const highlightBusy = computed(() => ['analyzing', 'composing'].includes(state.highlightStatus))
  const canGoPrev = computed(() => state.currentStep > 0 && !highlightBusy.value)
  function goNext() {
    if (!canGoNext.value) return
    state.currentStep++
    if (state.currentStep > state.maxReachedStep) {
      state.maxReachedStep = state.currentStep
    }
  }

  function goPrev() {
    if (!canGoPrev.value) return
    state.currentStep--
  }

  function goToStep(step) {
    if (highlightBusy.value || step < 0 || step > state.maxReachedStep) return
    state.currentStep = step
  }

  function resetPlayerResults() {
    state.highlightStatus = 'idle'
    state.highlightVideoUrl = null
    state.reviewedClips = []
    state.highlightTaskId = null
    state.highlightEvents = []
    state.highlightEdits = {}
    state.highlightDurationSec = 0
    state.highlightProgress = 0
    state.highlightPhase = 'idle'
    state.highlightError = null
  }

  function selectPlayer(player) {
    if (state.selectedPlayer?.selectionKey === player.selectionKey) return
    resetPlayerResults()
    state.selectedPlayer = player
    state.maxReachedStep = 0
  }

  function setVideoTask(taskId) {
    resetPlayerResults()
    state.videoTaskId = taskId
    state.maxReachedStep = 0
    state.detectStatus = taskId ? 'polling' : 'idle'
    state.detectProgress = 0
    state.timeline = null
    state.detectedPlayers = []
    state.selectedPlayer = null
    state.error = null
  }

  function setSource(file, frameInterval) {
    setVideoTask(null)
    state.uploadFile = file
    state.uploadFileName = file?.name || ''
    state.frameInterval = frameInterval
  }

  function resetAll() {
    setSource(null, 30)
    state.currentStep = 0
    state.loading = false
  }

  function setError(msg) {
    state.error = msg
  }

  function clearError() {
    state.error = null
  }

  return {
    state,
    steps: STEP_LABELS,
    canGoNext,
    canGoPrev,
    goNext,
    goPrev,
    goToStep,
    highlightBusy,
    resetAll,
    setSource,
    setVideoTask,
    selectPlayer,
    setError,
    clearError
  }
}

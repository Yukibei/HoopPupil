import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { ElMessage } from '@/utils/element-message'
import { submitReidQuery, getReidTask } from '@/api/reid'
import { submitFeedback } from '@/api/reid/feedback'
import { createReidImageSearchPageContext } from '@/components/ai-agent/page-contexts/reidImageSearchPageContext'
import { registerAgentPageContext, unregisterAgentPageContext } from '@/components/ai-agent/support/agentPageContextRegistry'
import { consumePlayerImageSearch } from '@/components/ai-chat/reid/playerImageSearchHandoff.js'

export function useReidImageQuery({ uploadRef, replaceInputRef, pageRootRef }) {

  const MAX_POLL_COUNT = 30
  const POLL_INTERVAL_MS = 2000
  const isDev = import.meta.env.DEV

  const selectedFile = ref(null)
  const previewUrl = ref('')
  const querying = ref(false)
  const currentTaskId = ref(null)
  const results = ref([])
  const loadingResults = ref(false)
  const previewBoxStyle = ref({ height: '200px' })

  let pollTimer = null
  let pollCount = 0

  const queryForm = reactive({ topK: 10, matchId: null })

  const feedbackVisible = ref(false)
  const feedbackTarget = ref({})
  const feedbackIdx = ref(0)

  const pageContext = createReidImageSearchPageContext({
    rootRef: pageRootRef,
    selectedFile,
    previewUrl,
    previewBoxStyle,
    querying,
    currentTaskId,
    results,
    loadingResults,
    queryForm,
    handleQuery,
    handleReset
  })

  function releasePreviewUrl() {
    if (!previewUrl.value) return
    URL.revokeObjectURL(previewUrl.value)
    previewUrl.value = ''
  }

  function clearPreview() {
    uploadRef.value?.clearFiles()
    releasePreviewUrl()
    selectedFile.value = null
    results.value = []
    currentTaskId.value = null
    stopPolling()
  }

  function openFeedback(item, index) {
    feedbackTarget.value = item
    feedbackIdx.value = index
    feedbackVisible.value = true
  }

  function onFeedbackDone(index) {
    if (results.value[index]) results.value[index].feedbackDone = 'wrong'
  }

  function markCorrect(item, index) {
    submitFeedback({
      taskId: currentTaskId.value,
      resultIndex: index,
      imgId: item.imgId || '',
      originalScore: item.score,
      isCorrect: '1',
      correctPlayerId: null
    }).then(() => {
      ElMessage.success('已标记为正确')
      item.feedbackDone = 'correct'
    }).catch(() => { ElMessage.error('提交失败') })
  }

  function handleFileChange(file) {
    if (file.size > 5 * 1024 * 1024) {
      ElMessage.error('图片大小不能超过 5MB')
      uploadRef.value?.clearFiles()
      return
    }
    setPreview(file.raw)
  }

  function setPreview(file) {
    releasePreviewUrl()
    selectedFile.value = file
    const url = URL.createObjectURL(file)
    previewUrl.value = url
    previewBoxStyle.value = { height: '200px' }
    const img = new Image()
    img.onload = () => {
      const height = Math.min(380, Math.max(160, Math.round(348 * img.naturalHeight / img.naturalWidth)))
      previewBoxStyle.value = { height: `${height}px` }
    }
    img.src = url
  }

  async function searchWithAssistantImage(file) {
    const isSupported = ['image/jpeg', 'image/png'].includes(String(file?.type || '').toLowerCase())
      || /\.(jpe?g|png)$/i.test(String(file?.name || ''))
    if (!isSupported) {
      ElMessage.error('图片检索仅支持 JPG 或 PNG')
      return
    }
    handleFileChange({ raw: file, size: file.size })
    if (selectedFile.value === file) await handleQuery()
  }

  function triggerReplace() {
    replaceInputRef.value?.click()
  }

  function handleReplaceFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      ElMessage.error('图片大小不能超过 5MB')
      e.target.value = ''
      return
    }
    setPreview(file)
    e.target.value = ''
  }

  function handleExceed() {
    ElMessage.warning('只能上传一张图片，请先清除当前图片')
  }

  function handleRemove() {
    releasePreviewUrl()
    selectedFile.value = null
    results.value = []
    currentTaskId.value = null
    stopPolling()
  }

  function handleReset() {
    uploadRef.value?.clearFiles()
    releasePreviewUrl()
    selectedFile.value = null
    results.value = []
    currentTaskId.value = null
    queryForm.topK = 10
    queryForm.matchId = null
    stopPolling()
  }

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer)
      pollTimer = null
    }
    pollCount = 0
  }

  function checkTaskStatus(taskId) {
    getReidTask(taskId).then(res => {
      const task = res?.data?.data ?? res?.data ?? res
      if (!task) {
        ElMessage.error('任务不存在')
        stopPolling()
        querying.value = false
        return
      }
      if (String(task.status) === '1') {
        stopPolling()
        querying.value = false
        loadTaskResult(taskId)
      } else if (task.status === '2') {
        stopPolling()
        querying.value = false
        ElMessage.error(task.errorMsg || '检索失败')
      } else {
        pollCount++
        if (pollCount >= MAX_POLL_COUNT) {
          stopPolling()
          querying.value = false
          ElMessage.warning('检索超时')
        }
      }
    }).catch((err) => {
      stopPolling()
      querying.value = false
      ElMessage.error(err?.message || err?.msg || '查询任务状态失败')
    })
  }

  async function handleQuery() {
    if (!selectedFile.value) {
      ElMessage.warning('请先选择图片')
      return
    }
    querying.value = true
    results.value = []
    currentTaskId.value = null
    try {
      const res = await submitReidQuery(selectedFile.value, queryForm.topK, queryForm.matchId || null)
      const taskId = res?.data ?? res
      if (!taskId) {
        ElMessage.error('未获取到任务ID')
        querying.value = false
        return
      }
      currentTaskId.value = taskId
      ElMessage.success('检索任务已提交')
      stopPolling()
      pollCount = 0
      pollTimer = setInterval(() => checkTaskStatus(taskId), POLL_INTERVAL_MS)
    } catch (error) {
      querying.value = false
      ElMessage.error(error.msg || '提交检索任务失败')
    }
  }

  function loadTaskResult(taskId) {
    loadingResults.value = true
    currentTaskId.value = taskId
    getReidTask(taskId).then((res) => {
      const task = res?.data?.data ?? res?.data ?? res
      if (!task) return
      if (String(task.status) === '1') {
        let list = []
        const rawJson = task.resultJson ?? task.result_json
        if (rawJson) {
          try {
            const parsed = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson
            list = parsed.results ?? parsed.topK ?? parsed.Results ?? []
          } catch (e) {
            if (isDev) console.warn('[ReID] 解析 resultJson 失败:', e)
            list = []
          }
        }
        results.value = Array.isArray(list) ? list : []
      } else {
        results.value = []
      }
    }).catch((err) => {
      if (isDev) console.warn('[ReID] 获取任务失败:', err)
      results.value = []
    }).finally(() => {
      loadingResults.value = false
    })
  }


  onMounted(() => {
    registerAgentPageContext('reid-image-search', pageContext)
    const assistantImage = consumePlayerImageSearch()
    if (assistantImage) void searchWithAssistantImage(assistantImage)
  })
  onUnmounted(() => {
    unregisterAgentPageContext('reid-image-search')
    stopPolling()
    releasePreviewUrl()
  })
  return {
    selectedFile, previewUrl, querying, currentTaskId, results, loadingResults,
    previewBoxStyle, queryForm, feedbackVisible, feedbackTarget, feedbackIdx,
    clearPreview, openFeedback, onFeedbackDone, markCorrect, handleFileChange,
    triggerReplace, handleReplaceFile, handleExceed, handleRemove, handleReset,
    handleQuery, loadTaskResult
  }
}

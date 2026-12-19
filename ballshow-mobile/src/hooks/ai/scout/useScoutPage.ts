import { ref } from 'vue'
import {
  deleteScoutReports,
  getScoutReport,
  listScoutReports,
  submitScoutMatch,
  type ScoutMatchSubmission
} from '../../../api/ai/index.js'
import { buildPageUrl } from '../../../utils/auth.js'
import { AI_PAGE_ROUTES } from '../../../utils/pageRoutes.js'
import { useAuthStore } from '../../../store/auth.js'
import { normalizeScoutReport, type NormalizedScoutReport } from '../../../utils/ai/index.js'
import { confirmAction, resolveErrorMessage, sleep } from '../../../utils/format.js'
import { prepareUploadImagePath } from '../../../utils/media/upload/imageUploadPath.js'
import { usePagePollingController } from '../../shared/usePagePollingController.js'

const HISTORY_PAGE_SIZE = 6
const POLL_INTERVAL_MS = 2500
const MAX_POLL_TIMES = 20

const resolveReportId = (data?: ScoutMatchSubmission) => {
  if (typeof data === 'number' || typeof data === 'string') {
    return String(data)
  }

  if (data && typeof data === 'object' && data.reportId !== undefined && data.reportId !== null) {
    return String(data.reportId)
  }

  return ''
}

const createPendingReport = (reportId: string, imagePath: string) =>
  normalizeScoutReport({
    reportId,
    imageUrl: imagePath,
    status: '0'
  })

export const useScoutPage = () => {
  const authStore = useAuthStore()
  const { beginPolling, isPollingActive } = usePagePollingController()
  const selectedImagePath = ref('')
  const loadingHistory = ref(false)
  const matching = ref(false)
  const deletingReportId = ref('')
  const errorMessage = ref('')
  const historyReports = ref<NormalizedScoutReport[]>([])
  const latestReport = ref<NormalizedScoutReport | null>(null)

  const chooseImage = () => {
    uni.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (result) => {
        selectedImagePath.value = result.tempFilePaths?.[0] || ''
      }
    })
  }

  const applyAgentImage = async (filePath: string, autoRun = true) => {
    if (!filePath || matching.value) {
      return
    }

    selectedImagePath.value = filePath
    if (autoRun) {
      await submitMatch()
    }
  }

  const previewImage = (imageUrl: string) => {
    if (!imageUrl) {
      return
    }

    uni.previewImage({
      current: imageUrl,
      urls: [imageUrl]
    })
  }

  const loadHistory = async () => {
    if (!authStore.isLoggedIn) {
      historyReports.value = []
      latestReport.value = null
      return
    }

    loadingHistory.value = true

    try {
      const response = await listScoutReports({
        pageNum: 1,
        pageSize: HISTORY_PAGE_SIZE
      })

      historyReports.value = (response.rows || []).map(normalizeScoutReport)
      latestReport.value =
        historyReports.value.find((item) => item.reportId === latestReport.value?.reportId) ||
        latestReport.value ||
        historyReports.value[0] ||
        null
    } catch (error) {
      historyReports.value = []
      latestReport.value = null
      errorMessage.value = resolveErrorMessage(error, '球探报告历史加载失败')
    } finally {
      loadingHistory.value = false
    }
  }

  const pollReport = async (reportId: string) => {
    const pollingToken = beginPolling()

    for (let index = 0; index < MAX_POLL_TIMES; index += 1) {
      await sleep(POLL_INTERVAL_MS)
      if (!isPollingActive(pollingToken)) {
        return latestReport.value
      }

      const response = await getScoutReport(reportId)
      if (!isPollingActive(pollingToken)) {
        return latestReport.value
      }

      const normalizedReport = normalizeScoutReport(response.data || {})
      latestReport.value = normalizedReport

      if (normalizedReport.status !== '0') {
        await loadHistory()
        return normalizedReport
      }
    }

    if (!isPollingActive(pollingToken)) {
      return latestReport.value
    }

    errorMessage.value = '球探报告轮询超时，请稍后从历史中打开'
    uni.showToast({ title: errorMessage.value, icon: 'none' })
    return latestReport.value
  }

  const submitMatch = async () => {
    if (!selectedImagePath.value) {
      uni.showToast({ title: '请先选择分析图片', icon: 'none' })
      return
    }

    matching.value = true
    errorMessage.value = ''

    try {
      const preparedImage = await prepareUploadImagePath(selectedImagePath.value)
      if (!preparedImage.uploadPath) {
        throw new Error('图片文件不可上传，请重新选择分析图片')
      }
      const response = await submitScoutMatch(preparedImage.uploadPath)
      const reportId = resolveReportId(response.data)
      if (!reportId) {
        throw new Error('球探任务提交成功，但未返回 reportId')
      }

      latestReport.value = createPendingReport(reportId, selectedImagePath.value)
      uni.showToast({ title: '任务已提交，开始生成球探报告', icon: 'none' })
      await pollReport(reportId)
    } catch (error) {
      latestReport.value = null
      errorMessage.value = resolveErrorMessage(error, 'AI 球探报告生成失败')
      uni.showToast({ title: errorMessage.value, icon: 'none' })
    } finally {
      matching.value = false
    }
  }

  const openReportPage = (report: NormalizedScoutReport) => {
    if (!report.reportId) {
      uni.showToast({ title: '当前报告缺少 reportId', icon: 'none' })
      return
    }

    uni.navigateTo({
      url: buildPageUrl(AI_PAGE_ROUTES.scoutReport, { reportId: report.reportId })
    })
  }

  const removeReport = async (report: NormalizedScoutReport) => {
    if (!report.reportId) {
      return
    }

    const confirmed = await confirmAction('确认删除这条球探报告记录吗？')
    if (!confirmed) {
      return
    }

    deletingReportId.value = report.reportId

    try {
      await deleteScoutReports(report.reportId)
      if (latestReport.value?.reportId === report.reportId) {
        latestReport.value = null
      }
      await loadHistory()
      uni.showToast({ title: '删除成功', icon: 'success' })
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '删除球探报告失败'),
        icon: 'none'
      })
    } finally {
      deletingReportId.value = ''
    }
  }

  return {
    selectedImagePath,
    loadingHistory,
    matching,
    deletingReportId,
    errorMessage,
    historyReports,
    latestReport,
    chooseImage,
    applyAgentImage,
    previewImage,
    loadHistory,
    submitMatch,
    openReportPage,
    removeReport
  }
}

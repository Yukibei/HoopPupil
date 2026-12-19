import { ref } from 'vue'
import { onLoad, onPullDownRefresh } from '@dcloudio/uni-app'
import { getScoutReport } from '../../../../api/ai/scout.js'
import { normalizeScoutReport, type NormalizedScoutReport } from '../../../../utils/ai/insights.js'
import { resolveErrorMessage } from '../../../../utils/format.js'
import { buildScoutReportModel, type ScoutReportModel } from './scout-report.js'

interface ScoutReportQuery {
  reportId?: string
}

const createEmptyRawReport = (): NormalizedScoutReport => normalizeScoutReport()
const createEmptyViewReport = (): ScoutReportModel => buildScoutReportModel(createEmptyRawReport())

export const useScoutReportPage = () => {
  const loading = ref(false)
  const emptyState = ref(false)
  const errorMessage = ref('')
  const reportId = ref('')
  const rawReport = ref<NormalizedScoutReport>(createEmptyRawReport())
  const report = ref<ScoutReportModel>(createEmptyViewReport())

  const resetReport = () => {
    rawReport.value = createEmptyRawReport()
    report.value = createEmptyViewReport()
  }

  const syncQuery = (query: ScoutReportQuery = {}) => {
    reportId.value = String(query.reportId ?? reportId.value ?? '')
  }

  const loadReport = async (query: ScoutReportQuery = {}) => {
    syncQuery(query)
    emptyState.value = false
    errorMessage.value = ''

    if (!reportId.value) {
      resetReport()
      emptyState.value = true
      uni.stopPullDownRefresh()
      return
    }

    loading.value = true

    try {
      const response = await getScoutReport(reportId.value)
      rawReport.value = normalizeScoutReport(response.data || {})
      report.value = buildScoutReportModel(rawReport.value)
    } catch (error) {
      resetReport()
      errorMessage.value = resolveErrorMessage(error, '球探报告加载失败')
    } finally {
      loading.value = false
      uni.stopPullDownRefresh()
    }
  }

  const previewImage = () => {
    if (!rawReport.value.imageUrl) {
      return
    }

    uni.previewImage({
      current: rawReport.value.imageUrl,
      urls: [rawReport.value.imageUrl]
    })
  }

  const copyShareLink = () => {
    if (!reportId.value) {
      uni.showToast({ title: '当前报告暂不支持分享', icon: 'none' })
      return
    }

    uni.setClipboardData({
      data: report.value.shareLine,
      success: () => {
        uni.showToast({ title: '报告链接已复制', icon: 'none' })
      }
    })
  }

  const copyExternalReport = () => {
    if (!report.value.reportUrl) {
      uni.showToast({ title: '当前报告未返回外链', icon: 'none' })
      return
    }

    uni.setClipboardData({
      data: report.value.reportUrl,
      success: () => {
        uni.showToast({ title: '外链已复制', icon: 'none' })
      }
    })
  }

  onLoad((query) => {
    void loadReport(query as ScoutReportQuery)
  })

  onPullDownRefresh(() => {
    void loadReport()
  })

  return {
    loading,
    emptyState,
    errorMessage,
    report,
    rawReport,
    loadReport,
    previewImage,
    copyShareLink,
    copyExternalReport
  }
}

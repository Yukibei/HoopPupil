import { computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useAuthStore } from '../../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../../utils/auth'
import { resolveDisplayImageUrl } from '../../../utils/media/display'
import { poseHeroLocalImage } from '../../../utils/media/localGallery'
import { AI_PAGE_ROUTES, resolvePoseTrainingEntry, resolvePoseTrainingRoute } from '../../../utils/pageRoutes'
import {
  clearLobsterAgentAttachmentBundle,
  readFirstLobsterImageFromQuery,
  type LobsterAgentAttachmentQuery
} from '../../../utils/ai/mobile-agent'
import { usePosePage } from '../../../hooks/ai/pose'
import type { NormalizedPoseInsight, NormalizedPoseStage } from '../../../utils/ai/pose'

interface PoseDiagnosisCard {
  key: string
  eyebrow: string
  title: string
  badge: string
  angleLine: string
  suggestion: string
  emphasis: 'info' | 'warning' | 'danger'
}

interface PoseMetricItem {
  label: string
  value: string
  hint: string
}

interface PoseFocusCard {
  key: string
  eyebrow: string
  title: string
  value: string
}

interface PoseStageSummaryCard {
  key: string
  title: string
  scoreText: string
  gapText: string
  suggestion: string
  emphasis: 'success' | 'warning' | 'danger'
}

interface PoseQuickActionItem {
  key: 'match' | 'training'
  label: string
  description: string
}

const stripMarkdownSyntax = (text: string) =>
  String(text || '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\[(.*?)\]\((.*?)\)/g, '$1')
    .replace(/\n{2,}/g, '\n')
    .trim()

const defaultHeroImage = poseHeroLocalImage

const toIssueCard = (item: NormalizedPoseInsight): PoseDiagnosisCard => ({
  key: item.key,
  eyebrow: item.eyebrow,
  title: item.title,
  badge: item.badge,
  angleLine: item.summary,
  suggestion: item.suggestion,
  emphasis: item.emphasis
})

const toStageSummaryCard = (item: NormalizedPoseStage): PoseStageSummaryCard => ({
  key: item.key,
  title: item.title,
  scoreText: item.scoreText,
  gapText: item.gapText,
  suggestion: item.suggestion,
  emphasis: item.emphasis
})

export const usePoseIndexView = () => {
  const authStore = useAuthStore()
  const poseTrainingEntry = resolvePoseTrainingEntry()
  const poseTrainingRoute = resolvePoseTrainingRoute()
  const {
    selectedMediaType,
    selectedImagePath,
    selectedVideoPath,
    selectedVideoPoster,
    selectedMediaDuration,
    analyzing,
    analysisStatus,
    errorMessage,
    analysisTaskId,
    videoTaskId,
    analysisResult,
    chooseMedia,
    chooseImage,
    applyAgentImage,
    chooseVideo,
    submitAnalyze,
    openReportPage,
    openMatchPage
  } = usePosePage()

  const safeKeypoints = computed(() => Array.isArray(analysisResult.value?.keypoints) ? analysisResult.value.keypoints : [])
  const safeDiagnoses = computed(() => Array.isArray(analysisResult.value?.diagnoses) ? analysisResult.value.diagnoses : [])
  const safeInsights = computed(() => Array.isArray(analysisResult.value?.insights) ? analysisResult.value.insights : [])
  const safeStages = computed(() => Array.isArray(analysisResult.value?.stages) ? analysisResult.value.stages : [])
  const safeCoachTips = computed(() => Array.isArray(analysisResult.value?.coachTips) ? analysisResult.value.coachTips : [])

  const isLoggedIn = computed(() => authStore.isLoggedIn)
  const hasAnalysis = computed(() => Boolean(analysisTaskId.value || videoTaskId.value) || analysisResult.value.finalScore !== '--' || safeDiagnoses.value.length > 0 || safeKeypoints.value.length > 0)
  const isVideoMode = computed(() => selectedMediaType.value === 'video')
  const previewImage = computed(() => resolveDisplayImageUrl(selectedImagePath.value, defaultHeroImage))
  const heroImageMode = computed<'aspectFit' | 'aspectFill'>(() => selectedImagePath.value ? 'aspectFit' : 'aspectFill')
  const previewVideo = computed(() => resolveDisplayImageUrl(selectedVideoPath.value, ''))
  const previewPoster = computed(() => resolveDisplayImageUrl(selectedVideoPoster.value, ''))
  const actionChips = computed(() => analysisResult.value.actionSteps.slice(0, 3))

  const heroMetrics = computed<PoseMetricItem[]>(() => [
    {
      label: '动作识别',
      value: hasAnalysis.value ? `${analysisResult.value.actionScore} 分` : '--',
      hint: hasAnalysis.value ? analysisResult.value.actionLabel : '等待识别'
    },
    {
      label: '技术稳定',
      value: hasAnalysis.value ? `${analysisResult.value.techScore} 分` : '--',
      hint: isVideoMode.value ? (analysisResult.value.videoSummary?.keyFrameCountText || '视频抽样后生成') : '上传后生成'
    },
    {
      label: '风险控制',
      value: hasAnalysis.value ? `${analysisResult.value.safetyScore} 分` : '--',
      hint: hasAnalysis.value ? '关节风险已校验' : '上传后生成'
    }
  ])

  const heroDescription = computed(() => {
    if (hasAnalysis.value) {
      return `已识别 ${analysisResult.value.actionLabel} 动作，阶段偏差、关节风险和教练建议已汇总到本轮工作台。`
    }

    return isVideoMode.value
      ? '上传动作视频后，AI 会抽取关键帧并输出动作评分、阶段偏差、关节风险和训练建议。'
      : '上传一张投篮或上篮动作图，AI 会输出动作评分、阶段偏差、关节风险和下一步训练建议。'
  })

  const heroStatusTitle = computed(() => {
    if (analysisStatus.value === 'submitting') return '任务提交中'
    if (analysisStatus.value === 'polling' || analyzing.value) return 'AI 正在分析中'
    if (hasAnalysis.value) return '本轮识别已完成'
    if (isVideoMode.value && selectedVideoPath.value) return '视频已载入，等待分析'
    if (selectedImagePath.value) return '样本已载入，等待分析'
    return '等待上传素材'
  })

  const heroStatusValue = computed(() => {
    if (analysisStatus.value === 'submitting') return '正在创建任务，请稍候片刻'
    if (analysisStatus.value === 'polling' || analyzing.value) return '正在轮询任务结果，请稍候片刻'
    if (hasAnalysis.value) {
      return isVideoMode.value
        ? [analysisResult.value.costText, analysisResult.value.videoSummary?.durationText, analysisResult.value.videoSummary?.keyFrameCountText].filter(Boolean).join(' · ')
        : `${analysisResult.value.costText} · ${safeKeypoints.value.length} 个关键点`
    }
    if (isVideoMode.value && selectedVideoPath.value) return `时长 ${selectedMediaDuration.value || 0}s · 点击开始 AI 分析`
    if (selectedImagePath.value) return '点击开始 AI 分析'
    return '支持相册、拍摄或视频导入'
  })

  const heroScore = computed(() => (hasAnalysis.value ? analysisResult.value.finalScore : '--'))
  const heroTag = computed(() => {
    if (analysisStatus.value === 'submitting' || analysisStatus.value === 'polling') return '分析中'
    if (hasAnalysis.value) return analysisResult.value.actionLabel
    return isVideoMode.value ? '视频姿态' : '等待识别'
  })

  const adviceSummary = computed(() =>
    hasAnalysis.value
      ? stripMarkdownSyntax(analysisResult.value.coachSummary)
      : '先完成一次动作识别，系统会把整体建议、风险诊断和下一步训练方向集中到这里。'
  )

  const adviceMeta = computed(() =>
    hasAnalysis.value
      ? [analysisResult.value.llmModel, analysisResult.value.costText, analysisResult.value.videoSummary?.durationText].filter(Boolean).join(' · ')
      : '支持跳投 / 上篮 / 运球 / 传球等动作场景'
  )

  const priorityIssueCard = computed<PoseDiagnosisCard | null>(() => {
    const primaryInsight = analysisResult.value.primaryInsight
    return primaryInsight ? toIssueCard(primaryInsight) : null
  })

  const diagnosisDisplayCards = computed<PoseDiagnosisCard[]>(() => {
    if (hasAnalysis.value && safeInsights.value.length) {
      const [, ...rest] = safeInsights.value
      return rest.slice(0, 2).map(toIssueCard)
    }

    if (hasAnalysis.value) {
      return [{
        key: 'no-diagnosis',
        eyebrow: '本轮概览',
        title: analysisResult.value.actionLabel || '本轮分析已完成',
        badge: '已完成',
        angleLine: isVideoMode.value
          ? `${analysisResult.value.videoSummary?.keyFrameCountText || '--'} 已参与识别，本轮未返回明确关节风险项。`
          : `${safeKeypoints.value.length} 个关键点已参与识别，本轮未返回明确关节风险项。`,
        suggestion: analysisResult.value.coachSummary || '建议结合动作回放继续观察出手节奏与重心稳定性。',
        emphasis: 'info'
      }]
    }

    return [{
      key: 'pending',
      eyebrow: '等待诊断',
      title: '等待 AI 诊断',
      badge: '未开始',
      angleLine: isVideoMode.value ? '上传视频后将生成关键帧摘要、阶段偏差、安全区间和动作风险提示。' : '上传图片后将生成阶段偏差、关节角度、安全区间和动作风险提示。',
      suggestion: isVideoMode.value ? '建议选择主体清晰、动作完整的 3-10 秒训练视频。' : '建议使用正面或 45° 角度截图，保留完整上半身或全身动作。',
      emphasis: 'info'
    }]
  })

  const stageSummaryCards = computed<PoseStageSummaryCard[]>(() => hasAnalysis.value ? safeStages.value.slice(0, 2).map(toStageSummaryCard) : [])
  const focusCards = computed<PoseFocusCard[]>(() => [
    {
      key: 'action',
      eyebrow: '动作识别',
      title: hasAnalysis.value ? `${analysisResult.value.actionLabel} 已识别` : isVideoMode.value ? '等待上传视频' : '等待上传样本',
      value: hasAnalysis.value ? `${analysisResult.value.actionScore} 分` : '动作完成度'
    },
    {
      key: 'points',
      eyebrow: isVideoMode.value ? '视频状态' : '骨架状态',
      title: hasAnalysis.value
        ? (isVideoMode.value ? (analysisResult.value.videoSummary?.keyFrameCountText || '关键帧已锁定') : `${safeKeypoints.value.length} 个关键点已锁定`)
        : (isVideoMode.value ? '建议完整拍到起跳与出手' : '建议正面或 45° 角拍摄'),
      value: hasAnalysis.value ? analysisResult.value.costText : (isVideoMode.value ? '单段视频即可开始' : '单张即可开始')
    }
  ])

  const focusChipList = computed(() => {
    if (safeCoachTips.value.length > 1) {
      return safeCoachTips.value.slice(1, 4).map((item) => stripMarkdownSyntax(item))
    }

    return actionChips.value.length ? actionChips.value : ['肩肘连线', '起跳节奏', '出手跟腕']
  })

  const quickActions = computed<PoseQuickActionItem[]>(() => [
    { key: 'training', label: poseTrainingEntry.title, description: hasAnalysis.value ? '把问题转成训练' : '识别后进入训练' },
    { key: 'match', label: '球星匹配', description: hasAnalysis.value ? '查看相似模板' : '识别后可查看' }
  ])

  const uploadActionLabel = computed(() => {
    if (!isLoggedIn.value) return '登录后上传素材'
    return selectedImagePath.value || selectedVideoPath.value ? '重新选择素材' : '上传素材'
  })

  const analyzeActionLabel = computed(() => {
    if (!isLoggedIn.value) return '登录后开始分析'
    if (analysisStatus.value === 'submitting' || analysisStatus.value === 'polling' || analyzing.value) return '分析中...'
    return hasAnalysis.value ? '重新分析' : '开始 AI 分析'
  })

  const openLogin = () => openLoginPage({ redirect: getCurrentPageUrl() })
  const openCenter = () => uni.reLaunch({ url: AI_PAGE_ROUTES.center })

  const handleChooseMedia = () => {
    if (!isLoggedIn.value) {
      openLogin()
      return
    }

    chooseMedia()
  }

  const handleChooseImage = () => {
    if (!isLoggedIn.value) {
      openLogin()
      return
    }
    chooseImage()
  }

  const handleChooseVideo = () => {
    if (!isLoggedIn.value) {
      openLogin()
      return
    }
    chooseVideo()
  }

  const handleAnalyze = () => {
    if (!isLoggedIn.value) {
      openLogin()
      return
    }
    if (analyzing.value) return
    void submitAnalyze()
  }

  const handleOpenReport = () => openReportPage()

  const handleAgentAttachmentLoad = (query: LobsterAgentAttachmentQuery | null | undefined) => {
    const { bundleId, autoRun, image } = readFirstLobsterImageFromQuery(query)
    if (!bundleId || !image?.filePath) {
      return
    }

    void applyAgentImage(image.filePath, autoRun).finally(() => clearLobsterAgentAttachmentBundle(bundleId))
  }

  const handleNext = (key: 'report' | 'match' | 'training') => {
    if (key === 'report') return openReportPage()
    if (key === 'match') return openMatchPage()
    uni.navigateTo({ url: poseTrainingRoute })
  }

  onShow(() => {
    authStore.bootstrap()
    authStore.setActiveTab('ai')
  })

  return {
    selectedMediaType,
    selectedImagePath,
    selectedVideoPath,
    selectedVideoPoster,
    selectedMediaDuration,
    analysisResult,
    analyzing,
    analysisStatus,
    hasAnalysis,
    errorMessage,
    isLoggedIn,
    isVideoMode,
    previewImage,
    heroImageMode,
    previewVideo,
    previewPoster,
    heroMetrics,
    heroDescription,
    heroStatusTitle,
    heroStatusValue,
    heroScore,
    heroTag,
    adviceSummary,
    adviceMeta,
    priorityIssueCard,
    diagnosisDisplayCards,
    stageSummaryCards,
    focusCards,
    focusChipList,
    quickActions,
    uploadActionLabel,
    analyzeActionLabel,
    openLogin,
    openCenter,
    handleChooseMedia,
    handleChooseImage,
    handleChooseVideo,
    handleAnalyze,
    handleOpenReport,
    handleAgentAttachmentLoad,
    handleNext
  }
}

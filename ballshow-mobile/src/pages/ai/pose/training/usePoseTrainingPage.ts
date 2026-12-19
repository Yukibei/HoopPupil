import { computed, ref } from 'vue'
import { analyzeEnhancedPose, type EnhancedPoseAnalysis } from '../../../../api/ai/pose.js'
import { resolveErrorMessage } from '../../../../utils/format.js'
import {
  normalizeEnhancedPoseAnalysis,
  type NormalizedEnhancedPoseAnalysis
} from '../../../../utils/ai/pose.js'
import {
  buildPoseTrainingWorkspace,
  getPoseTrainingDifficultyMeta,
  getPoseTrainingModeMeta,
  POSE_TRAINING_DIFFICULTIES,
  POSE_TRAINING_MODE_KEYS,
  type PoseTrainingDifficulty,
  type PoseTrainingModeKey
} from './training-workspace.js'
import {
  getPoseTrainingProgress,
  savePoseTrainingSessionRecord,
  type PoseTrainingSessionRecord
} from './workspace/training-session-storage.js'
import { prepareUploadImagePath } from '../../../../utils/media/upload/imageUploadPath.js'

const createEmptyAnalysis = (): NormalizedEnhancedPoseAnalysis => normalizeEnhancedPoseAnalysis()

export const usePoseTrainingPage = () => {
  const selectedMode = ref<PoseTrainingModeKey>('shooting_form')
  const selectedDifficulty = ref<PoseTrainingDifficulty>(2)
  const selectedImagePath = ref('')
  const analyzing = ref(false)
  const errorMessage = ref('')
  const rawAnalysis = ref<EnhancedPoseAnalysis | null>(null)
  const analysis = ref<NormalizedEnhancedPoseAnalysis>(createEmptyAnalysis())
  const attemptCount = ref(0)
  const bestScore = ref(0)
  const completedCount = ref(0)
  const recentRecord = ref<PoseTrainingSessionRecord | null>(null)

  const modeOptions = POSE_TRAINING_MODE_KEYS.map((modeKey) => {
    const meta = getPoseTrainingModeMeta(modeKey)

    return {
      key: meta.key,
      label: meta.label,
      description: meta.description,
      targetActionLabel: meta.targetActionLabel
    }
  })

  const difficultyOptions = POSE_TRAINING_DIFFICULTIES.map((difficulty) => {
    const meta = getPoseTrainingDifficultyMeta(difficulty)

    return {
      key: difficulty,
      label: meta.label,
      passScore: meta.passScore
    }
  })

  const workspace = computed(() =>
    buildPoseTrainingWorkspace({
      mode: selectedMode.value,
      difficulty: selectedDifficulty.value,
      attemptCount: attemptCount.value,
      bestScore: bestScore.value,
      completedCount: completedCount.value,
      analysis: rawAnalysis.value
    })
  )

  const heroMetrics = computed(() =>
    workspace.value.summaryCards.map((item) => ({
      value: item.value,
      label: item.label,
      hint: item.detail
    }))
  )

  const hasAnalysis = computed(() => Boolean(rawAnalysis.value))
  const hasKeypoints = computed(() => analysis.value.keypoints.length > 0)
  const hasRecentRecord = computed(() => Boolean(recentRecord.value))
  const previewBadge = computed(() => {
    if (hasAnalysis.value && hasKeypoints.value) {
      return '骨点已叠加'
    }

    return selectedImagePath.value ? '待校验' : '未上传'
  })
  const previewDescription = computed(() => {
    if (hasAnalysis.value && hasKeypoints.value) {
      return '已叠加关键点，方便直接查看骨点是否稳定对齐。'
    }

    if (selectedImagePath.value) {
      return '建议确认全身入镜、动作无遮挡，再开始本轮训练校验。'
    }

    return '建议使用单张完整动作截图，优先选择正侧方角度并保持光线稳定。'
  })
  const captureHints = computed(() => workspace.value.prepChecklist.slice(0, 3))

  const syncTrainingProgress = (mode = selectedMode.value, difficulty = selectedDifficulty.value) => {
    const progress = getPoseTrainingProgress({ mode, difficulty })
    attemptCount.value = progress.attemptCount
    bestScore.value = progress.bestScore
    completedCount.value = progress.completedCount
    recentRecord.value = progress.recentRecord
  }

  const resetSession = () => {
    selectedImagePath.value = ''
    errorMessage.value = ''
    rawAnalysis.value = null
    analysis.value = createEmptyAnalysis()
  }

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
    const cleanPath = String(filePath || '').trim()
    if (!cleanPath || analyzing.value) {
      return
    }

    selectedImagePath.value = cleanPath
    errorMessage.value = ''
    rawAnalysis.value = null
    analysis.value = createEmptyAnalysis()

    if (autoRun) {
      await submitTraining()
    }
  }

  const selectMode = (mode: PoseTrainingModeKey) => {
    if (mode === selectedMode.value) {
      uni.showToast({
        title: `当前已在${getPoseTrainingModeMeta(mode).label}，直接下方上传截图开始训练`,
        icon: 'none'
      })
      return
    }

    selectedMode.value = mode
    resetSession()
    syncTrainingProgress(mode, selectedDifficulty.value)
  }

  const selectDifficulty = (difficulty: PoseTrainingDifficulty) => {
    if (difficulty === selectedDifficulty.value) {
      return
    }

    selectedDifficulty.value = difficulty
    resetSession()
    syncTrainingProgress(selectedMode.value, difficulty)
  }

  const submitTraining = async () => {
    if (!selectedImagePath.value) {
      uni.showToast({ title: '请先上传训练截图', icon: 'none' })
      return
    }

    analyzing.value = true
    errorMessage.value = ''

    try {
      const preparedImage = await prepareUploadImagePath(selectedImagePath.value)
      if (!preparedImage.uploadPath) {
        throw new Error('图片文件不可上传，请重新选择训练截图')
      }
      const response = await analyzeEnhancedPose(preparedImage.uploadPath)
      const nextRawAnalysis = response.data
      const nextAttemptCount = attemptCount.value + 1
      const nextBestScore = Math.max(bestScore.value, Number(nextRawAnalysis.finalScore || 0))
      const nextWorkspace = buildPoseTrainingWorkspace({
        mode: selectedMode.value,
        difficulty: selectedDifficulty.value,
        attemptCount: nextAttemptCount,
        bestScore: nextBestScore,
        completedCount: completedCount.value,
        analysis: nextRawAnalysis
      })

      rawAnalysis.value = nextRawAnalysis
      analysis.value = normalizeEnhancedPoseAnalysis(nextRawAnalysis)
      savePoseTrainingSessionRecord({
        mode: selectedMode.value,
        modeLabel: nextWorkspace.modeLabel,
        difficulty: selectedDifficulty.value,
        difficultyLabel: nextWorkspace.difficultyLabel,
        targetActionLabel: nextWorkspace.targetActionLabel,
        actionLabel: nextRawAnalysis.actionLabel || nextRawAnalysis.actionType || nextWorkspace.targetActionLabel,
        passScore: nextWorkspace.passScore,
        evaluation: nextWorkspace.evaluation,
        nextAction: nextWorkspace.nextAction,
        topSuggestion: nextWorkspace.stageRows[0]?.suggestion || nextWorkspace.coachTips[0] || nextWorkspace.nextAction.detail
      })
      syncTrainingProgress()
    } catch (error) {
      rawAnalysis.value = null
      analysis.value = createEmptyAnalysis()
      errorMessage.value = resolveErrorMessage(error, '训练校验失败')
      uni.showToast({ title: errorMessage.value, icon: 'none' })
    } finally {
      analyzing.value = false
    }
  }

  syncTrainingProgress()

  return {
    selectedMode,
    selectedDifficulty,
    selectedImagePath,
    analyzing,
    errorMessage,
    analysis,
    workspace,
    heroMetrics,
    modeOptions,
    difficultyOptions,
    hasAnalysis,
    hasKeypoints,
    hasRecentRecord,
    recentRecord,
    previewBadge,
    previewDescription,
    captureHints,
    chooseImage,
    applyAgentImage,
    selectMode,
    selectDifficulty,
    submitTraining,
    refreshTrainingProgress: syncTrainingProgress
  }
}

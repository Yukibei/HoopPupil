import { computed, ref } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import {
  buildPoseTrainingPlanView,
  type PoseTrainingPlanView
} from './trainingPlanView.js'
import {
  getPoseTrainingProgress,
  type PoseTrainingSessionRecord
} from '../workspace/training-session-storage.js'
import {
  getPoseTrainingDifficultyMeta,
  getPoseTrainingModeMeta,
  POSE_TRAINING_DIFFICULTIES,
  POSE_TRAINING_MODE_KEYS,
  type PoseTrainingDifficulty,
  type PoseTrainingModeKey
} from '../training-workspace.js'

export const usePoseTrainingPlanPage = () => {
  const selectedMode = ref<PoseTrainingModeKey>('shooting_form')
  const selectedDifficulty = ref<PoseTrainingDifficulty>(2)
  const recentRecord = ref<PoseTrainingSessionRecord | null>(null)

  const modeOptions = POSE_TRAINING_MODE_KEYS.map((mode) => {
    const meta = getPoseTrainingModeMeta(mode)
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

  const refreshPlan = () => {
    recentRecord.value = getPoseTrainingProgress({
      mode: selectedMode.value,
      difficulty: selectedDifficulty.value
    }).recentRecord
  }

  const view = computed<PoseTrainingPlanView>(() => {
    const progress = getPoseTrainingProgress({
      mode: selectedMode.value,
      difficulty: selectedDifficulty.value
    })

    return buildPoseTrainingPlanView({
      mode: selectedMode.value,
      difficulty: selectedDifficulty.value,
      streakDays: Math.max(progress.attemptCount, progress.completedCount + 1),
      attemptCount: progress.attemptCount,
      bestScore: progress.bestScore,
      completedCount: progress.completedCount
    })
  })

  const selectMode = (mode: PoseTrainingModeKey) => {
    if (mode === selectedMode.value) {
      return
    }

    selectedMode.value = mode
    refreshPlan()
  }

  const selectDifficulty = (difficulty: PoseTrainingDifficulty) => {
    if (difficulty === selectedDifficulty.value) {
      return
    }

    selectedDifficulty.value = difficulty
    refreshPlan()
  }

  onShow(() => {
    refreshPlan()
  })

  onPullDownRefresh(() => {
    refreshPlan()
    uni.stopPullDownRefresh()
  })

  refreshPlan()

  return {
    selectedMode,
    selectedDifficulty,
    modeOptions,
    difficultyOptions,
    recentRecord,
    view,
    selectMode,
    selectDifficulty,
    refreshPlan
  }
}

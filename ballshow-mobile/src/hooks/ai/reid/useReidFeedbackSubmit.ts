import { ref } from 'vue'
import { submitReidFeedback } from '../../../api/ai/index.js'
import type { ReidFeedbackCandidate } from '../../../utils/ai/index.js'
import type { FeedbackPlayerOption } from './types.js'

interface UseReidFeedbackSubmitOptions {
  getSelectedPlayer: () => FeedbackPlayerOption | null
  refreshAfterFeedback: () => Promise<void>
  resetCorrectionState: () => void
  resolveMessage: (error: unknown, fallback: string) => string
  setErrorMessage: (message: string) => void
}

export const useReidFeedbackSubmit = (options: UseReidFeedbackSubmitOptions) => {
  const submittingFeedbackKey = ref('')

  const submitCandidateFeedback = async (candidate: ReidFeedbackCandidate, isCorrect: '0' | '1') => {
    submittingFeedbackKey.value = candidate.feedbackKey
    const selectedPlayer = options.getSelectedPlayer()
    const hasSelectedCorrectPlayer = Boolean(selectedPlayer)

    try {
      await submitReidFeedback({
        taskId: candidate.taskId,
        resultIndex: candidate.resultIndex,
        imgId: candidate.imgId || undefined,
        originalScore: candidate.similarityValue ?? undefined,
        isCorrect,
        correctPlayerId: isCorrect === '0' ? selectedPlayer?.playerId || undefined : undefined
      })

      await options.refreshAfterFeedback()
      options.resetCorrectionState()
      uni.showToast({
        title:
          isCorrect === '1'
            ? '已确认该候选正确'
            : hasSelectedCorrectPlayer
              ? '已提交纠偏并绑定正确球员'
              : '已标记该候选有误',
        icon: 'none'
      })
    } catch (error) {
      const message = options.resolveMessage(error, '提交人工纠偏失败')
      options.setErrorMessage(message)
      uni.showToast({ title: message, icon: 'none' })
    } finally {
      submittingFeedbackKey.value = ''
    }
  }

  const confirmCandidate = async (candidate: ReidFeedbackCandidate) => {
    await submitCandidateFeedback(candidate, '1')
  }

  const submitIncorrectCandidate = async (candidate: ReidFeedbackCandidate) => {
    await submitCandidateFeedback(candidate, '0')
  }

  return {
    submittingFeedbackKey,
    confirmCandidate,
    submitIncorrectCandidate
  }
}

import { computed, ref } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import { formatDateTime } from '../../../../../utils/format'
import { AI_PAGE_ROUTES } from '../../../../../utils/pageRoutes.js'
import {
  getAllPoseTrainingSessionRecords,
  type PoseTrainingSessionRecord
} from '../workspace/training-session-storage.js'
import {
  getAllRecentLiveTrainingRecords,
  type LiveTrainingRecord
} from '../../live-training/liveTrainingStorage.js'
import {
  buildPoseTrainingRecordsView,
  type TrainingRecordItem,
  type TrainingRecordsFilterKey
} from './trainingRecordsView.js'

const createReviewRecordItem = (record: PoseTrainingSessionRecord): TrainingRecordItem => ({
  key: record.sessionId,
  source: 'review',
  modeLabel: record.modeLabel,
  title: '动作截图校验',
  scoreText: record.scoreText,
  statusText: record.evaluationBadge,
  metricText: record.difficultyLabel,
  detail: record.detail,
  createdAt: record.createdAt,
  createdText: record.createdText,
  actionText: record.nextActionLabel,
  sourceLabel: '训练校验'
})

const createLiveRecordItem = (record: LiveTrainingRecord): TrainingRecordItem => ({
  key: `${record.mode}-${record.createdAt}`,
  source: 'live',
  modeLabel: record.modeLabel,
  title: '实时互动训练',
  scoreText: String(record.score),
  statusText: record.ballTrackingActive ? '篮球已识别' : '动作跟踪完成',
  metricText: `${record.reps} 次`,
  detail: `最近一次完成${record.modeLabel}，识别稳定度 ${record.accuracy}% ，最后阶段 ${record.phaseLabel}。`,
  createdAt: record.createdAt,
  createdText: formatDateTime(record.createdAt, '刚刚完成'),
  actionText: '继续互动训练',
  sourceLabel: '实时训练'
})

export const usePoseTrainingRecordsPage = () => {
  const selectedFilter = ref<TrainingRecordsFilterKey>('all')
  const reviewRecords = ref<TrainingRecordItem[]>([])
  const liveRecords = ref<TrainingRecordItem[]>([])

  const refreshRecords = () => {
    reviewRecords.value = getAllPoseTrainingSessionRecords().map(createReviewRecordItem)
    liveRecords.value = getAllRecentLiveTrainingRecords().map(createLiveRecordItem)
  }

  const view = computed(() =>
    buildPoseTrainingRecordsView({
      filter: selectedFilter.value,
      reviewRecords: reviewRecords.value,
      liveRecords: liveRecords.value
    })
  )

  const selectFilter = (filter: TrainingRecordsFilterKey) => {
    if (filter === selectedFilter.value) {
      return
    }

    selectedFilter.value = filter
  }

  const openActionRoute = (route: string) => {
    if (!route) {
      return
    }

    uni.navigateTo({ url: route })
  }

  const openRecordAction = (record?: TrainingRecordItem | null) => {
    if (!record) {
      openActionRoute(AI_PAGE_ROUTES.poseTrainingReview)
      return
    }

    openActionRoute(record.source === 'live' ? AI_PAGE_ROUTES.poseTraining : AI_PAGE_ROUTES.poseTrainingReview)
  }

  onShow(() => {
    refreshRecords()
  })

  onPullDownRefresh(() => {
    refreshRecords()
    uni.stopPullDownRefresh()
  })

  refreshRecords()

  return {
    selectedFilter,
    view,
    selectFilter,
    refreshRecords,
    openActionRoute,
    openRecordAction
  }
}

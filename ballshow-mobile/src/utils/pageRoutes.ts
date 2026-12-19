import { supportsLivePoseTraining } from './platform.js'

export const AI_PAGE_ROUTES = {
  center: '/pages/ai/index/index',
  assistant: '/pages/ai/assistant/index',
  avatar: '/pages/ai/avatar/index',
  jersey: '/pages/ai/avatar/jersey/index',
  pose: '/pages/ai/pose/index',
  poseMatch: '/pages/ai/pose/match/index',
  poseReport: '/pages/ai/pose/report/index',
  poseTraining: '/pages/ai/pose/live-training/index',
  poseTrainingShell: '/pages/ai/pose/live-training-shell/index',
  poseTrainingReview: '/pages/ai/pose/training/index',
  poseTrainingPlan: '/pages/ai/pose/training/plan/index',
  poseTrainingRecords: '/pages/ai/pose/training/records/index',
  scout: '/pages/ai/scout/index',
  scoutReport: '/pages/ai/scout/report/index',
  reid: '/pages/ai/reid/index',
  reidHistory: '/pages/ai/reid/history/index',
  reidFeedback: '/pages/ai/reid/feedback/index',
  reidVideo: '/pages/ai/reid/video/index',
  video: '/pages/ai/video/index',
  clip: '/pages/ai/video/clip',
  clipStudio: '/pages/ai/video/clip-studio'
} as const

export const BASKETBALL_PAGE_ROUTES = {
  center: '/pages/basketball/index',
  statsLeaderboard: '/pages/basketball/analytics/stats/index',
  shotChart: '/pages/basketball/analytics/shot-chart/index',
  pk: '/pages/basketball/analytics/pk/index',
  courtList: '/pages/basketball/court/list/index',
  courtDetail: '/pages/basketball/court/detail/index',
  courtBooking: '/pages/basketball/court/booking/index',
  playerDetail: '/pages/basketball/player-detail',
  teamDetail: '/pages/basketball/team-detail',
  matchDetail: '/pages/basketball/match-detail'
} as const

export const COMMUNITY_PAGE_ROUTES = {
  center: '/pages/community/center/index',
  detail: '/pages/community/post/detail/index',
  create: '/pages/community/post/create/index',
  articleDetail: '/pages/community/article/detail/index',
  gameDetail: '/pages/community/game/detail/index',
  playerRating: '/pages/community/game/player-rating/index'
} as const

export const MARKET_PAGE_ROUTES = {
  center: '/pages/market/index',
  detail: '/pages/market/detail',
  checkout: '/pages/market/checkout',
  trend: '/pages/market/trend/index',
  publish: '/pages/market/publish',
  trades: '/pages/market/my-trades',
  favorites: '/pages/market/my-favorites',
  myPublish: '/pages/market/my-publish',
  refunds: '/pages/market/refunds',
  verify: '/pages/market/verify'
} as const

export const DASHBOARD_PAGE_ROUTES = {
  mobile: '/pages/dashboard/mobile/index'
} as const

export const DEBUG_PAGE_ROUTES = {
  livePusherNvueProbe: '/pages/debug/live-pusher-nvue-shell-v2/index',
  utsCaptureProbe: '/pages/debug/uts-capture-probe/index'
} as const

export const SUPPORT_PAGE_ROUTES = {
  center: '/pages/support/index'
} as const

export const poseTrainingReviewEntry = {
  label: '训练校验',
  title: '训练校验',
  description: '上传动作截图做训练反馈。',
  meta: '上传截图完成校验'
} as const

export const resolvePoseTrainingRoute = () =>
  supportsLivePoseTraining() ? AI_PAGE_ROUTES.poseTraining : AI_PAGE_ROUTES.poseTrainingReview

export const resolvePoseTrainingEntry = () =>
  supportsLivePoseTraining()
    ? {
        label: '互动训练',
        title: '互动训练',
        description: '打开摄像头做实时动作跟踪。',
        meta: '实时摄像头训练'
      }
    : poseTrainingReviewEntry

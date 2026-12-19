const DEFENSE_DEMO_IMAGE_URL = '/demo-agent/reid/images/0001_c1s1_000005_00.jpg'
const DEFENSE_DEMO_IMAGE_FILE_NAME = '0001_c1s1_000005_00.jpg'

const DEMO_ASSET_CATALOG = Object.freeze({
  'reid-demo-image': {
    key: 'reid-demo-image',
    label: '图片检索演示球员图片',
    pageKey: 'reid-image-search',
    type: 'image',
    url: DEFENSE_DEMO_IMAGE_URL,
    fileName: DEFENSE_DEMO_IMAGE_FILE_NAME,
    mimeType: 'image/jpeg'
  },
  'pose-match-image': {
    key: 'pose-match-image',
    label: '投篮动作（Stephen Curry）',
    pageKey: 'pose-match',
    type: 'image',
    url: '/nba球星海报库/posters/stephen-curry/shoot/stephen-curry__shoot__01.jpg',
    fileName: 'stephen-curry__shoot__01.jpg',
    mimeType: 'image/jpeg'
  },
  'pose-match-video': {
    key: 'pose-match-video',
    label: '姿态匹配演示视频',
    pageKey: 'pose-match',
    type: 'video',
    url: '/demo-agent/pose/videos/demo-pose-video.mp4',
    fileName: 'demo-pose-video.mp4',
    mimeType: 'video/mp4'
  },
  'pose-match-image-dunk': {
    key: 'pose-match-image-dunk',
    label: '扣篮动作（Vince Carter）',
    pageKey: 'pose-match',
    type: 'image',
    url: '/nba球星海报库/posters/vince-carter/dunk/vince-carter__dunk__01.jpg',
    fileName: 'vince-carter__dunk__01.jpg',
    mimeType: 'image/jpeg'
  },
  'pose-match-image-pass': {
    key: 'pose-match-image-pass',
    label: '传球动作（Chris Paul）',
    pageKey: 'pose-match',
    type: 'image',
    url: '/nba球星海报库/posters/chris-paul/pass/chris-paul__pass__01.jpg',
    fileName: 'chris-paul__pass__01.jpg',
    mimeType: 'image/jpeg'
  },
  'pose-match-image-layup': {
    key: 'pose-match-image-layup',
    label: '上篮动作（Dwyane Wade）',
    pageKey: 'pose-match',
    type: 'image',
    url: '/nba球星海报库/posters/dwyane-wade/layup/dwyane-wade__layup__01.jpg',
    fileName: 'dwyane-wade__layup__01.jpg',
    mimeType: 'image/jpeg'
  },
  'pose-match-image-dribble': {
    key: 'pose-match-image-dribble',
    label: '运球动作（Allen Iverson）',
    pageKey: 'pose-match',
    type: 'image',
    url: '/nba球星海报库/posters/allen-iverson/dribble/allen-iverson__dribble__01.jpg',
    fileName: 'allen-iverson__dribble__01.jpg',
    mimeType: 'image/jpeg'
  },
  'reid-demo-video': {
    key: 'reid-demo-video',
    label: '视频检索演示视频',
    pageKey: 'reid-video-search',
    type: 'video',
    url: '/demo-agent/reid/videos/demo-reid-video.mp4',
    fileName: 'demo-reid-video.mp4',
    mimeType: 'video/mp4'
  },

  // ======== 动作分析 ========
  'pose-analyze-demo-image': {
    key: 'pose-analyze-demo-image',
    label: '动作分析演示图片',
    pageKey: 'pose-analyze',
    type: 'image',
    url: DEFENSE_DEMO_IMAGE_URL,
    fileName: DEFENSE_DEMO_IMAGE_FILE_NAME,
    mimeType: 'image/jpeg'
  },
  'pose-analyze-demo-video': {
    key: 'pose-analyze-demo-video',
    label: '动作分析演示视频',
    pageKey: 'pose-analyze',
    type: 'video',
    url: '/demo-agent/pose/videos/demo-pose-video.mp4',
    fileName: 'demo-pose-video.mp4',
    mimeType: 'video/mp4'
  },

  // ======== 投篮实验室 ========
  'shooting-lab-demo-video': {
    key: 'shooting-lab-demo-video',
    label: '投篮实验室演示视频',
    pageKey: 'shooting-lab',
    type: 'video',
    url: '/demo-agent/pose/videos/demo-pose-video.mp4',
    fileName: 'demo-pose-video.mp4',
    mimeType: 'video/mp4'
  },

  // ======== Grad-CAM 可解释性 ========
  'reid-explain-demo-image': {
    key: 'reid-explain-demo-image',
    label: 'ReID热区解释演示图片',
    pageKey: 'reid-explain',
    type: 'image',
    url: DEFENSE_DEMO_IMAGE_URL,
    fileName: DEFENSE_DEMO_IMAGE_FILE_NAME,
    mimeType: 'image/jpeg'
  },

  // ======== 球探对标 ========
  'scout-demo-image': {
    key: 'scout-demo-image',
    label: '球探对标演示图片',
    pageKey: 'scout',
    type: 'image',
    url: DEFENSE_DEMO_IMAGE_URL,
    fileName: DEFENSE_DEMO_IMAGE_FILE_NAME,
    mimeType: 'image/jpeg'
  }
})

const DEMO_ASSET_ALIASES = Object.freeze({
  'demo-player-1': 'reid-demo-image',
  'player-demo-1': 'reid-demo-image',
  'reid-demo-player': 'reid-demo-image',
  'shooting-lab-video': 'shooting-lab-demo-video'
})

export function normalizeDemoAssetKey(assetKey) {
  if (typeof assetKey !== 'string' || !assetKey.trim()) {
    return ''
  }
  const normalizedKey = assetKey.trim()
  return DEMO_ASSET_ALIASES[normalizedKey] || normalizedKey
}

export function getDemoAssetDefinition(assetKey) {
  return DEMO_ASSET_CATALOG[normalizeDemoAssetKey(assetKey)] || null
}

export function listDemoAssetKeys() {
  return Object.keys(DEMO_ASSET_CATALOG)
}

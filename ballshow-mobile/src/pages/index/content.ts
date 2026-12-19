import {
  AI_PAGE_ROUTES,
  BASKETBALL_PAGE_ROUTES,
  COMMUNITY_PAGE_ROUTES,
  MARKET_PAGE_ROUTES,
  resolvePoseTrainingRoute
} from '../../utils/pageRoutes'
import type { NormalizedCommunityPost } from '../../utils/content/community'
import {
  homeFindGamesLocalImage,
  homeHeroLocalImage
} from '../../utils/media/localGallery'

const poseTrainingRoute = resolvePoseTrainingRoute()

export interface HomeHeroMetric {
  label: string
  value: string
}

export interface HomeHeroCopy {
  eyebrow: string
  titleLines: string[]
  description: string
  primaryActionLabel: string
  metaLabel: string
}

export interface HomeInsightCardCopy {
  title: string
  lead: string
  highlight: string
  tail: string
  tags: string[]
}

export interface HomeProgressCardCopy {
  eyebrow: string
  title: string
  description: string
  actionLabel: string
}

export interface HomeCommunityPulseEntry {
  key: string
  title: string
  subtitle: string
  imageUrl: string
  postId?: string
}

export interface HomeFindGamesCardCopy {
  badge: string
  title: string
  actionLabel: string
  path: string
  imageUrl: string
}

export interface HomeMarketCardCopy {
  eyebrow: string
  badge: string
  title: string
  description: string
  actionLabel: string
  secondaryLabel: string
  pills: string[]
  statLabel: string
  statValue: string
  path: string
  secondaryPath: string
}

export const homeHeroCopy: HomeHeroCopy = {
  eyebrow: '篮球训练与互动',
  titleLines: ['读懂动作', '练得更准'],
  description: '从动作识别到姿态复盘，再到球馆约球与社区交流，记录每一次训练。',
  primaryActionLabel: '开始训练',
  metaLabel: '训练 · 约球 · 装备'
}

export const homeHeroMetrics: HomeHeroMetric[] = [
  { label: '训练', value: 'AI 分析' },
  { label: '视频', value: '动作复盘' },
  { label: '球场', value: '附近约球' }
]

export const homeHeroVisualUrl = homeHeroLocalImage

export const homeInsightCard: HomeInsightCardCopy = {
  title: 'AI 动作复盘',
  lead: '上传训练视频，',
  highlight: '查看动作细节',
  tail: '，结合识别与姿态分析结果回看训练过程。',
  tags: ['动作识别', '姿态分析']
}

export const homeProgressCard: HomeProgressCardCopy = {
  eyebrow: '训练工作台',
  title: '记录每一次练习',
  description: '进入训练与动作分析，查看本次练习结果。',
  actionLabel: '打开训练'
}

export const homeFindGamesCard: HomeFindGamesCardCopy = {
  badge: '球馆与约球',
  title: '寻找下一场球',
  actionLabel: '查看球场',
  path: BASKETBALL_PAGE_ROUTES.center,
  imageUrl: homeFindGamesLocalImage
}

export const homeMarketCard: HomeMarketCardCopy = {
  eyebrow: 'MARKET ACCESS',
  badge: '装备交易',
  title: '球鞋市集',
  description: '发售、鉴定、趋势和售后都收在一条移动端交易链路里。',
  actionLabel: '进入市集',
  secondaryLabel: '我的发布',
  pills: ['行情追踪', '鉴定担保', '售后链路'],
  statLabel: '球鞋市集',
  statValue: '行情',
  path: MARKET_PAGE_ROUTES.center,
  secondaryPath: MARKET_PAGE_ROUTES.myPublish
}

const trimText = (value: string, max = 30) => {
  const normalized = value.trim()
  return normalized.length <= max ? normalized : `${normalized.slice(0, max - 1)}…`
}

const resolvePulseImageUrl = (post: NormalizedCommunityPost) =>
  post.attachments.find((item) => item.type === 'image')?.thumbnailUrl || post.avatar || ''

const buildPulseSubtitle = (post: NormalizedCommunityPost) => {
  const summary = trimText(post.content, 28)
  return summary.length > 0 ? summary : `${post.commentCount} 回复 · ${post.likeCount} 赞`
}

export const createHomeCommunityPulseEntries = (posts: NormalizedCommunityPost[]) => {
  return posts.slice(0, 3).map<HomeCommunityPulseEntry>((post) => ({
    key: `post-${post.postId}`,
    title: post.nickName,
    subtitle: buildPulseSubtitle(post),
    imageUrl: resolvePulseImageUrl(post),
    postId: post.postId
  }))
}

export const homePrimaryRoutes = {
  drill: AI_PAGE_ROUTES.center,
  insight: AI_PAGE_ROUTES.pose,
  progress: poseTrainingRoute,
  feed: COMMUNITY_PAGE_ROUTES.center
} as const

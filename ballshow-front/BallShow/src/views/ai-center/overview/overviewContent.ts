import type { Component } from 'vue'
import {
  Aim,
  Cpu,
  Document,
  Guide,
  Trophy,
  UserFilled,
  VideoCamera,
} from '@element-plus/icons-vue'

export type OverviewTone = 'cobalt' | 'ember' | 'teal' | 'slate'
export type OverviewShowcaseLayout = 'spotlight' | 'journey'
export type OverviewShowcaseVariant = 'featured' | 'compact' | 'journey'

export interface OverviewHeroAction {
  eyebrow: string
  title: string
  summary: string
  cta: string
  path: string
  tone: OverviewTone
  icon: Component
}

export interface OverviewShowcaseStat {
  value: string
  label: string
}

export interface OverviewShowcaseItem {
  eyebrow: string
  title: string
  summary: string
  cta: string
  path: string
  tone: OverviewTone
  icon: Component
  chips: string[]
  variant: OverviewShowcaseVariant
  visual?: 'video' | 'avatar'
  badge?: string
  spotlight?: string
  stats?: OverviewShowcaseStat[]
}

export interface OverviewShowcaseGroup {
  eyebrow: string
  title: string
  summary: string
  layout: OverviewShowcaseLayout
  items: OverviewShowcaseItem[]
}

export interface OverviewSceneLink {
  title: string
  path: string
}

export interface OverviewScene {
  eyebrow: string
  title: string
  summary: string
  cta: string
  path: string
  tone: OverviewTone
  icon: Component
  pathway: string[]
  links: OverviewSceneLink[]
  featured?: boolean
}

export const overviewHeroActions: OverviewHeroAction[] = [
  {
    eyebrow: '核心功能',
    title: 'ST-GCN 动作识别',
    summary: '上传动作图片或视频，快速查看 ST-GCN 识别结果、Top-N 候选与动作回放，适合做标准动作识别演示。',
    cta: '进入 ST-GCN 识别',
    path: '/ai-pose/stgcn',
    tone: 'cobalt',
    icon: Cpu,
  },
  {
    eyebrow: '核心功能',
    title: 'DTW 投篮实验室',
    summary: '上传一段投篮视频，在同一页查看 DTW 对标、动力学曲线与投篮画像，更适合投篮主链路演示。',
    cta: '进入投篮实验室',
    path: '/ai-center/shooting-lab',
    tone: 'teal',
    icon: Aim,
  },
]

export const overviewShowcaseGroups: OverviewShowcaseGroup[] = [
  {
    eyebrow: '内容产品',
    title: 'AI 视频 · AI 头像',
    summary: '视频生成与互动头像两条轻体验链路，适合做首屏展示和转化引流。',
    layout: 'spotlight',
    items: [
      {
        eyebrow: '视频生成',
        title: 'AI 视频',
        summary: '快速生成可播放的 AI 视频内容，适合现场演示、赛事包装和结果传播。',
        cta: '立即看演示',
        path: '/ai-video',
        tone: 'cobalt',
        icon: VideoCamera,
        chips: ['活动引流', '现场演示'],
        variant: 'featured',
        visual: 'video',
        badge: '热门体验',
        spotlight: '30 秒看懂 AI 生成效果',
        stats: [
          { value: '30 秒', label: '进入体验' },
          { value: '可传播', label: '结果输出' },
        ],
      },
      {
        eyebrow: '头像互动',
        title: 'AI 头像',
        summary: '快速生成互动头像内容，更适合轻量体验、分享扩散和趣味互动。',
        cta: '体验 AI 头像',
        path: '/ai-avatar',
        tone: 'slate',
        icon: UserFilled,
        chips: ['趣味互动', '轻量转化'],
        variant: 'compact',
        visual: 'avatar',
      },
    ],
  },
  {
    eyebrow: '动作产品',
    title: '姿态匹配 · 球探对标 · 互动训练',
    summary: '覆盖动作识别、对标分析和训练反馈三条动作能力链路。',
    layout: 'journey',
    items: [
      {
        eyebrow: '动作识别',
        title: '姿态匹配',
        summary: '上传图像或视频后快速查看关键点识别与动作匹配结果。',
        cta: '打开匹配',
        path: '/ai-pose/match',
        tone: 'cobalt',
        icon: Guide,
        chips: ['识别演示', '快速进入'],
        variant: 'journey',
        badge: '01',
      },
      {
        eyebrow: '动作对标',
        title: '球探对标',
        summary: '把样本动作和目标动作放在一起，直观看到差异点与参考方向。',
        cta: '查看对标',
        path: '/ai-pose/scout',
        tone: 'ember',
        icon: Trophy,
        chips: ['差异对比', '参考样本'],
        variant: 'journey',
        badge: '02',
      },
      {
        eyebrow: '训练反馈',
        title: '互动训练',
        summary: '把训练节奏、动作反馈和优化建议收在同一条训练链路里。',
        cta: '进入训练',
        path: '/ai-pose/training',
        tone: 'teal',
        icon: Aim,
        chips: ['训练反馈', '优化建议'],
        variant: 'journey',
        badge: '03',
      },
    ],
  },
]

export const overviewScenes: OverviewScene[] = [
  {
    eyebrow: '全局联动',
    title: '一页看清 HOOP PUPIL AI 如何连接识别、研判与内容展示',
    summary: '从球员检索到投篮实验室，再到球员数据解读、AI 视频和社区互动，HOOP PUPIL 的 AI 能力不是单点工具，而是一条连续体验。',
    cta: '回到 AI 展示台',
    path: '/ai-center/overview',
    tone: 'cobalt',
    icon: Cpu,
    featured: true,
    pathway: ['球员检索', '投篮实验室', '球员数据解读', 'AI 视频', '社区互动'],
    links: [
      { title: '智能检索', path: '/reid/smart-search' },
      { title: 'DTW 投篮实验室', path: '/ai-center/shooting-lab' },
      { title: '球员数据解读', path: '/ai-center/assistant' },
      { title: 'AI 视频', path: '/ai-video' },
      { title: '社区互动', path: '/community/post' },
    ],
  },
  {
    eyebrow: '识别联动',
    title: '从球员检索进入投篮实验室',
    summary: '先锁定球员，再进入投篮实验室查看 DTW 对标、动力学曲线和投篮画像，形成一条完整的动作 AI 演示路径。',
    cta: '打开投篮实验室',
    path: '/ai-center/shooting-lab',
    tone: 'cobalt',
    icon: Cpu,
    pathway: ['智能检索', '投篮实验室', '动作对标'],
    links: [
      { title: '智能检索', path: '/reid/smart-search' },
      { title: 'DTW 投篮实验室', path: '/ai-center/shooting-lab' },
    ],
  },
  {
    eyebrow: '决策联动',
    title: '从数据理解沉淀成球员数据解读',
    summary: '基于库内球员赛季统计生成数据解读，保留生成时的证据快照，并明确统计能够支持的结论与局限。',
    cta: '查看球员数据解读',
    path: '/ai-center/assistant',
    tone: 'ember',
    icon: Document,
    pathway: ['球员档案', '比赛数据', '球员数据解读'],
    links: [
      { title: '篮球资料', path: '/user/profile/basketball' },
      { title: '比赛管理', path: '/basketball/match' },
      { title: '球员数据解读', path: '/ai-center/assistant' },
    ],
  },
  {
    eyebrow: '展示联动',
    title: '把 AI 结果延伸到更易传播的内容场景',
    summary: '把视频、资讯和社区互动放在一起，更容易理解 HOOP PUPIL 的 AI 如何从结果走向展示与传播。',
    cta: '播放 AI 视频',
    path: '/ai-video',
    tone: 'teal',
    icon: VideoCamera,
    pathway: ['AI 视频', '赛事资讯', '社区互动'],
    links: [
      { title: 'AI 视频', path: '/ai-video' },
      { title: '赛事资讯', path: '/lifestyle/news' },
      { title: '社区互动', path: '/community/post' },
    ],
  },
]

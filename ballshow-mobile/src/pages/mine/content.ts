import type { AppTabKey } from '../../store/auth'
import { buildPageUrl } from '../../utils/auth'
import {
  AI_PAGE_ROUTES,
  COMMUNITY_PAGE_ROUTES,
  MARKET_PAGE_ROUTES,
  SUPPORT_PAGE_ROUTES,
  resolvePoseTrainingEntry,
  resolvePoseTrainingRoute
} from '../../utils/pageRoutes'

export interface MineNavEntry {
  key: string
  title: string
  description: string
  tag: string
  url: string
  requiresLogin?: boolean
  tab?: AppTabKey
}

// --------------- Bento Grid Entry ---------------

type MineCenterIconName = 'message' | 'settings' | 'verified' | 'play' | 'edit' | 'post' | 'favorite' | 'order' | 'community' | 'help' | 'feedback' | 'arrow'

export interface MineBentoEntry {
  key: string
  title: string
  count: string
  meta: string
  chips: string[]
  icon: MineCenterIconName
  decoration: 'glow' | 'ball' | 'none'
}

export interface MineSettingsEntry {
  key: string
  title: string
  icon: MineCenterIconName
  path: string
  danger: boolean
}

export interface MineActivityEntry {
  key: string
  coverSrc: string
  tag: string
  name: string
  date: string
  metrics: Array<{ icon: MineCenterIconName; text: string }>
}

export interface MineMarketEntry {
  key: string
  title: string
  description: string
  tag: string
  path: string
  icon: MineCenterIconName
  requiresLogin?: boolean
}

const poseTrainingEntry = resolvePoseTrainingEntry()

export const minePrimaryEntries: MineNavEntry[] = [
  {
    key: 'edit-profile',
    title: '编辑资料',
    description: '更新头像、昵称与对外展示信息，保持个人主页完整。',
    tag: '资料维护',
    url: '/pages/mine/edit-profile',
    requiresLogin: true
  },
  {
    key: 'follow-list',
    title: '关注关系',
    description: '查看关注与粉丝列表，回看自己的连接网络。',
    tag: '社交关系',
    url: buildPageUrl('/pages/mine/follow-list', { tab: 'following' }),
    requiresLogin: true
  },
  {
    key: 'my-posts',
    title: '我的帖子',
    description: '继续管理已发布内容，查看讨论与互动反馈。',
    tag: '社区记录',
    url: '/pages/mine/my-posts',
    requiresLogin: true
  },
  {
    key: 'settings',
    title: '账号设置',
    description: '集中处理密码、通知状态和当前会话安全。',
    tag: '安全中心',
    url: '/pages/mine/settings',
    requiresLogin: true
  }
]

export const mineWorkflowEntries: MineNavEntry[] = [
  {
    key: 'message',
    title: '消息中心',
    description: '继续处理最近会话、系统提醒与社区互动。',
    tag: '高频入口',
    url: '/pages/message/index',
    requiresLogin: true,
    tab: 'message'
  },
  {
    key: 'training',
    title: '训练档案',
    description: '回到动作分析与复盘链路，继续今天的训练计划。',
    tag: '训练主线',
    url: AI_PAGE_ROUTES.poseReport
  },
  {
    key: 'training-replay',
    title: poseTrainingEntry.title === '训练校验' ? '继续训练校验' : '继续互动训练',
    description: poseTrainingEntry.description,
    tag: '继续训练',
    url: resolvePoseTrainingRoute(),
    requiresLogin: true
  }
]

export const mineExploreEntries: MineNavEntry[] = [
  {
    key: 'favorites',
    title: '我的收藏',
    description: '集中回看收藏过的帖子、内容和训练灵感。',
    tag: '收藏夹',
    url: '/pages/mine/my-favorites',
    requiresLogin: true
  },
  {
    key: 'community',
    title: '进入社区',
    description: '浏览最新讨论、比赛话题和球员评价。',
    tag: '内容入口',
    url: COMMUNITY_PAGE_ROUTES.center,
    tab: 'community'
  },
  {
    key: 'coach',
    title: '训练中枢',
    description: '回到互动训练、姿态分析与识别主线，继续今天的训练节奏。',
    tag: '训练入口',
    url: AI_PAGE_ROUTES.center,
    tab: 'training'
  },
  {
    key: 'support',
    title: '支持中心',
    description: '反馈问题、查看帮助和把建议同步到社区建议池。',
    tag: '帮助反馈',
    url: buildPageUrl(SUPPORT_PAGE_ROUTES.center, { mode: 'help' })
  }
]

// --------------- Bento Grid ---------------

/** Bento 宫格静态配置，运行时由 index.vue 关联到对应 navEntry */
export const mineBentoConfig: Omit<MineBentoEntry, 'entry'>[] = [
  {
    key: 'posts',
    title: '我的帖子',
    count: '12 Posts',
    meta: '最近 3 天持续互动',
    chips: ['讨论中', '草稿 2'],
    icon: 'post',
    decoration: 'glow'
  },
  {
    key: 'favorites',
    title: '我的收藏',
    count: '56 Saved',
    meta: '战术、装备与内容灵感',
    chips: ['战术', '装备'],
    icon: 'favorite',
    decoration: 'none'
  },
  {
    key: 'orders',
    title: '我的交易',
    count: '2 Orders',
    meta: '订单、球鞋与场地服务',
    chips: ['待发货', '已成交'],
    icon: 'order',
    decoration: 'none'
  },
  {
    key: 'training',
    title: '训练档案',
    count: '34 Logs',
    meta: '动作复盘与本周训练节奏',
    chips: ['本周 5 次', '待复盘'],
    icon: 'play',
    decoration: 'ball'
  }
]

// --------------- Activity Entries ---------------

export const mineActivityEntries: MineActivityEntry[] = [
  {
    key: 'shot',
    coverSrc: 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/img/spot-up-three-training.png',
    tag: '投篮练习',
    name: '三分定点投篮',
    date: '2024.05.12',
    metrics: [
      { icon: 'play', text: '45 min' },
      { icon: 'verified', text: '命中 78%' }
    ]
  },
  {
    key: 'gym',
    coverSrc: 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/img/explosive-core-training.png',
    tag: '体能增强',
    name: '爆发力核心训练',
    date: '2024.05.10',
    metrics: [
      { icon: 'play', text: '60 min' },
      { icon: 'order', text: '负重 20kg' }
    ]
  }
]

export const mineMarketEntries: MineMarketEntry[] = [
  {
    key: 'market-center',
    title: '进入球鞋市集',
    description: '查看在售球鞋、价格走势与鉴定担保入口。',
    tag: 'MARKET',
    path: MARKET_PAGE_ROUTES.center,
    icon: 'favorite'
  },
  {
    key: 'market-publish',
    title: '我的发布',
    description: '继续管理在售商品、草稿和成交节奏。',
    tag: 'PUBLISH',
    path: MARKET_PAGE_ROUTES.myPublish,
    icon: 'post',
    requiresLogin: true
  },
  {
    key: 'market-refunds',
    title: '售后处理',
    description: '集中查看退款申请、审核进度和问题单处理。',
    tag: 'SERVICE',
    path: MARKET_PAGE_ROUTES.refunds,
    icon: 'help',
    requiresLogin: true
  }
]

// --------------- Settings Entries ---------------

export const mineSettingsEntries: MineSettingsEntry[] = [
  { key: 'notification', title: '通知设置', icon: 'message', path: '/pages/mine/settings', danger: false },
  { key: 'security', title: '账号安全', icon: 'settings', path: '/pages/mine/settings', danger: false },
  { key: 'about', title: '关于应用', icon: 'help', path: buildPageUrl(SUPPORT_PAGE_ROUTES.center, { mode: 'help' }), danger: false },
  { key: 'feedback', title: '意见反馈', icon: 'feedback', path: buildPageUrl(SUPPORT_PAGE_ROUTES.center, { mode: 'feedback' }), danger: false }
]

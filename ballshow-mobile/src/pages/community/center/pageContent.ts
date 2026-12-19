import {
  communityCreatorLocalAvatars,
  communityMediaLocalSets,
  communityTrendingLocalImages
} from '../../../utils/media/localGallery'

export interface CommunityCreator {
  key: string
  name: string
  avatar: string
  followed?: boolean
}

export interface CommunityFallbackTopic {
  key: string
  badge?: string
  title: string
  metaLeft: string
  metaRight: string
}

export interface CommunityFallbackMediaSet {
  key: string
  images: string[]
  showPlayOverlay?: boolean
}

export const quickChips = ['热聊', '约球', '训练互助', '装备交流', '招募组队']

export const creators: CommunityCreator[] = [
  {
    key: 'coach',
    name: '王牌教练',
    avatar: communityCreatorLocalAvatars[0],
    followed: true
  },
  {
    key: 'smith',
    name: '数据史密斯',
    avatar: communityCreatorLocalAvatars[1]
  },
  {
    key: 'life',
    name: '篮球生活家',
    avatar: communityCreatorLocalAvatars[2]
  },
  {
    key: 'captain',
    name: '更衣室队长',
    avatar: communityCreatorLocalAvatars[3]
  },
  {
    key: 'analyst',
    name: '录像分析师',
    avatar: communityCreatorLocalAvatars[4],
    followed: true
  },
  {
    key: 'gear',
    name: '装备研究所',
    avatar: communityCreatorLocalAvatars[5]
  }
]

export const fallbackTopics: CommunityFallbackTopic[] = [
  {
    key: 'selected',
    badge: '精选',
    title: '今晚想约一场半场训练赛，谁手里还有能打的场地资源？',
    metaLeft: '城市约球站 · 18 分钟前',
    metaRight: '1.8k 浏览 · 126 回复'
  },
  {
    key: 'mvp',
    title: '这个动作纠偏方案我练了三天，重心问题终于开始稳了。',
    metaLeft: '训练互助圈 · 56 分钟前',
    metaRight: '3.4k 浏览 · 289 回复'
  },
  {
    key: 'draft',
    badge: '热',
    title: '新到手这双实战鞋值不值得冲？先看大家实战后的真实脚感。',
    metaLeft: '装备研究所 · 1 小时前',
    metaRight: '2.9k 浏览 · 204 回复'
  }
]

export const communityTrendingCoverImages = [
  communityTrendingLocalImages[0],
  communityTrendingLocalImages[1],
  communityTrendingLocalImages[2]
] as const

export const communityFallbackMediaSets: CommunityFallbackMediaSet[] = [
  {
    key: 'arena-video',
    images: [communityMediaLocalSets[0][0]],
    showPlayOverlay: true
  },
  {
    key: 'quote-grid',
    images: [
      communityMediaLocalSets[1][0],
      communityMediaLocalSets[1][1]
    ]
  },
  {
    key: 'training-grid',
    images: [
      communityMediaLocalSets[2][0],
      communityMediaLocalSets[2][1]
    ]
  }
] as const

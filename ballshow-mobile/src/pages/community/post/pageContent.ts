import { communityContinuationLocalImages } from '../../../utils/media/localGallery'

export interface CommunityContinuationCard {
  key: string
  title: string
  meta: string
  imageUrl: string
  route: string
}

export const createTopicOptions = ['战术讨论', '实战总结', '球鞋测评', '比赛复盘']

export const createTips = [
  '先说明一个明确观点，再补充 1-2 个关键细节，讨论更容易接住。',
  '优先附上训练图或比赛片段，大家更容易围绕细节继续聊。',
  '带一个清晰标题，社区列表里会更容易被一眼看懂。'
]

export const continuationCards: CommunityContinuationCard[] = [
  {
    key: 'center',
    title: '回到社区主场',
    meta: '继续看热聊、最新评论和热门创作者',
    imageUrl: communityContinuationLocalImages[0],
    route: '/pages/community/center/index'
  },
  {
    key: 'create',
    title: '延续这个话题',
    meta: '带着你的观点再发一条新的讨论帖',
    imageUrl: communityContinuationLocalImages[1],
    route: '/pages/community/post/create/index'
  }
]

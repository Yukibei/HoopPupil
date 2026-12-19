interface CommunityPlayerMetric {
  label: string
  value: string
  hint?: string
}

interface CommunityPlayerTagStat {
  label: string
  countText: string
  tone: 'blue' | 'amber' | 'slate'
}

interface CommunityPlayerReview {
  authorName: string
  scoreText: string
  content: string
  timeText: string
}

interface CommunityPlayerRelatedPost {
  postId: string
  title: string
  metaLine: string
}

interface CommunityPlayerRatingRecord {
  gameId: string
  playerId: string
  playerName: string
  teamName: string
  roleLabel: string
  jerseyNumber: string
  statLine: string
  ratingText: string
  reviewCountText: string
  entryLabel: string
  intro: string
  defaultScore: number
  summaryCards: CommunityPlayerMetric[]
  tagStats: CommunityPlayerTagStat[]
  recommendedTags: string[]
  reviewList: CommunityPlayerReview[]
  relatedPosts: CommunityPlayerRelatedPost[]
}

export interface CommunityGamePlayerCard {
  gameId: string
  playerId: string
  playerName: string
  teamName: string
  statLine: string
  ratingText: string
  reviewCountText: string
  entryLabel: string
}

export interface CommunityPlayerRatingDetail extends CommunityPlayerRatingRecord {}

const COMMUNITY_PLAYER_RATINGS: CommunityPlayerRatingRecord[] = [
  {
    gameId: 'game-spring-city-semifinal',
    playerId: 'player-gu-ran',
    playerName: '顾燃',
    teamName: '东港破晓',
    roleLabel: '主控 / 末节持球',
    jerseyNumber: '1 号',
    statLine: '27 分 / 6 板 / 8 助 / 3 抢断',
    ratingText: '4.7 分',
    reviewCountText: '36 人评价',
    entryLabel: '去评价',
    intro: '顾燃这场的评价焦点不是总得分，而是他在领先和被追分两个阶段切换节奏的能力。',
    defaultScore: 5,
    summaryCards: [
      { label: '综合评分', value: '4.7', hint: '高于全场均值' },
      { label: '关键回合', value: '6 次', hint: '最后五分钟主导' },
      { label: '讨论热度', value: '36 条', hint: '本场最高' }
    ],
    tagStats: [
      { label: '关键球敢接管', countText: '18 次提及', tone: 'blue' },
      { label: '推进节奏稳', countText: '14 次提及', tone: 'slate' },
      { label: '防守压迫足', countText: '11 次提及', tone: 'amber' },
      { label: '失误略多', countText: '6 次提及', tone: 'slate' }
    ],
    recommendedTags: ['推进节奏稳', '防守压迫足', '关键球敢接管', '末节体能下滑'],
    reviewList: [
      { authorName: '岑北', scoreText: '5 星', content: '最后三分钟敢自己提速也敢把球交出去，这种节奏判断比单纯得分更值钱。', timeText: '12 分钟前' },
      { authorName: '周鹤', scoreText: '4 星', content: '前两节推进太快有点冒险，但末节收住了，整体还是本场最稳的持球点。', timeText: '28 分钟前' }
    ],
    relatedPosts: [
      { postId: '143', title: '半决赛前夜：东港破晓这套首发还能撑多久？', metaLine: '普通帖子 / 节奏讨论 / 23 条评论' },
      { postId: '151', title: '北桥引擎的换防链到底哪里最容易断？', metaLine: '普通帖子 / 防守讨论 / 18 条评论' }
    ]
  },
  {
    gameId: 'game-spring-city-semifinal',
    playerId: 'player-lin-zhou',
    playerName: '林舟',
    teamName: '东港破晓',
    roleLabel: '锋线 / 底角终结',
    jerseyNumber: '8 号',
    statLine: '15 分 / 9 板 / 2 助 / 2 封盖',
    ratingText: '4.5 分',
    reviewCountText: '22 人评价',
    entryLabel: '去评价',
    intro: '林舟的价值集中在无球补位和底角终结，评价标签更适合围绕防守轮转和弱侧站位展开。',
    defaultScore: 4,
    summaryCards: [
      { label: '综合评分', value: '4.5', hint: '弱侧终结稳定' },
      { label: '防守回合', value: '9 板', hint: '篮板保护突出' },
      { label: '讨论热度', value: '22 条', hint: '锋线里最高' }
    ],
    tagStats: [
      { label: '弱侧补位准', countText: '12 次提及', tone: 'blue' },
      { label: '篮板卡位稳', countText: '10 次提及', tone: 'amber' },
      { label: '终结不犹豫', countText: '9 次提及', tone: 'slate' },
      { label: '持球戏份少', countText: '4 次提及', tone: 'slate' }
    ],
    recommendedTags: ['弱侧补位准', '篮板卡位稳', '终结不犹豫', '需要更多战术球'],
    reviewList: [
      { authorName: '乔麦', scoreText: '4 星', content: '这种不抢戏但把脏活都做了的锋线，移动端评价页一定要能被看见。', timeText: '19 分钟前' }
    ],
    relatedPosts: [{ postId: '151', title: '北桥引擎的换防链到底哪里最容易断？', metaLine: '普通帖子 / 防守讨论 / 18 条评论' }]
  },
  {
    gameId: 'game-spring-city-semifinal',
    playerId: 'player-liang-ce',
    playerName: '梁策',
    teamName: '北桥引擎',
    roleLabel: '得分后卫 / 关键终结',
    jerseyNumber: '11 号',
    statLine: '24 分 / 4 板 / 3 助 / 1 抢断',
    ratingText: '4.6 分',
    reviewCountText: '31 人评价',
    entryLabel: '去评价',
    intro: '梁策的终结效率依旧在线，但争议点在于末节是否拿了过多高难度回合。',
    defaultScore: 4,
    summaryCards: [
      { label: '综合评分', value: '4.6', hint: '客队最高' },
      { label: '关键出手', value: '7 次', hint: '末节承担终结' },
      { label: '讨论热度', value: '31 条', hint: '对位焦点' }
    ],
    tagStats: [
      { label: '单打终结硬', countText: '15 次提及', tone: 'blue' },
      { label: '高难度太多', countText: '13 次提及', tone: 'amber' },
      { label: '无球跑位好', countText: '8 次提及', tone: 'slate' },
      { label: '传导偏少', countText: '6 次提及', tone: 'slate' }
    ],
    recommendedTags: ['单打终结硬', '高难度太多', '关键球敢接管', '关键球选择冒险'],
    reviewList: [
      { authorName: '程野', scoreText: '5 星', content: '他的问题不是敢打，而是全队最后只剩他能打时，选择自然会越来越难。', timeText: '9 分钟前' }
    ],
    relatedPosts: [{ postId: '151', title: '北桥引擎的换防链到底哪里最容易断？', metaLine: '普通帖子 / 防守讨论 / 18 条评论' }]
  },
  {
    gameId: 'game-spring-city-semifinal',
    playerId: 'player-song-yu',
    playerName: '宋驭',
    teamName: '北桥引擎',
    roleLabel: '中锋 / 护框支点',
    jerseyNumber: '15 号',
    statLine: '11 分 / 12 板 / 2 助 / 3 封盖',
    ratingText: '4.3 分',
    reviewCountText: '17 人评价',
    entryLabel: '去评价',
    intro: '宋驭的评价更偏护框与挡拆选择，适合沉淀成标签型讨论而不是混在比赛总评里。',
    defaultScore: 4,
    summaryCards: [
      { label: '综合评分', value: '4.3', hint: '内线支撑明显' },
      { label: '篮板保护', value: '12 板', hint: '限制二次进攻' },
      { label: '讨论热度', value: '17 条', hint: '护框争议' }
    ],
    tagStats: [
      { label: '护框存在感强', countText: '9 次提及', tone: 'blue' },
      { label: '顺下时机慢', countText: '7 次提及', tone: 'amber' },
      { label: '卡位够硬', countText: '6 次提及', tone: 'slate' },
      { label: '转换跟进慢', countText: '4 次提及', tone: 'slate' }
    ],
    recommendedTags: ['护框存在感强', '卡位够硬', '顺下时机慢', '转换跟进慢'],
    reviewList: [
      { authorName: '温迟', scoreText: '4 星', content: '他把禁区守住了，但一旦要提速，脚步就会被讨论出来。', timeText: '34 分钟前' }
    ],
    relatedPosts: [{ postId: '151', title: '北桥引擎的换防链到底哪里最容易断？', metaLine: '普通帖子 / 防守讨论 / 18 条评论' }]
  }
]

export const listCommunityGamePlayerCards = (gameId?: string): CommunityGamePlayerCard[] =>
  COMMUNITY_PLAYER_RATINGS.filter((item) => item.gameId === gameId).map((item) => ({
    gameId: item.gameId,
    playerId: item.playerId,
    playerName: item.playerName,
    teamName: item.teamName,
    statLine: item.statLine,
    ratingText: item.ratingText,
    reviewCountText: item.reviewCountText,
    entryLabel: item.entryLabel
  }))

export const getCommunityPlayerRatingById = (
  gameId?: string,
  playerId?: string
): CommunityPlayerRatingDetail | null =>
  COMMUNITY_PLAYER_RATINGS.find((item) => item.gameId === gameId && item.playerId === playerId) || null

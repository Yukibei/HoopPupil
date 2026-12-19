import { communityGameLocalImages } from '../../../utils/media/localGallery'

interface CommunityGameMetric {
  label: string
  value: string
  hint?: string
}

interface CommunityGameSquadCard {
  sideLabel: string
  teamName: string
  recordText: string
  focusPlayer: string
  summaryList: string[]
}

interface CommunityGameTopicCard {
  title: string
  description: string
  tag: string
  activityText: string
}

interface CommunityGameHotTake {
  authorName: string
  roleLabel: string
  content: string
  supportText: string
}

interface CommunityGameRelatedPost {
  postId: string
  title: string
  metaLine: string
}

interface CommunityGameRecord {
  gameId: string
  badgeText: string
  stageText: string
  title: string
  subtitle: string
  coverImage: string
  briefing: string
  scheduleLine: string
  locationLine: string
  heatText: string
  highlightTags: string[]
  summaryCards: CommunityGameMetric[]
  squadCards: CommunityGameSquadCard[]
  topicCards: CommunityGameTopicCard[]
  hotTakes: CommunityGameHotTake[]
  followUpQuestions: string[]
  relatedPosts: CommunityGameRelatedPost[]
  ctaLine: string
}

export interface CommunityGameHighlightCard {
  gameId: string
  badgeText: string
  stageText: string
  title: string
  subtitle: string
  coverImage: string
  heatText: string
  topicCount: number
  highlightTags: string[]
}

export interface CommunityGameDetail extends Omit<CommunityGameRecord, 'heatText'> {}

const COMMUNITY_GAMES: CommunityGameRecord[] = [
  {
    gameId: 'game-spring-city-semifinal',
    badgeText: '比赛前瞻',
    stageText: '城际春季赛 / 半决赛',
    title: '东港破晓 vs 北桥引擎，半决赛该先抢节奏还是先稳阵地？',
    subtitle: '把阵容焦点、热点议题和赛后追问拆出来，形成独立于普通帖子流的比赛讨论页。',
    coverImage: communityGameLocalImages[0],
    briefing: '这场半决赛的核心分歧不在谁纸面更强，而在双方会不会把比赛拖进自己更熟悉的节奏区间。移动端比赛讨论页先把焦点和观点归位，方便用户赛前进来预判，赛后再接续复盘。',
    scheduleLine: '周五 19:30 开球 / 预计 21:00 进入赛后讨论',
    locationLine: '东港训练馆 A 场 / 现场观赛 + H5 话题同步',
    heatText: '讨论热度 89',
    highlightTags: ['双后卫', '末节轮换', '转换进攻'],
    summaryCards: [
      { label: '热议议题', value: '3 个', hint: '赛前已形成焦点' },
      { label: '关联帖子', value: '2 条', hint: '回接普通帖子流' },
      { label: '赛后追问', value: '2 项', hint: '便于复盘延续' }
    ],
    squadCards: [
      {
        sideLabel: '主队',
        teamName: '东港破晓',
        recordText: '近五场 4 胜 1 负',
        focusPlayer: '持球焦点：顾燃',
        summaryList: ['首发延续双持球，开局先抢转换回合', '锋线补位优先保护底角，不轻易夹击第一拍']
      },
      {
        sideLabel: '客队',
        teamName: '北桥引擎',
        recordText: '近五场 3 胜 2 负',
        focusPlayer: '终结焦点：梁策',
        summaryList: ['二阵容拉开后提早上无球射手，争取第二节反超', '防守端优先换防，不让主队后卫连续点名']
      }
    ],
    topicCards: [
      {
        title: '双后卫首发是否值得继续押注？',
        description: '东港破晓的开局效率高，但末节防守尺寸会被针对，讨论点在于是否该提前拆开轮换。',
        tag: '阵容取舍',
        activityText: '12 条观点'
      },
      {
        title: '北桥引擎该不该主动压慢回合数？',
        description: '慢下来能减少失误，但也可能把比赛交给对方更稳定的半场配合。',
        tag: '节奏博弈',
        activityText: '8 条观点'
      },
      {
        title: '最后三分钟谁来主导关键回合？',
        description: '如果比赛咬住，双侧最强点都要面对体能下滑，主导权分配会决定终结质量。',
        tag: '关键球',
        activityText: '10 条观点'
      }
    ],
    hotTakes: [
      {
        authorName: '陆川',
        roleLabel: '战术编辑',
        content: '如果东港破晓第一节没能把回合差拉开，后面就不该再坚持双后卫打满开局节奏。',
        supportText: '赞同 36'
      },
      {
        authorName: '乔麦',
        roleLabel: '社区主持人',
        content: '北桥引擎真正该抢的是第二节中段，不是开场；那一段才最容易切掉对手的轮换连续性。',
        supportText: '赞同 28'
      }
    ],
    followUpQuestions: [
      '如果东港破晓第二阵容被连续点名，是否要把协防责任前置给锋线？',
      '末节最后三分钟是否该提前上双后卫提速？'
    ],
    relatedPosts: [
      { postId: '143', title: '半决赛前夜：东港破晓这套首发还能撑多久？', metaLine: '普通帖子 / 23 条评论 / 赛前讨论' },
      { postId: '151', title: '北桥引擎的换防链到底哪里最容易断？', metaLine: '普通帖子 / 18 条评论 / 防守讨论' }
    ],
    ctaLine: '建议赛后把“阵容取舍”和“关键球主导权”继续回灌到普通帖子，避免比赛讨论页承担所有社区互动。'
  },
  {
    gameId: 'game-dawn-league-final',
    badgeText: '赛后复盘',
    stageText: '破晓联赛 / 决赛',
    title: '南湾跳投营夺冠后，真正该复盘的是轮换耐心还是临场止损？',
    subtitle: '赛后讨论不只看结果，而是把关键调整拆成可复访的讨论单元，方便后续样式和内容深化。',
    coverImage: communityGameLocalImages[1],
    briefing: '决赛结束后最容易滑向“赢了就都对”的复盘方式，所以这里先把轮换、止损和末节执行拆成结构化议题，确保移动端的比赛页能沉淀出真正有回看价值的内容。',
    scheduleLine: '赛后 30 分钟内更新首轮观点 / 当晚补全复盘摘要',
    locationLine: '南湾体育中心 / 赛后讨论专区',
    heatText: '讨论热度 72',
    highlightTags: ['赛后复盘', '轮换耐心', '终结点'],
    summaryCards: [
      { label: '热议议题', value: '3 个', hint: '赛后重点归纳' },
      { label: '关联帖子', value: '2 条', hint: '沉淀延展观点' },
      { label: '赛后追问', value: '2 项', hint: '下一场继续跟进' }
    ],
    squadCards: [
      {
        sideLabel: '冠军方',
        teamName: '南湾跳投营',
        recordText: '决赛 78:73 胜出',
        focusPlayer: '关键球焦点：周岚',
        summaryList: ['第三节咬住比分阶段坚持双锋线，防守篮板没有崩', '末节最后两次回合都交给侧翼二次发起，而非后卫一打一']
      },
      {
        sideLabel: '亚军方',
        teamName: '西岸拆挡组',
        recordText: '决赛 73:78 落败',
        focusPlayer: '调整焦点：冯铠',
        summaryList: ['开局拆挡针对有效，但被连续换防后没有及时改进', '末节连续单打导致弱侧射手参与感下降']
      }
    ],
    topicCards: [
      {
        title: '冠军方的轮换耐心是不是比赛分水岭？',
        description: '第三节顶住对手冲击后没有慌乱变阵，这段稳定性是复盘的关键入口。',
        tag: '轮换管理',
        activityText: '9 条观点'
      },
      {
        title: '西岸拆挡组为何没能及时止损？',
        description: '被识破第一层战术后，后续应对太慢，导致回合质量持续下降。',
        tag: '临场应变',
        activityText: '7 条观点'
      },
      {
        title: '末节终结到底该先找持球还是先找错位？',
        description: '两队都在最后阶段出现犹豫，这种终结顺序值得抽离出来做长期讨论。',
        tag: '终结选择',
        activityText: '11 条观点'
      }
    ],
    hotTakes: [
      {
        authorName: '程野',
        roleLabel: '社区解说',
        content: '南湾跳投营赢球不是因为某个战术新，而是他们在领先时没自乱阵脚。',
        supportText: '赞同 22'
      },
      {
        authorName: '温迟',
        roleLabel: '球员观察员',
        content: '西岸拆挡组的问题不在第一套战术被看穿，而在第二套没准备好就硬拖到了末节。',
        supportText: '赞同 19'
      }
    ],
    followUpQuestions: [
      '如果再打一场，西岸拆挡组会不会从第二节就换掉单挡拆开局？',
      '冠军方的末节终结点是否已经过早固定，后续会不会被针对？'
    ],
    relatedPosts: [
      { postId: '162', title: '决赛复盘：南湾跳投营为什么敢一直不换阵？', metaLine: '普通帖子 / 14 条评论 / 轮换讨论' },
      { postId: '168', title: '末节终结点固定是不是冠军队下一轮隐患？', metaLine: '普通帖子 / 11 条评论 / 后续追问' }
    ],
    ctaLine: '这类赛后复盘页后续可以继续扩展投票、时间线和关键片段，但当前先把信息层级做稳。'
  }
]

const toHighlightCard = (game: CommunityGameRecord): CommunityGameHighlightCard => ({
  gameId: game.gameId,
  badgeText: game.badgeText,
  stageText: game.stageText,
  title: game.title,
  subtitle: game.subtitle,
  coverImage: game.coverImage,
  heatText: game.heatText,
  topicCount: game.topicCards.length,
  highlightTags: game.highlightTags
})

export const listCommunityGameHighlights = (): CommunityGameHighlightCard[] =>
  COMMUNITY_GAMES.map(toHighlightCard)

export const getCommunityGameById = (gameId?: string): CommunityGameDetail | null => {
  const game = COMMUNITY_GAMES.find((item) => item.gameId === gameId)
  if (!game) {
    return null
  }

  const { heatText: _heatText, ...detail } = game
  return detail
}

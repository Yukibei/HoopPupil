import { communityArticleLocalImages } from '../../../utils/media/localGallery'

interface CommunityArticleSection {
  heading: string
  paragraphs: string[]
}

interface CommunityArticleRecord {
  articleId: string
  eyebrow: string
  title: string
  subtitle: string
  categoryLabel: string
  readingTimeText: string
  authorName: string
  publishDateText: string
  coverImage: string
  tagList: string[]
  lead: string
  sections: CommunityArticleSection[]
  takeawayList: string[]
  ctaLine: string
}

export interface CommunityArticleCard {
  articleId: string
  eyebrow: string
  title: string
  subtitle: string
  coverImage: string
  metaLine: string
  tagList: string[]
}

export interface CommunityArticleDetail {
  articleId: string
  eyebrow: string
  title: string
  subtitle: string
  coverImage: string
  lead: string
  sections: CommunityArticleSection[]
  takeawayList: string[]
  ctaLine: string
  summaryCards: Array<{
    label: string
    value: string
  }>
}

const COMMUNITY_ARTICLES: CommunityArticleRecord[] = [
  {
    articleId: 'article-season-reset',
    eyebrow: 'Featured Column',
    title: '赛季重启前，怎样把一支野球队重新捏合起来',
    subtitle: '从轮换、沟通和球权秩序三个角度，把“重新组队”从情绪问题变成结构问题。',
    categoryLabel: '战术拆解',
    readingTimeText: '8 分钟',
    authorName: '编辑部',
    publishDateText: '2026-03-25',
    coverImage: communityArticleLocalImages[0],
    tagList: ['重新组队', '球权分配', '轮换管理'],
    lead: '很多野球队的问题不是没人会打，而是没人把一场球的角色、轮换和沟通顺序提前说清楚。',
    sections: [
      {
        heading: '先定轮换，不要先定情绪',
        paragraphs: [
          '如果每个人都是“到了场上再看感觉”，那第一节打完之后，场上一定开始争球权和回合。',
          '重启一支队伍的第一步，不是喊口号，而是先把每个人的上场段落和任务写清楚。'
        ]
      },
      {
        heading: '让控球人知道哪些球该快，哪些球该慢',
        paragraphs: [
          '很多矛盾来自节奏不一致。有人希望推转换，有人想落阵地，一旦没人负责统一节奏，队伍就会在每个回合里互相打断。',
          '把“谁来提速、谁来稳住最后一拍”明确下来，能立刻降低抱怨成本。'
        ]
      },
      {
        heading: '把终结点排出来，而不是平均发球权',
        paragraphs: [
          '平均不等于公平。真正的公平，是每个人都知道关键球优先找谁，第二选择是谁，弱侧的人该怎么站位。',
          '队伍重启阶段最怕的是人人都想证明自己，最后谁都打不顺。'
        ]
      },
      {
        heading: '赛后复盘只讨论结构，不上升到人',
        paragraphs: [
          '复盘时先看站位、轮换和回合选择，不要先讨论谁今天打得像不像样。',
          '一旦把讨论从“人”拉回“结构”，队伍的合作氛围会稳定很多。'
        ]
      }
    ],
    takeawayList: ['先排轮换，再排情绪', '节奏权和终结权要拆开讲', '赛后复盘只批结构，不贴标签'],
    ctaLine: '建议先约一场半场对抗，再带着问题进入赛后讨论。'
  },
  {
    articleId: 'article-defense-rotation',
    eyebrow: 'Featured Column',
    title: '防守轮转总是慢半拍，往往不是脚步问题',
    subtitle: '把“补位慢”拆成预判、站位和喊话三个层面，比单纯强调积极性更有效。',
    categoryLabel: '防守轮转',
    readingTimeText: '6 分钟',
    authorName: '战术组',
    publishDateText: '2026-03-22',
    coverImage: communityArticleLocalImages[1],
    tagList: ['防守轮转', '协防', '沟通'],
    lead: '很多人把轮转慢归因于不够积极，但真正决定轮转质量的，往往是球没过来之前你的站位和预判。',
    sections: [
      {
        heading: '先看弱侧站位有没有偷懒',
        paragraphs: [
          '弱侧站位太平，轮转距离一定长。距离一长，再快的脚步也补不上。',
          '真正好的协防不是飞过去，而是本来就站在能补过去的位置。'
        ]
      },
      {
        heading: '沟通不是提醒结果，而是提醒下一拍',
        paragraphs: [
          '队友已经被过掉时再喊“补一下”，这种沟通通常已经晚了。',
          '更有价值的喊话是提前告知掩护方向、弱侧空位和底角风险。'
        ]
      },
      {
        heading: '把轮转责任画成固定顺序',
        paragraphs: [
          '如果每次都靠临场反应，防守轮转一定乱。',
          '最好的方式是把持球突破、底角补位、篮下收缩的责任顺序固定下来。'
        ]
      }
    ],
    takeawayList: ['轮转慢通常先查站位', '沟通要提前一拍', '防守责任顺序必须固定'],
    ctaLine: '下一次训练，先拍 5 个弱侧轮转回合，再回看谁最晚启动。'
  },
  {
    articleId: 'article-shooter-rhythm',
    eyebrow: 'Featured Column',
    title: '投手手感不稳定时，先别急着改动作',
    subtitle: '把出手节奏、接球准备和疲劳管理拆开看，比一上来推翻动作模板更靠谱。',
    categoryLabel: '投篮训练',
    readingTimeText: '7 分钟',
    authorName: '训练营',
    publishDateText: '2026-03-20',
    coverImage: communityArticleLocalImages[2],
    tagList: ['投篮节奏', '接球准备', '训练恢复'],
    lead: '投手一旦连续投丢，最常见的反应就是怀疑动作本身。但很多时候，真正掉下去的是节奏，而不是动作模板。',
    sections: [
      {
        heading: '先判断是接球慢，还是出手慢',
        paragraphs: [
          '两种“慢”看起来都像投不进，但根因完全不同。',
          '接球慢通常来自脚下准备不够，出手慢则更可能来自手部犹豫。'
        ]
      },
      {
        heading: '训练量别堆到动作变形',
        paragraphs: [
          '疲劳状态下的重复，不会强化好动作，只会把错误动作越练越熟。',
          '尤其在外线高频出手训练里，恢复和节奏判断必须放进计划。'
        ]
      },
      {
        heading: '手感回落时先回到固定节奏点',
        paragraphs: [
          '最稳定的投手不是永远不丢，而是手感回落时知道回到哪一个节奏点。',
          '这个节奏点可以是接球后的预备步，也可以是抬肘前的那一瞬间。'
        ]
      }
    ],
    takeawayList: ['先分清接球慢还是出手慢', '疲劳训练会放大错误', '手感回落时要能回到固定节奏点'],
    ctaLine: '建议把一组定点接球投和一组疲劳投拆开记录，再比较命中率波动。'
  }
]

const toMetaLine = (article: CommunityArticleRecord) =>
  `${article.categoryLabel} / ${article.readingTimeText}阅读 / ${article.authorName}`

const toSummaryCards = (article: CommunityArticleRecord) => [
  { label: '栏目类型', value: article.categoryLabel },
  { label: '阅读时长', value: article.readingTimeText },
  { label: '发布日期', value: article.publishDateText }
]

export const listCommunityArticleCards = (): CommunityArticleCard[] =>
  COMMUNITY_ARTICLES.map((article) => ({
    articleId: article.articleId,
    eyebrow: article.eyebrow,
    title: article.title,
    subtitle: article.subtitle,
    coverImage: article.coverImage,
    metaLine: toMetaLine(article),
    tagList: article.tagList
  }))

export const listCommunityArticleHighlights = () => listCommunityArticleCards().slice(0, 2)

export const getCommunityArticleById = (articleId?: string): CommunityArticleDetail | null => {
  const article = COMMUNITY_ARTICLES.find((item) => item.articleId === articleId)
  if (!article) {
    return null
  }

  return {
    articleId: article.articleId,
    eyebrow: article.eyebrow,
    title: article.title,
    subtitle: article.subtitle,
    coverImage: article.coverImage,
    lead: article.lead,
    sections: article.sections,
    takeawayList: article.takeawayList,
    ctaLine: article.ctaLine,
    summaryCards: toSummaryCards(article)
  }
}

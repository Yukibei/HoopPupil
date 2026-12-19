import type { NormalizedCommunityPost } from '../../../utils/content'
import type { CommunityArticleCard } from '../article/article-directory'
import type { CommunityGameHighlightCard } from '../game/game-directory'

type CommunityTopicTone = 'brand' | 'spark' | 'court'

export interface CommunityHeroSignal {
  label: string
  value: string
  hint: string
  tone: CommunityTopicTone
}

export interface CommunityTalkingTopic {
  id: string
  badge: string
  title: string
  summary: string
  meta: string
  heat: string
  tone: CommunityTopicTone
  targetType: 'post' | 'article' | 'game'
  targetId: string
}

export const communityCenterHeroCopy = {
  eyebrow: 'Community Prime',
  title: '\u628a\u70ed\u5ea6\u3001\u89c2\u70b9\u548c\u771f\u5b9e\u8ba8\u8bba\u538b\u8fdb\u540c\u4e00\u5757\u4e3b\u821e\u53f0',
  description:
    '\u793e\u533a\u9996\u9875\u5148\u627f\u63a5\u7cbe\u9009\u4e13\u680f\u3001\u6bd4\u8d5b\u7126\u70b9\u548c\u5b9e\u65f6\u8ba8\u8bba\uff0c\u518d\u628a\u70ed\u804a\u8bdd\u9898\u63d0\u5230\u4e2d\u6bb5\u3002',
  meta: '\u767d\u84dd\u4e3b\u8c03\u4fdd\u6301\u8f7b\u76c8\uff0c\u4e92\u52a8\u533a\u7528\u5c11\u91cf\u9ad8\u9971\u548c\u70b9\u7f00\u62c9\u8d77\u70ed\u5ea6\u3002'
}

export const communityCenterSectionCopy = {
  talking: {
    eyebrow: 'Hot Radar',
    title: '\u5927\u5bb6\u90fd\u5728\u804a',
    description: '\u5148\u770b\u70ed\u5ea6\u6700\u9ad8\u7684 3 \u4e2a\u8bdd\u9898\uff0c\u518d\u51b3\u5b9a\u5f80\u54ea\u6761\u8ba8\u8bba\u91cc\u6df1\u5165\u3002',
    aside: 'HOT 03'
  },
  articles: {
    eyebrow: 'Editorial Picks',
    title: '\u4e13\u680f\u7cbe\u9009',
    description: '\u4fdd\u7559\u54c1\u724c\u5316\u680f\u76ee\u5165\u53e3\uff0c\u8ba9\u793e\u533a\u9996\u9875\u4e0d\u53ea\u662f\u5e16\u5b50\u5217\u8868\u3002',
    aside: '\u7cbe\u9009 2 \u6761'
  },
  games: {
    eyebrow: 'Game Threads',
    title: '\u6bd4\u8d5b\u7126\u70b9',
    description: '\u5148\u770b\u9635\u5bb9\u7126\u70b9\u3001\u8d5b\u540e\u8ffd\u95ee\u548c\u9ad8\u4ef7\u503c\u8bae\u9898\u3002',
    aside: '\u7126\u70b9 2 \u573a'
  },
  latest: {
    eyebrow: 'Latest Threads',
    title: '\u6700\u65b0\u8ba8\u8bba',
    description: '\u4fdd\u7559\u6700\u65b0\u5e16\u5b50\u4f5c\u4e3a\u5b9e\u65f6\u5c42\uff0c\u8ba9\u7528\u6237\u8fd8\u80fd\u56de\u5230\u771f\u5b9e\u793e\u533a\u8282\u594f\u3002',
    asidePrefix: '\u5168\u90e8'
  }
}

export const buildCommunityHeroSignals = (options: {
  articleCount: number
  gameCount: number
  postCount: number
  isLoggedIn: boolean
}): CommunityHeroSignal[] => [
  {
    label: '\u7cbe\u9009\u680f\u76ee',
    value: `${options.articleCount} \u7ec4`,
    hint: '\u4e3b\u6253\u54c1\u724c\u5316\u5185\u5bb9\u5165\u53e3',
    tone: 'brand'
  },
  {
    label: '\u6bd4\u8d5b\u7126\u70b9',
    value: `${options.gameCount} \u573a`,
    hint: '\u627f\u63a5\u8d5b\u524d\u4e0e\u8d5b\u540e\u8ba8\u8bba',
    tone: 'court'
  },
  {
    label: '\u8ba8\u8bba\u66f4\u65b0',
    value: options.isLoggedIn ? `${options.postCount} \u6761` : '\u767b\u5f55\u89e3\u9501',
    hint: options.isLoggedIn ? '\u5e16\u5b50\u6d41\u5df2\u63a5\u5165\u5b9e\u65f6\u4e92\u52a8' : '\u767b\u5f55\u540e\u67e5\u770b\u5b8c\u6574\u8ba8\u8bba',
    tone: 'spark'
  }
]

const FALLBACK_SUMMARY = '\u8fd9\u6761\u8bdd\u9898\u5148\u628a\u6838\u5fc3\u4e89\u8bae\u629b\u51fa\u6765\u4e86\uff0c\u9002\u5408\u7ee7\u7eed\u5f80\u8bc4\u8bba\u533a\u6df1\u6316\u3002'

const truncateText = (value: string, maxLength: number) => {
  const normalized = value.replace(/\s+/g, ' ').trim()
  if (!normalized) {
    return FALLBACK_SUMMARY
  }

  if (normalized.length <= maxLength) {
    return normalized
  }

  return `${normalized.slice(0, maxLength)}...`
}

const buildPostHeat = (post: NormalizedCommunityPost) => {
  const heatScore = post.likeCount + post.commentCount * 2 + post.attachments.length
  return `\u70ed\u5ea6 ${heatScore}`
}

const buildPostTopic = (post: NormalizedCommunityPost): CommunityTalkingTopic => ({
  id: `post-${post.postId}`,
  badge: '\u70ed\u804a\u5e16\u5b50',
  title: truncateText(post.content, 22),
  summary: truncateText(post.content, 56),
  meta: `${post.nickName} · ${post.createTime}`,
  heat: `\u8bc4\u8bba ${post.commentCount} · \u70b9\u8d5e ${post.likeCount}`,
  tone: 'spark',
  targetType: 'post',
  targetId: post.postId
})

const buildArticleTopic = (article: CommunityArticleCard): CommunityTalkingTopic => ({
  id: `article-${article.articleId}`,
  badge: '\u7f16\u8f91\u7cbe\u9009',
  title: article.title,
  summary: truncateText(article.subtitle, 58),
  meta: article.metaLine,
  heat: article.tagList.slice(0, 2).join(' · ') || '\u680f\u76ee\u89c2\u70b9',
  tone: 'brand',
  targetType: 'article',
  targetId: article.articleId
})

const buildGameTopic = (game: CommunityGameHighlightCard): CommunityTalkingTopic => ({
  id: `game-${game.gameId}`,
  badge: '\u6bd4\u8d5b\u7126\u70b9',
  title: game.title,
  summary: truncateText(game.subtitle, 58),
  meta: `${game.stageText} · ${game.topicCount} \u4e2a\u8bae\u9898`,
  heat: game.heatText,
  tone: 'court',
  targetType: 'game',
  targetId: game.gameId
})

const buildFallbackTopics = (): CommunityTalkingTopic[] => [
  {
    id: 'fallback-rotation',
    badge: '\u70ed\u804a\u5360\u4f4d',
    title: '\u4eca\u5929\u7684\u8f6e\u6362\u5230\u5e95\u8be5\u5148\u4fdd\u9632\u5b88\u8fd8\u662f\u5148\u4fdd\u6295\u5c04\uff1f',
    summary: '\u628a\u9ad8\u9891\u4e89\u8bae\u8bdd\u9898\u5148\u9732\u51fa\u6765\uff0c\u54ea\u6015\u6ca1\u767b\u5f55\uff0c\u4e5f\u77e5\u9053\u793e\u533a\u73b0\u5728\u5728\u804a\u4ec0\u4e48\u3002',
    meta: '\u793e\u533a\u70ed\u699c · \u8d5b\u524d\u8ba8\u8bba',
    heat: '\u6301\u7eed\u5347\u6e29',
    tone: 'spark',
    targetType: 'article',
    targetId: 'article-season-reset'
  },
  {
    id: 'fallback-game',
    badge: '\u6bd4\u8d5b\u7126\u70b9',
    title: '\u534a\u51b3\u8d5b\u8be5\u4e0d\u8be5\u63d0\u524d\u628a\u4e3b\u63a7\u7684\u4f53\u80fd\u5206\u914d\u7b97\u8fdb\u53bb\uff1f',
    summary: '\u6bd4\u8d5b\u8ba8\u8bba\u548c\u666e\u901a\u5e16\u5b50\u5206\u5c42\u627f\u63a5\uff0c\u80fd\u8ba9\u793e\u533a\u9996\u9875\u66f4\u50cf\u54c1\u724c\u5165\u53e3\u3002',
    meta: '\u7126\u70b9\u6bd4\u8d5b · \u8d5b\u540e\u8ffd\u95ee',
    heat: '\u89c2\u70b9\u5206\u6b67\u9ad8',
    tone: 'court',
    targetType: 'game',
    targetId: 'game-spring-city-semifinal'
  }
]

export const buildTalkingTopics = (options: {
  posts: NormalizedCommunityPost[]
  articles: CommunityArticleCard[]
  games: CommunityGameHighlightCard[]
  isLoggedIn: boolean
}): CommunityTalkingTopic[] => {
  const rankedPosts = [...options.posts]
    .sort(
      (left, right) =>
        right.commentCount * 2 + right.likeCount + right.attachments.length -
        (left.commentCount * 2 + left.likeCount + left.attachments.length)
    )
    .slice(0, 2)
    .map((post) => ({
      ...buildPostTopic(post),
      heat: buildPostHeat(post)
    }))

  const curatedTopics = [
    options.articles[0] ? buildArticleTopic(options.articles[0]) : null,
    options.games[0] ? buildGameTopic(options.games[0]) : null
  ].filter(Boolean) as CommunityTalkingTopic[]

  const merged = [...rankedPosts, ...curatedTopics, ...buildFallbackTopics()]
  const uniqueTopics: CommunityTalkingTopic[] = []
  const visitedIds = new Set<string>()

  for (const topic of merged) {
    if (visitedIds.has(topic.id)) {
      continue
    }

    visitedIds.add(topic.id)
    uniqueTopics.push(topic)

    if (uniqueTopics.length >= 3) {
      break
    }
  }

  if (!options.isLoggedIn && rankedPosts.length === 0) {
    return uniqueTopics.map((topic, index) =>
      index === 0 ? { ...topic, badge: '\u767b\u5f55\u540e\u53ef\u7ee7\u7eed\u8ffd\u804a' } : topic
    )
  }

  return uniqueTopics
}

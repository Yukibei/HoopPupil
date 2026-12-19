import {
  getCommunityArticleById,
  listCommunityArticleCards,
  listCommunityArticleHighlights
} from '../../src/pages/community/article/article-directory.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const cards = listCommunityArticleCards()

  assertEqual(cards.length, 3, 'article cards should expose curated list')
  assertEqual(cards[0]?.articleId, 'article-season-reset', 'cards should keep configured order')
  assertEqual(cards[0]?.metaLine, '战术拆解 / 8 分钟阅读 / 编辑部', 'cards should expose meta line')
  assertEqual(cards[1]?.tagList[0], '防守轮转', 'cards should expose tag list')

  const article = getCommunityArticleById('article-season-reset')

  assertEqual(article?.title, '赛季重启前，怎样把一支野球队重新捏合起来', 'detail should locate article by id')
  assertEqual(article?.sections.length, 4, 'detail should expose article sections')
  assertEqual(article?.summaryCards[0]?.value, '战术拆解', 'detail should expose summary cards')
  assertEqual(article?.summaryCards[1]?.value, '8 分钟', 'detail should expose reading time')
  assertEqual(article?.ctaLine, '建议先约一场半场对抗，再带着问题进入赛后讨论。', 'detail should expose CTA line')

  const highlights = listCommunityArticleHighlights()
  assertEqual(highlights[0]?.articleId, 'article-season-reset', 'highlight list should reuse same article ids')
  assertEqual(highlights[0]?.eyebrow, 'Featured Column', 'highlight cards should expose eyebrow')

  console.log('Community article detail tests passed.')
}

run()

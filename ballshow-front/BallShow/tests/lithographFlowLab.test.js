import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readRouterSource } from './helpers/routerSource.js'
import {
  estimateTextFlowHeight,
  resolveTextFlowHeight,
} from '../src/components/effects/interactiveTextFlowSupport.js'
import {
  buildColumns,
  computeLineSegments,
  layoutTextFlow,
} from '../src/views/ai-center/lithograph-flow/utils/flowLayout.js'
import {
  buildCarvedShape,
  createPresetStroke,
} from '../src/views/ai-center/lithograph-flow/utils/shapePath.js'
import {
  buildArticleFlowParagraphs,
  extractArticleParagraphs,
  formatArticleContent,
} from '../src/views/basketball/venue/news/newsItemSupport.js'

const currentDir = dirname(fileURLToPath(import.meta.url))
const articleViewPath = resolve(
  currentDir,
  '../src/views/basketball/venue/news/components/NewsArticleView.vue'
)
const interactiveFlowPath = resolve(currentDir, '../src/components/effects/InteractiveTextFlow.vue')
const oldPagePath = resolve(currentDir, '../src/views/ai-center/lithograph-flow/index.vue')
const oldSurfacePath = resolve(
  currentDir,
  '../src/views/ai-center/lithograph-flow/components/LithographFlowSurface.vue'
)
const permissionPath = resolve(currentDir, '../src/permission.js')

function createLoopStroke(centerX, centerY, radius, steps = 18) {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const angle = (Math.PI * 2 * index) / steps
    return {
      x: centerX + Math.cos(angle) * radius,
      y: centerY + Math.sin(angle) * radius,
    }
  })
}

test('router should remove lithograph flow demo route and whitelist escape hatch', () => {
  const routerSource = readRouterSource()
  const permissionSource = readFileSync(permissionPath, 'utf8')

  assert.equal(/path:\s*'lithograph-flow'/.test(routerSource), false)
  assert.equal(/AiCenterLithographFlow/.test(routerSource), false)
  assert.equal(/\/ai-center\/lithograph-flow/.test(permissionSource), false)
  assert.equal(existsSync(oldPagePath), false)
  assert.equal(existsSync(oldSurfacePath), false)
})

test('article paragraph extraction should strip url-only lines and preserve article groups', () => {
  const rawText = '首段第一句\n首段第二句\n\nhttps://example.com/story\n\n第二段'

  assert.deepEqual(extractArticleParagraphs(rawText), ['首段第一句 首段第二句', '第二段'])
  assert.deepEqual(buildArticleFlowParagraphs(rawText), ['首段第一句 首段第二句', '第二段'])
  assert.match(formatArticleContent(rawText), /<p>首段第一句<br\/>首段第二句<\/p><p>第二段<\/p>/)
})

test('interactive text flow height should stay compact for short article content', () => {
  const shortHeight = estimateTextFlowHeight(['勇士在第四节打出一波攻势，迅速终结比赛悬念。'], 700)
  const longHeight = estimateTextFlowHeight(
    ['勇士在第四节打出一波攻势，迅速终结比赛悬念。'.repeat(18)],
    700
  )

  assert.ok(shortHeight >= 240)
  assert.ok(shortHeight <= 320)
  assert.ok(longHeight > shortHeight)
})

test('interactive text flow height should grow when road carving pushes content to the bottom edge', () => {
  const expandedHeight = resolveTextFlowHeight({
    baseHeight: 260,
    contentBottom: 248,
    currentHeight: 260,
    hasObstruction: true,
    lineHeight: 25,
    voidRatio: 18,
    width: 700,
  })

  const relaxedHeight = resolveTextFlowHeight({
    baseHeight: 260,
    contentBottom: 180,
    currentHeight: 420,
    hasObstruction: false,
    lineHeight: 25,
    voidRatio: 0,
    width: 700,
  })

  assert.ok(expandedHeight > 260)
  assert.ok(relaxedHeight >= 260)
  assert.ok(relaxedHeight < 420)
})

test('line segments should split around obstacle circles inside a column', () => {
  const columns = buildColumns(440, 260, {
    columnCount: 1,
    paddingTop: 20,
    paddingRight: 20,
    paddingBottom: 20,
    paddingLeft: 20,
  })
  const segments = computeLineSegments(84, 24, columns, [{ x: 210, y: 96, radius: 54 }])

  assert.ok(segments.length >= 2)
  assert.ok(segments.some((segment) => segment.x < 170))
  assert.ok(segments.some((segment) => segment.x > 220))
})

test('text layout should emit more fragments when a large void cuts through copy', () => {
  const paragraphs = [
    'The field reacts to interruption and reconstructs every line around the pressure body.',
    'Nothing here is masked. Each word is reassigned to the next legal segment.',
  ]
  const measureText = (text) => text.length * 8
  const baseLayout = layoutTextFlow(paragraphs, {
    width: 520,
    height: 260,
    columnCount: 2,
    lineHeight: 24,
    measureText,
  })
  const carvedLayout = layoutTextFlow(paragraphs, {
    width: 520,
    height: 260,
    columnCount: 2,
    lineHeight: 24,
    measureText,
    circles: [{ x: 260, y: 118, radius: 60 }],
  })

  assert.ok(baseLayout.fragments.length > 0)
  assert.ok(carvedLayout.fragments.length >= baseLayout.fragments.length)
  assert.ok(carvedLayout.fragments.some((fragment) => fragment.width < 160))
})

test('single-column article flow should use every legal segment around a carved stroke', () => {
  const shape = buildCarvedShape(
    [
      { x: 220, y: 50 },
      { x: 220, y: 90 },
      { x: 220, y: 130 },
      { x: 220, y: 170 },
      { x: 220, y: 210 },
      { x: 220, y: 250 },
    ],
    440,
    320
  )
  const layout = layoutTextFlow(
    [
      '勇士继续保持进攻压迫，库里在末节连续命中关键投篮，比赛节奏被进一步拉开。教练组在暂停后调整换防，让对手很难在强侧找到舒服的出手点。',
      '第二段继续分析战术执行、节奏控制以及轮换策略对最后结果带来的影响。',
    ],
    {
      width: 440,
      height: 320,
      circles: shape.circles,
      columnCount: 1,
      lineHeight: 24,
      paddingTop: 34,
      paddingRight: 20,
      paddingBottom: 34,
      paddingLeft: 20,
      measureText: (text) => text.length * 12,
    }
  )
  const columns = buildColumns(440, 320, {
    columnCount: 1,
    paddingTop: 34,
    paddingRight: 20,
    paddingBottom: 34,
    paddingLeft: 20,
  })
  const rowCounts = layout.fragments.reduce((rows, fragment) => {
    rows.set(fragment.y, (rows.get(fragment.y) || 0) + 1)
    return rows
  }, new Map())

  assert.ok([...rowCounts.values()].some((count) => count > 1))
  assert.ok(
    layout.fragments.every((fragment) => {
      const segments = computeLineSegments(fragment.y, 24, columns, shape.circles)

      return segments.some(
        (segment) =>
          Math.abs(segment.x - fragment.x) < 0.01 && fragment.width <= segment.width + 0.01
      )
    })
  )
})

test('closed loop should allow text to flow into the interior cavity when space is available', () => {
  const loop = buildCarvedShape(createLoopStroke(180, 136, 40), 360, 280)
  const columns = buildColumns(360, 280, {
    columnCount: 1,
    paddingTop: 28,
    paddingRight: 20,
    paddingBottom: 28,
    paddingLeft: 20,
  })
  const centerSegments = computeLineSegments(124, 24, columns, loop.circles)
  const cavitySegment = centerSegments.find(
    (segment) => segment.x < 180 && segment.x + segment.width > 180
  )
  const layout = layoutTextFlow(
    ['勇士继续保持进攻压迫并反复拉扯防线'.repeat(14)],
    {
      width: 360,
      height: 520,
      circles: loop.circles,
      columnCount: 1,
      lineHeight: 24,
      paddingTop: 28,
      paddingRight: 20,
      paddingBottom: 28,
      paddingLeft: 20,
      measureText: (text) => text.length * 12,
    }
  )

  assert.ok(cavitySegment)
  assert.ok(
    layout.fragments.some((fragment) => {
      const fragmentCenter = fragment.x + fragment.width / 2
      return Math.abs(fragment.y - 124) <= 24 && fragmentCenter > 160 && fragmentCenter < 200
    })
  )
})

test('Chinese layout should reflow without inserting word gaps or hyphenation artifacts', () => {
  const layout = layoutTextFlow(['勇士继续保持进攻压迫，库里在末节连续命中关键投篮。'], {
    width: 180,
    height: 240,
    columnCount: 1,
    lineHeight: 24,
    measureText: (text) => text.length * 12,
  })

  assert.ok(layout.fragments.length > 1)
  assert.ok(layout.fragments.every((fragment) => !fragment.text.includes('-')))
  assert.ok(layout.fragments.every((fragment) => !/勇 士|库 里/.test(fragment.text)))
})

test('shape generator should build a smoothed path and chambers from preset stroke', () => {
  const presetStroke = createPresetStroke(980, 640)
  const shape = buildCarvedShape(presetStroke, 980, 640)

  assert.ok(presetStroke.length > 20)
  assert.ok(shape.circles.length >= presetStroke.length)
  assert.match(shape.pathData, /^M /)
})

test('article view should wire the reusable interactive text flow component', () => {
  const articleViewSource = readFileSync(articleViewPath, 'utf8').replace(/\s+/g, ' ')
  const flowSource = readFileSync(interactiveFlowPath, 'utf8').replace(/\s+/g, ' ')

  assert.match(articleViewSource, /InteractiveTextFlow/)
  assert.match(articleViewSource, /buildArticleFlowParagraphs/)
  assert.equal(/v-html=/.test(articleViewSource), false)
  assert.match(flowSource, /maxColumns:\s*\{\s*type:\s*Number,\s*default:\s*1/s)
  assert.match(flowSource, /maxColumns:\s*props\.maxColumns/)
  assert.match(flowSource, /function clamp\s*\(/)
  assert.match(flowSource, /presetOnInit:\s*false/)
  assert.match(flowSource, /handlePointerDown/)
  assert.match(flowSource, /lithographCursorCar\.svg/)
})

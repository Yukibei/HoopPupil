import {
  isWordToken,
  joinFlowTokens,
  normalizeFlowParagraphs,
  shouldAddTokenGap,
} from './tokenizeFlowText.js'

/**
 * @typedef {{ x: number, y: number, radius: number }} FlowCircle
 * @typedef {{ index: number, x: number, width: number, top: number, height: number }} FlowColumn
 * @typedef {{ x: number, y: number, width: number, text: string, columnIndex: number }} FlowFragment
 */

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function createBrowserMeasure(font) {
  if (typeof document === 'undefined') {
    return null
  }

  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')

  if (!context) {
    return null
  }

  context.font = font
  const cache = new Map()

  return (text) => {
    if (cache.has(text)) {
      return cache.get(text)
    }

    const width = context.measureText(text).width
    cache.set(text, width)
    return width
  }
}

export function createMeasureText(font) {
  const browserMeasure = createBrowserMeasure(font)

  if (browserMeasure) {
    return browserMeasure
  }

  return (text) => text.length * 9.6
}

function resolveMinSegmentWidth(measureText, lineHeight) {
  const probeWidth = Math.max(measureText('中'), measureText('M'))
  return Math.max(20, Math.round(Math.min(lineHeight, probeWidth * 2)))
}

export function buildColumns(width, height, options = {}) {
  const {
    columnCount = 4,
    columnGap = 24,
    paddingTop = 48,
    paddingRight = 40,
    paddingBottom = 48,
    paddingLeft = 40,
  } = options

  const safeColumnCount = Math.max(1, columnCount)
  const usableWidth = width - paddingLeft - paddingRight - columnGap * (safeColumnCount - 1)
  const columnWidth = usableWidth / safeColumnCount

  return Array.from({ length: safeColumnCount }, (_, index) => ({
    index,
    x: paddingLeft + index * (columnWidth + columnGap),
    width: columnWidth,
    top: paddingTop,
    height: height - paddingTop - paddingBottom,
  }))
}

function mergeIntervals(intervals) {
  if (!intervals.length) {
    return []
  }

  const sorted = intervals
    .slice()
    .sort((left, right) => left.start - right.start)

  return sorted.reduce((merged, current) => {
    const last = merged[merged.length - 1]

    if (!last || current.start > last.end) {
      merged.push({ ...current })
      return merged
    }

    last.end = Math.max(last.end, current.end)
    return merged
  }, [])
}

export function computeLineSegments(y, lineHeight, columns, circles, options = {}) {
  const {
    obstructionPadding = 8,
    minSegmentWidth = 20,
  } = options

  const lineCenter = y + lineHeight / 2

  return columns.flatMap((column) => {
    const blockedIntervals = circles
      .map((circle) => {
        const radius = circle.radius + obstructionPadding
        const dy = Math.abs(lineCenter - circle.y)

        if (dy >= radius) {
          return null
        }

        const spread = Math.sqrt(radius * radius - dy * dy)
        const start = clamp(circle.x - spread, column.x, column.x + column.width)
        const end = clamp(circle.x + spread, column.x, column.x + column.width)

        if (end - start < minSegmentWidth * 0.35) {
          return null
        }

        return { start, end }
      })
      .filter(Boolean)

    const mergedIntervals = mergeIntervals(blockedIntervals)
    const segments = []
    let cursor = column.x

    for (const interval of mergedIntervals) {
      if (interval.start - cursor >= minSegmentWidth) {
        segments.push({
          x: cursor,
          width: interval.start - cursor,
          columnIndex: column.index,
        })
      }
      cursor = Math.max(cursor, interval.end)
    }

    if ((column.x + column.width) - cursor >= minSegmentWidth) {
      segments.push({
        x: cursor,
        width: (column.x + column.width) - cursor,
        columnIndex: column.index,
      })
    }

    return segments
  })
}

function splitWordToWidth(word, maxWidth, measureText) {
  let head = ''
  const shouldHyphenate = isWordToken(word) && word.length > 1

  for (const character of word) {
    const candidate = `${head}${character}`
    const previewText = shouldHyphenate ? `${candidate}-` : candidate

    if (measureText(previewText) > maxWidth && head) {
      return {
        head: shouldHyphenate ? `${head}-` : head,
        tail: word.slice(head.length),
      }
    }

    if (measureText(candidate) > maxWidth) {
      return {
        head: '',
        tail: word,
      }
    }

    head = candidate
  }

  return {
    head: word,
    tail: '',
  }
}

export function layoutTextFlow(paragraphs, options) {
  const {
    width,
    height,
    circles = [],
    font = '18px Georgia',
    lineHeight = 24,
    columnCount = 4,
    columnGap = 24,
    paddingTop = 44,
    paddingRight = 40,
    paddingBottom = 44,
    paddingLeft = 40,
    paragraphSpacing = 10,
    obstructionPadding = 8,
    measureText = createMeasureText(font),
  } = options

  const columns = buildColumns(width, height, {
    columnCount,
    columnGap,
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
  })
  const fragments = []
  const normalizedParagraphs = normalizeFlowParagraphs(paragraphs)
  const spaceWidth = measureText(' ')
  const wordWidthCache = new Map()
  const minSegmentWidth = resolveMinSegmentWidth(measureText, lineHeight)
  const measureWord = (word) => {
    if (wordWidthCache.has(word)) {
      return wordWidthCache.get(word)
    }

    const widthValue = measureText(word)
    wordWidthCache.set(word, widthValue)
    return widthValue
  }

  let paragraphIndex = 0
  let wordIndex = 0
  let lineY = paddingTop
  const bottomLimit = height - paddingBottom - lineHeight

  while (paragraphIndex < normalizedParagraphs.length && lineY <= bottomLimit) {
    const words = normalizedParagraphs[paragraphIndex]
    const segments = computeLineSegments(lineY, lineHeight, columns, circles, {
      obstructionPadding,
      minSegmentWidth,
    })
    let linePlaced = false
    let paragraphFinished = false

    for (const segment of segments) {
      let lineWords = []
      let usedWidth = 0

      while (wordIndex < words.length) {
        const word = words[wordIndex]
        const wordWidth = measureWord(word)
        const separatorWidth =
          lineWords.length && shouldAddTokenGap(lineWords[lineWords.length - 1], word)
            ? spaceWidth
            : 0

        if (!lineWords.length && wordWidth > segment.width) {
          const split = splitWordToWidth(word, segment.width, measureWord)

          if (!split.head) {
            break
          }

          lineWords.push(split.head)
          words[wordIndex] = split.tail
          linePlaced = true
          break
        }

        if (usedWidth + separatorWidth + wordWidth > segment.width) {
          break
        }

        lineWords.push(word)
        usedWidth += separatorWidth + wordWidth
        wordIndex += 1
        linePlaced = true
      }

      if (lineWords.length) {
        fragments.push({
          x: segment.x,
          y: lineY,
          width: segment.width,
          text: joinFlowTokens(lineWords),
          columnIndex: segment.columnIndex,
        })
      }

      if (wordIndex >= words.length) {
        paragraphIndex += 1
        wordIndex = 0
        lineY += lineHeight + paragraphSpacing
        paragraphFinished = true
        break
      }
    }

    if (paragraphFinished) {
      continue
    }

    lineY += lineHeight

    if (!linePlaced) {
      continue
    }
  }

  return {
    columns,
    fragments,
  }
}

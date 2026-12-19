const WORD_TOKEN_PATTERN = /^[A-Za-z0-9]+(?:['’._-][A-Za-z0-9]+)*$/
const ASCII_TRAILING_GAP = new Set([',', '.', '!', '?', ':', ';'])
const OPENING_PUNCTUATION = new Set(['(', '[', '{', '“', '"', '‘'])
const CLOSING_PUNCTUATION = new Set([
  ')', ']', '}', '，', '。', '！', '？', '：', '；', '、', '”', '’', ',', '.', '!', '?', ':', ';',
])

function tokenizeParagraph(paragraph) {
  const normalized = String(paragraph || '').replace(/\s+/g, ' ').trim()
  return normalized.match(/[A-Za-z0-9]+(?:['’._-][A-Za-z0-9]+)*|[^\s]/gu) || []
}

export function isWordToken(token) {
  return WORD_TOKEN_PATTERN.test(token)
}

export function normalizeFlowParagraphs(paragraphs) {
  return paragraphs.map(tokenizeParagraph).filter((tokens) => tokens.length)
}

export function shouldAddTokenGap(previousToken, nextToken) {
  if (!previousToken || !nextToken) {
    return false
  }

  if (OPENING_PUNCTUATION.has(previousToken) || CLOSING_PUNCTUATION.has(nextToken)) {
    return false
  }

  return (
    (isWordToken(previousToken) && isWordToken(nextToken)) ||
    (ASCII_TRAILING_GAP.has(previousToken) && isWordToken(nextToken))
  )
}

export function joinFlowTokens(tokens) {
  return tokens.reduce((text, token, index) => {
    if (!index) {
      return token
    }

    return `${text}${shouldAddTokenGap(tokens[index - 1], token) ? ' ' : ''}${token}`
  }, '')
}

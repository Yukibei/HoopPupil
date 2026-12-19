function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function sanitizeUrl(url) {
  const normalized = String(url ?? '').trim()
  if (/^(https?:\/\/|mailto:|\/)/i.test(normalized)) {
    return escapeHtml(normalized)
  }
  return ''
}

export function stripMarkdownSyntax(value) {
  return String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/```([\w-]+)?\n?([\s\S]*?)```/g, '$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^[-*]\s+/gm, '')
    .replace(/^\d+\.\s+/gm, '')
    .replace(/(\*\*|__|\*|_|~~)/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function renderInlineMarkdown(value) {
  let html = escapeHtml(value)

  html = html.replace(/`([^`]+)`/g, '<code>$1</code>')
  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, altText) => escapeHtml(altText))
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
    const safeUrl = sanitizeUrl(url)
    if (!safeUrl) {
      return escapeHtml(label)
    }
    return `<a href="${safeUrl}" target="_blank" rel="noreferrer noopener">${escapeHtml(label)}</a>`
  })
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  html = html.replace(/__([^_]+)__/g, '<strong>$1</strong>')
  html = html.replace(/(^|[^\*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>')
  html = html.replace(/(^|[^_])_([^_\n]+)_(?!_)/g, '$1<em>$2</em>')
  html = html.replace(/~~([^~]+)~~/g, '<del>$1</del>')

  return html
}

function renderParagraph(lines) {
  return `<p>${lines.map((line) => renderInlineMarkdown(line)).join('<br />')}</p>`
}

function renderList(listType, items) {
  const children = items.map((item) => `<li>${renderInlineMarkdown(item)}</li>`).join('')
  return `<${listType}>${children}</${listType}>`
}

function renderCodeBlock(language, lines) {
  const languageClass = language ? ` class="language-${escapeHtml(language)}"` : ''
  return `<pre><code${languageClass}>${escapeHtml(lines.join('\n'))}</code></pre>`
}

function parseTableRow(line) {
  return String(line ?? '')
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim())
}

function isTableSeparatorRow(line) {
  const cells = parseTableRow(line)
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell))
}

function renderTable(headerCells, bodyRows) {
  const thead = `<thead><tr>${headerCells.map((cell) => `<th>${renderInlineMarkdown(cell)}</th>`).join('')}</tr></thead>`
  const tbody = `<tbody>${bodyRows.map((row) => (
    `<tr>${row.map((cell) => `<td>${renderInlineMarkdown(cell)}</td>`).join('')}</tr>`
  )).join('')}</tbody>`
  return `<div class="ai-md-table-wrap"><table>${thead}${tbody}</table></div>`
}

export function renderChatMarkdown(value) {
  let normalized = String(value ?? '').replace(/\r\n?/g, '\n').trim()
  const wrappedDocument = normalized.match(/^```(?:markdown|md)\s*\n([\s\S]*?)\n```$/i)
  if (wrappedDocument) normalized = wrappedDocument[1].trim()
  if (!normalized) {
    return ''
  }

  const lines = normalized.split('\n')
  const blocks = []
  let paragraph = []
  let listType = ''
  let listItems = []
  let quoteLines = []
  let inCodeBlock = false
  let codeLanguage = ''
  let codeLines = []
  let tableHeader = null
  let tableRows = []

  function flushParagraph() {
    if (!paragraph.length) return
    blocks.push(renderParagraph(paragraph))
    paragraph = []
  }

  function flushList() {
    if (!listItems.length || !listType) return
    blocks.push(renderList(listType, listItems))
    listType = ''
    listItems = []
  }

  function flushQuote() {
    if (!quoteLines.length) return
    blocks.push(`<blockquote>${quoteLines.map((line) => renderInlineMarkdown(line)).join('<br />')}</blockquote>`)
    quoteLines = []
  }

  function flushCodeBlock() {
    if (!inCodeBlock) return
    blocks.push(renderCodeBlock(codeLanguage, codeLines))
    inCodeBlock = false
    codeLanguage = ''
    codeLines = []
  }

  function flushTable() {
    if (!tableHeader || !tableRows.length) {
      tableHeader = null
      tableRows = []
      return
    }
    blocks.push(renderTable(tableHeader, tableRows))
    tableHeader = null
    tableRows = []
  }

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    const trimmed = line.trim()

    if (inCodeBlock) {
      if (trimmed.startsWith('```')) {
        flushCodeBlock()
      } else {
        codeLines.push(line)
      }
      continue
    }

    if (trimmed.startsWith('```')) {
      flushParagraph()
      flushList()
      flushQuote()
      flushTable()
      inCodeBlock = true
      codeLanguage = trimmed.slice(3).trim()
      codeLines = []
      continue
    }

    if (!trimmed) {
      flushParagraph()
      flushList()
      flushQuote()
      flushTable()
      continue
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/)
    if (headingMatch) {
      flushParagraph()
      flushList()
      flushQuote()
      flushTable()
      const level = Math.min(headingMatch[1].length, 4)
      blocks.push(`<h${level}>${renderInlineMarkdown(headingMatch[2])}</h${level}>`)
      continue
    }

    const quoteMatch = line.match(/^>\s?(.*)$/)
    if (quoteMatch) {
      flushParagraph()
      flushList()
      flushTable()
      quoteLines.push(quoteMatch[1])
      continue
    }

    flushQuote()

    const unorderedMatch = line.match(/^[-*]\s+(.*)$/)
    const orderedMatch = line.match(/^\d+\.\s+(.*)$/)
    if (unorderedMatch || orderedMatch) {
      flushParagraph()
      flushTable()
      const nextListType = unorderedMatch ? 'ul' : 'ol'
      if (listType && listType !== nextListType) {
        flushList()
      }
      listType = nextListType
      listItems.push((unorderedMatch || orderedMatch)[1])
      continue
    }

    const nextLine = lines[index + 1]?.trim() || ''
    if (!tableHeader && line.includes('|') && nextLine && isTableSeparatorRow(nextLine)) {
      flushParagraph()
      flushList()
      flushQuote()
      tableHeader = parseTableRow(line)
      tableRows = []
      index += 1
      continue
    }

    if (tableHeader) {
      if (!line.includes('|')) {
        flushTable()
      } else {
        tableRows.push(parseTableRow(line))
        continue
      }
    }

    flushList()
    paragraph.push(line)
  }

  flushParagraph()
  flushList()
  flushQuote()
  flushCodeBlock()
  flushTable()

  return blocks.join('')
}

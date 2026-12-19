function escapeMarkdown(value) {
  return value.replace(/([\\*_`\[\]])/g, '\\$1')
}

function nodeToMarkdown(node) {
  if (node.nodeType === Node.TEXT_NODE) return escapeMarkdown(node.textContent)
  if (node.nodeType !== Node.ELEMENT_NODE) return ''
  const tag = node.tagName
  if (['SCRIPT', 'STYLE', 'NAV', 'ASIDE', 'IFRAME'].includes(tag)) return ''
  if (tag === 'BR') return '\n'
  if (/^H[1-6]$/.test(tag)) return `${'#'.repeat(Math.min(Number(tag[1]), 4))} ${escapeMarkdown(node.textContent.trim())}\n\n`
  if (tag === 'LI') return `- ${escapeMarkdown(node.textContent.trim())}\n`
  if (tag === 'BLOCKQUOTE') return `> ${escapeMarkdown(node.textContent.trim())}\n\n`
  if (tag === 'P') return `${escapeMarkdown(node.textContent.trim())}\n\n`
  const content = Array.from(node.childNodes).map(nodeToMarkdown).join('')
  return ['DIV', 'SECTION', 'ARTICLE', 'UL', 'OL', 'BODY'].includes(tag) ? `${content.trim()}\n\n` : content
}

export function normalizeArticleMarkdown(content) {
  const value = String(content || '').trim()
  if (!/<[a-z][\s\S]*>/i.test(value)) return value
  const doc = new DOMParser().parseFromString(value, 'text/html')
  return nodeToMarkdown(doc.body).replace(/\n{3,}/g, '\n\n').trim()
}

const EXTERNAL_URL_RE = /^(https?:)?\/\//i

const BROKEN_FLUENT_EMOJI_URL_MAP = Object.freeze({
  'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@latest/assets/Face blowing a kiss/Default/3D/face_blowing_a_kiss_3d_default.png':
    'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@latest/assets/Face blowing a kiss/3D/face_blowing_a_kiss_3d.png',
  'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@latest/assets/Handshake/Default/3D/handshake_3d_default.png':
    'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@latest/assets/Handshake/3D/handshake_3d.png',
  'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@latest/assets/Red heart/Default/3D/red_heart_3d_default.png':
    'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@latest/assets/Red heart/3D/red_heart_3d.png'
})

const EMOJI_FALLBACK_TEXT_MAP = Object.freeze({
  大笑: '😀',
  眨眼: '😉',
  微笑: '😊',
  花痴: '😘',
  色色: '😋',
  口罩: '😷',
  口罩微笑: '😎',
  惊讶: '😲',
  难过: '😞',
  大哭: '😭',
  生气: '😠',
  抓狂: '🥺',
  点赞: '👍',
  点踩: '👎',
  鼓掌: '👏',
  握手: '🤝',
  祈祷: '🙏',
  胜利: '✌️',
  比心: '❤️',
  耶: '🙌',
  火: '🔥',
  星星: '🌟',
  闪电: '⚡',
  红包: '🧧',
  奖牌: '🥇',
  篮球: '🏀'
})

function getBaseApi() {
  return (typeof import.meta !== 'undefined' && (import.meta.env?.VITE_APP_BASE_API || import.meta.env?.VITE_BASE_API)) || ''
}

export function normalizeEmojiUrl(url) {
  if (!url) return ''
  return BROKEN_FLUENT_EMOJI_URL_MAP[url] || url
}

export function resolveEmojiUrl(url) {
  const normalizedUrl = normalizeEmojiUrl(url)
  if (!normalizedUrl) return ''
  if (EXTERNAL_URL_RE.test(normalizedUrl)) return normalizedUrl
  return `${getBaseApi()}${normalizedUrl}`
}

export function getEmojiFallbackText(name) {
  const safeName = `${name || ''}`.trim()
  if (!safeName) return '?'
  return EMOJI_FALLBACK_TEXT_MAP[safeName] || safeName.slice(0, 1)
}

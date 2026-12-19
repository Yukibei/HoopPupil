const FALLBACK_DIR = '/帖子图片'
const FALLBACK_FILES = [
  '3dd91dd7.jpg',
  '85564bd2.jpg',
  'a9c306ea.jpg',
  'b6093478.jpg',
  'OIP.webp',
  'OIP (1).webp',
  'OIP (2).webp',
  'OIP (3).webp',
  'OIP (4).webp',
  'OIP (5).webp',
  'OIP (6).webp',
  'OIP (7).webp',
  'OIP (8).webp',
  'OIP (9).webp',
  'OIP (10).webp',
  'OIP (11).webp',
  'OIP (12).webp',
  'OIP (13).webp',
  'OIP (14).webp',
  '下载.webp',
  '下载 (1).webp',
  '下载 (2).webp',
  '下载 (3).webp',
  '下载 (4).webp',
  '下载 (5).webp'
]

export function getNewsFallbackCover(news) {
  const seed = [
    news?.newsId,
    news?.id,
    news?.url,
    news?.title,
    news?.teamName
  ].filter(Boolean).join('|')
  const index = Math.abs(simpleHash(seed || 'ballshow-news')) % FALLBACK_FILES.length
  return encodeURI(`${FALLBACK_DIR}/${FALLBACK_FILES[index]}`)
}

function simpleHash(value) {
  let hash = 0
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i)
    hash |= 0
  }
  return hash
}

import request from '@/utils/request'
import { isHttp } from '@/utils/validate'

function normalizeImgPath(url) {
  if (!url || typeof url !== 'string') return ''
  if (isHttp(url)) return url
  let path = url.startsWith('/') ? url : `/${url}`
  if (path.startsWith('/gallery/')) {
    path = `/reid-gallery/${path.slice(8)}`
  }
  return path
}

export function resolveImgUrl(url) {
  const path = normalizeImgPath(url)
  if (!path) return ''
  if (isHttp(path)) return path
  const base = (import.meta.env.VITE_APP_BASE_API || '').replace(/\/$/, '')
  return base ? `${base}${path}` : path
}

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

export async function fetchProtectedImageBlob(url, options = {}) {
  const requestUrl = normalizeImgPath(url)
  if (!requestUrl) return null

  const retries = Number.isFinite(options.retries) ? options.retries : 2
  const retryDelayMs = Number.isFinite(options.retryDelayMs) ? options.retryDelayMs : 240
  let lastError = null

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    options.signal?.throwIfAborted()
    try {
      return await request({
        url: requestUrl,
        method: 'get',
        responseType: 'blob',
        silentError: true,
        signal: options.signal
      })
    } catch (error) {
      options.signal?.throwIfAborted()
      lastError = error
      if (attempt >= retries) break
      await sleep(retryDelayMs * (attempt + 1))
    }
  }

  throw lastError || new Error('图片加载失败')
}

export async function createProtectedImgObjectUrl(url, options) {
  const blob = await fetchProtectedImageBlob(url, options)
  return blob ? URL.createObjectURL(blob) : ''
}

export function getResultImgUrl(item) {
  if (!item) return ''
  const url = item.imgUrl || item.img_url
  if (url && typeof url === 'string' && url.trim()) return resolveImgUrl(url)
  const imgId = item.imgId ?? item.img_id
  if (imgId != null && String(imgId).trim()) return resolveImgUrl(`/reid-gallery/${imgId}`)
  return ''
}

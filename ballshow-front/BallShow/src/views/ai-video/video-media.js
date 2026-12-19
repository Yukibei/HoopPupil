import { upload } from '@/api/upload'

export function resolveVideoMedia(url) {
  if (!url) return ''
  const path = url.startsWith('profile/') ? `/${url}` : url
  const base = (import.meta.env.VITE_APP_BASE_API || '').replace(/\/$/, '')
  return path.startsWith('/profile/') ? `${base}${path}` : path
}

export async function uploadVideoReference(file) {
  const data = new FormData()
  data.append('file', file)
  const response = await upload(data)
  const url = response.fileName || response.url
  if (!url) throw new Error('图片上传后未返回素材地址。')
  return url
}

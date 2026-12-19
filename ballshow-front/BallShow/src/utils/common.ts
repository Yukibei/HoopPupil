/**
 * 通用工具函数
 */
import { isExternal } from '@/utils/validate'
import axios from 'axios'

/**
 * 获取 baseUrl
 * 用于拼接图片等资源的完整 URL
 */
export const baseUrl = import.meta.env.VITE_APP_BASE_API || ''

/**
 * 获取完整的资源 URL
 * @param url 资源路径
 */
export function getResourceUrl(url) {
  if (!url) return ''
  if (isExternal(url)) return url
  return baseUrl + url
}

/**
 * 上传文件到 OSS
 * @param file 文件对象
 * @param dir 存储目录
 */
export async function uploadToOss(file, dir = 'emoji') {
  try {
    // 获取 OSS 上传签名
    const { data } = await axios.get(`${baseUrl}/resource/oss/signature?dir=${dir}`)
    if (data.code !== 200) {
      throw new Error(data.msg || '获取上传签名失败')
    }

    const { policy, signature, accessId, host, dir: dirPrefix } = data.data

    const formData = new FormData()
    formData.append('policy', policy)
    formData.append('signature', signature)
    formData.append('accessId', accessId)
    formData.append('host', host)
    formData.append('file', file)

    await axios.post(host, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })

    return dirPrefix + file.name
  } catch (error) {
    console.error('上传失败:', error)
    throw error
  }
}

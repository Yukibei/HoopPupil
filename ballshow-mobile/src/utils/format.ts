/**
 * 通用错误处理与格式化工具
 */

const technicalErrorPatterns = [
  /接口请求失败/i,
  /业务请求失败/i,
  /上传失败/i,
  /网络请求失败/i,
  /request:fail/i,
  /uploadFile:fail/i,
  /socket hang up/i,
  /状态码：\d+/,
  /错误码：\d+/
]

const sanitizeErrorMessage = (message: string) =>
  message.replace(/\s+\[[^\]]+\]$/, '').trim()

const isTechnicalErrorMessage = (message: string) =>
  technicalErrorPatterns.some((pattern) => pattern.test(message))

/** 从 catch 块的 unknown 类型中安全提取原始错误消息 */
export const extractErrorMessage = (error: unknown): string =>
  error instanceof Error ? sanitizeErrorMessage(error.message) : ''

/** 对外展示错误文案时，屏蔽底层接口状态码和传输层错误 */
export const resolveErrorMessage = (error: unknown, fallback: string): string => {
  const message = extractErrorMessage(error)
  if (!message) {
    return fallback
  }

  return isTechnicalErrorMessage(message) ? fallback : message
}

/** 通用时间格式化：'2026-03-19T14:30:00' → '2026-03-19 14:30' */
export const formatDateTime = (value?: string, fallback = '暂无时间'): string => {
  if (!value) {
    return fallback
  }

  return String(value).replace('T', ' ').slice(0, 16)
}

/** 延迟工具，用于轮询场景 */
export const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms))

/** 二次确认弹窗 */
export const confirmAction = (content: string): Promise<boolean> =>
  new Promise<boolean>((resolve) => {
    uni.showModal({
      title: '提示',
      content,
      success: (result) => resolve(Boolean(result.confirm)),
      fail: () => resolve(false)
    })
  })

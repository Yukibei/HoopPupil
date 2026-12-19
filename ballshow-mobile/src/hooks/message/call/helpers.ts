import { extractErrorMessage, resolveErrorMessage } from '../../../utils/format'
import { ACTIVE_STATUSES, type CallStatus } from './types'

export const isActiveCallStatus = (status: CallStatus) => ACTIVE_STATUSES.includes(status as typeof ACTIVE_STATUSES[number])

export const formatCallTime = (seconds: number) => {
  const total = Math.max(Number(seconds) || 0, 0)
  const minutes = Math.floor(total / 60)
  const remain = total % 60
  return `${minutes}:${remain < 10 ? '0' : ''}${remain}`
}

export const resolveRealtimeConnectErrorMessage = (error: unknown) => {
  const rawMessage = extractErrorMessage(error) || String((error as Error)?.message || '').trim()

  if (!rawMessage) {
    return '实时连接失败，请稍后重试'
  }

  if (rawMessage.includes('[auth]') || rawMessage.includes('未登录')) {
    return '登录状态已过期，请重新登录后再通话'
  }

  if (rawMessage.includes('[sockjs]')) {
    return '通话组件未加载，请更新到最新版 App'
  }

  if (rawMessage.includes('[stomp]') || rawMessage.includes('握手')) {
    return '实时连接握手失败，请稍后重试'
  }

  if (rawMessage.includes('[ws]') || rawMessage.includes('[ws-close:') || rawMessage.includes('WebSocket')) {
    return '实时通道异常断开，请检查网络后重试'
  }

  if (rawMessage.includes('[timeout]') || rawMessage.includes('超时')) {
    return '实时连接超时，请检查网络后重试'
  }

  return `实时连接失败：${rawMessage}`
}

export const resolveCallMediaErrorMessage = (error: unknown, fallback: string) => {
  const rawMessage = extractErrorMessage(error)

  if (!rawMessage) {
    return fallback
  }

  if (rawMessage.includes('/community/chat/rtc/token') && rawMessage.includes('404')) {
    return '当前环境还没有发布 RTC Token 接口，请先部署服务端 /community/chat/rtc/token'
  }

  if (
    rawMessage.includes('权限') ||
    rawMessage.includes('麦克风') ||
    rawMessage.includes('摄像头') ||
    rawMessage.includes('模块') ||
    rawMessage.includes('不支持') ||
    rawMessage.includes('HTTPS')
  ) {
    return rawMessage
  }

  return resolveErrorMessage(error, fallback)
}

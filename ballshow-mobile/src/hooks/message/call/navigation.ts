import { buildPageUrl } from '../../../utils/auth'
import { emitAppRtcCommand, type AppRtcCommand } from '../../../utils/app/appRtcCall'
import { resolveUserAvatarUrl } from '../../../utils/media/avatar'
import type { CallType, SignalMessagePayload } from './types'

interface AppCallPageRoutePayload {
  callId?: string
  roomId?: string
  type?: CallType
  peerId?: string
  peerName?: string
  peerAvatar?: string
  direction?: 'incoming' | 'outgoing'
}

export const buildAppCallPageUrl = (payload: AppCallPageRoutePayload) =>
  buildPageUrl('/pages/message/call-app/index', {
    callId: payload.callId || '',
    roomId: payload.roomId || '',
    type: payload.type || 'voice',
    peerId: payload.peerId || '',
    peerName: payload.peerName || '',
    peerAvatar: resolveUserAvatarUrl(payload.peerAvatar),
    direction: payload.direction || 'outgoing'
  })

const forwardAppCallCommand = (command: AppRtcCommand) => {
  console.info('[ballshow-mobile][call]', 'callAppPageCommand:received', command)
  emitAppRtcCommand(command)
}

const logNavigationFail = (method: string, url: string, error: unknown) => {
  const message = String((error as { errMsg?: string })?.errMsg || error || '')
  console.warn('[ballshow-mobile][call]', 'call-page:navigate:failed', { method, url, message })
}

const navigateToUrl = (url: string) =>
  new Promise<boolean>((resolve) => {
    uni.navigateTo({
      url,
      events: {
        'call-app:command': forwardAppCallCommand
      },
      success: () => resolve(true),
      fail: (error) => {
        logNavigationFail('navigateTo', url, error)
        resolve(false)
      }
    })
  })

const redirectToUrl = (url: string) =>
  new Promise<boolean>((resolve) => {
    uni.redirectTo({
      url,
      success: () => resolve(true),
      fail: (error) => {
        logNavigationFail('redirectTo', url, error)
        resolve(false)
      }
    })
  })

const reLaunchUrl = (url: string) =>
  new Promise<boolean>((resolve) => {
    uni.reLaunch({
      url,
      success: () => resolve(true),
      fail: (error) => {
        logNavigationFail('reLaunch', url, error)
        resolve(false)
      }
    })
  })

const openUrl = async (url: string, fallbackToReLaunch = false) => {
  if (await navigateToUrl(url)) return true
  if (await redirectToUrl(url)) return true
  return fallbackToReLaunch ? reLaunchUrl(url) : false
}

export const openAppCallPage = async (payload: AppCallPageRoutePayload) => {
  const pages = getCurrentPages()
  const currentPage = pages[pages.length - 1] as { route?: string } | undefined
  if (currentPage?.route === 'pages/message/call-app/index') {
    return true
  }

  const opened = await openUrl(buildAppCallPageUrl(payload), payload.direction === 'incoming')
  console.info('[ballshow-mobile][call]', 'call-page:open', {
    direction: payload.direction || 'outgoing',
    opened
  })
  return opened
}

export const openIncomingCallDetail = async (payload: SignalMessagePayload) => {
  const pages = getCurrentPages()
  const currentPage = pages[pages.length - 1] as { route?: string } | undefined
  if (currentPage?.route === 'pages/message/detail') {
    return true
  }

  const url = buildPageUrl('/pages/message/detail', {
    id: String(payload.fromUserId || ''),
    name: payload.fromUserName || '',
    avatar: resolveUserAvatarUrl(payload.fromUserAvatar),
    type: 'contact',
    online: 'true'
  })

  return openUrl(url)
}

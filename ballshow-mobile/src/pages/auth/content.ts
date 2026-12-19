import { appBrandLogo, appBrandName, appBrandNameEn } from '../../utils/brand'
import { resolveRuntimePlatform } from '../../utils/platform'

export type AuthViewMode = 'login' | 'register'
export type AuthQuickEntryKey = 'visitor'

export interface AuthQuickEntry {
  key: AuthQuickEntryKey
  label: string
  hint: string
  icon: 'wechat' | 'phone' | 'visitor'
}

interface AuthHeroCopy {
  description: string
}

export const authBrandLogo = appBrandLogo
export const authBrandName = appBrandName
export const authBrandNameEn = appBrandNameEn

export const authHeroCopy: Record<AuthViewMode, AuthHeroCopy> = {
  login: {
    description: '登录后同步训练、内容与社区数据。'
  },
  register: {
    description: '创建账号，开始你的训练记录。'
  }
}

const runtimePlatform = resolveRuntimePlatform()
const visitorHint = runtimePlatform === 'mp-weixin' ? '先浏览赛题内容' : '先进入游客模式'

export const authQuickEntries: AuthQuickEntry[] = [
  {
    key: 'visitor',
    label: '游客体验',
    hint: visitorHint,
    icon: 'visitor'
  }
]

export const handleAuthQuickEntrySelect = (key: AuthQuickEntryKey) => {
  if (key !== 'visitor') {
    return
  }

  uni.reLaunch({
    url: '/pages/index/index'
  })
}

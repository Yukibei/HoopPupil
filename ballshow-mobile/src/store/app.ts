import { defineStore } from 'pinia'
import { runtimeEnv } from '../utils/env'
import { COMMUNITY_PAGE_ROUTES } from '../utils/pageRoutes'

export interface FeatureCard {
  key: 'news' | 'community' | 'mine'
  title: string
  description: string
  path: string
  badge?: string
}

interface AppState {
  appName: string
  ready: boolean
  featureCards: FeatureCard[]
  startupSplashConsumed: boolean
}

const defaultFeatureCards: FeatureCard[] = [
  {
    key: 'news',
    title: '赛事资讯',
    description: '承接资讯列表、详情和后续资讯转社区能力。',
    path: '/pages/news/index',
    badge: '优先'
  },
  {
    key: 'community',
    title: '社区',
    description: '承接帖子浏览、详情、发布与后续附件能力。',
    path: COMMUNITY_PAGE_ROUTES.center,
    badge: '核心'
  },
  {
    key: 'mine',
    title: '我的',
    description: '承接登录态、资料、个人资产与 AI 生成记录。',
    path: '/pages/mine/index'
  }
]

export const useAppStore = defineStore('app', {
  state: (): AppState => ({
    appName: runtimeEnv.appName,
    ready: false,
    featureCards: defaultFeatureCards,
    startupSplashConsumed: false
  }),
  actions: {
    markReady() {
      this.ready = true
    },
    consumeStartupSplash() {
      if (this.startupSplashConsumed) {
        return false
      }

      this.startupSplashConsumed = true
      return true
    }
  }
})

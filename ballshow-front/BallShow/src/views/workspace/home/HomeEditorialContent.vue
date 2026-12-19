<template>
  <div class="dashboard-page">
    <HomeQuickShowcase
      :links="quickNavLinks"
      :demo-video-url="homeDemoVideoUrl"
      :demo-poster-url="homeDemoPosterUrl"
      @select="handleCardAction"
    />
    <HomeNbaInsightGrid :sections="insightSections" @refresh="refreshInsights" />
    <HomeProductDropSection :section="homeProductDropSection" @select="handleCardAction" />
    <section class="workspace-home__explore" aria-label="篮球生活入口">
      <div><span class="workspace-eyebrow">Beyond the numbers</span><h2>比赛之外，也有你的主场。</h2></div>
      <nav aria-label="篮球生活"><router-link to="/community/post">去社区聊聊 <ArrowRight /></router-link><router-link to="/basketball/news">看看赛事资讯 <ArrowRight /></router-link><router-link to="/basketball/court">寻找下一片球场 <ArrowRight /></router-link></nav>
    </section>
    <HomeClosingLoopSection />
  </div>
</template>

<script setup lang="ts">
import { Aim, ArrowRight, ChatDotRound, Document, Notification, Search, User } from '@element-plus/icons-vue'
import HomeClosingLoopSection from '@/views/index/components/home-closing-loop/HomeClosingLoopSection.vue'
import HomeProductDropSection from '@/views/index/components/home-product-drop/HomeProductDropSection.vue'
import HomeQuickShowcase from '@/views/index/components/HomeQuickShowcase.vue'
import HomeNbaInsightGrid from '@/views/index/components/HomeNbaInsightGrid.vue'
import type { HomeQuickLink } from '@/views/index/components/homeQuickShowcase.types'
import { homeProductDropSection } from '@/views/index/homeProductDropSupport.js'
import { useHomePage } from '@/views/index/useHomePage.js'
import '@/views/index/index.scss'

const { handleCardAction, insightSections, refreshInsights } = useHomePage()
const homeDemoVideoUrl = import.meta.env.VITE_APP_HOME_DEMO_VIDEO_URL || '/home-showcase/hooppupil.mp4'
const homeDemoPosterUrl = import.meta.env.VITE_APP_HOME_DEMO_VIDEO_POSTER || '/home-showcase/cover.jpg'
const quickNavLinks: HomeQuickLink[] = [
  { path: '/reid/smart-search', routePath: '/reid/smart-search', query: { mode: 'image' }, title: '智能检索', group: '球员检索', icon: Search, colorClass: 'qi-blue' },
  { path: '/ai-center/assistant', routePath: '/ai-center/assistant', title: '球员数据解读', group: '能力中心', icon: Document, iconClass: 'is-report', colorClass: 'qi-purple' },
  { path: '/ai-center/action', routePath: '/ai-center/action', title: '动作分析', group: '能力中心', icon: Aim, iconClass: 'is-action', colorClass: 'qi-red' },
  { path: '/lifestyle/news', routePath: '/lifestyle/news', title: '赛事资讯', group: '生活广场', icon: Notification, colorClass: 'qi-orange' },
  { path: '/user/profile/basketball', routePath: '/user/profile/basketball', title: '篮球资料', group: '个人中心', icon: User, colorClass: 'qi-cyan' },
  { path: '/community/post', routePath: '/community/post', title: '社区互动', group: '球迷社区', icon: ChatDotRound, colorClass: 'qi-green' }
]
</script>

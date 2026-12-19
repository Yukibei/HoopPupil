<script setup lang="ts">
import { computed, nextTick } from 'vue'
import { onPullDownRefresh, onReady, onShow } from '@dcloudio/uni-app'
import MobileTabBar from '../_components/MobileTabBar.vue'
import { markServiceBootStage } from '../../utils/app/bootProbe'
import { requestNativeSplashClose } from '../../utils/app/nativeSplash'
import { useAuthStore } from '../../store/auth'
import { buildPageUrl } from '../../utils/auth'
import { COMMUNITY_PAGE_ROUTES, MARKET_PAGE_ROUTES } from '../../utils/pageRoutes'
import {
  createHomeCommunityPulseEntries,
  homeFindGamesCard,
  homeHeroCopy,
  homeHeroMetrics,
  homeHeroVisualUrl,
  homeInsightCard,
  homeMarketCard,
  homeProgressCard,
  homePrimaryRoutes,
  type HomeCommunityPulseEntry
} from './content'
import { useHomePage } from './useHomePage'
import HomeCommunityPulse from './_components/HomeCommunityPulse.vue'
import HomeFindGamesCard from './_components/HomeFindGamesCard.vue'
import HomeHeroSection from './_components/HomeHeroSection.vue'
import HomeInsightCard from './_components/HomeInsightCard.vue'
import HomeMarketCard from './_components/HomeMarketCard.vue'
import HomeProgressCard from './_components/HomeProgressCard.vue'
import HomeTopBar from './_components/HomeTopBar.vue'
// #ifdef MP-WEIXIN
import './legacyCacheCompat'
// #endif

const authStore = useAuthStore()
const { errorMessage, loading, postItems, loadHomeData } = useHomePage()
let initialRefreshCompleted = false

const communityPulseEntries = computed(() => createHomeCommunityPulseEntries(postItems.value))

const closeNativeSplashAfterHomePaint = async () => {
  await nextTick()
  setTimeout(() => {
    requestNativeSplashClose('home:first-paint-ready')
  }, 48)
}

const refreshPage = async () => {
  authStore.bootstrap(true)
  authStore.setActiveTab('home')
  try {
    await loadHomeData()
  } catch (error) {
    console.error('[ballshow-mobile] home refresh failed', error)
  }
}

const openNotify = () => {
  uni.navigateTo({ url: '/pages/message/index' })
}

const openCommunityFeed = () => {
  authStore.switchTab('community', COMMUNITY_PAGE_ROUTES.center)
}

const openCommunityItem = (entry: HomeCommunityPulseEntry) => {
  if (!entry.postId) {
    openCommunityFeed()
    return
  }

  uni.navigateTo({
    url: buildPageUrl(COMMUNITY_PAGE_ROUTES.detail, { postId: entry.postId })
  })
}

const openPrimaryDrill = () => {
  uni.navigateTo({ url: homePrimaryRoutes.drill })
}

const openInsight = () => {
  uni.navigateTo({ url: homePrimaryRoutes.insight })
}

const openProgress = () => {
  uni.navigateTo({ url: homePrimaryRoutes.progress })
}

const openFindGames = () => {
  uni.navigateTo({ url: homeFindGamesCard.path })
}

const openMarket = () => {
  uni.navigateTo({ url: homeMarketCard.path })
}

const openMarketSecondary = () => {
  if (!authStore.isLoggedIn) {
    uni.navigateTo({ url: MARKET_PAGE_ROUTES.center })
    return
  }

  uni.navigateTo({ url: homeMarketCard.secondaryPath })
}

onReady(() => {
  markServiceBootStage('Home onReady')
  void closeNativeSplashAfterHomePaint()
  void refreshPage()
  initialRefreshCompleted = true
})

onShow(() => {
  markServiceBootStage('Home onShow')
  if (!initialRefreshCompleted) {
    return
  }

  authStore.setActiveTab('home')
  void refreshPage()
})

onPullDownRefresh(async () => {
  await refreshPage()
  uni.stopPullDownRefresh()
})
</script>

<template>
  <view class="home-page">
    <HomeTopBar @notify="openNotify" />

    <HomeHeroSection
      :copy="homeHeroCopy"
      :metrics="homeHeroMetrics"
      :image-url="homeHeroVisualUrl"
      @primary="openPrimaryDrill"
    />

    <view class="home-page__stack">
      <view class="home-page__grid">
        <HomeInsightCard :copy="homeInsightCard" @open="openInsight" />

        <view class="home-page__grid-side">
          <HomeProgressCard :copy="homeProgressCard" @open="openProgress" />
          <HomeCommunityPulse
            :entries="communityPulseEntries"
            :loading="loading"
            :error-message="errorMessage"
            :is-logged-in="authStore.isLoggedIn"
            @open-feed="openCommunityFeed"
            @open-item="openCommunityItem"
            @retry="loadHomeData"
          />
        </view>
      </view>

      <HomeFindGamesCard :copy="homeFindGamesCard" @open="openFindGames" />
      <HomeMarketCard :copy="homeMarketCard" @open="openMarket" @open-secondary="openMarketSecondary" />
    </view>

    <MobileTabBar />
  </view>
</template>

<style scoped lang="scss">
@import './index.scss';
</style>

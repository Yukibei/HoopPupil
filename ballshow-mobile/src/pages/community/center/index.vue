<script setup lang="ts">
import { computed, ref } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import AppPageHeader from '../../_components/AppPageHeader.vue'
import HomeTopBar from '../../index/_components/HomeTopBar.vue'
import MobileCardSkeleton from '../../_components/MobileCardSkeleton.vue'
import MobileStateCard from '../../_components/MobileStateCard.vue'
import MobileTabBar from '../../_components/MobileTabBar.vue'
import { useAuthStore } from '../../../store/auth'
import { buildPageUrl, getCurrentPageUrl, openLoginPage } from '../../../utils/auth'
import { communityHeroLocalImage, communityNewsLocalImage } from '../../../utils/media/localGallery'
import { resolveDisplayImageUrl } from '../../../utils/media/display'
import { resolveRuntimePlatform } from '../../../utils/platform'
import type { NormalizedCommunityPost } from '../../../utils/content/community'
import { COMMUNITY_PAGE_ROUTES } from '../../../utils/pageRoutes'
import CommunityCenterIcon from './_components/CommunityCenterIcon.vue'
import CommunityFeedCard from './_components/CommunityFeedCard.vue'
import CommunityTrendingCard from './_components/CommunityTrendingCard.vue'
import {
  communityTrendingCoverImages,
  creators,
  fallbackTopics,
  quickChips
} from './pageContent'
import { useCommunityPage } from './useCommunityPage'

interface CommunityTrendingCardViewModel {
  key: string
  title: string
  tags: string[]
  imageUrl: string
  tone: 'primary' | 'secondary'
}

interface CommunityFeedCardViewModel {
  key: string
  authorName: string
  authorRole: string
  authorAvatar: string
  content: string
  images: string[]
  likeCount: string
  commentCount: string
  liked: boolean
  verified: boolean
  showPlayOverlay: boolean
  variant: 'video' | 'gallery' | 'image' | 'text'
}

const authStore = useAuthStore()
const { loading, errorMessage, total, posts, loadPostList } = useCommunityPage()
const runtimePlatform = resolveRuntimePlatform()
const isH5 = runtimePlatform === 'h5'
const isAppPlus = runtimePlatform === 'app-plus'
const activeTab = ref<'latest' | 'friends'>('latest')
const communityNewsPreviewImage = communityNewsLocalImage

const isLoggedIn = computed(() => authStore.isLoggedIn)
const previewPosts = computed(() => posts.value.slice(0, 4))
const topbarAvatar = computed(() => previewPosts.value[0]?.avatar || creators[0].avatar)
const communityHeroImage = communityHeroLocalImage

const openLogin = () => {
  openLoginPage({ redirect: getCurrentPageUrl() })
}

const openMessage = () => {
  if (!isLoggedIn.value) {
    openLogin()
    return
  }

  authStore.switchTab('message', '/pages/message/index')
}

const openCreate = () => {
  if (!isLoggedIn.value) {
    openLogin()
    return
  }

  uni.navigateTo({ url: COMMUNITY_PAGE_ROUTES.create })
}

const openNewsCenter = () => {
  uni.navigateTo({ url: '/pages/news/index' })
}

const openDetail = (postId: string) => {
  uni.navigateTo({ url: buildPageUrl(COMMUNITY_PAGE_ROUTES.detail, { postId }) })
}

const openFeatured = () => {
  const firstPost = previewPosts.value[0]
  if (firstPost) {
    openDetail(firstPost.postId)
    return
  }

  openCreate()
}

const formatStatValue = (value: number, fallback: string) => {
  if (!value) {
    return fallback
  }

  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`
  if (value >= 1000) return `${(value / 1000).toFixed(1)}K`
  return String(value)
}

const resolvePostMedia = (post: NormalizedCommunityPost) => {
  const imageUrls = post.attachments
    .filter((item) => item.type === 'image')
    .map((item) => item.url || item.thumbnailUrl)
    .filter((item): item is string => Boolean(item && item.trim().length > 0))
    .slice(0, 4)

  if (imageUrls.length > 0) {
    return {
      images: imageUrls,
      showPlayOverlay: false,
      hasRealMedia: true
    }
  }

  const videoPosterUrls = post.attachments
    .filter((item) => item.type === 'video')
    .map((item) => item.thumbnailUrl || item.url)
    .filter((item): item is string => Boolean(item && item.trim().length > 0))
    .slice(0, 1)

  if (videoPosterUrls.length > 0) {
    return {
      images: videoPosterUrls,
      showPlayOverlay: true,
      hasRealMedia: true
    }
  }
  return { images: [], showPlayOverlay: false, hasRealMedia: false }
}

const communityStats = computed(() => [
  {
    key: 'players',
    value: isLoggedIn.value ? formatStatValue(total.value, '42K') : '42K',
    label: 'ACTIVE PLAYERS'
  },
  {
    key: 'posts',
    value: isLoggedIn.value ? formatStatValue(previewPosts.value.length ? total.value * 12 : 1200000, '1.2M') : '1.2M',
    label: 'POSTS THIS MONTH'
  }
])

const trendingCards = computed<CommunityTrendingCardViewModel[]>(() => {
  if (previewPosts.value.length > 0) {
    return previewPosts.value.slice(0, 2).map((post, index) => ({
      key: `trend-${post.postId}`,
      title: post.content,
      tags: [quickChips[index % quickChips.length], quickChips[(index + 1) % quickChips.length]],
      imageUrl: communityTrendingCoverImages[index],
      tone: index % 2 === 0 ? 'primary' : 'secondary'
    }))
  }

  return fallbackTopics.slice(0, 2).map((item, index) => ({
    key: item.key,
    title: item.title,
    tags: [quickChips[index % quickChips.length], quickChips[(index + 1) % quickChips.length]],
    imageUrl: communityTrendingCoverImages[index],
    tone: index % 2 === 0 ? 'primary' : 'secondary'
  }))
})

const feedCards = computed<CommunityFeedCardViewModel[]>(() => {
  if (previewPosts.value.length > 0) {
    return previewPosts.value.slice(0, 3).map((post, index) => {
      const media = resolvePostMedia(post)
      const images = media.hasRealMedia ? media.images : []
      const showPlayOverlay = media.hasRealMedia ? media.showPlayOverlay : false
      const variant: CommunityFeedCardViewModel['variant'] =
        images.length === 0
          ? 'text'
          : showPlayOverlay
            ? 'video'
            : images.length > 1
              ? 'gallery'
              : 'image'

      return {
        key: post.postId,
        authorName: post.nickName || creators[index % creators.length].name,
        authorRole: quickChips[index % quickChips.length].toUpperCase(),
        authorAvatar: resolveDisplayImageUrl(post.avatar || creators[index % creators.length].avatar || '', ''),
        content: post.content,
        images,
        likeCount: post.likeCount.toLocaleString('en-US'),
        commentCount: post.commentCount.toLocaleString('en-US'),
        liked: post.liked,
        verified: index === 0,
        showPlayOverlay,
        variant
      }
    })
  }

  return []
})

const refreshPage = async () => {
  authStore.bootstrap()
  authStore.setActiveTab('community')
  await loadPostList()
}

onShow(() => void refreshPage())

onPullDownRefresh(async () => {
  await refreshPage()
  uni.stopPullDownRefresh()
})
</script>

<template>
  <view class="community-page">
    <HomeTopBar v-if="isAppPlus" wordmark="社区主场" @notify="openMessage">
      <template #right>
        <CommunityCenterIcon name="bell" class="community-topbar__action-icon" />
      </template>
    </HomeTopBar>
    <AppPageHeader v-else subtitle="社区主场">
      <view class="community-topbar__action" @tap="openMessage">
        <CommunityCenterIcon name="bell" class="community-topbar__action-icon" />
      </view>
    </AppPageHeader>

    <view class="community-hero">
      <image class="community-hero__bg" :src="communityHeroImage" mode="aspectFill" />
      <view class="community-hero__shade" />
      <view class="community-hero__content">
        <text class="community-hero__eyebrow">THE OFFICIAL ATHLETE NETWORK</text>
        <view class="community-hero__title-wrap">
          <text class="community-hero__title-shadow">BALLER'S HUB</text>
          <text class="community-hero__title">BALLER'S HUB</text>
        </view>
        <view class="community-hero__stats">
          <view v-for="item in communityStats" :key="item.key" class="community-hero__stat">
            <text class="community-hero__stat-value">{{ item.value }}</text>
            <text class="community-hero__stat-label">{{ item.label }}</text>
          </view>
        </view>
      </view>
    </view>

    <view class="community-main">
      <view class="community-section community-section--hero-trending">
        <view class="community-section__head community-section__head--hero">
          <view class="community-section__title-group community-section__title-group--hero">
            <text class="community-section__eyebrow">TRENDING NOW</text>
            <text class="community-section__title">HOT DISCUSSIONS</text>
          </view>
          <view class="community-section__link" @tap="openFeatured">
            <view class="community-section__link-text">View All</view>
            <view class="community-section__link-arrow" />
          </view>
        </view>

        <view v-if="isH5" class="community-trending community-trending--web">
          <view class="community-trending__track">
            <view v-for="item in trendingCards" :key="item.key" class="community-trending__item" @tap="openFeatured">
              <CommunityTrendingCard
                :title="item.title"
                :tags="item.tags"
                :image-url="item.imageUrl"
                :tone="item.tone"
              />
            </view>
          </view>
        </view>
        <scroll-view v-else class="community-trending" scroll-x :show-scrollbar="false">
          <view class="community-trending__track">
            <view v-for="item in trendingCards" :key="item.key" class="community-trending__item" @tap="openFeatured">
              <CommunityTrendingCard
                :title="item.title"
                :tags="item.tags"
                :image-url="item.imageUrl"
                :tone="item.tone"
              />
            </view>
          </view>
        </scroll-view>
      </view>

      <view class="community-section community-section--news-entry">
        <view class="community-news-entry" @tap="openNewsCenter">
          <view class="community-news-entry__copy">
            <text class="community-news-entry__eyebrow">GAME DAY WIRE</text>
            <text class="community-news-entry__title">赛事资讯</text>
            <text class="community-news-entry__desc">查看 breaking、NBA、CBA 和街球热点，读完可以直接回社区继续讨论。</text>
            <view class="community-news-entry__cta">
              <view class="community-news-entry__cta-text">进入资讯</view>
              <view class="community-news-entry__cta-arrow" />
            </view>
          </view>

          <view class="community-news-entry__visual">
            <image class="community-news-entry__image" :src="communityNewsPreviewImage" mode="aspectFill" />
            <view class="community-news-entry__visual-shade" />
            <view class="community-news-entry__badge">
              <text class="community-news-entry__badge-text">BREAKING</text>
            </view>
          </view>
        </view>
      </view>

      <view class="community-feed-panel">
        <view class="community-feed-tabs">
          <view
            class="community-feed-tabs__item"
            :class="{ 'community-feed-tabs__item--active': activeTab === 'latest' }"
            @tap="activeTab = 'latest'"
          >
            <text class="community-feed-tabs__text">LATEST</text>
          </view>
          <view
            class="community-feed-tabs__item"
            :class="{ 'community-feed-tabs__item--active': activeTab === 'friends' }"
            @tap="activeTab = 'friends'"
          >
            <text class="community-feed-tabs__text">FRIENDS</text>
          </view>
        </view>

        <view v-if="!isLoggedIn" class="community-entry-card">
          <text class="community-entry-card__title">登录后加入实时讨论</text>
          <text class="community-entry-card__desc">查看完整帖子流、发图分享和继续你关注的话题。</text>
          <view class="community-entry-card__button" @tap="openLogin">
            <text class="community-entry-card__button-text">去登录</text>
          </view>
        </view>

        <view class="community-feed-list">
          <view v-if="errorMessage" class="community-feed-list__state">
            <MobileStateCard title="社区列表加载失败" :message="errorMessage" tone="error" button-text="重新加载" @action="refreshPage" />
          </view>
          <MobileCardSkeleton v-else-if="loading && isLoggedIn" :count="3" />
          <view v-else-if="isLoggedIn && !feedCards.length" class="community-feed-list__state">
            <MobileStateCard
              title="还没有社区帖子"
              message="目前没有可展示的真实帖子，有图会直接显示，没图就只显示文字内容。"
              button-text="去发第一条"
              @action="openCreate"
            />
          </view>
          <template v-else>
            <view
              v-for="item in feedCards"
              :key="item.key"
              class="community-feed-list__item"
              :class="`community-feed-list__item--${item.variant}`"
              @tap="previewPosts.length ? openDetail(item.key) : openFeatured()"
            >
              <CommunityFeedCard
                :author-name="item.authorName"
                :author-role="item.authorRole"
                :author-avatar="item.authorAvatar"
                :content="item.content"
                :images="item.images"
                :like-count="item.likeCount"
                :comment-count="item.commentCount"
                :liked="item.liked"
                :verified="item.verified"
                :show-play-overlay="item.showPlayOverlay"
                :variant="item.variant"
              />
            </view>
          </template>
        </view>
      </view>
    </view>

    <view class="community-fab" @tap="openCreate">
      <CommunityCenterIcon name="photo" class="community-fab__icon" />
    </view>

    <MobileTabBar />
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>

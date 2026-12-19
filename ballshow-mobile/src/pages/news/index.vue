<script setup lang="ts">
/**
 * 赛事资讯首页 — stitch sports_news_feed 风格
 *
 * 结构：Glassmorphism 导航栏 + Featured Story Hero + Category Chips + News List + Community Discussions
 * 子页面模式：返回箭头 + 标题，不使用 MobileTabBar
 */
import { computed, ref } from 'vue'
import { onLoad, onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import AppPageHeader from '../_components/AppPageHeader.vue'
import MobileCardSkeleton from '../_components/MobileCardSkeleton.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import { useAuthStore } from '../../store/auth'
import { buildPageUrl, getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import type { NormalizedCommunityPost, NormalizedNewsItem } from '../../utils/content'
import { persistNewsPreviewSnapshot } from '../../utils/content'
import { resolveDisplayImageUrl } from '../../utils/media/display'
import { newsHeroLocalImage } from '../../utils/media/localGallery'
import { COMMUNITY_PAGE_ROUTES } from '../../utils/pageRoutes'
import { useNewsPage } from './useNewsPage'
import { newsCardPhotoFallback, pickNewsPhotoFallback } from './fallbacks'
import NewsFeaturedCard from './NewsFeaturedCard.vue'
import NewsDiscussionList from './NewsDiscussionList.vue'
import NewsIcon from './NewsIcon.vue'

type CategoryKey = '' | 'preview' | 'result' | 'transfer' | 'general'
interface FeaturedStoryViewModel { coverImg: string; badge: string; title: string; source: string; time: string }
interface NewsCardViewModel { newsId: string; title: string; source: string; time: string; coverImg: string; category: Exclude<CategoryKey, ''> }

const CATEGORY_CHIPS: { key: CategoryKey; label: string }[] = [
  { key: '', label: '全部' },
  { key: 'preview', label: '赛事预告' },
  { key: 'result', label: '比赛结果' },
  { key: 'transfer', label: '转会动态' },
  { key: 'general', label: '综合' }
]
const NEWS_HERO_FALLBACK_IMAGE = newsHeroLocalImage

const authStore = useAuthStore()
const { loading, errorMessage, newsItems, fallbackPosts, loadNewsList } = useNewsPage()

const activeCategory = ref<CategoryKey>('')
const isLoggedIn = computed(() => authStore.isLoggedIn)
const featuredNews = computed(() => newsItems.value[0] || null)
const filteredItems = computed(() =>
  activeCategory.value
    ? newsItems.value.filter((item) => item.newsType === activeCategory.value)
    : newsItems.value
)
const displayFeaturedStory = computed<FeaturedStoryViewModel | null>(() => {
  const featured = featuredNews.value
  if (!featured) {
    return null
  }

  return {
    coverImg: featured.coverImg ? resolveDisplayImageUrl(featured.coverImg) : NEWS_HERO_FALLBACK_IMAGE,
    badge: featured.newsTypeLabel.toUpperCase(),
    title: featured.title,
    source: featured.sourceLabel.toUpperCase(),
    time: featured.displayTime.toUpperCase()
  }
})
const displayListItems = computed<NewsCardViewModel[]>(() => {
  const featuredNewsId = featuredNews.value?.newsId || ''
  const sourceItems = filteredItems.value.filter((item) => item.newsId !== featuredNewsId)
  const displayItems = activeCategory.value
    ? sourceItems.slice(0, 4)
    : buildDiverseNewsSelection(sourceItems, 4)

  return displayItems.map((item) => ({
    newsId: item.newsId,
    title: item.title,
    source: item.sourceLabel.toUpperCase(),
    time: item.displayTime.toUpperCase(),
    coverImg: item.coverImg ? resolveDisplayImageUrl(item.coverImg, newsCardPhotoFallback) : '',
    category: item.newsType as NewsCardViewModel['category']
  }))
})
const displayDiscussionPosts = computed<NormalizedCommunityPost[]>(() => fallbackPosts.value.slice(0, 2))
const cardImageErrorMap = ref<Record<string, boolean>>({})

const openLogin = () => openLoginPage({ redirect: getCurrentPageUrl() })
const openDetail = (news: NormalizedNewsItem | null) => {
  const newsId = news?.newsId || ''
  if (!newsId) return

  if (news) {
    persistNewsPreviewSnapshot(news)
  }

  uni.navigateTo({ url: `/pages/news/detail?newsId=${newsId}` })
}
const openCommunityDetail = (postId: string) => {
  if (!postId) return
  if (!isLoggedIn.value) { openLogin(); return }
  uni.navigateTo({ url: buildPageUrl(COMMUNITY_PAGE_ROUTES.detail, { postId }) })
}
const handleFeaturedTap = () => {
  if (featuredNews.value) openDetail(featuredNews.value)
}
const handleListTap = (newsId: string) => {
  const targetNews = filteredItems.value.find((item) => item.newsId === newsId) || null
  openDetail(targetNews)
}
const handleDiscussionTap = (postId: string) => openCommunityDetail(postId)

const resolveCardCoverImage = (newsId: string, coverImg: string) => {
  const fallbackImage = pickNewsPhotoFallback(newsId)
  if (cardImageErrorMap.value[newsId]) {
    return fallbackImage
  }

  return coverImg || fallbackImage
}

const handleCardImageError = (newsId: string) => {
  cardImageErrorMap.value = {
    ...cardImageErrorMap.value,
    [newsId]: true
  }
}

const setCategory = (key: CategoryKey) => {
  activeCategory.value = key
}

const refreshPage = async () => {
  authStore.bootstrap()
  authStore.setActiveTab('home')
  await loadNewsList()
}

let initialized = false
const ensurePageData = async () => {
  if (initialized) return
  initialized = true
  await refreshPage()
}

onLoad(() => void ensurePageData())
onShow(() => {
  if (!initialized) { void ensurePageData(); return }
  void refreshPage()
})
onPullDownRefresh(async () => {
  await refreshPage()
  uni.stopPullDownRefresh()
})

const buildDiverseNewsSelection = (items: NormalizedNewsItem[], limit: number) => {
  if (items.length <= limit) {
    return items
  }

  const selected: NormalizedNewsItem[] = []
  const selectedIds = new Set<string>()
  const seenTypes = new Set<string>()

  items.forEach((item) => {
    if (selected.length >= limit || seenTypes.has(item.newsType)) {
      return
    }

    selected.push(item)
    selectedIds.add(item.newsId)
    seenTypes.add(item.newsType)
  })

  if (selected.length >= limit) {
    return selected
  }

  items.forEach((item) => {
    if (selected.length >= limit || selectedIds.has(item.newsId)) {
      return
    }

    selected.push(item)
    selectedIds.add(item.newsId)
  })

  return selected
}
</script>

<template>
  <view class="news-page">
    <AppPageHeader subtitle="赛事资讯">
      <view class="news-topbar__search-btn">
        <NewsIcon name="search" class="news-topbar__search-icon" />
      </view>
    </AppPageHeader>

    <view class="news-body">
      <view v-if="errorMessage" class="news-body__state">
        <MobileStateCard title="资讯同步失败" :message="errorMessage" tone="error" button-text="重试" @action="refreshPage" />
      </view>

      <MobileCardSkeleton v-if="loading && !newsItems.length && !fallbackPosts.length" :count="4" />
      <template v-else>
        <NewsFeaturedCard
          v-if="displayFeaturedStory"
          :cover-img="displayFeaturedStory.coverImg"
          :fallback-img="NEWS_HERO_FALLBACK_IMAGE"
          :badge="displayFeaturedStory.badge"
          :title="displayFeaturedStory.title"
          :source="displayFeaturedStory.source"
          :time="displayFeaturedStory.time"
          @tap="handleFeaturedTap"
        />

        <view class="news-chips">
          <view class="news-chips__track">
            <view
              v-for="chip in CATEGORY_CHIPS"
              :key="chip.key"
              class="news-chips__item"
              :class="{ 'news-chips__item--active': activeCategory === chip.key }"
              @tap="setCategory(chip.key)"
            >
              <text class="news-chips__item-text">{{ chip.label }}</text>
            </view>
          </view>
        </view>

        <view v-if="displayListItems.length" class="news-section">
          <view class="news-section__head">
            <text class="news-section__label">Latest News</text>
          </view>
          <view class="news-feed">
            <view v-for="item in displayListItems" :key="item.newsId" class="news-card" @tap="handleListTap(item.newsId)">
              <view class="news-card__thumb-wrap">
                <image
                  class="news-card__thumb"
                  :src="resolveCardCoverImage(item.newsId, item.coverImg)"
                  mode="aspectFill"
                  @error="handleCardImageError(item.newsId)"
                />
              </view>
              <view class="news-card__body">
                <text class="news-card__title">{{ item.title }}</text>
                <view class="news-card__meta">
                  <text class="news-card__source">{{ item.source }}</text>
                  <text class="news-card__time">{{ item.time }}</text>
                </view>
              </view>
            </view>
          </view>
        </view>

        <view v-else-if="!displayFeaturedStory" class="news-body__state">
          <MobileStateCard
            title="当前暂无资讯"
            :message="activeCategory ? '这一类资讯暂时没有可展示内容。' : '还没有同步到可展示的赛事资讯。'"
          />
        </view>

        <NewsDiscussionList v-if="displayDiscussionPosts.length" :posts="displayDiscussionPosts" show-header @tap-post="handleDiscussionTap" />
      </template>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>

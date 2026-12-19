<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import AppPageHeader from '../_components/AppPageHeader.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import { toNewsParagraphs } from '../../utils/content'
import { resolveDisplayImageUrl } from '../../utils/media/display'
import { pickNewsPhotoFallback } from './fallbacks'
import { useNewsDetailPage } from './useNewsDetailPage'

const {
  currentNews,
  relatedPosts,
  loadingDetail,
  loadingRelated,
  creatingPost,
  detailError,
  relatedError,
  isLoggedIn,
  setNewsId,
  refreshPage,
  openCommunityCreate,
  openRelatedPostDetail,
  openRelatedLogin
} = useNewsDetailPage()

const detailImageLoadFailed = ref(false)

watch(
  () => currentNews.value?.coverImg,
  () => {
    detailImageLoadFailed.value = false
  }
)

const articleParagraphs = computed(() => toNewsParagraphs(currentNews.value?.content || currentNews.value?.summary || ''))
const heroFallbackImage = computed(() => pickNewsPhotoFallback(currentNews.value?.newsId || currentNews.value?.title || 'news'))
const detailHeroImage = computed(() =>
  detailImageLoadFailed.value
    ? heroFallbackImage.value
    : resolveDisplayImageUrl(currentNews.value?.coverImg || '', heroFallbackImage.value)
)
const detailExcerpt = computed(() => {
  const summary = currentNews.value?.summary?.trim()
  if (summary) {
    return summary
  }

  return articleParagraphs.value[0] || '这条资讯的完整正文仍在同步中，当前先提供摘要与社区讨论入口。'
})
const detailMetaItems = computed(() => {
  const news = currentNews.value
  if (!news) {
    return []
  }

  return [
    { key: 'type', label: '分类', value: news.newsTypeLabel || '综合' },
    { key: 'source', label: '来源', value: news.sourceLabel || '赛事资讯' },
    { key: 'team', label: '球队', value: news.teamName || '全联盟' }
  ]
})
const detailRelatedItems = computed(() => relatedPosts.value.slice(0, 3))

const openSource = () => {
  if (!currentNews.value?.url) {
    return
  }

  // #ifdef H5
  window.open(currentNews.value.url, '_blank')
  // #endif
  // #ifndef H5
  uni.setClipboardData({
    data: currentNews.value.url,
    success: () => uni.showToast({ title: '原文链接已复制', icon: 'success' })
  })
  // #endif
}

onLoad((options) => {
  setNewsId(String(options?.newsId || ''))
  void refreshPage()
})
</script>

<template>
  <view class="news-detail-page">
    <AppPageHeader subtitle="赛事资讯" back-url="/pages/news/index">
      <view
        v-if="currentNews?.url"
        class="news-detail-header__action"
        @tap="openSource"
      >
        <text>原文</text>
      </view>
    </AppPageHeader>

    <view class="news-detail-body">
      <view v-if="loadingDetail" class="news-detail-state">
        <MobileStateCard title="正文同步中" message="正在拉取这条资讯的完整内容。" />
      </view>

      <view v-else-if="detailError" class="news-detail-state">
        <MobileStateCard title="资讯加载失败" :message="detailError" tone="error" button-text="重试" @action="refreshPage" />
      </view>

      <template v-else-if="currentNews">
        <view class="news-storyboard">
          <view class="news-storyboard__copy">
            <view class="news-storyboard__eyebrow">
              <text class="news-storyboard__badge">{{ currentNews.newsTypeLabel }}</text>
              <text class="news-storyboard__time">{{ currentNews.displayTime }}</text>
            </view>
            <text class="news-storyboard__title">{{ currentNews.title }}</text>
            <text class="news-storyboard__excerpt">{{ detailExcerpt }}</text>

            <view class="news-storyboard__meta-grid">
              <view v-for="item in detailMetaItems" :key="item.key" class="news-storyboard__meta-card">
                <text class="news-storyboard__meta-label">{{ item.label }}</text>
                <text class="news-storyboard__meta-value">{{ item.value }}</text>
              </view>
            </view>
          </view>

          <view class="news-storyboard__art">
            <image class="news-storyboard__image" :src="detailHeroImage" mode="aspectFill" @error="detailImageLoadFailed = true" />
            <view class="news-storyboard__image-shade" />
            <view class="news-storyboard__source-chip">
              <text>{{ currentNews.sourceLabel }}</text>
            </view>
          </view>
        </view>

        <view class="news-detail-actions">
          <button class="news-detail-action news-detail-action--primary" hover-class="none" :loading="creatingPost" @tap="openCommunityCreate">
            转发到社区
          </button>
          <button v-if="currentNews.url" class="news-detail-action news-detail-action--ghost" hover-class="none" @tap="openSource">
            查看原文
          </button>
        </view>

        <view class="news-detail-panel">
          <view class="news-detail-panel__head">
            <text class="news-detail-panel__eyebrow">Article Body</text>
            <text class="news-detail-panel__source">{{ currentNews.sourceLabel }}</text>
          </view>

          <text
            v-for="(paragraph, index) in articleParagraphs"
            :key="`${index}-${paragraph.slice(0, 12)}`"
            class="news-detail-panel__paragraph"
          >
            {{ paragraph }}
          </text>

          <text v-if="!articleParagraphs.length" class="news-detail-panel__paragraph news-detail-panel__paragraph--empty">
            暂未同步到完整正文，先查看摘要或进入社区讨论。
          </text>
        </view>

        <view class="news-detail-panel">
          <view class="news-detail-panel__head">
            <text class="news-detail-panel__eyebrow">Community Hot</text>
            <text class="news-detail-panel__action" @tap="isLoggedIn ? openCommunityCreate() : openRelatedLogin()">
              {{ isLoggedIn ? '加入讨论' : '登录查看' }}
            </text>
          </view>

          <view v-if="loadingRelated" class="news-detail-inline-state">
            <text>相关讨论加载中...</text>
          </view>
          <view v-else-if="relatedError" class="news-detail-inline-state news-detail-inline-state--error">
            <text>{{ relatedError }}</text>
          </view>
          <view v-else-if="!detailRelatedItems.length" class="news-detail-inline-state">
            <text>{{ isLoggedIn ? '这条资讯还没有讨论，先去社区发第一条观点。' : '登录后可查看这条资讯对应的社区热议。' }}</text>
          </view>

          <view
            v-for="post in detailRelatedItems"
            :key="post.postId"
            class="news-related-card"
            @tap="openRelatedPostDetail(post.postId)"
          >
            <view class="news-related-card__head">
              <view class="news-related-card__author">
                <image v-if="post.avatar" class="news-related-card__avatar" :src="post.avatar" mode="aspectFill" />
                <view v-else class="news-related-card__avatar news-related-card__avatar--fallback">
                  <text>{{ (post.nickName || '球').slice(0, 1) }}</text>
                </view>
                <view class="news-related-card__author-copy">
                  <text class="news-related-card__name">{{ post.nickName || '球友' }}</text>
                  <text class="news-related-card__time">{{ post.createTime }}</text>
                </view>
              </view>
            </view>
            <text class="news-related-card__content">{{ post.content || '暂无内容' }}</text>
            <view class="news-related-card__meta">
              <text>评论 {{ post.commentCount }}</text>
              <text>点赞 {{ post.likeCount }}</text>
            </view>
          </view>
        </view>
      </template>

      <view v-else class="news-detail-state">
        <MobileStateCard title="这条资讯暂时不可查看" message="可能已下线，或还没有同步到完整详情。" />
      </view>
    </view>
  </view>
</template>

<style scoped src="./detail.scss" lang="scss"></style>

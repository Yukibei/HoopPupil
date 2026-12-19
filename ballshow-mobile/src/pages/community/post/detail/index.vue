<script setup lang="ts">
import { computed } from 'vue'
import { onLoad, onPullDownRefresh } from '@dcloudio/uni-app'
import AppPageHeader from '../../../_components/AppPageHeader.vue'
import MobileActionButton from '../../../_components/MobileActionButton.vue'
import { COMMUNITY_PAGE_ROUTES } from '../../../../utils/pageRoutes'
import { resolveDisplayImageUrl } from '../../../../utils/media/display'
import { useCommunityDetailPage } from './useCommunityDetailPage'

const {
  currentPost,
  comments,
  loadingDetail,
  loadingComments,
  loadingAuthorSocial,
  detailError,
  commentError,
  commentContent,
  commentLength,
  submittingComment,
  togglingPostLike,
  togglingFavorite,
  togglingFollow,
  isLoggedIn,
  canSubmitComment,
  isOwnPost,
  canToggleFollow,
  favorited,
  authorFollowing,
  authorFollowingCount,
  authorFollowerCount,
  setPostId,
  refreshPage,
  submitComment,
  togglePostLike,
  togglePostFavorite,
  toggleAuthorFollow,
  openLogin
} = useCommunityDetailPage()

const primaryAttachment = computed(() => currentPost.value?.attachments[0] || null)
const previewImageUrls = computed(() =>
  (currentPost.value?.attachments || [])
    .filter((item) => item.type === 'image' && item.url)
    .map((item) => item.url)
)
const mediaCountLabel = computed(() => {
  const total = currentPost.value?.attachments.length || 0
  return total > 1 ? `+${total - 1}` : ''
})
const displayTitle = computed(() => {
  const content = currentPost.value?.content?.trim() || ''
  if (!content) {
    return '社区热聊详情'
  }

  return content.length > 24 ? `${content.slice(0, 24)}...` : content
})
const authorInitial = computed(() => (currentPost.value?.nickName?.trim().slice(0, 1) || '球'))
const postAuthorAvatar = computed(() =>
  resolveDisplayImageUrl(currentPost.value?.avatar || '', '')
)
const resolveCommentAvatar = (value?: string) => resolveDisplayImageUrl(String(value || '').trim(), '')
const postStatItems = computed(() => {
  if (!currentPost.value) {
    return []
  }

  return [
    { key: 'likes', label: '点赞', value: `${currentPost.value.likeCount}` },
    { key: 'comments', label: '评论', value: `${currentPost.value.commentCount}` },
    { key: 'followers', label: '粉丝', value: `${authorFollowerCount.value}` }
  ]
})
const actionItems = computed(() => {
  if (!currentPost.value) {
    return []
  }

  return [
    {
      key: 'like',
      icon: currentPost.value.liked ? '♥' : '♡',
      label: '点赞',
      count: currentPost.value.likeCount,
      active: currentPost.value.liked,
      loading: togglingPostLike.value,
      handler: togglePostLike
    },
    {
      key: 'favorite',
      icon: favorited.value ? '★' : '☆',
      label: '收藏',
      count: favorited.value ? 1 : 0,
      active: favorited.value,
      loading: togglingFavorite.value,
      handler: togglePostFavorite
    },
    {
      key: 'share',
      icon: '↗',
      label: '分享',
      count: null,
      active: false,
      loading: false,
      handler: sharePost
    }
  ]
})
const postModeLabel = computed(() => {
  if (!primaryAttachment.value) {
    return '文字帖'
  }

  return primaryAttachment.value.type === 'video' ? '视频帖' : '图文帖'
})

const previewAttachment = () => {
  if (!previewImageUrls.value.length) {
    return
  }

  uni.previewImage({
    current: previewImageUrls.value[0],
    urls: previewImageUrls.value
  })
}

const sharePost = () => {
  if (!currentPost.value?.postId) {
    return
  }

  uni.setClipboardData({
    data: `${COMMUNITY_PAGE_ROUTES.detail}?postId=${currentPost.value.postId}`,
    success: () => uni.showToast({ title: '帖子链接已复制', icon: 'none' })
  })
}

onLoad((options) => {
  setPostId(String(options?.postId || ''))
  void refreshPage()
})

onPullDownRefresh(async () => {
  await refreshPage()
  uni.stopPullDownRefresh()
})
</script>

<template>
  <view class="post-detail-page">
    <AppPageHeader subtitle="社区热聊" :back-url="COMMUNITY_PAGE_ROUTES.center">
      <view class="post-detail-header__share" @tap="sharePost">
        <text class="post-detail-header__share-icon">↗</text>
        <text class="post-detail-header__share-text">分享</text>
      </view>
    </AppPageHeader>

    <view class="post-detail-body">
      <view v-if="!isLoggedIn" class="page-state-card">
        <text class="page-state-card__title">登录后查看帖子详情</text>
        <text class="page-state-card__desc">登录后可点赞、关注作者、查看评论并参与讨论。</text>
        <MobileActionButton @tap="openLogin">去登录</MobileActionButton>
      </view>

      <view v-else-if="loadingDetail && !currentPost" class="page-state-card">
        <text class="page-state-card__title">帖子详情加载中...</text>
      </view>

      <view v-else-if="detailError && !currentPost" class="page-state-card">
        <text class="page-state-card__title">帖子加载失败</text>
        <text class="page-state-card__desc">{{ detailError }}</text>
        <MobileActionButton @tap="refreshPage">重新加载</MobileActionButton>
      </view>

      <template v-else-if="currentPost">
        <view class="post-spotlight">
          <view class="post-spotlight__author">
            <image v-if="postAuthorAvatar" class="post-spotlight__avatar" :src="postAuthorAvatar" mode="aspectFill" />
            <view v-else class="post-spotlight__avatar post-spotlight__avatar--fallback">
              <text>{{ authorInitial }}</text>
            </view>

            <view class="post-spotlight__author-copy">
              <view class="post-spotlight__author-head">
                <text class="post-spotlight__name">{{ currentPost.nickName }}</text>
                <text class="post-spotlight__tag">{{ isOwnPost ? '我的主贴' : postModeLabel }}</text>
              </view>
              <text class="post-spotlight__meta">{{ currentPost.createTime }} · 关注 {{ authorFollowingCount }}</text>
            </view>

            <MobileActionButton
              v-if="canToggleFollow"
              class="post-spotlight__follow"
              variant="ghost"
              compact
              :loading="togglingFollow || loadingAuthorSocial"
              @tap="toggleAuthorFollow"
            >
              {{ authorFollowing ? '已关注' : '关注' }}
            </MobileActionButton>
          </view>

          <text class="post-spotlight__title">{{ displayTitle }}</text>
          <text class="post-spotlight__content">{{ currentPost.content }}</text>

          <view
            v-if="primaryAttachment"
            class="post-spotlight__media"
            @tap="primaryAttachment.type === 'image' ? previewAttachment() : undefined"
          >
            <image
              v-if="primaryAttachment.type === 'image'"
              class="post-spotlight__media-image"
              :src="primaryAttachment.url || primaryAttachment.thumbnailUrl"
              mode="aspectFill"
            />
            <video
              v-else
              class="post-spotlight__media-image"
              :src="primaryAttachment.url"
              :poster="primaryAttachment.thumbnailUrl"
              controls
            />
            <view v-if="mediaCountLabel && primaryAttachment.type === 'image'" class="post-spotlight__media-count">
              <text>{{ mediaCountLabel }}</text>
            </view>
          </view>

          <view class="post-spotlight__stats">
            <view v-for="item in postStatItems" :key="item.key" class="post-spotlight__stat-card">
              <text class="post-spotlight__stat-value">{{ item.value }}</text>
              <text class="post-spotlight__stat-label">{{ item.label }}</text>
            </view>
          </view>
        </view>

        <view class="post-action-row">
          <view
            v-for="item in actionItems"
            :key="item.key"
            class="post-action-chip"
            :class="{ 'post-action-chip--active': item.active, 'post-action-chip--loading': item.loading }"
            @tap="item.handler"
          >
            <view class="post-action-chip__icon-wrap">
              <text class="post-action-chip__icon">{{ item.icon }}</text>
            </view>
            <view class="post-action-chip__copy">
              <text class="post-action-chip__label">{{ item.label }}</text>
              <text v-if="item.count !== null" class="post-action-chip__count">{{ item.count }}</text>
            </view>
          </view>
        </view>

        <view class="composer-card">
          <view class="composer-card__head">
            <text class="composer-card__title">参与讨论</text>
            <text class="composer-card__count">{{ commentLength }}/500</text>
          </view>
          <textarea v-model="commentContent" class="composer-card__textarea" maxlength="500" placeholder="写下你的看法..." />
          <MobileActionButton
            class="composer-card__submit"
            compact
            :disabled="!canSubmitComment"
            :loading="submittingComment"
            @tap="submitComment"
          >
            发送评论
          </MobileActionButton>
        </view>

        <view class="comment-section">
          <view class="comment-section__head">
            <text class="comment-section__title">评论区</text>
            <text class="comment-section__meta">{{ currentPost.commentCount }} 条</text>
          </view>

          <view v-if="loadingComments" class="comment-section__state">
            <text>评论加载中...</text>
          </view>
          <view v-else-if="commentError" class="comment-section__state comment-section__state--error">
            <text>{{ commentError }}</text>
          </view>
          <view v-else-if="!comments.length" class="comment-section__state">
            <text>还没有评论，欢迎抢先发言。</text>
          </view>

          <view v-for="comment in comments" :key="comment.commentId" class="comment-card">
            <view class="comment-card__head">
              <view class="comment-card__author">
                <image v-if="resolveCommentAvatar(comment.avatar)" class="comment-card__avatar" :src="resolveCommentAvatar(comment.avatar)" mode="aspectFill" />
                <view v-else class="comment-card__avatar comment-card__avatar--fallback">
                  <text>{{ (comment.nickName || '球').slice(0, 1) }}</text>
                </view>
                <view class="comment-card__copy">
                  <text class="comment-card__name">{{ comment.nickName }}</text>
                  <text class="comment-card__time">{{ comment.createTime }}</text>
                </view>
              </view>
              <text class="comment-card__likes">赞 {{ comment.likeCount }}</text>
            </view>
            <text class="comment-card__content">{{ comment.content }}</text>
          </view>
        </view>
      </template>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>

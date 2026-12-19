<script setup lang="ts">
/**
 * NewsDiscussionList — 社区热议列表
 *
 * stitch 设计中的 Community Discussions 板块
 * 左边框强调 + 头像 + 斜体引文 + 点赞/评论统计
 */
import NewsIcon from './NewsIcon.vue'
import type { NormalizedCommunityPost } from '../../utils/content/community'
import { resolveDisplayImageUrl } from '../../utils/media/display'

defineProps<{
  posts: NormalizedCommunityPost[]
  showHeader?: boolean
}>()

defineEmits<{
  tapPost: [postId: string]
}>()

const getTitle = (content = '') => content || '社区热议更新'
const resolveAvatar = (value?: string) => resolveDisplayImageUrl(String(value || '').trim(), '')
const resolveAvatarInitial = (name?: string) => (String(name || '').trim().slice(0, 1) || '球')
</script>

<template>
  <view v-if="posts.length" class="discuss-section">
    <view v-if="showHeader" class="discuss-section__head">
      <text class="discuss-section__label">Community Hot</text>
      <text class="discuss-section__action">See All</text>
    </view>

    <view class="discuss-list">
      <view
        v-for="post in posts"
        :key="post.postId"
        class="discuss-card"
        @tap="$emit('tapPost', post.postId)"
      >
        <view class="discuss-card__accent" />
        <view class="discuss-card__header">
          <view class="discuss-card__author">
            <view class="discuss-card__avatar-wrap">
              <image
                v-if="resolveAvatar(post.avatar)"
                class="discuss-card__avatar"
                :src="resolveAvatar(post.avatar)"
                mode="aspectFill"
              />
              <view v-else class="discuss-card__avatar discuss-card__avatar--fallback">
                <text>{{ resolveAvatarInitial(post.nickName) }}</text>
              </view>
            </view>
            <view class="discuss-card__author-copy">
              <text class="discuss-card__author-name">{{ post.nickName || '球友' }}</text>
              <text class="discuss-card__author-meta">{{ post.createTime || '刚刚更新' }}</text>
            </view>
          </view>
          <view class="discuss-card__badge">
            <text class="discuss-card__badge-text">HOT</text>
          </view>
        </view>
        <text class="discuss-card__text">{{ getTitle(post.content) }}</text>
        <view class="discuss-card__stats">
          <view class="discuss-card__stat">
            <NewsIcon name="comment" class="discuss-card__stat-icon" />
            <text class="discuss-card__stat-num">评论 {{ post.commentCount || 0 }}</text>
          </view>
          <view class="discuss-card__stat discuss-card__stat--liked">
            <NewsIcon name="like" class="discuss-card__stat-icon" />
            <text class="discuss-card__stat-num">点赞 {{ post.likeCount || 0 }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../_components/mobile-ios.scss' as ios;

.discuss-section {
  margin-bottom: 36rpx;
}

.discuss-section__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 24rpx;
}

.discuss-section__label {
  font-family: var(--app-display-font, 'Space Grotesk', 'PingFang SC', sans-serif);
  font-size: 22rpx;
  font-weight: 700;
  letter-spacing: 3rpx;
  text-transform: uppercase;
  color: var(--page-outline, #757778);
}

.discuss-section__action {
  font-size: 22rpx;
  font-weight: 700;
  letter-spacing: 3rpx;
  text-transform: uppercase;
  color: var(--page-accent, #3251c5);
  @include ios.press-feedback();
}

.discuss-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.discuss-card {
  position: relative;
  overflow: hidden;
  padding: 30rpx;
  border-radius: 34rpx;
  background:
    radial-gradient(circle at 100% 0%, rgba(132, 154, 255, 0.16), transparent 26%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(245, 247, 255, 0.98) 100%);
  border: 2rpx solid rgba(50, 81, 197, 0.1);
  box-shadow: 0 18rpx 40rpx rgba(15, 23, 42, 0.06);
  @include ios.press-feedback();
}

.discuss-card__accent {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 8rpx;
  background: linear-gradient(90deg, #3251c5 0%, #79dfff 100%);
}

.discuss-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  margin-bottom: 22rpx;
}

.discuss-card__author {
  display: flex;
  align-items: center;
  gap: 14rpx;
}

.discuss-card__avatar-wrap {
  width: 60rpx;
  height: 60rpx;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
  border: 2rpx solid rgba(50, 81, 197, 0.14);
  background: rgba(50, 81, 197, 0.06);
}

.discuss-card__avatar {
  width: 100%;
  height: 100%;
}

.discuss-card__avatar--fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(132, 154, 255, 0.3);

  text {
    font-size: 24rpx;
    font-weight: 900;
    color: #3251c5;
    line-height: 1;
  }
}

.discuss-card__author-copy {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.discuss-card__author-name {
  font-size: 24rpx;
  font-weight: 800;
  color: var(--page-accent, #3251c5);
}

.discuss-card__author-meta {
  font-size: 18rpx;
  font-weight: 700;
  color: var(--page-outline, #757778);
}

.discuss-card__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  background: rgba(180, 19, 64, 0.08);
}

.discuss-card__badge-text {
  color: #b41340;
  font-size: 16rpx;
  font-weight: 800;
  letter-spacing: 3rpx;
  text-transform: uppercase;
}

.discuss-card__text {
  display: block;
  color: var(--page-on-surface, #2c2f30);
  font-family: var(--app-display-font, 'Avenir Next', 'PingFang SC', sans-serif);
  font-size: 30rpx;
  font-weight: 700;
  line-height: 1.46;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  display: -webkit-box;
}

.discuss-card__stats {
  display: flex;
  gap: 16rpx;
  margin-top: 26rpx;
}

.discuss-card__stat {
  display: inline-flex;
  align-items: center;
  gap: 10rpx;
  padding: 12rpx 16rpx;
  border-radius: 999rpx;
  background: rgba(15, 23, 42, 0.04);
  color: var(--page-on-surface, #2c2f30);
}

.discuss-card__stat--liked {
  background: rgba(50, 81, 197, 0.08);
  color: var(--page-accent, #3251c5);
}

.discuss-card__stat-icon {
  width: 24rpx;
  height: 24rpx;
}

.discuss-card__stat-icon {
  width: 24rpx;
  height: 24rpx;
}

.discuss-card__stat-num {
  font-size: 20rpx;
  font-weight: 700;
}
</style>

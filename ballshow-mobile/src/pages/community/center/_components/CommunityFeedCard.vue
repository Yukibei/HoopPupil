<script setup lang="ts">
import { computed } from 'vue'
import CommunityCenterIcon from './CommunityCenterIcon.vue'

const props = withDefaults(defineProps<{
  authorName: string
  authorRole: string
  authorAvatar: string
  content: string
  images: string[]
  likeCount: string
  commentCount: string
  liked?: boolean
  verified?: boolean
  showPlayOverlay?: boolean
  variant?: 'video' | 'gallery' | 'image' | 'text'
}>(), {
  variant: 'text'
})

const displayImages = computed(() => {
  if (props.variant === 'video' || props.variant === 'image') {
    return props.images.slice(0, 1)
  }

  if (props.variant === 'gallery') {
    return props.images.slice(0, 4)
  }

  return []
})

const galleryClass = computed(() => `feed-card__media-grid--${displayImages.value.length || 1}`)
const getGalleryCellClass = (index: number) => `feed-card__grid-cell--${displayImages.value.length}-${index + 1}`
const hasAvatar = computed(() => Boolean(props.authorAvatar && props.authorAvatar.trim().length > 0))
const avatarFallbackText = computed(() => (props.authorName.trim().slice(0, 1) || '球'))
</script>

<template>
  <view class="feed-card" :class="`feed-card--${props.variant}`">
    <view class="feed-card__header">
      <view class="feed-card__author">
        <view class="feed-card__avatar-wrap">
          <image v-if="hasAvatar" class="feed-card__avatar" :src="authorAvatar" mode="aspectFill" />
          <view v-else class="feed-card__avatar feed-card__avatar--fallback">
            <text>{{ avatarFallbackText }}</text>
          </view>
          <view v-if="verified" class="feed-card__verified">
            <CommunityCenterIcon name="verified" class="feed-card__verified-icon" />
          </view>
        </view>

        <view class="feed-card__author-copy">
          <text class="feed-card__author-name">{{ authorName }}</text>
          <text class="feed-card__author-role">{{ authorRole }}</text>
        </view>
      </view>

      <view class="feed-card__more">
        <CommunityCenterIcon name="more" class="feed-card__more-icon" />
      </view>
    </view>

    <view class="feed-card__copy">
      <text class="feed-card__content">{{ content }}</text>
    </view>

    <view v-if="displayImages.length === 1" class="feed-card__media feed-card__media--single">
      <image class="feed-card__single-image" :src="displayImages[0]" mode="aspectFill" />
      <view v-if="showPlayOverlay" class="feed-card__play-shell">
        <text class="feed-card__play-glyph">▶</text>
      </view>
    </view>

    <view v-else-if="displayImages.length > 1" class="feed-card__media-grid" :class="galleryClass">
      <view
        v-for="(imageUrl, index) in displayImages"
        :key="`${imageUrl}-${index}`"
        class="feed-card__grid-cell"
        :class="getGalleryCellClass(index)"
      >
        <image
          class="feed-card__grid-image"
          :src="imageUrl"
          mode="aspectFill"
        />
      </view>
    </view>

    <view class="feed-card__actions">
      <view class="feed-card__metrics">
        <view class="feed-card__metric">
          <CommunityCenterIcon
            :name="liked ? 'favorite-fill' : 'favorite'"
            class="feed-card__metric-icon feed-card__metric-icon--favorite"
          />
          <text class="feed-card__metric-text">{{ likeCount }}</text>
        </view>
        <view class="feed-card__metric">
          <CommunityCenterIcon name="chat" class="feed-card__metric-icon feed-card__metric-icon--chat" />
          <text class="feed-card__metric-text">{{ commentCount }}</text>
        </view>
      </view>

      <view class="feed-card__bookmark">
        <CommunityCenterIcon name="share" class="feed-card__bookmark-icon" />
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.feed-card {
  width: 100%;
  overflow: hidden;
  border-radius: 24rpx;
  background: #ffffff;
  box-shadow: 0 28rpx 60rpx rgba(0, 47, 167, 0.08);
  box-sizing: border-box;
}

.feed-card__header,
.feed-card__author,
.feed-card__actions,
.feed-card__metrics,
.feed-card__metric,
.feed-card__bookmark,
.feed-card__play-shell {
  display: flex;
  align-items: center;
}

.feed-card__header,
.feed-card__actions {
  justify-content: space-between;
}

.feed-card__header {
  padding: 24rpx 24rpx 18rpx;
}

.feed-card__author {
  gap: 16rpx;
}

.feed-card__avatar-wrap {
  position: relative;
  flex: none;
}

.feed-card__avatar {
  width: 96rpx;
  height: 96rpx;
  border-radius: 999rpx;
}

.feed-card__avatar--fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, rgba(50, 81, 197, 0.14), rgba(121, 223, 255, 0.12));

  text {
    font-size: 34rpx;
    font-weight: 900;
    color: #3251c5;
    line-height: 1;
  }
}

.feed-card__verified {
  position: absolute;
  right: -4rpx;
  bottom: -4rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36rpx;
  height: 36rpx;
  border: 4rpx solid #ffffff;
  border-radius: 999rpx;
  background: #3251c5;
}

.feed-card__verified-icon {
  width: 20rpx;
  height: 20rpx;
  color: #ffffff;
}

.feed-card__author-copy {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}

.feed-card__author-name {
  display: block;
  color: #2c2f30;
  font-family: var(--app-display-font, 'Avenir Next', 'PingFang SC', sans-serif);
  font-size: 28rpx;
  font-weight: 700;
  line-height: 1.2;
}

.feed-card__author-role {
  display: block;
  color: #3251c5;
  font-size: 16rpx;
  font-weight: 700;
  letter-spacing: 4rpx;
  text-transform: uppercase;
}

.feed-card__more,
.feed-card__bookmark {
  justify-content: center;
  width: 64rpx;
  height: 64rpx;
}

.feed-card__more-icon,
.feed-card__bookmark-icon,
.feed-card__metric-icon {
  width: 36rpx;
  height: 36rpx;
  color: #6b7280;
}

.feed-card__metric-icon--favorite {
  width: 34rpx;
  height: 34rpx;
  transform: scale(0.88);
}

.feed-card__metric-icon--chat {
  width: 34rpx;
  height: 34rpx;
  transform: scale(1.02);
}

/* #ifndef MP-WEIXIN */
.feed-card__metric-icon--favorite :deep(svg),
.feed-card__metric-icon--chat :deep(svg) {
  display: block;
  width: 100%;
  height: 100%;
}
/* #endif */

.feed-card__copy {
  padding: 0 24rpx 20rpx;
}

.feed-card__content {
  display: -webkit-box;
  overflow: hidden;
  color: #595c5d;
  font-size: 26rpx;
  line-height: 1.68;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
}

.feed-card__media {
  position: relative;
  overflow: hidden;
  background:
    radial-gradient(circle at 18% 18%, rgba(255, 255, 255, 0.2), transparent 24%),
    linear-gradient(160deg, #0f172a 0%, #17327f 58%, #3251c5 100%);
}

.feed-card__media--single {
  aspect-ratio: 4 / 3;
}

.feed-card__single-image {
  width: 100%;
  height: 100%;
}

.feed-card__play-shell {
  position: absolute;
  top: 50%;
  left: 50%;
  justify-content: center;
  width: 120rpx;
  height: 120rpx;
  border: 2rpx solid rgba(255, 255, 255, 0.3);
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(20rpx);
  transform: translate(-50%, -50%);
}

.feed-card__play-glyph {
  margin-left: 8rpx;
  color: #ffffff;
  font-size: 42rpx;
  line-height: 1;
}

.feed-card__media-grid {
  display: grid;
  gap: 8rpx;
  padding: 0 18rpx 18rpx;
  box-sizing: border-box;
}

.feed-card__media-grid--2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-auto-rows: 252rpx;
}

.feed-card__media-grid--3 {
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
  grid-template-areas:
    'lead side-top'
    'lead side-bottom';
  grid-auto-rows: 182rpx;
}

.feed-card__media-grid--4 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-auto-rows: 182rpx;
}

.feed-card__grid-cell {
  overflow: hidden;
  min-width: 0;
  border-radius: 16rpx;
}

.feed-card__grid-cell--3-1 {
  grid-area: lead;
}

.feed-card__grid-cell--3-2 {
  grid-area: side-top;
}

.feed-card__grid-cell--3-3 {
  grid-area: side-bottom;
}

.feed-card__grid-image {
  width: 100%;
  height: 100%;
}

.feed-card__actions {
  padding: 18rpx 24rpx 20rpx;
}

.feed-card__metrics {
  gap: 28rpx;
}

.feed-card__metric {
  gap: 10rpx;
}

.feed-card__metric-text {
  color: #6b7280;
  font-size: 24rpx;
  font-weight: 700;
}

.feed-card__metric-icon {
  width: 40rpx;
  height: 40rpx;
}

.feed-card--text .feed-card__copy {
  padding-bottom: 14rpx;
}

.feed-card--text .feed-card__content {
  -webkit-line-clamp: 5;
}

.feed-card--video .feed-card__media--single {
  min-height: 400rpx;
}

.feed-card--gallery .feed-card__content {
  -webkit-line-clamp: 3;
}
</style>

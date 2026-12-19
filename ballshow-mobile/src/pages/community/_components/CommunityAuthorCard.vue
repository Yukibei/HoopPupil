<script setup lang="ts">
interface Props {
  nickName: string
  avatar: string
  loading: boolean
  isOwnPost: boolean
  following: boolean
  followingCount: number
  followerCount: number
  togglingFollow: boolean
  canToggleFollow: boolean
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (event: 'toggle-follow'): void
}>()

const triggerToggleFollow = () => {
  emit('toggle-follow')
}
</script>

<template>
  <view class="author-card">
    <view class="author-card__identity">
      <image v-if="avatar" class="author-card__avatar" :src="avatar" mode="aspectFill" />
      <view v-else class="author-card__avatar author-card__avatar--placeholder">
        <text class="author-card__avatar-text">{{ (props.nickName || 'U').slice(0, 1) }}</text>
      </view>

      <view class="author-card__content">
        <text class="author-card__eyebrow">Author Line</text>
        <text class="author-card__name">{{ props.nickName }}</text>
        <text class="author-card__meta">
          {{
            props.loading
              ? '作者关系加载中...'
              : `关注 ${props.followingCount} · 粉丝 ${props.followerCount}`
          }}
        </text>
      </view>
    </view>

    <view class="author-card__action">
      <text v-if="props.isOwnPost" class="author-card__owner-tag">作者本人</text>
      <button
        v-else
        class="author-card__button"
        :class="{ 'author-card__button--active': props.following }"
        :disabled="!props.canToggleFollow"
        :loading="props.togglingFollow"
        @tap="triggerToggleFollow"
      >
        {{ props.following ? '已关注' : '关注作者' }}
      </button>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../post/_shared.scss' as post;

.author-card {
  @include post.soft-block(22rpx, 26rpx, var(--surface-card-soft, rgba(248, 250, 252, 0.84)));

  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18rpx;
  margin-top: 24rpx;
}

.author-card__identity {
  display: flex;
  align-items: center;
  gap: 16rpx;
  min-width: 0;
  flex: 1;
}

.author-card__avatar {
  width: 92rpx;
  height: 92rpx;
  flex-shrink: 0;
  border-radius: 28rpx;
  border: 2rpx solid var(--surface-card-border-soft, rgba(15, 23, 42, 0.06));
  background: var(--surface-card-tint, rgba(52, 120, 246, 0.08));
}

.author-card__avatar--placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
}

.author-card__avatar-text {
  font-size: 32rpx;
  font-weight: 700;
  color: var(--shell-accent, #3478f6);
}

.author-card__content {
  min-width: 0;
}

.author-card__eyebrow,
.author-card__name,
.author-card__meta,
.author-card__owner-tag {
  display: block;
}

.author-card__eyebrow {
  @include post.meta(18rpx);

  letter-spacing: 1rpx;
  text-transform: uppercase;
}

.author-card__name {
  margin-top: 10rpx;
  @include post.title(30rpx);
}

.author-card__meta {
  margin-top: 8rpx;
  @include post.meta();
}

.author-card__action {
  flex-shrink: 0;
}

.author-card__owner-tag {
  @include post.subtle-pill();
}

.author-card__button {
  @include post.primary-button(
    76rpx,
    var(--surface-card-tint, rgba(52, 120, 246, 0.08)),
    rgba(52, 120, 246, 0.12),
    var(--shell-accent, #3478f6),
    none
  );

  min-width: 156rpx;
  margin: 0;
  padding: 0 26rpx;
}

.author-card__button--active {
  border-color: transparent;
  background: var(--shell-accent, #3478f6);
  color: #ffffff;
  box-shadow: 0 10rpx 24rpx rgba(52, 120, 246, 0.18);
}

.author-card__button[disabled] {
  opacity: 0.42;
  box-shadow: none;
}
</style>

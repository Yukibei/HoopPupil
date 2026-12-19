<script setup lang="ts">
import { computed } from 'vue'
import { resolveDisplayImageUrl } from '../../../utils/media/display'

const props = defineProps<{
  avatar?: string
  title: string
  subtitle?: string
  content: string
  meta: string
  badge?: string
  actionText?: string
  actionLoading?: boolean
  dangerAction?: boolean
}>()

const resolvedAvatar = computed(() => resolveDisplayImageUrl(String(props.avatar || '').trim(), ''))

defineEmits<{
  (event: 'tap'): void
  (event: 'action'): void
}>()
</script>

<template>
  <view class="card" @tap="$emit('tap')">
    <view class="card__top">
      <view class="card__author">
        <image v-if="resolvedAvatar" class="card__avatar" :src="resolvedAvatar" mode="aspectFill" />
        <view v-else class="card__avatar card__avatar--placeholder">
          <text class="card__avatar-text">{{ props.title.slice(0, 1) }}</text>
        </view>
        <view class="card__title-wrap">
          <text class="card__title">{{ props.title }}</text>
          <text v-if="props.subtitle" class="card__subtitle">{{ props.subtitle }}</text>
        </view>
      </view>
      <text v-if="props.badge" class="card__badge">{{ props.badge }}</text>
    </view>

    <text class="card__content">{{ props.content }}</text>
    <text class="card__meta">{{ props.meta }}</text>

    <button
      v-if="props.actionText"
      class="card__button"
      :class="{ 'card__button--danger': props.dangerAction }"
      :loading="props.actionLoading"
      @tap.stop="$emit('action')"
    >
      {{ props.actionText }}
    </button>
  </view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.card {
  @include ios.surface-card();
  @include ios.press-feedback();

  padding: 24rpx;
}

.card__top,
.card__author {
  display: flex;
  align-items: center;
  gap: 14rpx;
}

.card__top {
  justify-content: space-between;
}

.card__avatar {
  width: 76rpx;
  height: 76rpx;
  border-radius: 999rpx;
  background: rgba(241, 245, 249, 0.92);
}

.card__avatar--placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(52, 120, 246, 0.08);
}

.card__avatar-text {
  font-size: 28rpx;
  font-weight: 700;
  color: var(--shell-accent, #0846ed);
}

.card__title-wrap,
.card__title,
.card__subtitle,
.card__content,
.card__meta {
  display: block;
}

.card__title-wrap {
  flex: 1;
  min-width: 0;
}

.card__title {
  @include ios.heading(26rpx);
}

.card__subtitle,
.card__meta {
  margin-top: 8rpx;
  font-size: 22rpx;
  color: var(--shell-text-muted, #6b7280);
}

.card__badge {
  @include ios.pill();
}

.card__content {
  @include ios.body(24rpx, var(--shell-text-strong, #111827));

  margin-top: 16rpx;
}

.card__button {
  @include ios.press-feedback();

  margin-top: 18rpx;
  border-radius: 999rpx;
  background: #3478f6;
  color: #ffffff;
  font-size: 22rpx;
  font-weight: 600;
}

.card__button--danger {
  background: rgba(220, 38, 38, 0.92);
}
</style>

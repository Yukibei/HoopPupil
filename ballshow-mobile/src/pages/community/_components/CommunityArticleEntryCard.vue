<script setup lang="ts">
defineProps<{
  eyebrow: string
  title: string
  subtitle: string
  metaLine: string
  coverImage: string
  tagList: string[]
}>()

defineEmits<{
  (event: 'select'): void
}>()
</script>

<template>
  <view class="article-card" @tap="$emit('select')">
    <image class="article-card__image" :src="coverImage" mode="aspectFill" />
    <text class="article-card__eyebrow">{{ eyebrow }}</text>
    <text class="article-card__title">{{ title }}</text>
    <text class="article-card__subtitle">{{ subtitle }}</text>
    <text class="article-card__meta">{{ metaLine }}</text>
    <view class="article-card__tags">
      <text v-for="tag in tagList.slice(0, 3)" :key="tag" class="article-card__tag">{{ tag }}</text>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.article-card {
  @include ios.surface-card();
  @include ios.press-feedback();

  margin-bottom: 14rpx;
  padding: 22rpx;
}

.article-card__image {
  width: 100%;
  height: 220rpx;
  border-radius: 22rpx;
  background: rgba(241, 245, 249, 0.9);
}

.article-card__eyebrow,
.article-card__title,
.article-card__subtitle,
.article-card__meta {
  display: block;
}

.article-card__eyebrow {
  @include ios.pill();

  margin-top: 16rpx;
  text-transform: uppercase;
}

.article-card__title {
  @include ios.heading(30rpx);

  margin-top: 14rpx;
}

.article-card__subtitle,
.article-card__meta {
  @include ios.body();

  margin-top: 12rpx;
}

.article-card__meta {
  color: var(--shell-text-muted, #6b7280);
}

.article-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
  margin-top: 16rpx;
}

.article-card__tag {
  @include ios.pill(rgba(15, 23, 42, 0.04), var(--shell-text-muted, #6b7280), rgba(15, 23, 42, 0.06));
}

@media (prefers-color-scheme: dark) {
  .article-card__tag {
    border-color: rgba(255, 255, 255, 0.08);
    background: rgba(255, 255, 255, 0.06);
  }
}
</style>

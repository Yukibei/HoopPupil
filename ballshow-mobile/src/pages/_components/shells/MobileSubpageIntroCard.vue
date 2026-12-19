<script setup lang="ts">
interface IntroStat {
  label: string
  value: string
}

withDefaults(defineProps<{
  eyebrow?: string
  title: string
  description: string
  stats?: IntroStat[]
}>(), {
  eyebrow: '',
  stats: () => []
})
</script>

<template>
  <view class="intro-card">
    <text v-if="eyebrow" class="intro-card__eyebrow">{{ eyebrow }}</text>
    <text class="intro-card__title">{{ title }}</text>
    <text class="intro-card__desc">{{ description }}</text>

    <view v-if="stats.length" class="intro-card__stats">
      <view v-for="item in stats" :key="item.label" class="intro-card__stat">
        <text class="intro-card__stat-label">{{ item.label }}</text>
        <text class="intro-card__stat-value">{{ item.value }}</text>
      </view>
    </view>

    <view v-if="$slots.actions" class="intro-card__actions">
      <slot name="actions" />
    </view>
  </view>
</template>

<style scoped lang="scss">
@use './_shell-base.scss' as shell;

.intro-card,
.intro-card__stats {
  display: flex;
}

.intro-card {
  @include shell.shell-card(30rpx);

  flex-direction: column;
  gap: 10rpx;
  padding: 28rpx;
  margin-bottom: 20rpx;
  background:
    radial-gradient(circle at top right, rgba(8, 70, 237, 0.1), transparent 34%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(248, 251, 255, 0.96) 100%);
}

.intro-card__eyebrow,
.intro-card__title,
.intro-card__desc,
.intro-card__stat-label,
.intro-card__stat-value {
  display: block;
}

.intro-card__eyebrow {
  @include shell.shell-pill();
}

.intro-card__title {
  font-size: 34rpx;
  font-weight: 800;
  line-height: 1.28;
  color: shell.$shell-text-strong;
}

.intro-card__desc {
  font-size: 24rpx;
  line-height: 1.65;
  color: shell.$shell-text-body;
}

.intro-card__stats {
  gap: 12rpx;
  margin-top: 8rpx;
}

.intro-card__stat {
  flex: 1;
  min-width: 0;
  padding: 18rpx 16rpx;
  border-radius: 22rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.05);
  background: rgba(241, 245, 249, 0.88);
}

.intro-card__stat-label {
  font-size: 20rpx;
  color: shell.$shell-text-muted;
}

.intro-card__stat-value {
  margin-top: 8rpx;
  font-size: 26rpx;
  font-weight: 700;
  line-height: 1.3;
  color: shell.$shell-text-strong;
}

.intro-card__actions {
  margin-top: 4rpx;
}
</style>

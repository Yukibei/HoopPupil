<script setup lang="ts">
import AppMaskIcon from '../../../components/icon/AppMaskIcon.vue'
import AppFloatingLayer from '../../../components/app-floating/AppFloatingLayer.vue'
/**
 * MobileListShell — 列表页壳层
 *
 * 适用于：收藏列表、帖子列表、关注列表、交易列表等
 * 特征：紧凑标题栏 + 可选筛选条 + 列表内容区
 */
withDefaults(defineProps<{
  title: string
  subtitle?: string
  showBack?: boolean
}>(), {
  subtitle: '',
  showBack: true
})

const emit = defineEmits<{
  back: []
}>()

const backIconSrc = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M15 18l-6-6 6-6" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>')}`

const goBack = () => {
  emit('back')
  uni.navigateBack({ delta: 1 })
}
</script>

<template>
  <view class="list-shell">
    <!-- 顶栏 -->
    <view class="list-shell__topbar">
      <view v-if="showBack" class="list-shell__back" @tap="goBack">
        <AppMaskIcon class="list-shell__back-icon" :src="backIconSrc" />
      </view>
      <view v-else class="list-shell__back-spacer" />

      <view class="list-shell__title-group">
        <text class="list-shell__title">{{ title }}</text>
        <text v-if="subtitle" class="list-shell__subtitle">{{ subtitle }}</text>
      </view>

      <view class="list-shell__actions">
        <slot name="actions" />
      </view>
    </view>

    <!-- 筛选区 -->
    <view v-if="$slots.filters" class="list-shell__filters">
      <slot name="filters" />
    </view>

    <!-- 内容区 -->
    <view class="list-shell__content">
      <slot />
    </view>
    <AppFloatingLayer />
  </view>
</template>

<style scoped lang="scss">
@use './_shell-base.scss' as shell;

.list-shell {
  @include shell.shell-page(40rpx);
}

.list-shell__topbar {
  @include shell.shell-topbar();
}

.list-shell__back {
  @include shell.shell-topbar-action();
}

.list-shell__back-spacer {
  width: 72rpx;
}

.list-shell__back-icon {
  @include shell.shell-back-icon();
}

.list-shell__title-group {
  flex: 1;
  min-width: 0;
  text-align: center;
}

.list-shell__title {
  @include shell.shell-topbar-title();

  display: block;
}

.list-shell__subtitle {
  display: block;
  margin-top: 4rpx;
  font-size: 20rpx;
  color: shell.$shell-text-muted;
}

.list-shell__actions {
  display: flex;
  align-items: center;
  gap: 12rpx;
  min-width: 72rpx;
  justify-content: flex-end;
}

.list-shell__filters {
  display: flex;
  align-items: center;
  gap: 12rpx;
  padding: 16rpx var(--app-page-edge-x, 28rpx);
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;

  &::-webkit-scrollbar {
    display: none;
  }
}

.list-shell__content {
  @include shell.shell-content();

  padding-top: 8rpx;
  padding-bottom: 40rpx;
}
</style>

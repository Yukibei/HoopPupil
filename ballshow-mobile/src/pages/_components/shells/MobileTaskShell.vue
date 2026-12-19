<script setup lang="ts">
import AppMaskIcon from '../../../components/icon/AppMaskIcon.vue'
import AppFloatingLayer from '../../../components/app-floating/AppFloatingLayer.vue'
/**
 * MobileTaskShell — 聚焦任务壳层
 *
 * 适用于：聊天详情、商品发布、AI鉴定、退款、文章详情等
 * 特征：自定义顶栏 + 主任务区 + 可选底部操作栏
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
  <view class="task-shell">
    <!-- 顶栏 -->
    <view class="task-shell__topbar">
      <view v-if="showBack" class="task-shell__back" @tap="goBack">
        <AppMaskIcon class="task-shell__back-icon" :src="backIconSrc" />
      </view>
      <view v-else class="task-shell__back-spacer" />

      <view class="task-shell__identity">
        <text class="task-shell__title">{{ title }}</text>
        <text v-if="subtitle" class="task-shell__subtitle">{{ subtitle }}</text>
      </view>

      <view class="task-shell__actions">
        <slot name="actions" />
      </view>
    </view>

    <!-- 主任务区 -->
    <view class="task-shell__body">
      <slot />
    </view>

    <!-- 底部操作栏 -->
    <view v-if="$slots.footer" class="task-shell__footer">
      <slot name="footer" />
    </view>
    <AppFloatingLayer />
  </view>
</template>

<style scoped lang="scss">
@use './_shell-base.scss' as shell;

.task-shell {
  @include shell.shell-page(0rpx);

  display: flex;
  flex-direction: column;
}

.task-shell__topbar {
  @include shell.shell-topbar();

  flex-shrink: 0;
}

.task-shell__back {
  @include shell.shell-topbar-action();
}

.task-shell__back-spacer {
  width: 72rpx;
}

.task-shell__back-icon {
  @include shell.shell-back-icon();
}

.task-shell__identity {
  flex: 1;
  min-width: 0;
  text-align: center;
}

.task-shell__title {
  @include shell.shell-topbar-title();

  display: block;
}

.task-shell__subtitle {
  display: block;
  margin-top: 4rpx;
  font-size: 20rpx;
  color: shell.$shell-text-muted;
}

.task-shell__actions {
  display: flex;
  align-items: center;
  gap: 12rpx;
  min-width: 72rpx;
  justify-content: flex-end;
}

.task-shell__body {
  flex: 1;
  min-height: 0;
  padding: 16rpx var(--app-page-edge-x, 28rpx) 28rpx;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.task-shell__footer {
  flex-shrink: 0;
  padding: 16rpx var(--app-page-edge-x, 28rpx) calc(16rpx + env(safe-area-inset-bottom));
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(28rpx);
  border-top: 2rpx solid rgba(15, 23, 42, 0.04);
}
</style>

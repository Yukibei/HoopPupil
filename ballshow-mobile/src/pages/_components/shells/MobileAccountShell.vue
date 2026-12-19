<script setup lang="ts">
import AppMaskIcon from '../../../components/icon/AppMaskIcon.vue'
import AppFloatingLayer from '../../../components/app-floating/AppFloatingLayer.vue'
/**
 * MobileAccountShell — 账户设置壳层
 *
 * 适用于：设置页、编辑资料、登录、注册
 * 特征：品牌感顶部 + 分组卡片布局 + 信任/秩序感
 */
withDefaults(defineProps<{
  title: string
  showBack?: boolean
  variant?: 'settings' | 'auth'
}>(), {
  showBack: true,
  variant: 'settings'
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
  <view class="account-shell" :class="`account-shell--${variant}`">
    <!-- 设置模式顶栏 -->
    <view v-if="variant === 'settings'" class="account-shell__topbar">
      <view v-if="showBack" class="account-shell__back" @tap="goBack">
        <AppMaskIcon class="account-shell__back-icon" :src="backIconSrc" />
      </view>
      <view v-else class="account-shell__back-spacer" />

      <text class="account-shell__title">{{ title }}</text>

      <view class="account-shell__actions">
        <slot name="actions" />
      </view>
    </view>

    <!-- 认证模式（无顶栏，全屏沉浸） -->
    <view v-if="variant === 'auth'" class="account-shell__auth-glow" />

    <!-- 内容区 -->
    <view class="account-shell__content">
      <slot />
    </view>
    <AppFloatingLayer />
  </view>
</template>

<style scoped lang="scss">
@use './_shell-base.scss' as shell;

.account-shell {
  @include shell.shell-page(60rpx);
}

// --- 设置模式 ---

.account-shell--settings {
  background:
    radial-gradient(circle at top left, rgba(133, 154, 255, 0.1), transparent 24%),
    linear-gradient(180deg, #f8fafd 0%, #f2f4f8 100%);
}

.account-shell__topbar {
  @include shell.shell-topbar();
}

.account-shell__back {
  @include shell.shell-topbar-action();
}

.account-shell__back-spacer {
  width: 72rpx;
}

.account-shell__back-icon {
  @include shell.shell-back-icon();
  transform: translateY(-4rpx);
}

.account-shell__title {
  @include shell.shell-topbar-title();

  flex: 1;
  text-align: center;
}

.account-shell__actions {
  min-width: 72rpx;
  display: flex;
  justify-content: flex-end;
}

// --- 认证模式 ---

.account-shell--auth {
  position: relative;
  overflow: hidden;
  background:
    radial-gradient(circle at 30% 20%, rgba(8, 70, 237, 0.12), transparent 40%),
    radial-gradient(circle at 70% 10%, rgba(121, 223, 255, 0.1), transparent 30%),
    linear-gradient(180deg, #f0f4ff 0%, #f8fafd 40%, #ffffff 100%);
}

.account-shell__auth-glow {
  position: absolute;
  top: -80rpx;
  left: 50%;
  transform: translateX(-50%);
  width: 500rpx;
  height: 500rpx;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(8, 70, 237, 0.08) 0%, transparent 70%);
  pointer-events: none;
}

// --- 内容区 ---

.account-shell__content {
  @include shell.shell-content();

  padding-top: 12rpx;
}

.account-shell--settings .account-shell__content {
  padding-top: 34rpx;
}

/* #ifdef APP-PLUS */
.account-shell__topbar {
  padding-left: 24rpx;
  padding-right: calc(24rpx + var(--app-safe-topbar-right-offset));
}

.account-shell__back {
  width: 72rpx;
  height: 72rpx;
  transform: translateY(-6rpx);
}

.account-shell__title {
  transform: translateY(-6rpx);
}

.account-shell__actions {
  padding-right: 6rpx;
}

.account-shell--settings .account-shell__content {
  padding-top: 66rpx;
}
/* #endif */
</style>

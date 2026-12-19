<script setup lang="ts">
withDefaults(defineProps<{
  visible?: boolean
  variant?: 'page' | 'overlay'
}>(), {
  visible: true,
  variant: 'page'
})

const launchScreenPage = '/static/brand/launch-screen-page.png'
</script>

<template>
  <view
    class="brand-launch"
    :class="[
      `brand-launch--${variant}`,
      { 'brand-launch--hidden': !visible }
    ]"
  >
    <image class="brand-launch__background" :src="launchScreenPage" mode="aspectFill" />
  </view>
</template>

<style scoped lang="scss">
.brand-launch {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  padding:
    calc(80rpx + env(safe-area-inset-top))
    48rpx
    calc(80rpx + env(safe-area-inset-bottom));
  background: #f5f6f7;
  opacity: 1;
  visibility: visible;
  transition:
    opacity 180ms linear,
    visibility 180ms linear;
}

.brand-launch__background {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.brand-launch--overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
}

.brand-launch--hidden {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}
</style>

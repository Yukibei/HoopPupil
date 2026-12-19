<script setup lang="ts">
import { computed } from 'vue'
import AppMaskIcon from '../../../components/icon/AppMaskIcon.vue'
import { resolveRuntimePlatform } from '../../../utils/platform'

const props = withDefaults(defineProps<{
  name: 'user' | 'lock' | 'shield' | 'captcha' | 'eye' | 'eye-off'
  size?: string
}>(), {
  size: ''
})

const isMpWeixin = resolveRuntimePlatform() === 'mp-weixin'

const svgToDataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

const iconSrcMap = {
  user: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 19a8 8 0 1 1 16 0" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="8" r="3.5" stroke-width="1.8"/></svg>`),
  lock: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="5" y="10" width="14" height="10" rx="3" stroke-width="1.8"/><path d="M8 10V8a4 4 0 0 1 8 0v2" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  shield: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3.5L4.5 7v4.5c0 4.7 3.2 9.1 7.5 10 4.3-.9 7.5-5.3 7.5-10V7L12 3.5Z" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 12l2 2 4-4" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  captcha: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="4.5" y="5" width="15" height="14" rx="3" stroke-width="1.8"/><path d="M8 10h8M8 14h4" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  eye: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M2.6 12S6.4 5.5 12 5.5 21.4 12 21.4 12 17.6 18.5 12 18.5 2.6 12 2.6 12Z" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.8" stroke-width="1.8"/></svg>`),
  'eye-off': svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3.4 3.4 20.6 20.6" stroke-width="1.8" stroke-linecap="round"/><path d="M9.9 6.1A9.8 9.8 0 0 1 12 5.5c5.6 0 9.4 6.5 9.4 6.5a15.4 15.4 0 0 1-2.8 3.4" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.3 8.2A15.5 15.5 0 0 0 2.6 12s3.8 6.5 9.4 6.5a9.8 9.8 0 0 0 3.1-.5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.6 10.6A2.8 2.8 0 0 0 13.4 13.4" stroke-width="1.8" stroke-linecap="round"/></svg>`)
} as const

const iconInlineStyle = computed(() => {
  const size = props.size || (isMpWeixin ? '34rpx' : '')
  if (!size) {
    return undefined
  }

  return {
    width: size,
    height: size
  }
})
</script>

<template>
  <view
    v-if="props.name === 'user'"
    class="auth-field-icon auth-field-icon--user"
    :style="iconInlineStyle"
  >
    <view class="auth-field-icon__user-head" />
    <view class="auth-field-icon__user-body" />
  </view>

  <AppMaskIcon
    v-else
    class="auth-field-icon"
    :src="iconSrcMap[props.name]"
    :size="props.size || (isMpWeixin ? '34rpx' : '')"
  />
</template>

<style scoped lang="scss">
.auth-field-icon {
  width: 100%;
  height: 100%;
  color: currentColor;
}

.auth-field-icon--user {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8%;
}

.auth-field-icon__user-head,
.auth-field-icon__user-body {
  flex-shrink: 0;
  background: currentColor;
}

.auth-field-icon__user-head {
  width: 42%;
  height: 42%;
  border-radius: 999rpx;
}

.auth-field-icon__user-body {
  width: 76%;
  height: 28%;
  border-radius: 999rpx 999rpx 40% 40%;
}
</style>

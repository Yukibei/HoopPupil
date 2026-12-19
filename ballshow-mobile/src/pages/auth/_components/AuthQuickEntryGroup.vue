<script setup lang="ts">
import AppMaskIcon from '../../../components/icon/AppMaskIcon.vue'
import type { AuthQuickEntry, AuthQuickEntryKey } from '../content'

const props = defineProps<{
  entries: AuthQuickEntry[]
  title?: string
}>()

defineEmits<{
  select: [key: AuthQuickEntryKey]
}>()

const svgToDataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

const iconSrcMap = {
  wechat: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14.4 5.8c3.7 0 6.6 2.3 6.6 5.2s-2.9 5.2-6.6 5.2c-.7 0-1.4-.1-2-.3l-2.7 1 .9-2.2A4.8 4.8 0 0 1 7.8 11c0-2.9 2.9-5.2 6.6-5.2Z" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.6 8.3C6.2 8.7 3.8 10.8 3.8 13.4c0 1.6.9 3 2.4 3.9l-.7 1.9 2.4-.8" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12.3" cy="10.9" r=".8" fill="currentColor" stroke="none"/><circle cx="15.8" cy="10.9" r=".8" fill="currentColor" stroke="none"/><circle cx="8.1" cy="13.3" r=".8" fill="currentColor" stroke="none"/><circle cx="11.1" cy="13.3" r=".8" fill="currentColor" stroke="none"/></svg>`),
  phone: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="7.2" y="3.5" width="9.6" height="17" rx="2.8" stroke-width="1.8"/><path d="M10.2 6.4h3.6" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="17.2" r=".9" fill="currentColor" stroke="none"/></svg>`),
  user: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="8.2" r="3.1" stroke-width="1.8"/><path d="M5.4 18.2A7.6 7.6 0 0 1 12 14.6a7.6 7.6 0 0 1 6.6 3.6" stroke-width="1.8" stroke-linecap="round"/></svg>`)
} as const

const resolveIconKey = (icon: AuthQuickEntry['icon']) => {
  if (icon === 'wechat' || icon === 'phone') {
    return icon
  }

  return 'user'
}
</script>

<template>
  <view class="auth-quick">
    <text class="auth-quick__title">{{ props.title || '其他方式' }}</text>

    <view class="auth-quick__grid">
      <view
        v-for="item in props.entries"
        :key="item.key"
        class="auth-quick__button"
        @tap="$emit('select', item.key)"
      >
        <AppMaskIcon
          class="auth-quick__icon"
          :src="iconSrcMap[resolveIconKey(item.icon)]"
        />

        <text class="auth-quick__label">{{ item.label }}</text>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.auth-quick {
  margin-top: 20rpx;
  padding-top: 18rpx;
  border-top: 2rpx solid rgba(15, 23, 42, 0.06);
}

.auth-quick__title,
.auth-quick__label {
  display: block;
}

.auth-quick__title {
  text-align: center;
  font-size: 18rpx;
  font-weight: 700;
  letter-spacing: 1rpx;
  color: rgba(100, 116, 139, 0.88);
}

.auth-quick__grid {
  display: flex;
  justify-content: center;
  gap: 44rpx;
  margin-top: 18rpx;
}

.auth-quick__button {
  @include ios.press-feedback();

  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  min-width: 72rpx;
  padding: 0;
}

.auth-quick__icon {
  width: 40rpx;
  height: 40rpx;
  color: #0846ed;
}

.auth-quick__label {
  font-size: 20rpx;
  font-weight: 700;
  color: #64748b;
}
</style>

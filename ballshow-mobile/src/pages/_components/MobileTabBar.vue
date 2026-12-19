<script setup lang="ts">
import { computed, watch } from 'vue'
import AppMaskIcon from '../../components/icon/AppMaskIcon.vue'
import AppFloatingLayer from '../../components/app-floating/AppFloatingLayer.vue'
import { useChatCallController } from '../../hooks/message/useChatCallController'
import { useAuthStore, type AppTabKey } from '../../store/auth'
import { AI_PAGE_ROUTES, COMMUNITY_PAGE_ROUTES } from '../../utils/pageRoutes'

interface TabItem {
  key: 'home' | 'training' | 'message' | 'community' | 'mine'
  label: string
  path: string
}

const authStore = useAuthStore()
const { ensureReady: ensureCallReady } = useChatCallController()
const svgToDataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

const iconSrcMap: Record<TabItem['key'], string> = {
  home: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4.8 10.4 12 4.8l7.2 5.6v8.1a1.6 1.6 0 0 1-1.6 1.6H6.4a1.6 1.6 0 0 1-1.6-1.6v-8.1Z" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.6 20v-5.6h4.8V20" stroke-width="1.8" stroke-linejoin="round"/></svg>`),
  training: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="6.1" r="2.2" stroke-width="1.8"/><path d="M12 8.8v5.2M12 10.6l-4.1 2.5M12 10.6l4.1 2.5M12 14l-3.1 5M12 14l3.1 5" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  message: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5.6 7.4A2.4 2.4 0 0 1 8 5h8a2.4 2.4 0 0 1 2.4 2.4v5.1A2.4 2.4 0 0 1 16 14.9h-3.5L8 18.2v-3.3h0A2.4 2.4 0 0 1 5.6 12.5V7.4Z" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.4 9.4h5.2M9.4 12h3.4" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  community: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="8.3" cy="9" r="2.5" stroke-width="1.7"/><circle cx="15.8" cy="9.7" r="2.1" stroke-width="1.7"/><path d="M4.9 18.1c.8-2.3 2.8-3.6 5.2-3.6 2.5 0 4.4 1.3 5.2 3.6" stroke-width="1.7" stroke-linecap="round"/><path d="M14.1 17.9c.5-1.5 1.7-2.4 3.3-2.4.9 0 1.6.2 2.2.7" stroke-width="1.7" stroke-linecap="round"/></svg>`),
  mine: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="8.2" r="3.1" stroke-width="1.8"/><path d="M5.4 18.2A7.6 7.6 0 0 1 12 14.6a7.6 7.6 0 0 1 6.6 3.6" stroke-width="1.8" stroke-linecap="round"/></svg>`)
}

const tabs: TabItem[] = [
  {
    key: 'home',
    label: '首页',
    path: '/pages/index/index'
  },
  {
    key: 'training',
    label: '训练',
    path: AI_PAGE_ROUTES.center
  },
  {
    key: 'message',
    label: '消息',
    path: '/pages/message/index'
  },
  {
    key: 'community',
    label: '社区',
    path: COMMUNITY_PAGE_ROUTES.center
  },
  {
    key: 'mine',
    label: '我的',
    path: '/pages/mine/index'
  }
]

const resolveActiveTab = (tab: AppTabKey): TabItem['key'] => {
  if (tab === 'training' || tab === 'ai') {
    return 'training'
  }

  if (tab === 'message') {
    return 'message'
  }

  if (tab === 'community') {
    return 'community'
  }

  if (tab === 'basketball') {
    return 'home'
  }

  if (tab === 'mine') {
    return 'mine'
  }

  return 'home'
}

const activeTab = computed(() => resolveActiveTab(authStore.activeTab))

watch(
  () => authStore.isLoggedIn,
  (loggedIn) => {
    if (loggedIn) {
      ensureCallReady()
    }
  },
  { immediate: true }
)

const switchTab = (tab: TabItem) => {
  if (activeTab.value === tab.key) {
    return
  }

  authStore.switchTab(tab.key, tab.path)
}
</script>

<template>
  <view class="tabbar">
    <AppFloatingLayer />

    <view class="tabbar__panel">
      <view
        v-for="tab in tabs"
        :key="tab.key"
        class="tabbar__item"
        :class="{ 'tabbar__item--active': activeTab === tab.key }"
        @tap="switchTab(tab)"
      >
        <view class="tabbar__item-core">
          <view class="tabbar__icon-shell">
            <AppMaskIcon class="tabbar__icon" :src="iconSrcMap[tab.key]" />
          </view>

          <text class="tabbar__label">{{ tab.label }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use './mobile-ios.scss' as ios;

.tabbar,
.tabbar__panel,
.tabbar__item,
.tabbar__item-core,
.tabbar__icon-shell {
  display: flex;
  align-items: center;
}

.tabbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: calc(24rpx + env(safe-area-inset-bottom));
  z-index: 80;
  justify-content: center;
  pointer-events: none;
}

.tabbar__panel {
  width: calc(100% - 40rpx);
  max-width: 690rpx;
  justify-content: space-between;
  gap: 10rpx;
  padding: 12rpx;
  border: 2rpx solid rgba(255, 255, 255, 0.52);
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.8);
  box-shadow: 0 24rpx 44rpx rgba(15, 23, 42, 0.08);
  backdrop-filter: blur(28rpx);
  pointer-events: auto;
}

.tabbar__item {
  flex: 1;
  min-width: 0;
  justify-content: center;
  transition: flex 260ms ease;
  @include ios.press-feedback();
}

.tabbar__item--active {
  flex: 1.28;
}

.tabbar__item-core {
  width: 100%;
  min-width: 0;
  min-height: 82rpx;
  justify-content: center;
  gap: 0;
  padding: 0 16rpx;
  border-radius: 999rpx;
  transition:
    background 260ms ease,
    box-shadow 260ms ease,
    gap 260ms ease,
    padding 260ms ease;
}

.tabbar__item--active .tabbar__item-core {
  gap: 14rpx;
  padding: 0 30rpx;
  background: linear-gradient(180deg, #0846ed 0%, #003cd3 100%);
  box-shadow: 0 16rpx 30rpx rgba(8, 70, 237, 0.24);
}

.tabbar__icon-shell,
.tabbar__label {
  flex-shrink: 0;
}

.tabbar__icon-shell {
  justify-content: center;
  width: 48rpx;
  height: 48rpx;
  border-radius: 999rpx;
  background: rgba(8, 70, 237, 0.08);
  transition:
    background 260ms ease,
    color 260ms ease,
    transform 260ms ease;
  color: rgba(8, 70, 237, 0.76);
}

.tabbar__icon {
  width: 26rpx;
  height: 26rpx;
}

.tabbar__label {
  max-width: 0;
  overflow: hidden;
  white-space: nowrap;
  opacity: 0;
  transform: translateX(-8rpx);
  font-size: 22rpx;
  font-weight: 700;
  color: #ffffff;
  transition:
    max-width 260ms ease,
    opacity 220ms ease,
    transform 260ms ease;
}

.tabbar__item--active .tabbar__icon-shell {
  background: rgba(255, 255, 255, 0.16);
  color: #ffffff;
  transform: scale(1.02);
}

.tabbar__item--active .tabbar__label {
  max-width: 128rpx;
  opacity: 1;
  transform: translateX(0);
}
</style>

<template>
  <div class="dock-wrapper">
    <div class="dock-panel" ref="dockRef">
      <button
        type="button"
        v-for="(item, index) in dockItems"
        :key="index"
        class="dock-item"
        @click="handleClick(item)"
      >
        <div class="dock-icon">
          <el-icon :size="20">
            <component :is="item.icon" />
          </el-icon>
        </div>
        <div class="dock-label">{{ item.label }}</div>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { Search, FullScreen, Sunny, Moon, Setting, User, SwitchButton } from '@element-plus/icons-vue'
import useSettingsStore from '@/store/modules/settings'
import useUserStore from '@/store/modules/user'
import { useRouter } from 'vue-router'
import { confirmLogout } from '@/utils/logout-confirm'

const settingsStore = useSettingsStore()
const userStore = useUserStore()
const router = useRouter()

const dockRef = ref(null)

const dockItems = computed(() => [
  { icon: FullScreen, label: '全屏', action: 'fullscreen' },
  { icon: settingsStore.isDark ? Sunny : Moon, label: '主题', action: 'theme' },
  { icon: User, label: '个人中心', action: 'profile' },
  { icon: Setting, label: '布局设置', action: 'layout' },
  { icon: SwitchButton, label: '退出登录', action: 'logout' }
])

function handleClick(item) {
  switch (item.action) {
    case 'fullscreen':
      toggleFullScreen()
      break
    case 'theme':
      toggleTheme()
      break
    case 'layout':
      emit('setLayout')
      break
    case 'profile':
      router.push({ name: 'Profile' })
      break
    case 'logout':
      handleLogout()
      break
  }
}

function toggleFullScreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen()
  } else {
    if (document.exitFullscreen) {
      document.exitFullscreen()
    }
  }
}

function toggleTheme() {
  const nextDark = !settingsStore.isDark
  settingsStore.setDarkMode(nextDark)
  settingsStore.sideTheme = nextDark ? 'theme-dark' : 'theme-light'
}

function handleLogout() {
  confirmLogout(() => userStore.logOut())
}

const emit = defineEmits(['setLayout'])
</script>

<style lang="scss" scoped>
.dock-wrapper {
  display: inline-flex;
}

.dock-panel {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
  padding: 10px;
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  min-width: 140px;
}

.dock-item {
  border: 0;
  background: transparent;
  font: inherit;
  text-align: left;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  height: 38px;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.25s ease;
  color: var(--bs-text-secondary);
  padding: 0 10px;

  &:hover {
    background: rgba(255, 255, 255, 0.12);
    color: var(--bs-primary);
  }

  &:active {
    transform: scale(0.98);
  }

  &:focus-visible {
    outline: 2px solid var(--bs-primary);
    outline-offset: -2px;
  }
}

.dock-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.2s ease;

  :deep(.el-icon) {
    font-size: 20px;
  }
}

.dock-label {
  font-size: 12px;
  color: var(--bs-text-primary);
  line-height: 1;
}
</style>

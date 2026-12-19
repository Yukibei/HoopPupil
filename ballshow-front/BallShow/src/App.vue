<template>
  <router-view />
  <GlobalChatCallDialog />
</template>

<script setup>
import { watch, onBeforeMount } from 'vue'
import { ElNotification } from '@/utils/element-message'
import GlobalChatCallDialog from '@/components/community/GlobalChatCallDialog.vue'
import useSettingsStore from '@/store/modules/settings'
import { handleThemeStyle } from '@/utils/theme'

const settingsStore = useSettingsStore()

function syncThemeClasses() {
  const isDarkMode = settingsStore.isDark
  const themeClass = isDarkMode ? 'theme-dark' : 'theme-light'
  const modeClass = isDarkMode ? 'dark' : 'light'

  if (settingsStore.sideTheme !== themeClass) {
    settingsStore.sideTheme = themeClass
  }

  ;[document.documentElement, document.body].forEach((element) => {
    if (!element) {
      return
    }
    element.classList.remove('theme-dark', 'theme-light', 'dark', 'light')
    element.classList.add(themeClass, modeClass)
  })
}

onBeforeMount(() => {
  window.__elNotification = ElNotification
  handleThemeStyle(settingsStore.theme)
  syncThemeClasses()
})

watch(
  () => settingsStore.isDark,
  () => {
    syncThemeClasses()
  },
  { immediate: true }
)
</script>

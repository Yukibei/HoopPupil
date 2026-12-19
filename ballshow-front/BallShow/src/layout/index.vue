<template>
  <div class="workspace-shell" :class="{ 'workspace-shell--hub': isHub, 'workspace-shell--home': isHome, 'workspace-shell--immersive': !isHub, 'workspace-shell--analysis': isAnalysis, 'workspace-shell--assistant': isAssistant, 'workspace-shell--directory-open': isAnalysis && directoryOpen }" :style="{ '--current-color': settingsStore.theme }">
    <a class="workspace-skip" href="#workspace-content">跳到页面内容</a>
    <WorkspaceRail v-if="isHub" @set-layout="openSettings" />
    <WorkspaceThemeNavigation v-else-if="isAnalysis" v-show="directoryOpen" />
    <main id="workspace-content" ref="viewport" class="workspace-viewport" tabindex="-1">
      <WorkspaceHeader v-if="isHub && !isHome" @set-layout="openSettings" />
      <AppMain />
    </main>
    <FloatingNavigation v-if="!isHub && !route.meta.hideFloatingNavigation" :directory-available="isAnalysis && width > 960" :directory-open="directoryOpen" @toggle-directory="directoryOpen = !directoryOpen" />
    <AgentExecutorRoot />
    <FloatingAiChatRoot v-if="!route.meta.hideFloatingAiChat" />
    <Settings ref="settingsRef" />
  </div>
</template>

<script setup>
import { computed, nextTick, provide, ref, watch, watchEffect } from 'vue'
import { useWindowSize } from '@vueuse/core'
import { useRoute } from 'vue-router'
import AgentExecutorRoot from '@/components/ai-agent/AgentExecutorRoot.vue'
import FloatingAiChatRoot from '@/components/ai-chat/FloatingAiChatRoot.vue'
import AppMain from './components/AppMain.vue'
import Settings from './workspace/WorkspacePreferences.vue'
import WorkspaceHeader from './workspace/WorkspaceHeader.vue'
import WorkspaceRail from './workspace/WorkspaceRail.vue'
import FloatingNavigation from './workspace/FloatingNavigation.vue'
import WorkspaceThemeNavigation from './workspace/WorkspaceThemeNavigation.vue'
import { getWorkspaceGroup } from '@/workspace/navigation'
import useAppStore from '@/store/modules/app'
import useSettingsStore from '@/store/modules/settings'
import { useWorkspaceMessages } from './workspace/account/useWorkspaceMessages'
import './workspace/workspace.css'
import '@/workspace/analysis/theme.css'

provide('workspaceMessages', useWorkspaceMessages())
provide('openWorkspaceSettings', openSettings)
const route = useRoute()
const isHome = computed(() => route.path === '/index')
const isHub = computed(() => isHome.value || route.path === '/apps')
const isAnalysis = computed(() => !isHub.value && getWorkspaceGroup(route.path)?.id === 'analysis')
const isAssistant = computed(() => !isHub.value && getWorkspaceGroup(route.path)?.id === 'assistant')
const settingsStore = useSettingsStore()
const appStore = useAppStore()
const viewport = ref(null)
const settingsRef = ref(null)
const directoryOpen = ref(true)
const { width } = useWindowSize()

watchEffect(() => appStore.toggleDevice(width.value < 992 ? 'mobile' : 'desktop'))
watch(() => route.path === '/apps' ? route.fullPath : route.path, async () => {
  await nextTick()
  viewport.value?.querySelector('.app-main')?.scrollTo({ top: 0, left: 0 })
})

function openSettings() {
  settingsRef.value?.openSetting()
}
</script>

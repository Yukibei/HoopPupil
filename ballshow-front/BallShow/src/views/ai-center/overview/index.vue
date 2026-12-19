<template>
  <div class="ai-overview-page" :class="{ 'ai-overview-page--dark': isDarkTheme }">
    <OverviewHeroPanel :actions="overviewHeroActions" @select="go" />
    <OverviewEntryBoard :groups="overviewShowcaseGroups" @select="go" />
    <OverviewRoutePanel :scenes="overviewScenes" @select="go" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import useSettingsStore from '@/store/modules/settings'
import OverviewEntryBoard from './components/OverviewEntryBoard.vue'
import OverviewHeroPanel from './components/OverviewHeroPanel.vue'
import OverviewRoutePanel from './components/OverviewRoutePanel.vue'
import {
  overviewHeroActions,
  overviewScenes,
  overviewShowcaseGroups,
} from './overviewContent'

const router = useRouter()
const settingsStore = useSettingsStore()
const isDarkTheme = computed(() => settingsStore.isDark || settingsStore.sideTheme === 'theme-dark')
const OVERVIEW_MENU_PATH = '/ai-center/overview'
const overviewHiddenEntryPaths = new Set([
  '/ai-pose/match',
  '/ai-pose/scout',
  '/ai-pose/training',
])

function go(path: string) {
  if (!path) return
  if (overviewHiddenEntryPaths.has(path)) {
    router.push({
      path,
      query: {
        menuHighlight: OVERVIEW_MENU_PATH,
      },
    })
    return
  }
  router.push(path)
}
</script>

<style scoped lang="scss">
.ai-overview-page {
  display: grid;
  gap: 20px;
  padding: 20px;
  min-height: calc(100vh - 84px);
  background:
    radial-gradient(circle at 8% 12%, rgba(37, 99, 235, 0.12), transparent 24%),
    radial-gradient(circle at 88% 10%, rgba(245, 158, 11, 0.12), transparent 22%),
    linear-gradient(180deg, rgba(248, 250, 255, 0.98), rgba(242, 246, 252, 0.98));
}

.ai-overview-page--dark {
  background:
    radial-gradient(circle at 8% 12%, rgba(255, 77, 77, 0.14), transparent 24%),
    radial-gradient(circle at 88% 10%, rgba(255, 77, 77, 0.1), transparent 22%),
    linear-gradient(180deg, #141419, #0d0d11 52%, #09090c);
}

@media (max-width: 720px) {
  .ai-overview-page {
    padding: 14px;
  }
}
</style>

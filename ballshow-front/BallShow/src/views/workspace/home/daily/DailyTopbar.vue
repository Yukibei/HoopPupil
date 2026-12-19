<script setup lang="ts">
import { inject } from 'vue'
import { Basketball, Refresh } from '@element-plus/icons-vue'
import WorkspaceSearch from '../../../../layout/workspace/WorkspaceSearch.vue'
import WorkspaceAccountMenu from '../../../../layout/workspace/account/WorkspaceAccountMenu.vue'

defineProps<{ refreshing: boolean }>()
defineEmits<{ refresh: [] }>()
const openSettings = inject<() => void>('openWorkspaceSettings')
</script>

<template>
  <div class="daily-topbar__actions">
    <WorkspaceSearch pill />
    <button class="daily-refresh" type="button" :disabled="refreshing" :aria-busy="refreshing" aria-label="刷新概览数据" title="刷新概览数据" @click="$emit('refresh')"><Refresh /></button>
    <router-link to="/ai-pose/training" class="daily-upgrade"><Basketball /><span>开始训练</span></router-link>
    <div class="daily-me-top"><WorkspaceAccountMenu @set-layout="openSettings?.()" /></div>
  </div>
</template>

<style scoped>
.daily-topbar__actions { display: flex; align-items: center; gap: .5rem; flex-shrink: 0; }
.daily-topbar__actions svg { width: 1.25rem; height: 1.25rem; }
.daily-topbar__actions :deep(.workspace-search) { width: 14rem; }
.daily-refresh { display: grid; place-items: center; width: 2.5rem; height: 2.5rem; padding: 0; border: 0; border-radius: 50%; background: transparent; color: #7f848c; cursor: pointer; }
.daily-refresh:hover { background: #e6eef4; }
.daily-refresh:disabled { opacity: .35; cursor: wait; }
.daily-upgrade { display: flex; align-items: center; gap: .5rem; height: 2.75rem; padding: 0 1rem; border-radius: 1.5rem; background: #000; color: #d7f17c; font-size: .8125rem; font-weight: 600; white-space: nowrap; }
.daily-me-top { display: none; }
@media (max-width: 1100px) { .daily-topbar__actions :deep(.workspace-search) { width: 11rem; } }
@media (max-width: 900px) { .daily-topbar__actions :deep(.workspace-search) { width: 2.75rem; } }
@media (max-width: 620px) {
  .daily-refresh, .daily-upgrade { display: none; }
  .daily-me-top { display: block; }
  .daily-me-top :deep(.workspace-account-trigger > span), .daily-me-top :deep(.workspace-account-trigger > svg) { display: none; }
}
</style>

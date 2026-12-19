<script setup lang="ts">
import WorkspaceSearch from './WorkspaceSearch.vue'
</script>

<template>
  <header class="workspace-header">
    <div class="workspace-location"><span>YOUR BASKETBALL WORKSPACE</span><h1>页面目录</h1></div>
    <WorkspaceSearch pill />
  </header>
</template>

<style scoped>
.workspace-header { display: flex; align-items: center; justify-content: space-between; gap: 1.5rem; min-height: 7.5625rem; padding: 1rem 2rem; background: transparent; }
.workspace-location span { font: 500 .625rem 'Inter', sans-serif; letter-spacing: .08em; color: var(--ws-muted); }
.workspace-location h1 { margin: .5rem 0 0; font-size: 1.75rem; font-weight: 600; color: var(--ws-ink); }
@media (max-width: 620px) { .workspace-header { padding: 1rem; min-height: 6rem; } .workspace-location h1 { font-size: 1.375rem; } }
</style>

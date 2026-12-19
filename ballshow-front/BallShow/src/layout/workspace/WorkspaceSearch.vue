<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Search } from '@element-plus/icons-vue'
import NavbarGlobalSearch from '@/components/NavbarGlobalSearch/index.vue'

defineProps({ pill: Boolean })
const router = useRouter()
const input = ref(null)
function shortcut(event) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    if (window.matchMedia('(max-width: 900px)').matches) router.push('/apps')
    else input.value?.focus()
  }
}
onMounted(() => window.addEventListener('keydown', shortcut))
onUnmounted(() => window.removeEventListener('keydown', shortcut))
</script>

<template>
  <div class="workspace-search" :class="{ 'workspace-search--pill': pill }">
    <Search v-if="pill" class="workspace-search__icon" aria-hidden="true" />
    <NavbarGlobalSearch ref="input" class="workspace-search__input" />
    <router-link class="workspace-search__mobile" to="/apps" aria-label="打开应用搜索"><Search /></router-link>
  </div>
</template>

<style scoped>
.workspace-search { width: 220px; margin-left: auto; flex-shrink: 0; }
.workspace-search__input { width: 100%; }
.workspace-search__mobile { display: none; width: 36px; height: 36px; align-items: center; justify-content: center; color: var(--ws-muted); border: 1px solid var(--ws-line); border-radius: 50%; }
.workspace-search__mobile svg { width: 16px; height: 16px; }
@media (max-width: 900px) { .workspace-search { width: 36px; } .workspace-search__input { display: none; } .workspace-search__mobile { display: flex; } }
.workspace-search--pill { position: relative; width: 16rem; margin: 0; }
.workspace-search__icon { position: absolute; left: 1rem; top: 50%; transform: translateY(-50%); width: 1.25rem; height: 1.25rem; color: #7f848c; z-index: 1; pointer-events: none; }
.workspace-search--pill :deep(.navbar-global-search) { width: 100%; margin: 0; font-family: inherit; --brutal-fg: #e6eef4; --brutal-bg: #fff; --brutal-accent: #0f7fd0; --brutal-text: #3f4045; }
.workspace-search--pill :deep(.brutalist-input) { height: 2.75rem; padding: .625rem 1rem .625rem 2.75rem; border: 1px solid #e6eef4; border-radius: 1.5rem; background: #fff; color: #3f4045; font: 400 .8125rem/1.5 "Inter", "Segoe UI", sans-serif; letter-spacing: 0; box-shadow: none; animation: none; transform: none; }
.workspace-search--pill :deep(.brutalist-label) { display: none; }
.workspace-search--pill :deep(.brutalist-input:focus) { animation: none; transform: none; box-shadow: 0 0 0 3px rgb(15 127 208 / .1); border-color: #0f7fd0; }
.workspace-search--pill :deep(.dropdown-item) { border-bottom: 1px solid #e6eef4; color: #3f4045; padding: .75rem 1rem; }
.workspace-search--pill :deep(.dropdown-item:last-child) { border-bottom: 0; }
.workspace-search--pill :deep(.dropdown-item.is-active) { color: #000; background: #eef6fc; }
.workspace-search--pill :deep(.dropdown-item.is-active .item-icon) { color: #0f7fd0; }
.workspace-search--pill :deep(.brutalist-input::placeholder) { color: #6b6c72; font-weight: 400; }
.workspace-search--pill :deep(.brutalist-dropdown) { border: 1px solid var(--ws-line); border-radius: 1.25rem; background: var(--ws-surface); box-shadow: 0 .75rem 2rem rgb(21 71 110 / .1); }
@media (max-width: 900px) { .workspace-search--pill { width: 2.75rem; } .workspace-search--pill .workspace-search__mobile { width: 2.75rem; height: 2.75rem; background: #fff; } .workspace-search--pill .workspace-search__icon { display: none; } }
</style>


<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Fold, Expand, Grid, HomeFilled, MoreFilled } from '@element-plus/icons-vue'
import GlassSurface from '@/components/GlassSurface/GlassSurface.vue'
import { getWorkspaceEntry, getWorkspaceGroup, useWorkspaceNavigation } from '@/workspace/navigation'

const props = defineProps<{ directoryAvailable?: boolean; directoryOpen?: boolean }>()
const emit = defineEmits<{ 'toggle-directory': [] }>()
const route = useRoute()
const { groups } = useWorkspaceNavigation()
const fullscreen = ref(false)
const menuOpen = ref(false)
const group = computed(() => groups.value.find(item => item.id === getWorkspaceGroup(route.path)?.id))
const active = computed(() => getWorkspaceEntry(route.path)?.path)
const isAssistantGroup = computed(() => group.value?.id === 'assistant')
const pages = computed(() => group.value?.entries.filter(page => page.primary).slice(0, 3) || [])
const hasSecondaryActive = computed(() => Boolean(group.value && !pages.value.some(page => page.path === active.value)))
watch(() => route.fullPath, () => { menuOpen.value = false })
function syncFullscreen() {
  fullscreen.value = Boolean(document.fullscreenElement)
  if (fullscreen.value) menuOpen.value = false
}
onMounted(() => { document.addEventListener('fullscreenchange', syncFullscreen); syncFullscreen() })
onUnmounted(() => document.removeEventListener('fullscreenchange', syncFullscreen))
</script>

<template>
  <nav v-if="!fullscreen" class="floating-navigation" :class="{ 'floating-navigation--directory': props.directoryAvailable }" :aria-label="group ? group.title + '页面导航' : '工作区导航'">
    <GlassSurface width="100%" :height="76" :border-radius="29" :distortion-scale="-110" :displace="0.4" :background-opacity="0.32" :green-offset="3" :blue-offset="6">
      <div class="floating-navigation__items">
        <router-link to="/index" class="floating-navigation__item" title="返回首页">
          <span class="floating-navigation__icon"><HomeFilled /></span><span>首页</span>
        </router-link>
        <button v-if="props.directoryAvailable" type="button" class="floating-navigation__item" :aria-expanded="props.directoryOpen" aria-controls="analysis-directory" @click="emit('toggle-directory')">
          <span class="floating-navigation__icon"><component :is="props.directoryOpen ? Fold : Expand" /></span><span>{{ props.directoryOpen ? '收起目录' : '展开目录' }}</span>
        </button>
        <router-link v-for="page in props.directoryAvailable ? [] : pages" :key="page.path" :to="page.path" :title="page.title" class="floating-navigation__item" :class="{ 'is-current': active === page.path }" :aria-current="active === page.path ? 'page' : undefined">
          <span class="floating-navigation__icon"><component :is="page.icon || group?.icon" /></span><span>{{ page.title }}</span>
        </router-link>
        <router-link v-if="props.directoryAvailable" to="/apps" class="floating-navigation__item"><span class="floating-navigation__icon"><Grid /></span><span>全部页面</span></router-link>
        <el-popover v-else-if="group" v-model:visible="menuOpen" trigger="click" placement="top" :width="isAssistantGroup ? 320 : 300" popper-class="workspace-theme-menu">
          <template #reference>
            <button type="button" class="floating-navigation__item" :class="{ 'is-current': hasSecondaryActive }" :aria-expanded="menuOpen" :aria-label="isAssistantGroup ? '切换工作区' : '当前主题的全部页面'" @keydown.esc="menuOpen = false">
              <span class="floating-navigation__icon"><MoreFilled /></span><span>{{ isAssistantGroup ? '切换工作区' : '更多页面' }}</span>
            </button>
          </template>
          <div v-if="isAssistantGroup" class="workspace-theme-menu__heading"><strong>切换工作区</strong><small>选择一个业务主题</small></div>
          <div v-else class="workspace-theme-menu__heading"><strong>{{ group.title }}</strong><small>{{ group.english }}</small></div>
          <div v-if="isAssistantGroup" class="workspace-theme-menu__pages workspace-theme-menu__groups">
            <router-link v-for="item in groups.filter(item => item.id !== group?.id)" :key="item.id" :to="item.path" @click="menuOpen = false">
              <span class="workspace-theme-menu__group-icon"><component :is="item.icon" /></span><span class="workspace-theme-menu__group-copy"><strong>{{ item.title }}</strong><small>{{ item.description }}</small></span>
            </router-link>
          </div>
          <div v-else class="workspace-theme-menu__pages">
            <router-link v-for="page in group.entries" :key="page.path" :to="page.path" :class="{ 'is-current': active === page.path }" :aria-current="active === page.path ? 'page' : undefined" @click="menuOpen = false">
              <span>{{ page.title }}</span><small>{{ page.kind }}</small>
            </router-link>
          </div>
          <router-link to="/apps" class="workspace-theme-menu__all" @click="menuOpen = false"><Grid />切换主题 / 全部页面</router-link>
        </el-popover>
        <router-link v-else to="/apps" class="floating-navigation__item"><span class="floating-navigation__icon"><Grid /></span><span>全部页面</span></router-link>
      </div>
    </GlassSurface>
  </nav>
</template>

<style scoped>
.floating-navigation { position: fixed; z-index: 100; bottom: max(18px, env(safe-area-inset-bottom)); left: 50%; transform: translateX(-50%); width: min(560px, calc(100% - 32px)); }
.floating-navigation__items { height: 100%; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); align-items: center; gap: 5px; padding: 7px 10px; }
.floating-navigation__item { position: relative; min-width: 0; height: 62px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; padding: 0 3px; border: 0; background: transparent; border-radius: 21px; color: var(--ws-muted); font: inherit; font-size: 11px; font-weight: 600; white-space: nowrap; cursor: pointer; transition: background 180ms ease, color 180ms ease, transform 300ms cubic-bezier(.2,.8,.2,1.3); }
.floating-navigation__item > span:last-child { max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
.floating-navigation__icon { display: flex; width: 23px; height: 23px; transition: transform 300ms cubic-bezier(.2,.8,.2,1.3); }
.floating-navigation__icon svg { width: 100%; height: 100%; }
.floating-navigation__item.is-current { background: var(--ws-dock-active); color: var(--ws-ink); box-shadow: inset 0 1px 0 rgb(255 255 255 / .3); }
.floating-navigation__item.is-current::after { content: ''; position: absolute; bottom: 3px; width: 3px; height: 3px; border-radius: 50%; background: currentColor; }
.floating-navigation__item:focus-visible { outline: 2px solid var(--ws-accent); outline-offset: -2px; }
@media (hover: hover) { .floating-navigation__item:hover { background: var(--ws-dock-active); color: var(--ws-ink); transform: translateY(-3px); } .floating-navigation__item:hover .floating-navigation__icon { transform: translateY(-2px) scale(1.12); } }
@media (max-width: 600px) { .floating-navigation { bottom: max(10px, env(safe-area-inset-bottom)); } .floating-navigation__item { font-size: 10px; } }
@media (prefers-reduced-motion: reduce) { .floating-navigation__item, .floating-navigation__icon { transition: none; } }
</style>

<style>
.workspace-theme-menu.el-popper { padding: 10px; border: 1px solid var(--ws-line); border-radius: 18px; background: var(--ws-surface); color: var(--ws-ink); box-shadow: 0 12px 36px rgb(21 71 110 / .12); }
.workspace-theme-menu__heading { display: flex; justify-content: space-between; gap: 12px; padding: 8px 10px 12px; border-bottom: 1px solid var(--ws-line); }
.workspace-theme-menu__heading strong { font-size: 13px; font-weight: 600; }
.workspace-theme-menu__heading small { color: var(--ws-muted); font-size: 10px; }
.workspace-theme-menu__pages { max-height: min(50dvh, 360px); overflow-y: auto; padding: 6px 0; }
.workspace-theme-menu__pages a { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 10px; border-radius: 10px; color: var(--ws-ink); font-size: 12px; }
.workspace-theme-menu__pages small { flex-shrink: 0; color: var(--ws-muted); font-size: 10px; }
.workspace-theme-menu__groups a { justify-content: flex-start; }
.workspace-theme-menu__group-icon { flex: 0 0 30px; width: 30px; height: 30px; display: grid; place-items: center; border-radius: 8px; background: var(--ws-paper); color: var(--ws-accent); }
.workspace-theme-menu__group-icon svg { width: 16px; height: 16px; }
.workspace-theme-menu__group-copy { min-width: 0; display: grid; gap: 3px; }
.workspace-theme-menu__group-copy strong { font-size: 12px; font-weight: 600; }
.workspace-theme-menu__group-copy small { white-space: normal; line-height: 1.45; }
.workspace-theme-menu__pages a:hover, .workspace-theme-menu__pages a.is-current { background: var(--ws-paper); }
.workspace-theme-menu__all { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 8px 4px; border-top: 1px solid var(--ws-line); color: var(--ws-accent); font-size: 12px; }
.workspace-theme-menu__all svg { width: 15px; height: 15px; }
.workspace-theme-menu a:focus-visible { outline: 2px solid #0f7fd0; outline-offset: -2px; }
.workspace-theme-menu .el-popper__arrow::before { background: var(--ws-surface); border-color: var(--ws-line); }
</style>

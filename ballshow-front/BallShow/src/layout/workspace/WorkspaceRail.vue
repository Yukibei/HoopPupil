<script setup lang="ts">
import { computed, inject, ref, type Ref } from 'vue'
import { useRoute } from 'vue-router'
import { onClickOutside, useEventListener } from '@vueuse/core'
import { Bell, Grid, HomeFilled, MoreFilled, Setting } from '@element-plus/icons-vue'
import { useWorkspaceNavigation } from '@/workspace/navigation'
import WorkspaceAccountMenu from './account/WorkspaceAccountMenu.vue'

defineEmits<{ setLayout: [] }>()
const messages = inject<{ unreadCount: Ref<number>; chatAlerting: Ref<boolean>; goChat: () => Promise<void> }>('workspaceMessages')
const route = useRoute()
const rail = ref<HTMLElement | null>(null)
const open = ref(false)
const { groups } = useWorkspaceNavigation()
const management = computed(() => groups.value.find(group => group.id === 'manage'))
const railGroups = computed(() => groups.value.filter(group => group.id !== 'manage' && group.id !== 'data'))
const items = computed(() => [
  { id: 'home', title: '工作台', label: '首页', icon: HomeFilled, to: '/index' },
  ...railGroups.value.map(group => ({
    id: group.id, title: group.title, label: group.shortTitle, icon: group.icon, to: group.path
  })),
  { id: 'all', title: '全部页面', label: '全部', icon: Grid, to: '/apps' }
])
function isCurrent(id: string) {
  if (route.path === '/index') return id === 'home'
  const selectedGroup = railGroups.value.find(group => group.id === route.query.group)
  return id === (selectedGroup?.id || 'all')
}
onClickOutside(rail, () => { open.value = false })
useEventListener('keydown', event => { if (event.key === 'Escape') open.value = false })
</script>

<template>
  <aside ref="rail" class="workspace-rail" :class="{ 'is-open': open }" aria-label="工作区导航">
    <router-link class="workspace-rail__brand" to="/index" aria-label="智瞳篮途首页"><img src="/logo.png" alt="" /><span>智瞳篮途</span></router-link>
    <nav class="workspace-rail__nav" aria-label="主导航">
      <router-link v-for="item in items" :key="item.id" :to="item.to" class="workspace-rail__button" :class="{ 'is-current': isCurrent(item.id) }" :aria-label="item.title" :aria-current="isCurrent(item.id) ? 'page' : undefined" :title="item.title" @click="open = false"><component :is="item.icon" /><span class="workspace-rail__label">{{ item.label }}</span></router-link>
    </nav>
    <div class="workspace-rail__more">
      <span class="workspace-rail__rule" />
      <router-link v-if="management" :to="management.path" class="workspace-rail__button" aria-label="系统与管理" title="系统与管理" @click="open = false"><Setting /></router-link>
      <button type="button" class="workspace-rail__button workspace-rail__messages" :aria-label="`私信消息，${messages?.unreadCount.value || 0} 条未读`" title="私信消息" @click="messages?.goChat()"><Bell /><span v-if="messages?.unreadCount.value">{{ messages.unreadCount.value > 99 ? '99+' : messages.unreadCount.value }}</span></button>
      <button type="button" class="workspace-rail__button" aria-label="界面设置" title="界面设置" @click="$emit('setLayout')"><Setting /></button>
    </div>
    <div class="workspace-rail__account"><WorkspaceAccountMenu @set-layout="$emit('setLayout')" /></div>
    <button type="button" class="workspace-rail__menu workspace-rail__button" :aria-expanded="open" aria-label="更多导航与账户" @click="open = !open"><MoreFilled /></button>
  </aside>
</template>

<style scoped>
.workspace-rail { width: 4rem; flex: 0 0 4rem; display: flex; flex-direction: column; align-items: center; padding: 1.25rem 0 1rem; background: var(--ws-surface); border-radius: 1.5rem 0 0 1.5rem; z-index: 50; }
.workspace-rail__brand { display: flex; flex-direction: column; align-items: center; gap: .25rem; color: var(--ws-ink); }
.workspace-rail__brand img { display: block; width: 2rem; height: 2rem; object-fit: contain; }
.workspace-rail__brand span { font-size: .5rem; line-height: 1.5; letter-spacing: .04em; }
.workspace-rail__nav, .workspace-rail__more { display: flex; flex-direction: column; align-items: center; gap: .75rem; }
.workspace-rail__nav { width: 100%; min-height: 0; margin-top: 1.5rem; padding-block: 3px; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; }
.workspace-rail__nav .workspace-rail__button { width: 2.75rem; height: 2.75rem; gap: 3px; align-content: center; border-radius: 14px; }
.workspace-rail__label { font-size: 9px; line-height: 1.2; font-weight: 500; }
.workspace-rail__button { display: grid; place-items: center; flex-shrink: 0; width: 2.25rem; height: 2.25rem; padding: 0; border: 0; border-radius: 50%; background: transparent; color: #7f848c; cursor: pointer; transition: background .2s, color .2s; }
.workspace-rail__button svg { width: 1.1875rem; height: 1.1875rem; }
.workspace-rail__button:hover { background: var(--ws-paper); color: #929e08; }
.workspace-rail__button.is-current { background: #94a103; color: #fff; box-shadow: 0 .1875rem .5rem rgb(148 161 3 / .18); }
.workspace-rail__more { margin-top: 1rem; }
.workspace-rail__rule { width: 1.5rem; height: 1px; margin: .125rem 0; background: var(--ws-line); }
.workspace-rail__account { margin-top: auto; padding-top: 1rem; }
.workspace-rail__account :deep(.workspace-account-trigger) { justify-content: center; width: 2.5rem; height: 2.5rem; min-height: 0; padding: .1875rem; border: 1px solid #94a103; border-radius: 50%; }
.workspace-rail__account :deep(.workspace-account-trigger > span), .workspace-rail__account :deep(.workspace-account-trigger > svg) { display: none; }
.workspace-rail__menu { display: none; }
.workspace-rail__messages { position: relative; }
.workspace-rail__messages > span { position: absolute; top: 0; right: -.25rem; min-width: 14px; padding: 2px 3px; border-radius: 9px; background: #e55353; color: white; font: 9px/1.2 Inter, sans-serif; }
@media (max-height: 640px) and (min-width: 621px) {
  .workspace-rail { padding-block: .875rem; }
  .workspace-rail__nav { margin-top: 1rem; gap: .5rem; }
  .workspace-rail__more { margin-top: .5rem; gap: .5rem; }
}
@media (max-width: 620px) {
  .workspace-rail { position: fixed; bottom: max(.75rem, env(safe-area-inset-bottom)); left: 50%; transform: translateX(-50%); width: min(23rem, calc(100% - 1.5rem)); height: 3.75rem; flex-direction: row; justify-content: center; gap: .25rem; padding: .5rem; border: 1px solid rgb(255 255 255 / .8); border-radius: 2rem; background: rgb(255 255 255 / .86); backdrop-filter: blur(20px); box-shadow: 0 .5rem 2rem rgb(21 71 110 / .12); }
  .workspace-rail__brand { display: none; }
  .workspace-rail__nav { flex: 1; width: auto; flex-direction: row; justify-content: flex-start; gap: .25rem; margin: 0; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; }
  .workspace-rail__nav .workspace-rail__button { width: 2.5rem; height: 2.75rem; }
  .workspace-rail__button { width: 2.5rem; height: 2.5rem; }
  .workspace-rail__menu { display: grid; }
  .workspace-rail__more, .workspace-rail__account { display: none; }
  .workspace-rail.is-open .workspace-rail__more { display: flex; flex-direction: row; position: absolute; bottom: 4.5rem; right: 0; margin: 0; padding: .75rem 4rem .75rem .75rem; border-radius: 1.25rem; background: var(--ws-surface); border: 1px solid var(--ws-line); box-shadow: 0 .5rem 2rem rgb(21 71 110 / .12); }
  .workspace-rail__rule { display: none; }
  .workspace-rail.is-open .workspace-rail__account { display: block; position: absolute; right: .75rem; bottom: 5.25rem; margin: 0; padding: 0; }
}
@media (prefers-reduced-motion: reduce) { .workspace-rail__button { transition: none; } }
</style>

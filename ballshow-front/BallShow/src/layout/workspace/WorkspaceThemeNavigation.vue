<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowDown, ArrowLeft, ArrowRight, Grid, HomeFilled } from '@element-plus/icons-vue'
import { getWorkspaceEntry, getWorkspaceGroup, useWorkspaceNavigation } from '@/workspace/navigation'

const route = useRoute()
const { groups } = useWorkspaceNavigation()
const group = computed(() => groups.value.find(item => item.id === getWorkspaceGroup(route.path)?.id))
const active = computed(() => getWorkspaceEntry(route.path)?.path)
const mainPages = computed(() => group.value?.entries.filter(page => page.kind !== '实验功能') || [])
const experiments = computed(() => group.value?.entries.filter(page => page.kind === '实验功能') || [])
const experimentOpen = ref(false)
watch(active, () => {
  if (experiments.value.some(page => page.path === active.value)) experimentOpen.value = true
}, { immediate: true })
</script>

<template>
  <aside v-if="group" id="analysis-directory" class="theme-navigation" aria-label="影像分析页面导航">
    <router-link to="/index" class="theme-navigation__home"><HomeFilled /><span>返回首页</span><ArrowLeft /></router-link>
    <div class="theme-navigation__heading"><span>{{ group.english }}</span><h2>{{ group.title }}</h2><p>{{ group.description }}</p></div>
    <nav class="theme-navigation__pages" aria-label="主题内页面">
      <router-link v-for="page in mainPages" :key="page.path" :to="page.path" :class="{ 'is-current': active === page.path }" :aria-current="active === page.path ? 'page' : undefined">
        <span class="theme-navigation__dot" aria-hidden="true"></span><span>{{ page.title }}</span><ArrowRight />
      </router-link>
      <template v-if="experiments.length">
        <button type="button" class="theme-navigation__experiment" :aria-expanded="experimentOpen" aria-controls="theme-experiments" @click="experimentOpen = !experimentOpen">实验功能<ArrowDown :class="{ 'is-open': experimentOpen }" /></button>
        <div v-show="experimentOpen" id="theme-experiments">
          <router-link v-for="page in experiments" :key="page.path" :to="page.path" :class="{ 'is-current': active === page.path }" :aria-current="active === page.path ? 'page' : undefined"><span class="theme-navigation__dot" aria-hidden="true"></span><span>{{ page.title }}</span><ArrowRight /></router-link>
        </div>
      </template>
    </nav>
    <router-link to="/apps" class="theme-navigation__directory"><Grid />切换主题 / 全部页面<ArrowRight /></router-link>
  </aside>
</template>

<style scoped>
.theme-navigation { flex: 0 0 13rem; display: flex; flex-direction: column; gap: 1.5rem; padding: 1.75rem 1rem 1.25rem; border-right: 1px solid var(--ws-line); background: var(--ws-surface); min-height: 0; overflow-y: auto; }
.theme-navigation svg { flex-shrink: 0; width: 1rem; height: 1rem; }
.theme-navigation__home { display: flex; align-items: center; gap: .65rem; padding: .5rem .65rem; color: var(--ws-muted); font-size: .75rem; }
.theme-navigation__home svg:last-child { margin-left: auto; width: .8rem; }
.theme-navigation__heading { padding: .5rem .65rem 0; }
.theme-navigation__heading > span { color: var(--ws-muted); font-size: .625rem; letter-spacing: .07em; }
.theme-navigation__heading h2 { margin: .625rem 0; color: var(--ws-ink); font-size: 1.375rem; font-weight: 650; letter-spacing: -.035em; }
.theme-navigation__heading p { margin: 0; color: var(--ws-muted); font-size: .6875rem; line-height: 1.8; }
.theme-navigation__pages { display: flex; flex-direction: column; gap: .375rem; }
.theme-navigation__pages > #theme-experiments { display: grid; gap: .375rem; }
.theme-navigation__pages a { display: flex; align-items: center; gap: .65rem; padding: .875rem .75rem; border-radius: .875rem; color: var(--ws-muted); font-size: .8125rem; transition: background 180ms ease, color 180ms ease; }
.theme-navigation__pages a > span:nth-child(2) { flex: 1; min-width: 0; }
.theme-navigation__pages a > svg { width: .875rem; opacity: 0; }
.theme-navigation__dot { width: .3125rem; height: .3125rem; border-radius: 50%; background: #c8d7e0; flex-shrink: 0; }
.theme-navigation__pages a.is-current { background: #eef6d7; color: #465005; font-weight: 600; }
.theme-navigation__pages a.is-current .theme-navigation__dot { background: #94a103; }
.theme-navigation__pages a.is-current > svg { opacity: 1; }
.theme-navigation__pages a:hover:not(.is-current), .theme-navigation__home:hover, .theme-navigation__directory:hover { background: var(--ws-paper); color: var(--ws-ink); }
.theme-navigation__experiment { display: flex; align-items: center; justify-content: space-between; margin-top: 1rem; padding: .75rem; border: 0; border-top: 1px solid var(--ws-line); background: none; color: var(--ws-muted); font: inherit; font-size: .6875rem; cursor: pointer; }
.theme-navigation__experiment svg { width: .75rem; transition: transform 180ms ease; }
.theme-navigation__experiment svg.is-open { transform: rotate(180deg); }
.theme-navigation__directory { display: flex; align-items: center; gap: .5rem; padding: 1rem .5rem .25rem; margin-top: auto; border-top: 1px solid var(--ws-line); color: var(--ws-muted); font-size: .6875rem; }
.theme-navigation__directory svg:last-child { margin-left: auto; width: .75rem; }
@media (max-width: 960px) { .theme-navigation { display: none; } }
@media (prefers-reduced-motion: reduce) { .theme-navigation a, .theme-navigation button svg { transition: none; } }
</style>

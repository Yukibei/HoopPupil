<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, Search } from '@element-plus/icons-vue'
import { useWorkspaceNavigation } from '@/workspace/navigation'
import './applications.css'

const route = useRoute()
const router = useRouter()
const { groups, entries } = useWorkspaceNavigation()
const search = ref('')
const selectedTheme = computed(() => groups.value.find(group => group.id === route.query.group))
const selected = computed(() => selectedTheme.value?.id || '')
const visible = computed(() => groups.value
  .filter(group => !selected.value || group.id === selected.value)
  .map(group => ({ ...group, entries: group.entries.filter(item => `${item.title} ${group.title} ${group.english}`.toLowerCase().includes(search.value.toLowerCase().trim())) }))
  .filter(group => group.entries.length))
const count = computed(() => visible.value.reduce((total, group) => total + group.entries.length, 0))
watch(() => route.query.group, () => { search.value = '' })
function selectGroup(group: string) {
  router.replace({ path: '/apps', query: group ? { group } : {} })
}
</script>

<template>
  <div class="applications-page">
    <div class="applications-heading">
      <div>
        <p class="workspace-eyebrow">Your basketball toolkit</p>
        <h1>{{ selectedTheme?.title || '全部主题与页面' }}<span> / </span></h1>
        <p class="applications-intro">{{ selectedTheme?.description || '按主题进入功能，关联页面、辅助工具与实验功能分别标明。' }}</p>
      </div>
      <label class="applications-search">
        <Search aria-hidden="true" />
        <input v-model="search" type="search" aria-label="搜索应用" placeholder="搜索功能、页面…" />
      </label>
    </div>
    <nav class="applications-filters" aria-label="应用分类">
      <button type="button" :aria-pressed="!selected" @click="selectGroup('')">全部 <small>{{ entries.length }}</small></button>
      <button v-for="group in groups" :key="group.id" type="button" :aria-pressed="selected === group.id" @click="selectGroup(group.id)">{{ group.title }} <small>{{ group.entries.length }}</small></button>
    </nav>
    <p class="applications-count" aria-live="polite">{{ count }} 个功能入口</p>
    <section v-for="group in visible" :key="group.id" class="applications-group" :aria-labelledby="`group-${group.id}`">
      <div class="applications-group__intro">
        <span class="applications-group__icon"><component :is="group.icon" /></span>
        <h2 :id="`group-${group.id}`">{{ group.title }}</h2>
        <small>{{ group.english }}</small>
        <p>{{ group.description }}</p>
        <router-link :to="group.path" class="applications-group__start">进入{{ group.title }} <ArrowRight aria-hidden="true" /></router-link>
      </div>
      <div class="applications-grid">
        <router-link v-for="(item, index) in group.entries" :key="item.path" :to="item.path" class="application-entry">
          <span class="application-entry__number">{{ String(index + 1).padStart(2, '0') }}</span>
          <span class="application-entry__copy"><strong>{{ item.title }}</strong><small>{{ item.path === group.path ? '默认入口' : item.kind }}</small></span>
          <ArrowRight aria-hidden="true" />
        </router-link>
      </div>
    </section>
    <div v-if="!visible.length" class="applications-empty">
      <Search aria-hidden="true" />
      <h2>没有找到相关应用</h2>
      <p>试试“投篮”“检索”或切换到全部分类。</p>
      <button type="button" @click="search = ''; selectGroup('')">重置筛选</button>
    </div>
  </div>
</template>

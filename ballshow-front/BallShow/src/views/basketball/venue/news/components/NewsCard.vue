<template>
  <article class="news-item">
    <button type="button" class="news-item__main" :aria-label="`阅读资讯：${news.title}`" @click="$emit('detail', news)">
      <span class="news-item__copy">
        <span class="news-item__meta">{{ typeLabel }} <span aria-hidden="true">·</span> {{ sourceLabel }} <span aria-hidden="true">·</span> {{ news.displayTime }}</span>
        <strong>{{ news.title }}</strong>
        <span v-if="news.content" class="news-item__summary">{{ preview }}</span>
      </span>
      <img v-if="news.coverImg" :src="news.coverImg" alt="" loading="lazy" class="news-item__cover" />
    </button>
    <div v-if="showActions" class="news-item__actions">
      <button v-hasPermi="['basketball:news:edit']" type="button" @click="$emit('edit', news)">编辑</button>
      <button v-hasPermi="['basketball:news:remove']" type="button" @click="$emit('delete', news)">删除</button>
    </div>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { formatSource, getNewsTypeLabel } from '../newsItemSupport'

const props = defineProps({
  news: { type: Object, required: true },
  showActions: { type: Boolean, default: false }
})
defineEmits(['detail', 'edit', 'delete'])

const typeLabel = computed(() => getNewsTypeLabel(props.news.newsType))
const sourceLabel = computed(() => formatSource(props.news.source) || '平台发布')
const preview = computed(() => String(props.news.content || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 170))
</script>

<style scoped>
.news-item { padding: 19px 0; border-bottom: 1px solid var(--bs-border); }
.news-item__main { display: flex; align-items: center; justify-content: space-between; gap: 22px; width: 100%; padding: 0; border: 0; background: transparent; text-align: left; cursor: pointer; }
.news-item__copy { display: grid; gap: 10px; min-width: 0; }
.news-item__meta { color: var(--bs-text-secondary); font-size: 12px; }
.news-item__meta span { padding: 0 4px; }
.news-item__copy strong { color: var(--el-text-color-primary); font-size: clamp(17px, 1.65vw, 21px); line-height: 1.38; transition: color .18s; }
.news-item__main:hover strong { color: var(--bs-primary); }
.news-item__summary { display: -webkit-box; overflow: hidden; color: var(--bs-text-secondary); font-size: 13px; line-height: 1.6; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.news-item__cover { width: clamp(120px, 18vw, 205px); height: clamp(83px, 12vw, 130px); flex: none; border-radius: 6px; object-fit: cover; }
.news-item__actions { display: flex; gap: 16px; margin-top: 10px; }
.news-item__actions button { border: 0; background: transparent; color: var(--bs-text-secondary); font: inherit; font-size: 12px; cursor: pointer; }
.news-item__actions button:hover { color: var(--bs-primary); }
.news-item button:focus-visible { outline: 2px solid var(--bs-primary); outline-offset: 3px; }
@media (max-width: 560px) { .news-item__cover { width: 102px; height: 82px; } .news-item__summary { display: none; } }
</style>

<template>
  <div class="news-reader">
    <button type="button" class="news-reader__back back-btn" aria-label="返回资讯列表" title="返回资讯列表" @click="$emit('close')">
      <span class="back-btn__box" aria-hidden="true">
        <span v-for="index in 2" :key="index" class="back-btn__elem">
          <svg viewBox="0 0 46 40" xmlns="http://www.w3.org/2000/svg">
            <path d="M46 20.038c0-.7-.3-1.5-.8-2.1l-16-17c-1.1-1-3.2-1.4-4.4-.3-1.2 1.1-1.2 3.3 0 4.4l11.3 11.9H3c-1.7 0-3 1.3-3 3s1.3 3 3 3h33.1l-11.3 11.9c-1 1-1.2 3.3 0 4.4 1.2 1.1 3.3.8 4.4-.3l16-17c.5-.5.8-1.1.8-1.9z" />
          </svg>
        </span>
      </span>
    </button>

    <article class="news-reader__article">
      <header>
        <p class="news-reader__category">{{ newsTypeLabel }}</p>
        <h1>{{ news.title }}</h1>
        <div class="news-reader__meta">
          <span>来源：{{ sourceLabel }}</span>
          <span v-if="news.displayTime">{{ news.displayTime }}</span>
        </div>
      </header>

      <img v-if="news.coverImg" :src="news.coverImg" alt="" class="news-reader__cover" />

      <div v-if="articleContent || news.content || loading || error" class="news-reader__body">
        <p v-if="loading" class="news-reader__disclosure">正在获取报道正文…</p>
        <p v-else-if="error" class="news-reader__disclosure" role="status">{{ error }}{{ news.content ? ' 以下为来源摘要。' : '' }}</p>
        <p v-else-if="news.recordSource === 'feed' && !articleContent" class="news-reader__disclosure">来源暂未提供可读取的完整正文，以下为摘要。</p>
        <div class="news-reader__markdown" v-html="articleHtml" />
      </div>
      <p v-else class="news-reader__empty">这条资讯暂无正文，请前往原文阅读。</p>

      <footer v-if="originalUrl" class="news-reader__footer">
        <span>原文发布于 {{ sourceLabel }}</span>
        <a :href="originalUrl" target="_blank" rel="noopener noreferrer">查看原文 ↗</a>
      </footer>
    </article>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { renderChatMarkdown } from '@/components/ai-chat/support/markdownSupport.js'
import { normalizeArticleMarkdown } from '../newsArticleMarkdown'
import { formatSource, getNewsTypeLabel } from '../newsItemSupport'

const props = defineProps({
  news: { type: Object, default: () => ({}) },
  articleContent: { type: String, default: '' },
  error: { type: String, default: '' },
  loading: { type: Boolean, default: false }
})
defineEmits(['close'])

const newsTypeLabel = computed(() => getNewsTypeLabel(props.news.newsType))
const sourceLabel = computed(() => formatSource(props.news.source) || '平台发布')
const originalUrl = computed(() => /^https?:\/\/[^\s]+$/i.test(props.news.url || '') ? props.news.url : '')
const articleHtml = computed(() => {
  const content = String(props.articleContent || props.news.content || '')
  return renderChatMarkdown(normalizeArticleMarkdown(content))
})
</script>

<style scoped lang="scss" src="./NewsArticleView.scss"></style>

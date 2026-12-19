<template>
  <div class="article-card" @click="$emit('click', article)">
    <img
      v-if="article.coverImg"
      :src="article.coverImg"
      class="article-cover"
      :alt="article.title"
    />
    <div v-else class="article-cover" />
    <div class="article-info">
      <div class="article-title">{{ article.title || '无标题' }}</div>
      <div v-if="article.summary" class="article-summary">{{ article.summary }}</div>
      <div class="article-meta">
        {{ article.authorName || '佚名' }} · {{ article.viewCount || 0 }}阅读
        <span v-if="article.likeCount"> · {{ article.likeCount }}赞</span>
      </div>
    </div>
  </div>
</template>

<script setup name="ArticleCard">
defineProps({
  article: { type: Object, required: true }
})
defineEmits(['click'])
</script>

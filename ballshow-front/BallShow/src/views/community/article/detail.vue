<template>
  <div class="community-article-detail-page">
    <CommunityHeader />
    <!-- 工具栏 + 第一张卡片 -->
    <div class="detail-header-row">
      <!-- 返回栏 -->
      <div class="detail-toolbar">
        <button class="bs-back-button" @click="goBack" title="返回">
          <span class="bs-back-button-box">
            <span class="bs-back-button-elem">
              <svg viewBox="0 0 46 40" xmlns="http://www.w3.org/2000/svg">
                <path d="M46 20.038c0-.7-.3-1.5-.8-2.1l-16-17c-1.1-1-3.2-1.4-4.4-.3-1.2 1.1-1.2 3.3 0 4.4l11.3 11.9H3c-1.7 0-3 1.3-3 3s1.3 3 3 3h33.1l-11.3 11.9c-1 1-1.2 3.3 0 4.4 1.2 1.1 3.3.8 4.4-.3l16-17c.5-.5.8-1.1.8-1.9z"></path>
              </svg>
            </span>
            <span class="bs-back-button-elem">
              <svg viewBox="0 0 46 40">
                <path d="M46 20.038c0-.7-.3-1.5-.8-2.1l-16-17c-1.1-1-3.2-1.4-4.4-.3-1.2 1.1-1.2 3.3 0 4.4l11.3 11.9H3c-1.7 0-3 1.3-3 3s1.3 3 3 3h33.1l-11.3 11.9c-1 1-1.2 3.3 0 4.4 1.2 1.1 3.3.8 4.4-.3l16-17c.5-.5.8-1.1.8-1.9z"></path>
              </svg>
            </span>
          </span>
        </button>
      </div>

      <div v-loading="loading" class="article-detail-card" style="flex:1">
      <el-alert v-if="error" type="error" :closable="false" class="mb16" :title="error">
        <template #default>
          <el-button link type="primary" @click="loadDetail">点击重试</el-button>
        </template>
      </el-alert>

      <el-empty v-if="!article && !loading" description="文章不存在或已删除" />

      <template v-if="article">
        <h1 class="article-detail-title">{{ article.title }}</h1>
        <div class="article-detail-meta">
          <UserAvatar :name="article.authorName" :src="article.authorAvatar" size="sm" />
          <span class="meta-author">{{ article.authorName || '佚名' }}</span>
          <span class="meta-sep">·</span>
          <span class="meta-time">{{ formatTime(article.createTime) }}</span>
          <span class="meta-sep">·</span>
          <span class="meta-views">{{ article.viewCount || 0 }} 阅读</span>
        </div>

        <div v-if="article.coverImg" class="article-detail-cover">
          <el-image :src="article.coverImg" fit="cover" style="width:100%;max-height:360px;border-radius:8px" />
        </div>

        <div class="article-detail-content" v-html="article.content" />
      </template>
    </div>
    </div>
  </div>
</template>

<script setup name="CommunityArticleDetail">
import { ArrowLeft } from '@element-plus/icons-vue'
import { formatTime } from '@/utils/index'
import CommunityHeader from '@/components/community/CommunityHeader.vue'
import { getArticle } from '@/api/community/article'
import UserAvatar from '@/components/community/UserAvatar.vue'

const route = useRoute()
const router = useRouter()

function goBack() {
  router.replace('/community/post')
}

const articleId = computed(() => Number(route.params.articleId || 0))
const loading = ref(false)
const error = ref('')
const article = ref(null)

function loadDetail() {
  if (!articleId.value) return
  loading.value = true
  error.value = ''
  getArticle(articleId.value)
    .then((res) => { article.value = res.data })
    .catch(() => { error.value = '文章加载失败，请稍后重试' })
    .finally(() => { loading.value = false })
}

onMounted(() => {
  if (!articleId.value) {
    router.replace('/community/post')
    return
  }
  loadDetail()
})
</script>

<style scoped>
.community-article-detail-page {
  width: 100%;
  max-width: 1680px;
  margin: 0 auto;
  padding: 0 24px 24px;
}

.article-detail-card {
  background: var(--bs-bg-dark, #161b22);
  border: 1px solid var(--bs-border, #30363d);
  border-radius: var(--bs-radius-card);
  padding: 32px 40px;
  margin-top: 20px;
  max-width: 1200px;
  margin-left: auto;
  margin-right: auto;
}

.article-detail-toolbar {
  margin-bottom: 20px;
}

.article-detail-title {
  font-size: 26px;
  font-weight: 700;
  color: var(--bs-text-primary, #e6edf3);
  margin: 0 0 20px;
  line-height: 1.4;
  letter-spacing: -0.02em;
}

.article-detail-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  color: var(--bs-text-tertiary, #6e7681);
  margin-bottom: 28px;
}

.meta-author { font-weight: 600; color: var(--bs-text-secondary, #8b949e); }
.meta-sep { opacity: 0.5; }

.article-detail-cover { margin-bottom: 28px; }

.article-detail-content {
  line-height: 1.85;
  font-size: 16px;
  color: var(--bs-text-secondary, #8b949e);
  word-break: break-word;
}

.article-detail-content :deep(img) {
  max-width: 100%;
  border-radius: 8px;
}

.mb16 { margin-bottom: 16px; }
</style>

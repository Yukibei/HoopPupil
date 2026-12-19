<template>
  <div ref="pageRootRef" class="app-container news-page" data-agent-key="news-root" :class="{ 'news-article-mode': articleViewVisible }">
    <NewsArticleView
      v-if="articleViewVisible"
      :news="currentNews"
      :article-content="articleContent"
      :error="articleError"
      :loading="articleLoading"
      @close="closeArticle"
    />

    <template v-else>
      <header class="news-heading">
        <div>
          <p class="news-heading__eyebrow">BASKETBALL NEWS</p>
          <h1>篮球资讯</h1>
          <p>比赛、球队与球员动态，按发布时间浏览。</p>
        </div>
        <span class="news-heading__count">{{ resultCountLabel }}</span>
      </header>

      <NewsFeatureCarousel :items="featuredList" @open="handleDetail" />

      <section class="news-browser" aria-label="资讯浏览">
        <div class="news-browser__top">
          <div class="news-browser__tabs" role="tablist" aria-label="资讯来源" data-agent-key="category-tabs">
            <button v-for="tab in sourceTabOptions" :key="tab.value" type="button" role="tab"
              :aria-selected="activeTab === tab.value" :class="{ 'is-active': activeTab === tab.value }"
              @click="activeTab = tab.value; onTabChange()">{{ tab.label }}</button>
          </div>
          <button v-if="activeTab !== 'live'" v-hasPermi="['basketball:news:add']" type="button"
            class="news-publish" @click="handleAdd">+ 发布资讯</button>
        </div>

        <div class="news-browser__filters">
          <div class="news-browser__types" aria-label="资讯分类">
            <button v-for="type in newsTypeOptions" :key="type.value" type="button"
              :class="{ 'is-active': queryParams.newsType === type.value }"
              @click="queryParams.newsType = type.value; handleQuery()">{{ type.label }}</button>
          </div>
          <form class="news-search" @submit.prevent="handleQuery">
            <el-input v-model="queryParams.title" clearable placeholder="搜索资讯" aria-label="搜索资讯" />
            <button type="submit" aria-label="搜索"><Search /></button>
          </form>
        </div>

        <div class="news-list-heading">
          <h2>{{ showingLocalFallback ? '平台已发布资讯' : tabTitle }}</h2>
          <button type="button" @click="retryFeed">刷新资讯</button>
        </div>

        <div v-if="activeTab !== 'local' && (feedError || showingLocalFallback)" class="news-service-note" role="status">
          <span>{{ showingLocalFallback ? (feedError || '实时资讯暂未获取到内容，先展示平台已发布的内容。') : feedError }}</span>
          <button type="button" @click="retryFeed">重新获取</button>
        </div>

        <div v-if="localError && activeTab !== 'live'" class="news-service-note" role="status">
          <span>{{ localError }}</span>
          <button type="button" @click="getList">重新获取</button>
        </div>

        <div v-if="loading && !displayList.length" class="news-loading">
          <p>正在获取赛事资讯…</p>
          <el-skeleton :rows="4" animated />
        </div>
        <div v-else-if="!displayList.length" class="news-empty" role="status">
          <h2>{{ hasVisibleError ? '暂时无法获取资讯' : '暂时没有符合条件的资讯' }}</h2>
          <p>{{ hasVisibleError ? '连接暂时不可用，请稍后重新获取。' : '试试切换资讯范围或清除筛选条件。' }}</p>
          <button type="button" @click="retryEmpty">
            {{ hasVisibleError ? '重新获取' : '清除筛选' }}
          </button>
        </div>

        <div v-else class="news-list" data-agent-key="article-list">
          <NewsCard
            v-for="item in visibleList"
            :key="item.newsId || item.id"
            :news="item"
            :show-actions="activeTab !== 'live' && !!item.isLocalRecord"
            @detail="handleDetail"
            @edit="handleEdit"
            @delete="handleDelete"
          />
        </div>

        <pagination
          v-show="paginationTotal > queryParams.pageSize"
          v-model:page="queryParams.pageNum"
          v-model:limit="queryParams.pageSize"
          :total="paginationTotal"
          class="news-pagination"
          @pagination="onPageChange"
        />
      </section>

      <NewsForm v-model="formVisible" :edit-data="editData" @success="getList" />
    </template>
  </div>
</template>

<script setup name="BasketballNews">
import { Search } from '@element-plus/icons-vue'
import NewsArticleView from './components/NewsArticleView.vue'
import NewsCard from './components/NewsCard.vue'
import NewsFeatureCarousel from './components/NewsFeatureCarousel.vue'
import NewsForm from './components/NewsForm.vue'
import { useNewsPage } from './useNewsPage'
import { ref } from 'vue'
import { usePageAgent } from '@/components/ai-agent/manifest/usePageAgent.js'
import newsManifest from '@/components/ai-agent/manifests/newsManifest.js'

const sourceTabOptions = [
  { label: '媒体资讯', value: 'live' },
  { label: '\u672c\u5730\u53d1\u5e03', value: 'local' },
  { label: '\u5168\u90e8', value: 'all' }
]

const newsTypeOptions = [
  { label: '\u5168\u90e8', value: '' },
  { label: '\u8d5b\u4e8b\u9884\u544a', value: 'preview' },
  { label: '\u6bd4\u8d5b\u7ed3\u679c', value: 'result' },
  { label: '\u8f6c\u4f1a\u52a8\u6001', value: 'transfer' },
  { label: '\u7efc\u5408', value: 'general' }
]

const {
  activeTab,
  loading,
  total,
  articleViewVisible,
  formVisible,
  currentNews,
  articleContent,
  articleLoading,
  articleError,
  editData,
  feedError,
  localError,
  showingLocalFallback,
  hasVisibleError,
  queryParams,
  tabTitle,
  featuredList,
  displayList,
  visibleList,
  paginationTotal,
  resultCountLabel,
  getList,
  retryFeed,
  retryEmpty,
  onTabChange,
  handleQuery,
  onPageChange,
  handleReset,
  handleDetail,
  closeArticle,
  handleAdd,
  handleEdit,
  handleDelete
} = useNewsPage()

const pageRootRef = ref(null)
usePageAgent(newsManifest, {
  rootRef: pageRootRef,
  getResultSummary: () => ({
    articleCount: total.value || displayList.value?.length || 0,
    category: activeTab.value,
    latestTitle: (displayList.value?.[0]?.title || displayList.value?.[0]?.newsTitle) || ''
  }),
  onSetField: (key, value) => {
    if (key === 'category' || key === 'activeTab') activeTab.value = value
  }
})
</script>

<style scoped src="./news-page.scss" lang="scss"></style>

import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { getCommunityArticleById } from '../article-directory.js'

interface CommunityArticleDetailQuery {
  articleId?: string
}

export const useCommunityArticleDetailPage = () => {
  const articleId = ref('')
  const errorMessage = ref('')

  const article = computed(() => getCommunityArticleById(articleId.value))

  const setArticleId = (value: string) => {
    articleId.value = value.trim()
    errorMessage.value = article.value ? '' : '未找到对应专栏内容'
  }

  onLoad((query) => {
    setArticleId(String((query as CommunityArticleDetailQuery)?.articleId || ''))
  })

  return {
    article,
    errorMessage,
    setArticleId
  }
}

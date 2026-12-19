import { ref } from 'vue'
import { listCommunityPosts } from '../../api/community/post'
import { useAuthStore } from '../../store/auth'
import { normalizeCommunityPost, type NormalizedCommunityPost } from '../../utils/content'

const postPreviewSize = 3

export const useHomePage = () => {
  const authStore = useAuthStore()
  const loading = ref(false)
  const errorMessage = ref('')
  const postItems = ref<NormalizedCommunityPost[]>([])

  const loadHomeData = async () => {
    authStore.bootstrap()
    loading.value = true
    errorMessage.value = ''

    try {
      if (!authStore.isLoggedIn) {
        postItems.value = []
        return
      }

      const postResponse = await listCommunityPosts({ pageNum: 1, pageSize: postPreviewSize })
      postItems.value = (postResponse.rows || []).map(normalizeCommunityPost)
    } catch {
      postItems.value = []

      if (authStore.isLoggedIn) {
        errorMessage.value = '社区动态暂时无法加载，下拉刷新后重试。'
      }
    } finally {
      loading.value = false
    }
  }

  return {
    loading,
    errorMessage,
    postItems,
    loadHomeData
  }
}

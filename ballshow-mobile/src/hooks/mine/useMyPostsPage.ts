import { computed, ref } from 'vue'
import { listCommunityPosts } from '../../api/community'
import { useAuthStore } from '../../store/auth'
import { resolveErrorMessage } from '../../utils/format'
import { normalizeCommunityPost, type NormalizedCommunityPost } from '../../utils/content'

const PAGE_SIZE = 20

export const useMyPostsPage = () => {
  const authStore = useAuthStore()
  const loading = ref(false)
  const errorMessage = ref('')
  const total = ref(0)
  const posts = ref<NormalizedCommunityPost[]>([])

  const isLoggedIn = computed(() => authStore.isLoggedIn)

  const loadMyPosts = async () => {
    authStore.bootstrap()

    if (!authStore.isLoggedIn || !authStore.profile?.userId) {
      posts.value = []
      total.value = 0
      errorMessage.value = ''
      return
    }

    loading.value = true
    errorMessage.value = ''

    try {
      const response = await listCommunityPosts({
        pageNum: 1,
        pageSize: PAGE_SIZE,
        userId: authStore.profile.userId
      })

      posts.value = (response.rows || []).map(normalizeCommunityPost)
      total.value = Number(response.total || 0)
    } catch (error) {
      posts.value = []
      total.value = 0
      errorMessage.value = resolveErrorMessage(error, '帖子列表加载失败')
    } finally {
      loading.value = false
    }
  }

  return {
    loading,
    errorMessage,
    total,
    posts,
    isLoggedIn,
    loadMyPosts
  }
}

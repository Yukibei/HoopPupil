import { ref } from 'vue'
import { getCommunityPost, listCommunityPosts } from '../../../api/community'
import { useAuthStore } from '../../../store/auth'
import { normalizeCommunityPost, type NormalizedCommunityPost } from '../../../utils/content'

export const useCommunityPage = () => {
  const authStore = useAuthStore()
  const loading = ref(false)
  const loadingDetail = ref(false)
  const errorMessage = ref('')
  const detailError = ref('')
  const total = ref(0)
  const posts = ref<NormalizedCommunityPost[]>([])
  const currentPost = ref<NormalizedCommunityPost | null>(null)

  const loadPostList = async () => {
    if (!authStore.isLoggedIn) {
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
        pageSize: 10
      })
      posts.value = (response.rows || []).map(normalizeCommunityPost)
      total.value = Number(response.total || 0)
    } catch (error) {
      errorMessage.value = error instanceof Error ? error.message : '\u793e\u533a\u5217\u8868\u52a0\u8f7d\u5931\u8d25'
    } finally {
      loading.value = false
    }
  }

  const loadPostDetail = async (postId: string) => {
    if (!authStore.isLoggedIn) {
      detailError.value = '\u8bf7\u5148\u767b\u5f55\u540e\u67e5\u770b\u5e16\u5b50\u8be6\u60c5'
      currentPost.value = null
      return
    }

    loadingDetail.value = true
    detailError.value = ''

    try {
      const response = await getCommunityPost(postId)
      currentPost.value = normalizeCommunityPost(response.data)
    } catch (error) {
      detailError.value = error instanceof Error ? error.message : '\u5e16\u5b50\u8be6\u60c5\u52a0\u8f7d\u5931\u8d25'
    } finally {
      loadingDetail.value = false
    }
  }

  return {
    loading,
    loadingDetail,
    errorMessage,
    detailError,
    total,
    posts,
    currentPost,
    loadPostList,
    loadPostDetail
  }
}

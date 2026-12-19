import { computed, ref } from 'vue'
import {
  getCommunityFollowStats,
  listCommunityFollowers,
  listCommunityFollowing,
  toggleCommunityFollow,
  type FollowRelation
} from '../../api/community'
import { useAuthStore } from '../../store/auth'
import { resolveErrorMessage } from '../../utils/format'

export interface NormalizedFollowUser {
  userId: string
  nickName: string
  avatar: string
  createTime: string
  isFollowing: boolean
}

const formatDateTime = (value?: string) => {
  if (!value) {
    return '暂无时间'
  }

  return String(value).replace('T', ' ').slice(0, 16)
}

const normalizeRelation = (relation: FollowRelation, type: 'following' | 'followers') => ({
  userId: String(type === 'following' ? relation.followeeId ?? '' : relation.followerId ?? ''),
  nickName:
    (type === 'following' ? relation.followeeNickName : relation.followerNickName) || '未命名用户',
  avatar: (type === 'following' ? relation.followeeAvatar : relation.followerAvatar) || '',
  createTime: formatDateTime(relation.createTime),
  isFollowing: type === 'following'
})

export const useFollowListPage = () => {
  const authStore = useAuthStore()
  const loading = ref(false)
  const errorMessage = ref('')
  const actionUserId = ref('')
  const selectedTab = ref<'following' | 'followers'>('following')
  const followingUsers = ref<NormalizedFollowUser[]>([])
  const followerUsers = ref<NormalizedFollowUser[]>([])

  const currentUsers = computed(() =>
    selectedTab.value === 'following' ? followingUsers.value : followerUsers.value
  )

  const setTab = (tab: 'following' | 'followers') => {
    selectedTab.value = tab
  }

  const loadFollowList = async () => {
    authStore.bootstrap()
    if (!authStore.isLoggedIn) {
      followingUsers.value = []
      followerUsers.value = []
      errorMessage.value = ''
      return
    }

    loading.value = true
    errorMessage.value = ''

    try {
      const [followingResponse, followersResponse] = await Promise.all([
        listCommunityFollowing(),
        listCommunityFollowers()
      ])

      followingUsers.value = (followingResponse.data || []).map((item) =>
        normalizeRelation(item, 'following')
      )

      const followers = (followersResponse.data || []).map((item) =>
        normalizeRelation(item, 'followers')
      )

      const statsResults = await Promise.allSettled(
        followers.map((item) => getCommunityFollowStats(item.userId))
      )

      followerUsers.value = followers.map((item, index) => ({
        ...item,
        isFollowing:
          statsResults[index]?.status === 'fulfilled'
            ? Boolean(statsResults[index].value.isFollowing)
            : false
      }))
    } catch (error) {
      followingUsers.value = []
      followerUsers.value = []
      errorMessage.value = resolveErrorMessage(error, '关注列表加载失败')
    } finally {
      loading.value = false
    }
  }

  const toggleFollow = async (user: NormalizedFollowUser) => {
    if (!user.userId || actionUserId.value) {
      return
    }

    actionUserId.value = user.userId

    try {
      const response = await toggleCommunityFollow(user.userId)
      const followed = Boolean(response.followed)

      if (selectedTab.value === 'following') {
        followingUsers.value = followed
          ? followingUsers.value
          : followingUsers.value.filter((item) => item.userId !== user.userId)
      } else {
        followerUsers.value = followerUsers.value.map((item) =>
          item.userId === user.userId ? { ...item, isFollowing: followed } : item
        )
      }

      uni.showToast({
        title: followed ? '已关注' : '已取消关注',
        icon: 'success'
      })
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '关注操作失败'),
        icon: 'none'
      })
    } finally {
      actionUserId.value = ''
    }
  }

  return {
    loading,
    errorMessage,
    actionUserId,
    selectedTab,
    currentUsers,
    setTab,
    loadFollowList,
    toggleFollow
  }
}

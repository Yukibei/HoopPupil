import { computed, ref } from 'vue'
import { getCommunityFollowStats, toggleCommunityFollow } from '../../../../api/community'
import { resolveErrorMessage } from '../../../../utils/format'

export const useCommunityAuthorSocial = (
  getAuthorUserId: () => string,
  isOwnPost: () => boolean,
  ensureLoggedIn: () => boolean
) => {
  const loadingAuthorSocial = ref(false)
  const togglingFollow = ref(false)
  const authorFollowing = ref(false)
  const authorFollowingCount = ref(0)
  const authorFollowerCount = ref(0)

  const canToggleFollow = computed(
    () => Boolean(getAuthorUserId()) && !isOwnPost() && !togglingFollow.value
  )

  const resetAuthorSocial = () => {
    authorFollowing.value = false
    authorFollowingCount.value = 0
    authorFollowerCount.value = 0
  }

  const loadAuthorSocial = async () => {
    const authorUserId = getAuthorUserId()
    if (!authorUserId) {
      resetAuthorSocial()
      return
    }

    loadingAuthorSocial.value = true

    try {
      const response = await getCommunityFollowStats(authorUserId)
      authorFollowing.value = Boolean(response.isFollowing)
      authorFollowingCount.value = Number(response.followingCount || 0)
      authorFollowerCount.value = Number(response.followerCount || 0)
    } catch {
      resetAuthorSocial()
    } finally {
      loadingAuthorSocial.value = false
    }
  }

  const toggleAuthorFollow = async () => {
    const authorUserId = getAuthorUserId()
    if (!authorUserId || !canToggleFollow.value) {
      return
    }

    if (!ensureLoggedIn()) {
      return
    }

    togglingFollow.value = true

    try {
      const response = await toggleCommunityFollow(authorUserId)
      const nextFollowed =
        typeof response.followed === 'boolean' ? response.followed : !authorFollowing.value

      authorFollowing.value = nextFollowed
      authorFollowerCount.value = nextFollowed
        ? authorFollowerCount.value + 1
        : Math.max(authorFollowerCount.value - 1, 0)

      uni.showToast({
        title: nextFollowed ? '关注成功' : '已取消关注',
        icon: 'none'
      })
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '关注操作失败'),
        icon: 'none'
      })
    } finally {
      togglingFollow.value = false
    }
  }

  return {
    loadingAuthorSocial,
    togglingFollow,
    authorFollowing,
    authorFollowingCount,
    authorFollowerCount,
    canToggleFollow,
    resetAuthorSocial,
    loadAuthorSocial,
    toggleAuthorFollow
  }
}

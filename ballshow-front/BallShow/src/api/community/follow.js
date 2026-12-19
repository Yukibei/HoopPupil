import request from '@/utils/request'

export function toggleFollow(userId) {
  return request({
    url: '/community/follow/' + userId,
    method: 'post'
  })
}

export function listFollowing() {
  return request({
    url: '/community/follow/following',
    method: 'get'
  })
}

export function listFollowers() {
  return request({
    url: '/community/follow/followers',
    method: 'get'
  })
}

export function getFollowCount(userId) {
  return request({
    url: '/community/follow/count/' + userId,
    method: 'get'
  })
}

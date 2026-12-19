import request from '@/utils/request'

export function listComment(query) {
  return request({
    url: '/community/comment/list',
    method: 'get',
    params: query
  })
}

export function addComment(data) {
  return request({
    url: '/community/comment',
    method: 'post',
    data: data
  })
}

export function removeComment(commentIds) {
  return request({
    url: '/community/comment/' + commentIds,
    method: 'delete'
  })
}

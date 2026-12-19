import request from '@/utils/request'

export function listPost(query, options = {}) {
  return request({
    url: '/community/post/list',
    method: 'get',
    params: query,
    ...options
  })
}

export function getPost(postId) {
  return request({
    url: '/community/post/' + postId,
    method: 'get'
  })
}

export function addPost(data) {
  return request({
    url: '/community/post',
    method: 'post',
    data: data
  })
}

export function updatePost(data) {
  return request({
    url: '/community/post',
    method: 'put',
    data: data
  })
}

export function removePost(postIds) {
  return request({
    url: '/community/post/' + postIds,
    method: 'delete'
  })
}

export function uploadPostAttachment(file) {
  const formData = new FormData()
  formData.append('file', file)
  return request({
    url: '/community/post/attachment/upload',
    method: 'post',
    data: formData,
    headers: { repeatSubmit: false }
  })
}

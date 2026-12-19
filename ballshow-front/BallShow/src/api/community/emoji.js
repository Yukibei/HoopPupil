import request from '@/utils/request'

export function getEmojiList(category) {
  return request({
    url: '/community/emoji/list',
    method: 'get',
    params: { category }
  })
}

export function getEmojiGroup() {
  return request({
    url: '/community/emoji/group',
    method: 'get'
  })
}

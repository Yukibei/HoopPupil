import request from '@/utils/request'

// 查询Gallery图片库管理列表
export function listGallery(query) {
  return request({
    url: '/basketball/gallery/list',
    method: 'get',
    params: query
  })
}

// 查询Gallery图片库管理详细
export function getGallery(imgId) {
  return request({
    url: '/basketball/gallery/' + imgId,
    method: 'get'
  })
}

// 新增Gallery图片库管理
export function addGallery(data) {
  return request({
    url: '/basketball/gallery',
    method: 'post',
    data: data
  })
}

// 修改Gallery图片库管理
export function updateGallery(data) {
  return request({
    url: '/basketball/gallery',
    method: 'put',
    data: data
  })
}

// 删除Gallery图片库管理
export function delGallery(imgId) {
  return request({
    url: '/basketball/gallery/' + imgId,
    method: 'delete'
  })
}

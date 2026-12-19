import request from '@/utils/request'

function createMultipartRequest(url, formData, options = {}) {
  return request({
    url,
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    },
    ...options
  })
}

function appendIfPresent(formData, key, value) {
  if (value !== undefined && value !== null && value !== '') {
    formData.append(key, value)
  }
}

// 提交ReID检索任务
export function submitReidQuery(file, topK = 10, matchId = null) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('topK', topK)
  appendIfPresent(formData, 'matchId', matchId)
  return createMultipartRequest('/reid/query', formData)
}

// 提交单图 explain 任务
export function submitReidExplain(file, options = {}) {
  const formData = new FormData()
  formData.append('file', file)
  appendIfPresent(formData, 'method', options.method)
  appendIfPresent(formData, 'layer', options.layer)
  appendIfPresent(formData, 'head', options.head)
  appendIfPresent(formData, 'alpha', options.alpha)
  return createMultipartRequest('/reid/explain', formData, {
    timeout: 180000,
    signal: options.signal,
    silentError: options.silentError
  })
}

// 提交双图 explain compare 任务
export function submitReidExplainCompare(leftFile, rightFile, options = {}) {
  const formData = new FormData()
  formData.append('left_file', leftFile)
  formData.append('right_file', rightFile)
  appendIfPresent(formData, 'method', options.method)
  appendIfPresent(formData, 'layer', options.layer)
  appendIfPresent(formData, 'head', options.head)
  appendIfPresent(formData, 'alpha', options.alpha)
  return createMultipartRequest('/reid/explain/compare', formData, { timeout: 180000 })
}

// 查询检索任务状态和结果
export function getReidTask(taskId, options = {}) {
  return request({
    url: '/reid/task/' + taskId,
    method: 'get',
    ...options
  })
}

// 查询历史检索记录
export function listReidHistory(query) {
  return request({
    url: '/reid/history',
    method: 'get',
    params: query
  })
}

// 删除检索记录
export function delReidTask(taskIds) {
  return request({
    url: '/reid/task/' + taskIds,
    method: 'delete'
  })
}

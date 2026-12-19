/**
 * 社区帖子页面上下文 (community-post)
 *
 * 为 community/post/index.vue 提供 Agent 操作接口。
 * 支持: 筛选帖子、搜索、刷新列表、读取列表概况
 */

import { findAgentElement } from '../support/agentDomUtils.js'
import { resolveActionLookupKey } from '../support/resolveActionTarget.js'

/**
 * 创建社区帖子页面上下文
 *
 * @param {Object} deps - 页面暴露的响应式引用
 * @param {import('vue').Ref} deps.rootRef - 页面根元素引用
 * @param {import('vue').Ref<Array>} deps.postList - 帖子列表
 * @param {import('vue').Ref<number>} deps.total - 帖子总数
 * @param {import('vue').Ref<boolean>} deps.loading - 加载状态
 * @param {Object} deps.queryParams - 查询参数 (reactive)
 * @param {import('vue').Ref<string>} deps.keyword - 搜索关键词
 * @param {import('vue').Ref<boolean>} deps.onlyFollowing - 仅看关注
 * @param {function} deps.getList - 刷新列表方法
 * @param {import('vue').Ref<Array>} deps.articleList - 专栏文章列表
 */
export function createCommunityPostPageContext({
  rootRef,
  postList,
  total,
  loading,
  queryParams,
  keyword,
  onlyFollowing,
  getList,
  articleList
}) {
  return {
    getElement(elementKey) {
      return findAgentElement(rootRef, elementKey)
    },

    resolveActionElement(action, role = 'default') {
      const targetKey = resolveActionLookupKey(action)
      if (!targetKey) return null
      return findAgentElement(rootRef, targetKey)
    },

    /**
     * 返回帖子列表概况
     */
    getResultSummary() {
      return {
        postCount: total?.value || 0,
        currentPage: queryParams?.pageNum || 1,
        postType: queryParams?.postType || '',
        postCategory: queryParams?.postCategory || '',
        keyword: keyword?.value || '',
        onlyFollowing: !!onlyFollowing?.value,
        hasArticles: (articleList?.value?.length || 0) > 0,
        loading: !!loading?.value
      }
    },

    /**
     * 设置筛选字段
     */
    async setField(fieldKey, value) {
      if (fieldKey === 'post-type' || fieldKey === 'postType') {
        queryParams.postType = value || undefined
      }
      if (fieldKey === 'post-category' || fieldKey === 'postCategory') {
        queryParams.postCategory = value || undefined
      }
      if (fieldKey === 'keyword') {
        keyword.value = value || ''
      }
      if (fieldKey === 'only-following' || fieldKey === 'onlyFollowing') {
        onlyFollowing.value = !!value
      }
      if (fieldKey === 'page-num' || fieldKey === 'pageNum') {
        queryParams.pageNum = Number(value) || 1
      }
    },

    /**
     * 触发按钮操作
     */
    async triggerButton(buttonKey) {
      if (buttonKey === 'refresh' || buttonKey === 'search') {
        queryParams.pageNum = 1
        await getList?.()
      }
    },

    /**
     * 重置筛选条件
     */
    async resetTask() {
      queryParams.postType = undefined
      queryParams.postCategory = undefined
      queryParams.relatedGameId = undefined
      queryParams.pageNum = 1
      keyword.value = ''
      onlyFollowing.value = false
      await getList?.()
    }
  }
}

/**
 * 社区发帖页面上下文 (community-post-edit)
 *
 * 为 community/post/edit.vue 提供 Agent 操作接口。
 * 支持: 填写内容、选择分类/类型、提交发布
 */

import { findAgentElement } from '../support/agentDomUtils.js'
import { resolveActionLookupKey } from '../support/resolveActionTarget.js'

/**
 * 创建社区发帖页面上下文
 *
 * @param {Object} deps - 页面暴露的响应式引用
 * @param {import('vue').Ref} deps.rootRef - 页面根元素引用
 * @param {Object} deps.form - 表单数据 (reactive)
 * @param {import('vue').Ref<boolean>} deps.submitting - 是否正在提交
 * @param {function} deps.handleSubmit - 提交发布方法
 * @param {import('vue').Ref<Array>} deps.uploadedAttachments - 已上传附件列表
 * @param {function} [deps.uploadImage] - 程序化上传图片 (file) => Promise
 */
export function createCommunityPostEditPageContext({
  rootRef,
  form,
  submitting,
  handleSubmit,
  uploadedAttachments,
  uploadImage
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
     * 返回当前表单状态摘要
     */
    getResultSummary() {
      return {
        content: form?.content || '',
        postType: form?.postType || 'text',
        postCategory: form?.postCategory || 'realtime',
        submitting: !!submitting?.value,
        hasContent: Boolean(form?.content?.trim()),
        attachmentCount: uploadedAttachments?.value?.length || 0
      }
    },

    /**
     * 上传用户素材（图片/视频）到帖子
     */
    async uploadUserAsset(file, options = {}) {
      if (!uploadImage) return
      const files = (options.files?.length > 1) ? options.files : [file]
      for (const f of files) {
        if (f && String(f?.type || '').startsWith('image/')) {
          await uploadImage(f)
        }
      }
    },

    /**
     * 加载内置素材（同 uploadUserAsset 通道）
     */
    async loadBuiltinAsset(file) {
      if (uploadImage && file) {
        await uploadImage(file)
      }
    },

    /**
     * 设置表单字段值
     */
    async setField(fieldKey, value) {
      if (fieldKey === 'content' || fieldKey === 'post-content') {
        form.content = value || ''
      }
      if (fieldKey === 'post-type' || fieldKey === 'postType') {
        const validTypes = ['text', 'image', 'video']
        if (validTypes.includes(value)) {
          form.postType = value
        }
      }
      if (fieldKey === 'post-category' || fieldKey === 'postCategory') {
        const validCategories = ['realtime', 'deep']
        if (validCategories.includes(value)) {
          form.postCategory = value
        }
      }
    },

    /**
     * 触发按钮操作
     */
    async triggerButton(buttonKey) {
      if (buttonKey === 'submit-button' || buttonKey === 'publish' || buttonKey === 'submit') {
        await handleSubmit?.()
      }
    },

    /**
     * 重置表单
     */
    async resetTask() {
      form.content = ''
      form.postType = 'text'
      form.postCategory = 'realtime'
    }
  }
}

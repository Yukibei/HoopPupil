/**
 * 社区发帖页面适配器 (community-post-edit)
 *
 * 将 Agent 动作分发到发帖页的 PageContext 方法。
 * 路由: /community/post/edit
 */

import { AGENT_ACTION_TYPES } from '../support/agentActionTypes.js'
import { resolveActionTarget } from '../support/resolveActionTarget.js'

function ok(action, message) {
  return { actionId: action?.actionId || '', status: 'ok', message }
}

function fail(action, message) {
  return { actionId: action?.actionId || '', status: 'failed', message }
}

function resolveActionElement(context, action, role = 'default') {
  return context.resolveActionElement?.(action, role) ||
    context.pageContext?.getElement?.(resolveActionTarget(action))
}

export default {
  pageKey: 'community-post-edit',
  route: '/community/post/edit',

  async execute(action, context) {
    const pageContext = context.pageContext
    if (!pageContext) {
      return fail(action, '发帖页面尚未就绪')
    }

    // 高亮
    if (action.kind === AGENT_ACTION_TYPES.HIGHLIGHT) {
      return context.highlightElement(
        resolveActionElement(context, action, 'spotlight'),
        action,
        '已高亮发帖区域'
      )
    }

    // 滚动
    if (action.kind === AGENT_ACTION_TYPES.SCROLL_INTO_VIEW) {
      return context.scrollElementIntoView(
        resolveActionElement(context, action, 'scroll'),
        action,
        '已滚动到发帖区域'
      )
    }

    // 上传用户素材（图片/视频附件）
    if (action.kind === AGENT_ACTION_TYPES.UPLOAD_USER_ASSET) {
      const file = action.payload?.file
      const files = action.payload?.files
      if (!file) {
        return ok(action, '跳过上传（无附件）')
      }
      try {
        await pageContext.uploadUserAsset?.(file, { files })
        const count = files?.length || 1
        return ok(action, `已上传${count > 1 ? count + '张' : ''}图片到帖子`)
      } catch (e) {
        return fail(action, `图片上传失败: ${e?.message || ''}`)
      }
    }

    // 加载内置素材（降级为上传通道）
    if (action.kind === AGENT_ACTION_TYPES.LOAD_BUILTIN_ASSET) {
      const file = action.payload?.file
      if (!file) {
        return ok(action, '跳过加载（无素材）')
      }
      try {
        await pageContext.loadBuiltinAsset?.(file)
        return ok(action, '已加载素材到帖子')
      } catch (e) {
        return fail(action, `素材加载失败: ${e?.message || ''}`)
      }
    }

    // 设置表单值（填写内容、选择分类/类型）
    if (action.kind === AGENT_ACTION_TYPES.SET_FORM_VALUE) {
      const fieldKey = action.payload?.fieldKey || ''
      const value = action.payload?.value || ''
      await pageContext.setField?.(fieldKey, value)

      const fieldLabels = {
        content: '帖子内容',
        'post-content': '帖子内容',
        'post-type': '帖子类型',
        postType: '帖子类型',
        'post-category': '帖子分类',
        postCategory: '帖子分类'
      }
      const label = fieldLabels[fieldKey] || fieldKey
      return ok(action, `已填写${label}`)
    }

    // 触发按钮（发布）
    if (action.kind === AGENT_ACTION_TYPES.TRIGGER_BUTTON) {
      await pageContext.triggerButton?.(action.payload?.buttonKey)
      return ok(action, '已触发发布操作')
    }

    // 读取表单状态
    if (action.kind === AGENT_ACTION_TYPES.READ_RESULT_SUMMARY) {
      const summary = pageContext.getResultSummary?.()
      if (!summary) {
        return fail(action, '发帖页面未就绪')
      }
      return ok(action, summary.hasContent
        ? `已填写内容(${summary.content.length}字)，类型: ${summary.postType}，分类: ${summary.postCategory}`
        : '表单为空，尚未填写内容')
    }

    return fail(action, `发帖页面暂不支持动作: ${action.kind}`)
  }
}

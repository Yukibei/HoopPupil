/**
 * Element Plus 消息组件的兼容替换模块
 *
 * 所有原来 import { ElMessage, ElNotification } from 'element-plus'
 * 改为 import { ElMessage, ElNotification } from '@/utils/element-message'
 *
 * API 完全兼容，底层走 BsMessage 自定义卡片样式。
 * ElMessageBox 也走自定义弹窗。ElLoading 保持原版。
 */
import { createElMessageProxy, createElNotificationProxy } from './bs-message'
import { createElMessageBoxProxy } from './bs-dialog'

// 替换为自定义卡片式通知
export const ElMessage = createElMessageProxy()
export const ElNotification = createElNotificationProxy()

// 替换为自定义弹窗
export const ElMessageBox = createElMessageBoxProxy()

// 透传不需要替换的组件（保持原版）
export { ElLoading } from 'element-plus'

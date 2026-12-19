import { ElLoading } from 'element-plus'
import { bsMessage } from '@/utils/bs-message'
import { bsConfirm, bsAlert, bsPrompt } from '@/utils/bs-dialog'

let loadingInstance

export default {
  // 消息提示
  msg(content) {
    bsMessage.info(content)
  },
  // 错误消息
  msgError(content) {
    bsMessage.error(content)
  },
  // 成功消息
  msgSuccess(content) {
    bsMessage.success(content)
  },
  // 警告消息
  msgWarning(content) {
    bsMessage.warning(content)
  },
  // 弹出提示
  alert(content) {
    bsAlert(content, { title: '系统提示' })
  },
  // 错误提示
  alertError(content) {
    bsAlert(content, { title: '系统提示', type: 'error' })
  },
  // 成功提示
  alertSuccess(content) {
    bsAlert(content, { title: '系统提示', type: 'success' })
  },
  // 警告提示
  alertWarning(content) {
    bsAlert(content, { title: '系统提示', type: 'warning' })
  },
  // 通知提示
  notify(content) {
    bsMessage.info(content)
  },
  // 错误通知
  notifyError(content) {
    bsMessage.error(content)
  },
  // 成功通知
  notifySuccess(content) {
    bsMessage.success(content)
  },
  // 警告通知
  notifyWarning(content) {
    bsMessage.warning(content)
  },
  // 确认窗体
  confirm(content) {
    return bsConfirm(content, {
      title: '操作确认',
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
  },
  // 提交内容
  prompt(content) {
    return bsPrompt(content, {
      title: '请输入',
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'info'
    })
  },
  // 打开遮罩层
  loading(content) {
    loadingInstance = ElLoading.service({
      lock: true,
      text: content,
      background: "rgba(0, 0, 0, 0.7)",
    })
  },
  // 关闭遮罩层
  closeLoading() {
    loadingInstance.close()
  }
}

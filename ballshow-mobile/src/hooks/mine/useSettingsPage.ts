import { computed, ref } from 'vue'
import { updateUserPassword } from '../../api/account'
import { useAuthStore } from '../../store/auth'
import { useMessageStore } from '../../store/message'
import { resolveErrorMessage } from '../../utils/format'

export const useSettingsPage = () => {
  const authStore = useAuthStore()
  const messageStore = useMessageStore()
  const submitting = ref(false)
  const oldPassword = ref('')
  const newPassword = ref('')
  const confirmPassword = ref('')

  const isLoggedIn = computed(() => authStore.isLoggedIn)

  const submitPassword = async () => {
    if (submitting.value || !isLoggedIn.value) {
      return
    }

    if (!oldPassword.value.trim() || !newPassword.value.trim()) {
      uni.showToast({
        title: '请填写完整密码信息',
        icon: 'none'
      })
      return
    }

    if (newPassword.value.trim().length < 6) {
      uni.showToast({
        title: '新密码至少 6 位',
        icon: 'none'
      })
      return
    }

    if (newPassword.value !== confirmPassword.value) {
      uni.showToast({
        title: '两次输入的新密码不一致',
        icon: 'none'
      })
      return
    }

    submitting.value = true

    try {
      await updateUserPassword({
        oldPassword: oldPassword.value.trim(),
        newPassword: newPassword.value.trim()
      })
      oldPassword.value = ''
      newPassword.value = ''
      confirmPassword.value = ''
      uni.showToast({
        title: '密码已修改',
        icon: 'success'
      })
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '密码修改失败'),
        icon: 'none'
      })
    } finally {
      submitting.value = false
    }
  }

  const clearUnread = () => {
    messageStore.clearUnreadCount()
    uni.showToast({
      title: '未读计数已清空',
      icon: 'success'
    })
  }

  const logout = async () => {
    await authStore.signOut()
    messageStore.clearUnreadCount()
    uni.showToast({
      title: '已退出登录',
      icon: 'success'
    })
    uni.reLaunch({ url: '/pages/login/index' })
  }

  return {
    submitting,
    oldPassword,
    newPassword,
    confirmPassword,
    submitPassword,
    clearUnread,
    logout
  }
}

import { computed, reactive, ref } from 'vue'
import {
  getUserProfile,
  updateUserProfile,
  uploadUserAvatar
} from '../../api/account'
import { useAuthStore } from '../../store/auth'
import { resolveErrorMessage } from '../../utils/format'

interface EditProfileFormState {
  nickName: string
  email: string
  phonenumber: string
  sex: string
}

interface ChooseImageSuccessResult {
  tempFilePaths?: string[]
}

export const useEditProfilePage = () => {
  const authStore = useAuthStore()
  const loading = ref(false)
  const submitting = ref(false)
  const uploadingAvatar = ref(false)
  const errorMessage = ref('')
  const avatarUrl = ref('')
  const formState = reactive<EditProfileFormState>({
    nickName: '',
    email: '',
    phonenumber: '',
    sex: '0'
  })

  const sexOptions = [
    { label: '保密', value: '0' },
    { label: '男', value: '1' },
    { label: '女', value: '2' }
  ]

  const isLoggedIn = computed(() => authStore.isLoggedIn)

  const applyProfile = (profile: {
    avatar?: string
    nickName?: string
    email?: string
    phonenumber?: string
    sex?: string
  }) => {
    avatarUrl.value = profile.avatar || ''
    formState.nickName = profile.nickName || ''
    formState.email = profile.email || ''
    formState.phonenumber = profile.phonenumber || ''
    formState.sex = profile.sex || '0'
  }

  const loadProfile = async () => {
    authStore.bootstrap()
    if (!authStore.isLoggedIn) {
      errorMessage.value = ''
      applyProfile({})
      return
    }

    loading.value = true
    errorMessage.value = ''

    try {
      const response = await getUserProfile()
      applyProfile(response.data || {})
    } catch (error) {
      errorMessage.value = resolveErrorMessage(error, '个人资料加载失败')
    } finally {
      loading.value = false
    }
  }

  const chooseAvatar = () => {
    if (uploadingAvatar.value || !isLoggedIn.value) {
      return
    }

    uni.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: async (result) => {
        const filePath = (result as ChooseImageSuccessResult).tempFilePaths?.[0]
        if (!filePath) {
          return
        }

        uploadingAvatar.value = true
        try {
          const response = await uploadUserAvatar(filePath)
          avatarUrl.value = response.imgUrl || avatarUrl.value
          await authStore.fetchProfile()
          uni.showToast({
            title: '头像已更新',
            icon: 'success'
          })
        } catch (error) {
          uni.showToast({
            title: resolveErrorMessage(error, '头像上传失败'),
            icon: 'none'
          })
        } finally {
          uploadingAvatar.value = false
        }
      }
    })
  }

  const submitProfile = async () => {
    if (submitting.value || !isLoggedIn.value) {
      return
    }

    if (!formState.nickName.trim()) {
      uni.showToast({
        title: '请填写昵称',
        icon: 'none'
      })
      return
    }

    submitting.value = true

    try {
      await updateUserProfile({
        nickName: formState.nickName.trim(),
        email: formState.email.trim() || undefined,
        phonenumber: formState.phonenumber.trim() || undefined,
        sex: formState.sex
      })
      await authStore.fetchProfile()
      uni.showToast({
        title: '资料已保存',
        icon: 'success'
      })
      await loadProfile()
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '资料保存失败'),
        icon: 'none'
      })
    } finally {
      submitting.value = false
    }
  }

  return {
    loading,
    submitting,
    uploadingAvatar,
    errorMessage,
    avatarUrl,
    formState,
    sexOptions,
    loadProfile,
    chooseAvatar,
    submitProfile
  }
}

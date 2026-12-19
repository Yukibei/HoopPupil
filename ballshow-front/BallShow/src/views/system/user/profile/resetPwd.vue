<template>
  <el-form ref="pwdRef" :model="user" :rules="rules" label-position="top" class="profile-form" @submit.prevent="submit">
    <el-form-item label="当前密码" prop="oldPassword">
      <el-input v-model="user.oldPassword" placeholder="请输入当前密码" type="password" autocomplete="current-password" show-password />
    </el-form-item>
    <el-form-item label="新密码" prop="newPassword">
      <el-input v-model="user.newPassword" placeholder="请输入新密码" type="password" autocomplete="new-password" show-password />
    </el-form-item>
    <el-form-item label="确认密码" prop="confirmPassword">
      <el-input v-model="user.confirmPassword" placeholder="请再次输入新密码" type="password" autocomplete="new-password" show-password />
    </el-form-item>

    <p class="profile-form__hint">新密码需为 6 至 20 位。</p>
    <div class="profile-form__actions">
      <el-button :disabled="submitting" @click="resetForm">清空输入</el-button>
      <el-button type="primary" native-type="submit" :loading="submitting">更新密码</el-button>
    </div>
  </el-form>
</template>

<script setup>
import { getCurrentInstance, reactive, ref } from 'vue'
import { updateUserPwd } from '@/api/system/user'

const pwdRef = ref()
const { proxy } = getCurrentInstance()
const submitting = ref(false)
const user = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' })

function validateConfirmation(_rule, value, callback) {
  if (user.newPassword !== value) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

const rules = {
  oldPassword: [{ required: true, message: '当前密码不能为空', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '新密码不能为空', trigger: 'blur' },
    { min: 6, max: 20, message: '长度在 6 到 20 个字符', trigger: 'blur' },
    { pattern: /^[^<>"'|\\]+$/, message: '不能包含非法字符：< > " \' \\ |', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '确认密码不能为空', trigger: 'blur' },
    { validator: validateConfirmation, trigger: 'blur' }
  ]
}

function resetForm() {
  user.oldPassword = ''
  user.newPassword = ''
  user.confirmPassword = ''
  pwdRef.value?.clearValidate()
}

function submit() {
  pwdRef.value?.validate(async valid => {
    if (!valid || submitting.value) return
    submitting.value = true
    try {
      await updateUserPwd(user.oldPassword, user.newPassword)
      proxy.$modal.msgSuccess('密码已更新')
      resetForm()
    } finally {
      submitting.value = false
    }
  })
}
</script>

<template>
  <el-form ref="userRef" :model="form" :rules="rules" label-position="top" class="profile-form" @submit.prevent="submit">
    <el-form-item label="昵称" prop="nickName">
      <el-input v-model="form.nickName" maxlength="30" autocomplete="nickname" placeholder="请输入展示昵称" />
    </el-form-item>
    <el-form-item label="手机号码" prop="phonenumber">
      <el-input v-model="form.phonenumber" maxlength="11" autocomplete="tel" inputmode="tel" placeholder="请输入手机号" />
    </el-form-item>
    <el-form-item label="邮箱地址" prop="email">
      <el-input v-model="form.email" maxlength="50" autocomplete="email" inputmode="email" placeholder="请输入邮箱地址" />
    </el-form-item>
    <el-form-item label="性别" prop="sex">
      <el-radio-group v-model="form.sex">
        <el-radio value="0">男</el-radio>
        <el-radio value="1">女</el-radio>
        <el-radio value="2">保密</el-radio>
      </el-radio-group>
    </el-form-item>

    <div class="profile-form__actions">
      <el-button :disabled="saving" @click="resetForm">恢复原值</el-button>
      <el-button type="primary" native-type="submit" :loading="saving">保存资料</el-button>
    </div>
  </el-form>
</template>

<script setup>
import { getCurrentInstance, reactive, ref, watch } from 'vue'
import { updateUserProfile } from '@/api/system/user'

const props = defineProps({ user: { type: Object, required: true } })
const emit = defineEmits(['updated'])
const { proxy } = getCurrentInstance()
const userRef = ref()
const saving = ref(false)
const form = reactive({ nickName: '', phonenumber: '', email: '', sex: '2' })

const rules = {
  nickName: [{ required: true, message: '用户昵称不能为空', trigger: 'blur' }],
  email: [
    { required: true, message: '邮箱地址不能为空', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱地址', trigger: ['blur', 'change'] }
  ],
  phonenumber: [
    { required: true, message: '手机号码不能为空', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号码', trigger: 'blur' }
  ]
}

function syncFromUser() {
  const { nickName, phonenumber, email, sex } = props.user
  Object.assign(form, { nickName: nickName || '', phonenumber: phonenumber || '', email: email || '', sex: sex || '2' })
}

function submit() {
  userRef.value?.validate(async valid => {
    if (!valid || saving.value) return
    saving.value = true
    const changes = { ...form }
    try {
      await updateUserProfile(changes)
      proxy.$modal.msgSuccess('资料已更新')
      emit('updated', changes)
    } finally {
      saving.value = false
    }
  })
}

function resetForm() {
  syncFromUser()
  userRef.value?.clearValidate()
}

watch(() => props.user, syncFromUser, { immediate: true })
</script>

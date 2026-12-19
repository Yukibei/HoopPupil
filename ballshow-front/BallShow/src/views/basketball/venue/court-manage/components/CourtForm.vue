<template>
  <el-dialog :title="isEdit ? '编辑球场' : '新增球场'" v-model="visible" width="620px" destroy-on-close class="court-form-dialog" @close="handleClose">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
      <el-form-item label="球场名称" prop="courtName">
        <el-input v-model="form.courtName" maxlength="100" show-word-limit placeholder="请输入球场名称" />
      </el-form-item>
      <el-form-item label="详细地址">
        <el-input v-model="form.address" maxlength="255" show-word-limit placeholder="请输入详细地址" />
      </el-form-item>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="场地数量" prop="courtCount">
            <el-input-number v-model="form.courtCount" :min="1" :max="99" placeholder="块" class="w-full" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="价格(元/时)">
            <el-input-number v-model="form.price" :min="0" :precision="2" placeholder="0" class="w-full" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="开放时间" prop="openTime">
            <el-input v-model="form.openTime" placeholder="如 08:00" maxlength="5" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="关闭时间" prop="closeTime">
            <el-input v-model="form.closeTime" placeholder="如 22:00" maxlength="5" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-form-item label="联系电话">
        <el-input v-model="form.phone" maxlength="50" placeholder="请输入联系电话" />
      </el-form-item>
      <el-form-item label="封面图URL">
        <el-input v-model="form.coverImg" maxlength="500" placeholder="场地封面图链接" />
      </el-form-item>
      <el-form-item label="场地描述">
        <el-input v-model="form.description" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="场地简介、设施说明等" />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="form.status">
          <el-radio value="0">正常</el-radio>
          <el-radio value="1">停用</el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="handleClose">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { getCurrentInstance, ref, reactive, computed, watch } from 'vue'
import { addCourt, updateCourt } from '@/api/basketball/venue/court'

const { proxy } = getCurrentInstance()

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  editData: { type: Object, default: null }
})
const emit = defineEmits(['update:modelValue', 'success'])

const formRef = ref()
const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})
const isEdit = computed(() => !!props.editData?.courtId)
const submitting = ref(false)

const form = reactive({
  courtId: undefined,
  courtName: '',
  address: '',
  courtCount: 1,
  openTime: '08:00',
  closeTime: '22:00',
  price: 0,
  phone: '',
  coverImg: '',
  description: '',
  status: '0'
})

const rules = {
  courtName: [{ required: true, message: '请输入球场名称', trigger: 'blur' }],
  courtCount: [{ required: true, message: '请输入场地数量', trigger: 'blur' }],
  openTime: [{ required: true, message: '请输入开放时间', trigger: 'blur' }],
  closeTime: [{ required: true, message: '请输入关闭时间', trigger: 'blur' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
}

watch(() => [props.modelValue, props.editData], ([val, edit]) => {
  if (val && edit?.courtId) {
    Object.keys(form).forEach((key) => { form[key] = edit[key] ?? form[key] })
  } else if (val && !edit) {
    resetForm()
  }
}, { immediate: true })

function handleClose() {
  visible.value = false
  resetForm()
}

function resetForm() {
  form.courtId = undefined
  form.courtName = ''
  form.address = ''
  form.courtCount = 1
  form.openTime = '08:00'
  form.closeTime = '22:00'
  form.price = 0
  form.phone = ''
  form.coverImg = ''
  form.description = ''
  form.status = '0'
}

function handleSubmit() {
  if (!formRef.value) return
  formRef.value.validate((valid) => {
    if (!valid) return
    submitting.value = true
    const api = isEdit.value ? updateCourt : addCourt
    api(form).then(() => {
      proxy.$modal.msgSuccess(isEdit.value ? '修改成功' : '新增成功')
      emit('success')
      handleClose()
    }).catch(() => {
      proxy.$modal.msgError(isEdit.value ? '修改失败' : '新增失败')
    }).finally(() => {
      submitting.value = false
    })
  })
}
</script>

<style scoped>
.w-full { width: 100%; }
.court-form-dialog :deep(.el-dialog__header) { border-bottom: 1px solid var(--bs-border); padding-bottom: 16px; }
.court-form-dialog :deep(.el-dialog__body) { padding-top: 20px; }
.court-form-dialog :deep(.el-form-item__label) { color: var(--bs-text-secondary); }
</style>

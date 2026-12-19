<template>
  <el-dialog
    v-model="visible"
    class="shoe-form-dialog"
    header-class="shoe-form-dialog__header"
    :title="isEdit ? '编辑球鞋' : '发布球鞋'"
    width="650px"
    destroy-on-close
    @close="handleClose"
  >
    <el-form ref="formRef" class="shoe-form" :model="form" :rules="rules" label-width="90px">
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="球鞋名称" prop="shoeName">
            <el-input v-model="form.shoeName" maxlength="200" placeholder="球鞋名称" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="品牌" prop="brand">
            <el-select v-model="form.brand" class="w-full" filterable allow-create>
              <el-option v-for="b in BRANDS" :key="b" :label="b" :value="b" />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="16">
        <el-col :span="10">
          <el-form-item label="型号">
            <el-input v-model="form.model" placeholder="型号" />
          </el-form-item>
        </el-col>
        <el-col :span="7">
          <el-form-item label="尺码" label-width="58px">
            <el-input v-model="form.size" placeholder="如 42" />
          </el-form-item>
        </el-col>
        <el-col :span="7">
          <el-form-item label="配色" label-width="58px">
            <el-input v-model="form.color" placeholder="配色" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="16">
        <el-col :span="8">
          <el-form-item label="售价" prop="price">
            <el-input-number v-model="form.price" :min="0" :precision="2" class="w-full" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="原价">
            <el-input-number v-model="form.originalPrice" :min="0" :precision="2" class="w-full" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="成色" prop="condition">
            <el-select v-model="form.condition" class="w-full">
              <el-option label="全新" value="new" />
              <el-option label="几乎全新" value="like_new" />
              <el-option label="二手" value="used" />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <!-- 主图上传 -->
      <el-form-item label="主图">
        <el-upload
          class="cover-uploader"
          :action="uploadUrl"
          :headers="uploadHeaders"
          :show-file-list="false"
          :on-success="handleCoverSuccess"
          accept="image/*"
        >
          <el-image v-if="form.coverImg" :src="form.coverImg" class="cover-preview" fit="cover" />
          <el-icon v-else class="cover-icon"><Plus /></el-icon>
        </el-upload>
      </el-form-item>
      <!-- 多图上传 -->
      <el-form-item label="图片列表">
        <el-upload
          :action="uploadUrl"
          :headers="uploadHeaders"
          list-type="picture-card"
          :file-list="imageFileList"
          :on-success="handleImagesSuccess"
          :on-remove="handleImagesRemove"
          accept="image/*"
          :limit="6"
        >
          <el-icon><Plus /></el-icon>
        </el-upload>
      </el-form-item>
      <el-form-item label="描述">
        <el-input v-model="form.description" type="textarea" :rows="3" maxlength="2000" show-word-limit placeholder="球鞋描述" />
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="shoe-form-footer">
        <el-button class="footer-btn footer-btn--ghost" @click="handleClose">取消</el-button>
        <el-button class="footer-btn footer-btn--primary" type="primary" :loading="submitting" @click="handleSubmit">
          {{ isEdit ? '保存' : '发布' }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { getCurrentInstance, ref, reactive, computed, watch } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { addShoe, updateShoe } from '@/api/market/shoe'
import { getToken } from '@/utils/auth'
import { BRANDS } from '../constants'

const { proxy } = getCurrentInstance()

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  editData: { type: Object, default: null }
})
const emit = defineEmits(['update:modelValue', 'success'])

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})
const isEdit = computed(() => !!props.editData?.shoeId)

const uploadUrl = import.meta.env.VITE_APP_BASE_API + '/common/upload'
const uploadHeaders = computed(() => ({ Authorization: 'Bearer ' + getToken() }))

const submitting = ref(false)
const imageFileList = ref([])

const defaultForm = {
  shoeName: '', brand: '', model: '', size: '', color: '',
  price: undefined, originalPrice: undefined, condition: 'new',
  coverImg: '', images: '', description: ''
}

const form = reactive({ ...defaultForm })

const rules = {
  shoeName: [{ required: true, message: '名称不能为空', trigger: 'blur' }],
  brand: [{ required: true, message: '品牌不能为空', trigger: 'change' }],
  price: [{ required: true, message: '价格不能为空', trigger: 'blur' }],
  condition: [{ required: true, message: '请选择成色', trigger: 'change' }]
}

watch(() => props.editData, (data) => {
  if (data && data.shoeId) {
    Object.assign(form, {
      shoeId: data.shoeId, shoeName: data.shoeName, brand: data.brand,
      model: data.model, size: data.size, color: data.color,
      price: data.price, originalPrice: data.originalPrice,
      condition: data.condition, coverImg: data.coverImg,
      images: data.images || '', description: data.description
    })
    if (data.images) {
      imageFileList.value = data.images.split(',').filter(Boolean).map((url, i) => ({
        name: 'img_' + i, url
      }))
    }
  }
}, { immediate: true })

function handleCoverSuccess(res) {
  if (res.code === 200) form.coverImg = res.url
}

function handleImagesSuccess(res) {
  if (res.code === 200) {
    const urls = form.images ? form.images.split(',').filter(Boolean) : []
    urls.push(res.url)
    form.images = urls.join(',')
  }
}

function handleImagesRemove(file) {
  const urls = form.images ? form.images.split(',').filter(Boolean) : []
  const removeUrl = file.url || file.response?.url
  form.images = urls.filter(u => u !== removeUrl).join(',')
}

function handleClose() {
  visible.value = false
  resetForm()
}

function resetForm() {
  Object.assign(form, { ...defaultForm })
  imageFileList.value = []
}

function handleSubmit() {
  proxy.$refs.formRef.validate((valid) => {
    if (!valid) return
    submitting.value = true
    const api = isEdit.value ? updateShoe : addShoe
    api(form).then(() => {
      proxy.$modal.msgSuccess(isEdit.value ? '保存成功' : '发布成功')
      emit('success')
      handleClose()
    }).catch(() => {
      proxy.$modal.msgError(isEdit.value ? '保存失败' : '发布失败')
    }).finally(() => {
      submitting.value = false
    })
  })
}
</script>

<style scoped>
.w-full { width: 100%; }

.shoe-form {
  padding-top: 6px;
}

.shoe-form-footer {
  display: flex;
  justify-content: flex-end;
  gap: 14px;
}

.footer-btn {
  min-width: 118px;
  height: 46px;
  padding: 0 26px;
  border-radius: 999px;
  font-weight: 700;
  letter-spacing: 0.04em;
  transition:
    transform 0.22s ease,
    box-shadow 0.22s ease,
    border-color 0.22s ease,
    background 0.22s ease,
    color 0.22s ease;
}

.footer-btn:hover {
  transform: translateY(-1px);
}

.footer-btn:active {
  transform: translateY(0);
}

.footer-btn--ghost {
  border-color: color-mix(in srgb, var(--bs-border, #d7dce5) 88%, #ffffff);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(244, 247, 251, 0.96));
  color: var(--bs-text-primary, #162033);
  box-shadow:
    0 12px 24px rgba(15, 23, 42, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.92);
}

.footer-btn--ghost:hover {
  border-color: color-mix(in srgb, var(--bs-primary, #2563eb) 24%, #d7dce5);
  color: var(--bs-primary, #2563eb);
}

.footer-btn--primary {
  border-color: transparent;
  background: linear-gradient(135deg, #f97316, #ef4444 56%, #c81e1e);
  color: #fff;
  box-shadow:
    0 16px 30px rgba(239, 68, 68, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.34);
}

.footer-btn--primary:hover {
  box-shadow:
    0 20px 34px rgba(239, 68, 68, 0.34),
    0 0 0 3px rgba(248, 113, 113, 0.14),
    inset 0 1px 0 rgba(255, 255, 255, 0.38);
}

.shoe-form :deep(.el-form-item) {
  margin-bottom: 20px;
}

.shoe-form :deep(.el-form-item__label) {
  font-weight: 700;
  color: var(--bs-text-primary, #172033);
}

.shoe-form :deep(.el-input__wrapper),
.shoe-form :deep(.el-select__wrapper),
.shoe-form :deep(.el-input-number .el-input__wrapper) {
  min-height: 46px;
  border-radius: 18px;
  padding: 0 15px;
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--bs-border, #d7dce5) 88%, #ffffff) inset,
    0 10px 22px rgba(15, 23, 42, 0.05);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(247, 249, 252, 0.96));
  transition:
    box-shadow 0.22s ease,
    transform 0.22s ease,
    background 0.22s ease;
}

.shoe-form :deep(.el-input__wrapper:hover),
.shoe-form :deep(.el-select__wrapper:hover),
.shoe-form :deep(.el-input-number .el-input__wrapper:hover) {
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--bs-primary, #2563eb) 20%, #d7dce5) inset,
    0 12px 26px rgba(37, 99, 235, 0.08);
}

.shoe-form :deep(.is-focus .el-input__wrapper),
.shoe-form :deep(.is-focus.el-select__wrapper),
.shoe-form :deep(.el-input-number.is-focus .el-input__wrapper) {
  box-shadow:
    0 0 0 2px rgba(37, 99, 235, 0.2) inset,
    0 14px 28px rgba(37, 99, 235, 0.12);
}

.shoe-form :deep(.el-textarea__inner) {
  min-height: 116px !important;
  border-radius: 20px;
  padding: 14px 16px;
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--bs-border, #d7dce5) 88%, #ffffff) inset,
    0 10px 22px rgba(15, 23, 42, 0.05);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(247, 249, 252, 0.96));
}

.shoe-form :deep(.el-textarea__inner:focus) {
  box-shadow:
    0 0 0 2px rgba(37, 99, 235, 0.2) inset,
    0 14px 28px rgba(37, 99, 235, 0.12);
}

.shoe-form :deep(.el-input-number) {
  width: 100%;
}

.cover-uploader :deep(.el-upload) {
  border: 1px dashed var(--el-border-color);
  border-radius: 20px;
  cursor: pointer;
  width: 120px;
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(247, 249, 252, 0.96));
  box-shadow: 0 10px 22px rgba(15, 23, 42, 0.05);
}
.cover-preview {
  width: 120px;
  height: 120px;
  border-radius: 20px;
}
.cover-icon { font-size: 28px; color: var(--bs-text-tertiary, #8c939d); }

.shoe-form :deep(.el-upload--picture-card),
.shoe-form :deep(.el-upload-list__item) {
  border-radius: 20px;
}

.shoe-form :deep(.el-upload--picture-card) {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(247, 249, 252, 0.96));
  box-shadow: 0 10px 22px rgba(15, 23, 42, 0.05);
}

.shoe-form :deep(.el-upload-list__item) {
  overflow: hidden;
}

:deep(.shoe-form-dialog) {
  border-radius: 28px;
  overflow: hidden;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.16);
}

.shoe-form-dialog :deep(.el-dialog__header) {
  margin-right: 0;
  padding: 24px 28px 8px;
}

.shoe-form-dialog :deep(.el-dialog__title) {
  font-size: 20px;
  font-weight: 800;
  letter-spacing: 0.02em;
  color: var(--bs-text-primary, #172033);
}

.shoe-form-dialog :deep(.el-dialog__body) {
  padding: 14px 28px 8px;
}

.shoe-form-dialog :deep(.el-dialog__footer) {
  padding: 12px 28px 28px;
}

.shoe-form-dialog :deep(.el-dialog__headerbtn) {
  top: 18px;
  right: 18px;
  width: 38px;
  height: 38px;
  border: 1px solid color-mix(in srgb, var(--bs-border, #d7dce5) 88%, #ffffff);
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(244, 247, 251, 0.96));
  box-shadow:
    0 10px 20px rgba(15, 23, 42, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
  transition:
    transform 0.22s ease,
    border-color 0.22s ease,
    box-shadow 0.22s ease,
    background 0.22s ease;
}

.shoe-form-dialog :deep(.el-dialog__headerbtn:hover) {
  transform: translateY(-1px);
  border-color: rgba(239, 68, 68, 0.4);
  background: linear-gradient(180deg, rgba(255, 244, 244, 0.98), rgba(255, 236, 236, 0.96));
  box-shadow:
    0 14px 24px rgba(239, 68, 68, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

.shoe-form-dialog :deep(.el-dialog__close) {
  font-size: 18px;
  color: var(--bs-text-secondary, #64748b);
}

.shoe-form-dialog :deep(.el-dialog__headerbtn:hover .el-dialog__close) {
  color: #ef4444;
}
</style>

<style lang="scss">
.shoe-form-dialog .el-dialog__headerbtn,
.shoe-form-dialog__header .el-dialog__headerbtn {
  display: flex !important;
  align-items: center;
  justify-content: center;
  padding: 0 !important;
  width: 38px !important;
  height: 38px !important;
  box-sizing: border-box;
  overflow: hidden;
  border-radius: 50% !important;
}

.shoe-form-dialog .el-dialog__headerbtn .el-dialog__close,
.shoe-form-dialog__header .el-dialog__headerbtn .el-dialog__close {
  line-height: 1;
}

html.dark,
html.theme-dark,
body.dark,
body.theme-dark,
.dark,
.theme-dark {
  .shoe-form-dialog {
    background: linear-gradient(180deg, rgba(13, 18, 28, 0.98), rgba(9, 13, 22, 0.98));
    box-shadow: 0 26px 60px rgba(0, 0, 0, 0.42);
  }

  .shoe-form-dialog .el-dialog__title,
  .shoe-form-dialog .el-form-item__label {
    color: #f8fafc;
  }

  .shoe-form-dialog .el-input__wrapper,
  .shoe-form-dialog .el-select__wrapper,
  .shoe-form-dialog .el-input-number .el-input__wrapper,
  .shoe-form-dialog .el-textarea__inner,
  .shoe-form-dialog .el-upload--picture-card,
  .shoe-form-dialog .cover-uploader .el-upload {
    background: linear-gradient(180deg, rgba(18, 24, 38, 0.98), rgba(12, 17, 28, 0.98));
    box-shadow:
      0 0 0 1px rgba(255, 255, 255, 0.12) inset,
      0 14px 28px rgba(0, 0, 0, 0.26);
    color: #f8fafc;
  }

  .shoe-form-dialog .el-input__inner,
  .shoe-form-dialog .el-textarea__inner,
  .shoe-form-dialog .el-select__placeholder,
  .shoe-form-dialog .el-input-number__decrease,
  .shoe-form-dialog .el-input-number__increase {
    color: #f8fafc;
  }

  .shoe-form-dialog .footer-btn--ghost {
    border-color: rgba(255, 255, 255, 0.14);
    background: linear-gradient(180deg, rgba(20, 26, 40, 0.98), rgba(13, 18, 30, 0.98));
    color: #f8fafc;
    box-shadow:
      0 12px 24px rgba(0, 0, 0, 0.24),
      inset 0 1px 0 rgba(255, 255, 255, 0.08);
  }

  .shoe-form-dialog .footer-btn--ghost:hover {
    border-color: rgba(248, 113, 113, 0.4);
    color: #fecaca;
  }

  .shoe-form-dialog .el-dialog__headerbtn {
    border-color: rgba(255, 255, 255, 0.14);
    background: linear-gradient(180deg, rgba(22, 28, 42, 0.98), rgba(15, 20, 32, 0.98));
    box-shadow:
      0 10px 20px rgba(0, 0, 0, 0.24),
      inset 0 1px 0 rgba(255, 255, 255, 0.08);
  }

  .shoe-form-dialog .el-dialog__close {
    color: rgba(248, 250, 252, 0.78);
  }
}
</style>

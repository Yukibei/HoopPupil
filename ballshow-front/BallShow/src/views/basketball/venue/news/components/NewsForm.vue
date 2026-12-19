<template>
  <el-dialog :title="isEdit ? '编辑资讯' : '发布资讯'" v-model="visible" width="700px" destroy-on-close class="news-form-dialog" @close="handleClose">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
      <el-form-item label="标题" prop="title">
        <el-input v-model="form.title" maxlength="200" show-word-limit placeholder="请输入资讯标题" />
      </el-form-item>
      <el-form-item label="资讯类型" prop="newsType">
        <el-select v-model="form.newsType" class="w-full">
          <el-option label="赛事预告" value="preview" />
          <el-option label="比赛结果" value="result" />
          <el-option label="转会动态" value="transfer" />
          <el-option label="综合" value="general" />
        </el-select>
      </el-form-item>
      <el-form-item label="关联球队">
        <el-input-number v-model="form.teamId" :min="0" :precision="0" placeholder="球队ID" class="w-full" />
      </el-form-item>
      <el-form-item label="封面图">
        <el-input v-model="form.coverImg" placeholder="封面图URL" />
      </el-form-item>
      <el-form-item label="资讯来源">
        <el-input v-model="form.source" placeholder="填写实际发布机构，如：球队官网" />
      </el-form-item>
      <el-form-item label="原文链接">
        <el-input v-model="form.url" placeholder="选填：原文URL" />
      </el-form-item>
      <el-form-item label="发布时间">
        <el-date-picker
          v-model="form.publishedTime"
          type="datetime"
          value-format="YYYY-MM-DD HH:mm:ss"
          format="YYYY-MM-DD HH:mm:ss"
          placeholder="选填：发布时间"
          class="w-full"
        />
      </el-form-item>
      <el-form-item label="是否置顶">
        <el-switch v-model="isTop" active-text="置顶" inactive-text="普通" />
      </el-form-item>
      <el-form-item label="状态">
        <el-radio-group v-model="form.status">
          <el-radio value="0">草稿</el-radio>
          <el-radio value="1">发布</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="正文内容" prop="content">
        <el-input v-model="form.content" type="textarea" :rows="8" placeholder="可使用 Markdown 标题、列表和段落" />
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
import { addNews, updateNews } from '@/api/basketball/venue/news'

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
const isEdit = computed(() => !!props.editData?.newsId)
const submitting = ref(false)
const isTop = ref(false)

const form = reactive({
  newsId: undefined,
  title: '',
  newsType: 'general',
  teamId: undefined,
  coverImg: '',
  source: '',
  url: '',
  publishedTime: '',
  recordSource: 'manual',
  isTop: '0',
  status: '1',
  content: ''
})

const rules = {
  title: [{ required: true, message: '标题不能为空', trigger: 'blur' }],
  newsType: [{ required: true, message: '请选择类型', trigger: 'change' }],
  content: [{ required: true, message: '内容不能为空', trigger: 'blur' }]
}

watch(() => props.editData, (val) => {
  resetForm()
  if (val) {
    Object.keys(form).forEach((key) => { form[key] = val[key] ?? form[key] })
    isTop.value = val.isTop === '1'
  }
}, { immediate: true })

watch(isTop, (val) => { form.isTop = val ? '1' : '0' })

function handleClose() {
  visible.value = false
  resetForm()
}

function resetForm() {
  form.newsId = undefined
  form.title = ''
  form.newsType = 'general'
  form.teamId = undefined
  form.coverImg = ''
  form.source = ''
  form.url = ''
  form.publishedTime = ''
  form.recordSource = 'manual'
  form.isTop = '0'
  form.status = '1'
  form.content = ''
  isTop.value = false
}

function handleSubmit() {
  if (!formRef.value) return
  formRef.value.validate((valid) => {
    if (!valid) return
    submitting.value = true
    const api = isEdit.value ? updateNews : addNews
    api(form).then(() => {
      proxy.$modal.msgSuccess(isEdit.value ? '修改成功' : '发布成功')
      emit('success')
      handleClose()
    }).catch(() => {
      proxy.$modal.msgError(isEdit.value ? '修改失败' : '发布失败')
    }).finally(() => {
      submitting.value = false
    })
  })
}
</script>

<style scoped>
.w-full { width: 100%; }
.news-form-dialog :deep(.el-dialog__header) { border-bottom: 1px solid var(--bs-border); padding-bottom: 16px; }
.news-form-dialog :deep(.el-dialog__body) { padding-top: 20px; }
.news-form-dialog :deep(.el-form-item__label) { color: var(--bs-text-secondary); }
</style>

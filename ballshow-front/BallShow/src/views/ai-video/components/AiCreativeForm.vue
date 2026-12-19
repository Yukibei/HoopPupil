<template>
  <el-card class="creative-form-card">
    <template #header>
      <div class="card-header">
        <div class="header-left">
          <el-icon><MagicStick /></el-icon>
          <span>AI创意视频创作</span>
        </div>
        <StageFlipLabel class="header-badge header-badge--flip" text="免费试用" />
      </div>
    </template>

    <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
      <!-- 创作模式选择 - 横向Radio按钮组 -->
      <div class="form-section">
        <label class="section-label">
          <el-icon><Grid /></el-icon>
          选择创作模式
        </label>
        <div class="mode-selector">
          <label
            v-for="type in filteredInputTypes"
            :key="type.id"
            :class="['mode-radio', { active: form.inputType === type.id }]"
          >
            <input
              type="radio"
              :value="type.id"
              v-model="form.inputType"
              @change="handleInputTypeChange(type.id)"
            />
            <span class="mode-name">
              <el-icon><component :is="type.icon" /></el-icon>
              {{ type.name }}
            </span>
          </label>
        </div>
      </div>

      <!-- AI服务商选择 -->
      <div class="form-section">
        <label class="section-label">
          <el-icon><Cpu /></el-icon>
          选择AI引擎
        </label>
        <div class="provider-grid">
          <div
            v-for="provider in providers"
            :key="provider.id"
            :class="['provider-card', { active: form.aiProvider === provider.id }]"
            @click="form.aiProvider = provider.id; handleProviderChange()"
          >
            <img v-if="provider.logo" :src="provider.logo" :alt="provider.name" class="provider-logo-img" />
            <div v-else class="provider-logo" :style="{ background: provider.color }">
              {{ provider.name.charAt(0) }}
            </div>
            <div class="provider-info">
              <span class="provider-name">{{ provider.name }}</span>
              <span class="provider-desc">{{ provider.description }}</span>
            </div>
            <el-icon v-if="form.aiProvider === provider.id" class="check-icon"><Check /></el-icon>
          </div>
        </div>
      </div>

      <!-- 上传素材区域 -->
      <div class="form-section" v-if="form.inputType === 'image' || form.inputType === 'video'">
        <label class="section-label">
          <el-icon><UploadFilled /></el-icon>
          {{ form.inputType === 'image' ? '上传图片素材' : '上传视频素材' }}
        </label>
        
        <!-- 新上传组件样式 -->
        <div class="custom-upload-container" @click="triggerUpload">
          <div class="custom-upload-header" v-if="!form.inputUrl">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M7 10V9C7 6.23858 9.23858 4 12 4C14.7614 4 17 6.23858 17 9V10C19.2091 10 21 11.7909 21 14C21 15.4806 20.1956 16.8084 19 17.5M7 10C4.79086 10 3 11.7909 3 14C3 15.4806 3.8044 16.8084 5 17.5M7 10C7.43285 10 7.84965 10.0688 8.24006 10.1959M12 12V21M12 12L15 15M12 12L9 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path>
            </svg>
            <p>Browse File to upload!</p>
          </div>
          <label class="custom-upload-footer" v-if="!form.inputUrl" @click.stop>
            <svg fill="currentColor" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
              <path d="M15.331 6H8.5v20h15V14.154h-8.169z"></path>
              <path d="M18.153 6h-.009v5.342H23.5v-.002z"></path>
            </svg>
            <p>{{ form.inputType === 'image' ? '支持 JPG、PNG、GIF、WebP' : '支持 MP4、AVI、MOV' }}</p>
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M5.16565 10.1534C5.07629 8.99181 5.99473 8 7.15975 8H16.8402C18.0053 8 18.9237 8.9918 18.8344 10.1534L18.142 19.1534C18.0619 20.1954 17.193 21 16.1479 21H7.85206C6.80699 21 5.93811 20.1954 5.85795 19.1534L5.16565 10.1534Z" stroke="currentColor" stroke-width="2"></path>
              <path d="M19.5 5H4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
              <path d="M10 3C10 2.44772 10.4477 2 11 2H13C13.5523 2 14 2.44772 14 3V5H10V3Z" stroke="currentColor" stroke-width="2"></path>
            </svg>
          </label>
          
          <!-- 已上传预览 -->
          <template v-if="form.inputUrl">
            <div class="preview-container">
              <img v-if="form.inputType === 'image'" :src="form.inputUrl" class="preview-media" />
              <video v-else :src="form.inputUrl" class="preview-media" controls />
              <div class="preview-overlay">
                <el-button type="danger" circle size="large" @click.stop="handleRemoveFile">
                  <el-icon><Delete /></el-icon>
                </el-button>
              </div>
              <div class="preview-badge">
                <el-icon><Check /></el-icon>
                素材已上传
              </div>
            </div>
          </template>
        </div>
        <input
          ref="fileInputRef"
          type="file"
          :accept="form.inputType === 'image' ? 'image/*' : 'video/*'"
          style="display: none"
          @change="handleFileChange"
        />
      </div>

      <!-- 创意描述 -->
      <div class="form-section">
        <label class="section-label">
          <el-icon><EditPen /></el-icon>
          描述你的创意
          <span class="required">*</span>
        </label>
        <div class="prompt-input-wrap">
          <el-input
            v-model="form.prompt"
            type="textarea"
            :rows="4"
            :placeholder="currentInputTypeConfig?.placeholder || '详细描述你想要生成的视频内容，如：一只猫咪在阳光下的草地上奔跑，背景有蓝天白云...'"
            maxlength="500"
            show-word-limit
          />
          <div class="prompt-suggestions" v-if="suggestions.length > 0">
            <span class="suggestion-label">试试这些：</span>
            <div class="suggestion-tags">
              <el-tag
                v-for="sug in suggestions"
                :key="sug"
                effect="plain"
                size="small"
                class="suggestion-tag"
                @click="form.prompt = sug"
              >
                {{ sug }}
              </el-tag>
            </div>
          </div>
        </div>
      </div>

      <!-- 高级设置 - 可折叠 -->
      <el-collapse v-model="activeCollapse" class="advanced-collapse">
        <el-collapse-item title="高级设置（可选）" name="advanced">
          <template #title>
            <div class="collapse-title">
              <el-icon><Setting /></el-icon>
              <span>高级设置</span>
            </div>
          </template>
          <div class="advanced-settings">
            <el-row :gutter="16">
              <el-col :span="12">
                <div class="setting-item">
                  <label>视频宽高比</label>
                  <el-select v-model="form.aspectRatio" class="w-full">
                    <el-option
                      v-for="ratio in currentAspectRatios"
                      :key="ratio.value"
                      :label="ratio.label"
                      :value="ratio.value"
                    >
                      <span>{{ ratio.label }}</span>
                      <span class="ratio-desc">{{ ratio.desc }}</span>
                    </el-option>
                  </el-select>
                </div>
              </el-col>
              <el-col :span="12">
                <div class="setting-item">
                  <label>视频时长</label>
                  <div class="duration-input">
                    <el-input-number
                      v-model="form.duration"
                      :min="form.aiProvider === 'kling' ? 5 : 1"
                      :max="currentMaxDuration"
                      :step="form.aiProvider === 'kling' ? 5 : 1"
                      :step-strictly="form.aiProvider === 'kling'"
                    />
                    <span class="duration-unit">秒</span>
                  </div>
                </div>
              </el-col>
            </el-row>
            <div class="setting-item full-width">
              <label>视频风格</label>
              <div class="style-options">
                <div
                  v-for="style in currentStyles"
                  :key="style.value"
                  :class="['style-card', { active: form.style === style.value }]"
                  @click="form.style = style.value"
                >
                  <el-icon><component :is="style.icon" /></el-icon>
                  <span>{{ style.label }}</span>
                </div>
              </div>
            </div>
            <div class="setting-item full-width">
              <label>视频标题（可选）</label>
              <el-input v-model="form.title" maxlength="100" show-word-limit placeholder="给视频起个名字，便于管理" />
            </div>
          </div>
        </el-collapse-item>
      </el-collapse>

      <!-- 提交按钮 -->
      <div class="form-actions">
        <el-button type="primary" size="large" :loading="creating" @click="handleSubmit" class="submit-btn" data-agent-key="generate-btn">
          <el-icon v-if="!creating"><VideoPlay /></el-icon>
          <span v-if="!creating">开始生成</span>
          <span v-else>正在创建任务...</span>
        </el-button>
        <el-tooltip content="重置表单" placement="top">
          <el-button circle size="large" @click="handleReset" class="reset-btn" aria-label="重置表单">
            <el-icon><RefreshRight /></el-icon>
          </el-button>
        </el-tooltip>
      </div>
    </el-form>
  </el-card>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { getCurrentInstance } from 'vue'
import { ElMessage } from '@/utils/element-message'
import {
  MagicStick,
  Grid,
  Check,
  UploadFilled,
  Picture,
  VideoCamera,
  Delete,
  EditPen,
  Cpu,
  Setting,
  VideoPlay,
  RefreshRight
} from '@element-plus/icons-vue'
import StageFlipLabel from '@/components/ui/StageFlipLabel.vue'
import {
  AI_VIDEO_PROVIDERS,
  INPUT_TYPES,
  getProviderConfig,
  getAspectRatios,
  getStyles
} from '@/utils/ai-providers'
import { upload } from '@/api/upload'

const { proxy } = getCurrentInstance()
const emit = defineEmits(['created'])

const formRef = ref(null)
const fileInputRef = ref(null)
const creating = ref(false)
const activeCollapse = ref([])
const rawFile = ref(null)

const providers = AI_VIDEO_PROVIDERS

// 根据当前选择的AI服务商过滤支持的输入类型
const filteredInputTypes = computed(() => {
  const config = getProviderConfig(form.aiProvider)
  const supported = config ? config.supportedInputTypes : ['text', 'image']
  return INPUT_TYPES.filter(t => supported.includes(t.id))
})

const form = reactive({
  inputType: 'text',
  aiProvider: 'kling',
  prompt: '',
  inputUrl: '',
  aspectRatio: '16:9',
  duration: 5,
  style: 'realistic',
  title: ''
})

const rules = {
  inputType: [{ required: true, message: '请选择创作模式', trigger: 'change' }],
  aiProvider: [{ required: true, message: '请选择AI服务商', trigger: 'change' }],
  prompt: [
    { required: true, message: '请输入创意描述', trigger: 'blur' },
    { min: 3, max: 500, message: '描述长度 3-500 字', trigger: 'blur' }
  ],
  inputUrl: [{ required: true, message: '请上传素材', trigger: 'change' }]
}

// 创意建议
const suggestions = computed(() => {
  if (form.inputType === 'text') {
    return [
      '一只金毛犬在海滩上奔跑，夕阳西下',
      '宇航员在火星表面行走，远处有地球',
      '城市夜景的车水马龙，霓虹灯闪烁'
    ]
  } else if (form.inputType === 'image') {
    return [
      '添加动态雨滴效果',
      '让照片中的人物动起来',
      '延展画面场景'
    ]
  } else {
    return [
      '慢动作效果',
      '添加转场特效',
      '提取精彩片段'
    ]
  }
})

// 当前服务商配置
const currentProviderConfig = computed(() => getProviderConfig(form.aiProvider))

// 当前输入类型配置
const currentInputTypeConfig = computed(() => INPUT_TYPES.find(t => t.id === form.inputType))

// 当前宽高比选项
const currentAspectRatios = computed(() => {
  return getAspectRatios(form.aiProvider)
})

// 当前最大时长
const currentMaxDuration = computed(() => {
  return currentProviderConfig.value?.maxDuration || 10
})

// 当前风格选项
const currentStyles = computed(() => {
  return getStyles(form.aiProvider)
})

// 监听输入类型变化
function handleInputTypeChange(type) {
  form.inputType = type
  form.inputUrl = ''
  if (formRef.value) {
    formRef.value.clearValidate('inputUrl')
  }
}

// 监听服务商变化
function handleProviderChange() {
  if (form.aiProvider === 'kling' && ![5, 10].includes(form.duration)) form.duration = 5
  // 如果当前输入类型不被新服务商支持，自动切到 text
  const config = getProviderConfig(form.aiProvider)
  const supported = config ? config.supportedInputTypes : ['text', 'image']
  if (!supported.includes(form.inputType)) {
    form.inputType = 'text'
    handleRemoveFile()
  }
  const ratios = getAspectRatios(form.aiProvider)
  if (ratios.length > 0) {
    form.aspectRatio = ratios[0].value
  }
  const styles = getStyles(form.aiProvider)
  if (styles.length > 0) {
    form.style = styles[0].value
  }
}

// 触发文件上传
function triggerUpload() {
  fileInputRef.value?.click()
}

// 处理文件选择
function handleFileChange(event) {
  const file = event.target.files?.[0]
  if (!file) return

  const maxSize = form.inputType === 'image' ? 10 * 1024 * 1024 : 100 * 1024 * 1024
  if (file.size > maxSize) {
    ElMessage.error(`文件大小超过限制 (${form.inputType === 'image' ? '10MB' : '100MB'})`)
    return
  }

  form.inputUrl = URL.createObjectURL(file)
  rawFile.value = file
  event.target.value = ''
}

// 处理拖拽
function handleDrop(event) {
  const file = event.dataTransfer?.files?.[0]
  if (!file) return

  const isImage = form.inputType === 'image'
  const isVideo = form.inputType === 'video'
  const validTypes = isImage
    ? ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
    : ['video/mp4', 'video/avi', 'video/quicktime', 'video/webm']

  if (!validTypes.includes(file.type)) {
    ElMessage.error(`请上传${isImage ? '图片' : '视频'}文件`)
    return
  }

  handleFileChange({ target: { files: [file], value: '' } })
}

// 移除已上传文件
function handleRemoveFile() {
  if (form.inputUrl?.startsWith('blob:')) {
    URL.revokeObjectURL(form.inputUrl)
  }
  form.inputUrl = ''
  rawFile.value = null
}

// 重置表单
function handleReset() {
  form.inputType = 'text'
  form.aiProvider = 'kling'
  form.prompt = ''
  form.inputUrl = ''
  rawFile.value = null
  form.aspectRatio = '16:9'
  form.duration = 5
  form.style = 'realistic'
  form.title = ''
  if (formRef.value) {
    formRef.value.clearValidate()
  }
}

// 提交表单
async function handleSubmit() {
  if (creating.value) return
  creating.value = true
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) {
    creating.value = false
    return
  }
  try {
    // 图片/视频模式：先上传文件到服务器
    let serverUrl = undefined
    if (form.inputType !== 'text' && rawFile.value) {
      const formData = new FormData()
      formData.append('file', rawFile.value)
      const uploadRes = await upload(formData)
      if (uploadRes.code !== 200) {
        ElMessage.error('素材上传失败: ' + (uploadRes.msg || '未知错误'))
        creating.value = false
        return
      }
      serverUrl = uploadRes.url || uploadRes.fileName
    }

    const payload = {
      inputType: form.inputType,
      aiProvider: form.aiProvider,
      prompt: form.prompt,
      inputUrl: serverUrl,
      aspectRatio: form.aspectRatio,
      duration: form.duration,
      style: form.style,
      title: form.title || generateDefaultTitle()
    }

    emit('created', payload, (success) => {
      creating.value = false
      if (success) handleReset()
    })
  } catch (e) {
    ElMessage.error('提交失败: ' + (e.message || '未知错误'))
    creating.value = false
  }
}

// 生成默认标题
function generateDefaultTitle() {
  const typeNames = { text: '文字生成', image: '图生视频', video: '视频合成' }
  const providerNames = { kling: '可灵', jimeng: '即梦', runway: 'Runway', pika: 'Pika' }
  return `${providerNames[form.aiProvider]}-${typeNames[form.inputType]}-${Date.now().toString().slice(-6)}`
}

defineExpose({ creating, form, handleSubmit })
</script>

<style scoped lang="scss" src="../styles/creative-form.scss"></style>

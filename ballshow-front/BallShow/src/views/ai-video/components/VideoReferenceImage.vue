<template>
  <div class="video-reference">
    <img v-if="previewUrl" :src="previewUrl" alt="已选参考图片" />
    <div>
      <p>{{ modelValue?.name || label }}</p>
      <p v-if="!modelValue" class="video-hint">JPG、PNG 或 WebP，最大 10 MB</p>
      <div class="video-inline-actions">
        <button type="button" class="video-button" :disabled="disabled" @click="input?.click()">
          {{ modelValue ? '更换图片' : '选择图片' }}
        </button>
        <button v-if="modelValue" type="button" class="video-button" :disabled="disabled" @click="clearImage">移除</button>
      </div>
      <p v-if="error" class="video-error" role="alert">{{ error }}</p>
    </div>
    <input ref="input" type="file" accept="image/jpeg,image/png,image/webp" hidden @change="selectImage" />
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({ modelValue: File, label: String, disabled: Boolean })
const emit = defineEmits(['update:modelValue'])
const previewUrl = ref('')
const input = ref(null)
const error = ref('')

watch(() => props.modelValue, (file, _, onCleanup) => {
  if (!file) {
    previewUrl.value = ''
    return
  }
  const url = URL.createObjectURL(file)
  previewUrl.value = url
  onCleanup(() => URL.revokeObjectURL(url))
}, { immediate: true })

function clearImage() {
  error.value = ''
  emit('update:modelValue', null)
}

function selectImage(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || !file.size || file.size > 10 * 1024 * 1024) {
    error.value = '请选择 10 MB 以内的 JPG、PNG 或 WebP 图片。'
    return
  }
  error.value = ''
  emit('update:modelValue', file)
}
</script>

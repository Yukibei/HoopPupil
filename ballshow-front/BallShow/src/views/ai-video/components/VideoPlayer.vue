<template>
  <el-dialog v-model="visible" :title="title" width="min(760px, 94vw)" destroy-on-close @closed="emit('close')">
    <video :src="videoUrl" :poster="posterUrl" controls playsinline preload="metadata" :aria-label="title"
      @error="hasError = true" />
    <p v-if="hasError" role="alert">预览加载失败，可以尝试下载文件。</p>
    <template #footer>
      <el-button @click="visible = false">关闭</el-button>
      <el-button type="primary" :icon="Download" @click="emit('download')">下载视频</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref } from 'vue'
import { Download } from '@element-plus/icons-vue'

defineProps({ title: String, videoUrl: String, posterUrl: String })
const emit = defineEmits(['close', 'download'])
const visible = ref(true)
const hasError = ref(false)
</script>

<style scoped>
video { display: block; width: 100%; max-height: 64dvh; border-radius: 20px; background: #122738; }
p { margin: 10px 0 0; color: #9f2f28; }
</style>

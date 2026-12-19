<template>
  <img v-if="url" :src="url" class="heatmap-img" alt="识别模型在比赛截图上的注意力分布" />
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({ image: { type: Blob, required: true } })
const url = ref('')

watch(() => props.image, (image, _previous, onCleanup) => {
  const objectUrl = URL.createObjectURL(image)
  url.value = objectUrl
  onCleanup(() => URL.revokeObjectURL(objectUrl))
}, { immediate: true })
</script>

<style scoped>
.heatmap-img {
  display: block;
  width: 100%;
  max-height: 380px;
  object-fit: contain;
  border-radius: 16px;
  background: var(--chip, #eef6fc);
}
</style>

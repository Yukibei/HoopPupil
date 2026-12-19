<template>
  <fieldset class="video-fields scene-picker" :disabled="disabled">
    <legend>{{ label }}</legend>
    <div class="video-scenes">
      <label v-for="scene in scenes" :key="scene.id" class="video-scene">
        <input type="radio" :name="name" :value="scene.id" :checked="modelValue === scene.id"
          @change="emit('update:modelValue', scene.id)" />
        <span class="scene-copy">
          <strong>{{ scene.title }}</strong>
          <small>{{ scene.detail }}</small>
        </span>
        <el-icon v-if="modelValue === scene.id" class="scene-check" aria-hidden="true"><Check /></el-icon>
      </label>
    </div>
  </fieldset>
</template>

<script setup>
import { Check } from '@element-plus/icons-vue'

defineProps({
  scenes: { type: Array, required: true },
  label: { type: String, required: true },
  name: { type: String, required: true },
  disabled: Boolean,
  modelValue: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <div class="avatar-with-frame" :class="[frameClass, sizeClass]">
    <img :src="avatarUrl" :alt="alt" class="avatar-with-frame__img" />
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  avatarUrl: { type: String, default: '' },
  avatarFrame: { type: String, default: '' },
  size: { type: String, default: 'normal' }, // badge | small | normal | medium | large | xlarge | 2xl | 3xl
  alt: { type: String, default: 'avatar' }
})

const frameClass = computed(() => {
  const f = props.avatarFrame || ''
  if (!f) return 'avatar-with-frame--none'
  return `avatar-with-frame--${f}`
})

const sizeClass = computed(() => `avatar-with-frame--${props.size}`)
</script>

<style scoped>
.avatar-with-frame {
  position: relative;
  border-radius: 50%;
  padding: 4px;
  background: var(--el-border-color);
}

.avatar-with-frame__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
  display: block;
}

/* sizes */
.avatar-with-frame--badge {
  width: 76px;
  height: 76px;
}

.avatar-with-frame--small {
  width: 32px;
  height: 32px;
}

.avatar-with-frame--normal {
  width: 40px;
  height: 40px;
}

.avatar-with-frame--medium {
  width: 84px;
  height: 84px;
}

.avatar-with-frame--large {
  width: 96px;
  height: 96px;
}

.avatar-with-frame--xlarge {
  width: 120px;
  height: 120px;
}

.avatar-with-frame--2xl {
  width: 132px;
  height: 132px;
}

.avatar-with-frame--3xl {
  width: 148px;
  height: 148px;
}

/* frame styles */
.avatar-with-frame--none {
  padding: 2px;
  background: var(--el-border-color-light);
}

.avatar-with-frame--gold {
  background: linear-gradient(135deg, #ffd700 0%, #b8860b 50%, #ffd700 100%);
  box-shadow: 0 0 8px rgba(212, 160, 18, 0.5);
}

.avatar-with-frame--silver {
  background: linear-gradient(135deg, #e5e7eb 0%, #9ca3af 50%, #e5e7eb 100%);
  box-shadow: 0 0 8px rgba(156, 163, 175, 0.5);
}

.avatar-with-frame--bronze {
  background: linear-gradient(135deg, #cd7f32 0%, #8b4513 50%, #cd7f32 100%);
  box-shadow: 0 0 8px rgba(184, 115, 51, 0.5);
}

.avatar-with-frame--blue {
  background: linear-gradient(135deg, #60a5fa 0%, #2563eb 50%, #60a5fa 100%);
  box-shadow: 0 0 8px rgba(59, 130, 246, 0.5);
}

.avatar-with-frame--red {
  background: linear-gradient(135deg, #f87171 0%, #dc2626 50%, #f87171 100%);
  box-shadow: 0 0 8px rgba(239, 68, 68, 0.5);
}
</style>

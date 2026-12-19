<template>
  <div :class="['community-avatar', sizeClass]" v-bind="$attrs">
    <img v-if="src && !imgError" :src="src" :alt="name" @error="imgError = true" />
    <span v-else>{{ displayText }}</span>
  </div>
</template>

<script setup name="UserAvatar">
const props = defineProps({
  src: { type: String, default: '' },
  name: { type: String, default: '' },
  size: { type: String, default: 'md' } // sm, md, lg
})

const imgError = ref(false)
watch(() => props.src, () => { imgError.value = false })

const sizeClass = computed(() => {
  if (props.size === 'lg') return 'community-avatar--lg'
  if (props.size === 'sm') return 'community-avatar--sm'
  return ''
})

const displayText = computed(() => {
  const n = (props.name || '').trim()
  if (n.length) return n[0].toUpperCase()
  return '?'
})
</script>

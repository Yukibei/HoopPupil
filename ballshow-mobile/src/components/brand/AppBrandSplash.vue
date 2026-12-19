<script setup lang="ts">
import BrandLaunchScreen from './BrandLaunchScreen.vue'

defineProps<{
  visible: boolean
}>()
</script>

<template>
  <BrandLaunchScreen
    :visible="visible"
    variant="overlay"
  />
</template>

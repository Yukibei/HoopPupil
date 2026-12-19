<template>
  <section class="not-found-page">
    <NotFoundMessage @back="handleBack" />
    <NotFoundCharacters />
    <NotFoundCircles />
  </section>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import NotFoundCharacters from './components/NotFoundCharacters.vue'
import NotFoundCircles from './components/NotFoundCircles.vue'
import NotFoundMessage from './components/NotFoundMessage.vue'

const router = useRouter()

function handleBack() {
  if (window.history.length > 1) {
    router.back()
    return
  }
  router.push('/index')
}
</script>

<style scoped lang="scss">
.not-found-page {
  position: relative;
  display: flex;
  min-height: 100vh;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: #000;
}
</style>

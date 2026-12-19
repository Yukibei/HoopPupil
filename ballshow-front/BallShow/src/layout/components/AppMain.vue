<template>
  <section class="app-main">
    <router-view v-slot="{ Component, route: viewRoute }">
      <transition name="fade-transform" mode="out-in">
        <keep-alive :include="tagsViewStore.cachedViews" :exclude="['PlayerPk']">
          <component v-if="!viewRoute.meta.link" :is="Component" :key="viewRoute.path" />
        </keep-alive>
      </transition>
    </router-view>
    <IframeToggle />
    <Copyright />
  </section>
</template>

<script setup>
import { watch } from 'vue'
import { useRoute } from 'vue-router'
import Copyright from './Copyright/index'
import IframeToggle from './IframeToggle/index'
import useTagsViewStore from '@/store/modules/tagsView'

const route = useRoute()
const tagsViewStore = useTagsViewStore()

watch(() => route.fullPath, () => {
  if (route.meta.link) tagsViewStore.addIframeView(route)
}, { immediate: true })
</script>

<style scoped>
.app-main { width: 100%; position: relative; }
</style>

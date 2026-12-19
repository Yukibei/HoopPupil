<script setup lang="ts">
import { onReady, onShow, onUnload } from '@dcloudio/uni-app'
import BrandLaunchScreen from '../../components/brand/BrandLaunchScreen.vue'
import { markServiceBootStage } from '../../utils/app/bootProbe'

let enterTimer: ReturnType<typeof setTimeout> | null = null

const openHome = (reason: string) => {
  markServiceBootStage(`Index Boot 进入首页: ${reason}`)
  uni.reLaunch({
    url: '/pages/index/index',
    success: () => {
      markServiceBootStage(`Index Boot reLaunch 首页成功: ${reason}`)
    },
    fail: (error) => {
      markServiceBootStage(`Index Boot reLaunch 首页失败: ${reason}`)
      console.error('[ballshow-mobile][boot] Index Boot reLaunch home failed', error)
    },
    complete: () => {
      markServiceBootStage(`Index Boot reLaunch 首页完成: ${reason}`)
    }
  })
}

onReady(() => {
  markServiceBootStage('Index Boot onReady')
  enterTimer = setTimeout(() => {
    openHome('auto')
  }, 32)
})

onShow(() => {
  markServiceBootStage('Index Boot onShow')
})

onUnload(() => {
  if (!enterTimer) {
    return
  }

  clearTimeout(enterTimer)
  enterTimer = null
})

</script>

<template>
  <BrandLaunchScreen :visible="false" />
</template>

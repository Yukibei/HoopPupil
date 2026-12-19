<script setup lang="ts">
import AppMaskIcon from '../../../../components/icon/AppMaskIcon.vue'
import { isAppMediaFallbackUrl } from '../../../../utils/media/fallback'
import AiWorkbenchIcon from '../AiWorkbenchIcon.vue'
import type { AiCenterTask } from '../content'

defineProps<{
  isH5: boolean
  tasks: AiCenterTask[]
}>()

const emit = defineEmits<{
  open: [task: AiCenterTask]
}>()

const svgToDataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

const metaIconSrcMap = {
  train: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="6.2" stroke-width="1.9"/><path d="M12 5.8v12.4M5.8 12h12.4" stroke-width="1.9" stroke-linecap="round"/><path d="M7.7 7.7c2.3 2.1 6.3 2.1 8.6 0M7.7 16.3c2.3-2.1 6.3-2.1 8.6 0" stroke-width="1.9" stroke-linecap="round"/></svg>`),
  pose: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="5.5" r="2.2" stroke-width="1.9"/><path d="M12 8v5.2M12 10.2l-4 2.5M12 10.2l4 2.5M12 13.2l-3.2 5M12 13.2l3.2 5" stroke-width="1.9" stroke-linecap="round"/></svg>`),
  report: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 4.8h7.8L18 8v10a1.8 1.8 0 0 1-1.8 1.8H8.8A1.8 1.8 0 0 1 7 18V4.8Z" stroke-width="1.9" stroke-linejoin="round"/><path d="M14.8 4.8V8H18" stroke-width="1.9" stroke-linejoin="round"/><path d="M10 12h5M10 15h5" stroke-width="1.9" stroke-linecap="round"/></svg>`)
} as const

const openTask = (task: AiCenterTask) => emit('open', task)
</script>

<template>
  <view v-if="isH5" class="ai-task-strip ai-task-strip--web">
    <view class="ai-task-strip__track">
      <view
        v-for="task in tasks"
        :key="task.key"
        class="ai-task-card"
        :class="[`ai-task-card--${task.tone}`, { 'ai-task-card--featured': !!task.imageUrl }]"
        @tap="openTask(task)"
      >
        <view class="ai-task-card__copy">
          <text class="ai-task-card__eyebrow">{{ task.eyebrow }}</text>
          <text class="ai-task-card__title">{{ task.title }}</text>
          <text class="ai-task-card__desc">{{ task.description }}</text>
        </view>

        <view v-if="task.imageUrl" class="ai-task-card__media">
          <image
            class="ai-task-card__image"
            :src="task.imageUrl"
            mode="aspectFill"
            :style="{ objectPosition: task.imagePosition || 'center center' }"
          />
          <view v-if="isAppMediaFallbackUrl(task.imageUrl)" class="ai-task-card__media-fallback">
            <AiWorkbenchIcon :name="task.icon" class="ai-task-card__media-icon" />
          </view>
        </view>

        <view class="ai-task-card__footer">
            <view class="ai-task-card__meta">
              <view class="ai-task-card__meta-mark">
                <AppMaskIcon
                  class="ai-task-card__meta-icon"
                  :class="`ai-task-card__meta-icon--${task.icon}`"
                  :src="metaIconSrcMap[task.icon]"
                />
              </view>
              <text class="ai-task-card__meta-text">{{ task.meta }}</text>
            </view>
          <view class="ai-task-card__arrow-shell">
            <AiWorkbenchIcon name="arrow" class="ai-task-card__arrow" />
          </view>
        </view>
      </view>
    </view>
  </view>

  <scroll-view v-else class="ai-task-strip" scroll-x enable-flex :show-scrollbar="false">
    <view class="ai-task-strip__track">
      <view
        v-for="task in tasks"
        :key="task.key"
        class="ai-task-card"
        :class="[`ai-task-card--${task.tone}`, { 'ai-task-card--featured': !!task.imageUrl }]"
        @tap="openTask(task)"
      >
        <view class="ai-task-card__copy">
          <text class="ai-task-card__eyebrow">{{ task.eyebrow }}</text>
          <text class="ai-task-card__title">{{ task.title }}</text>
          <text class="ai-task-card__desc">{{ task.description }}</text>
        </view>

        <view v-if="task.imageUrl" class="ai-task-card__media">
          <image
            class="ai-task-card__image"
            :src="task.imageUrl"
            mode="aspectFill"
            :style="{ objectPosition: task.imagePosition || 'center center' }"
          />
          <view v-if="isAppMediaFallbackUrl(task.imageUrl)" class="ai-task-card__media-fallback">
            <AiWorkbenchIcon :name="task.icon" class="ai-task-card__media-icon" />
          </view>
        </view>

        <view class="ai-task-card__footer">
            <view class="ai-task-card__meta">
              <view class="ai-task-card__meta-mark">
                <AppMaskIcon
                  class="ai-task-card__meta-icon"
                  :class="`ai-task-card__meta-icon--${task.icon}`"
                  :src="metaIconSrcMap[task.icon]"
                />
              </view>
              <text class="ai-task-card__meta-text">{{ task.meta }}</text>
            </view>
          <view class="ai-task-card__arrow-shell">
            <AiWorkbenchIcon name="arrow" class="ai-task-card__arrow" />
          </view>
        </view>
      </view>
    </view>
  </scroll-view>
</template>

<style scoped lang="scss" src="../panels/task-strip.scss"></style>

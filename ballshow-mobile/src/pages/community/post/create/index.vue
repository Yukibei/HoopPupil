<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import MobileAttachmentUploader from '../../_components/MobileAttachmentUploader.vue'
import AppPageHeader from '../../../_components/AppPageHeader.vue'
import MobileActionButton from '../../../_components/MobileActionButton.vue'
import MobileSubpageIntroCard from '../../../_components/shells/MobileSubpageIntroCard.vue'
import { COMMUNITY_PAGE_ROUTES } from '../../../../utils/pageRoutes'
import { createTips, createTopicOptions } from '../pageContent'
import { useCommunityCreatePage } from './useCommunityCreatePage'

const {
  formState,
  hydratingDraft,
  uploadedAttachments,
  isLoggedIn,
  contentLength,
  showUploader,
  uploaderMode,
  submitLoading,
  prefillLabel,
  openLogin,
  submit,
  handlePageLoad,
  handlePageShow
} = useCommunityCreatePage()

const draftTitle = ref('')
const selectedTopics = ref<string[]>(['战术讨论'])

const attachmentCount = computed(() => uploadedAttachments.value.length)
const isAgentPrefill = computed(() => prefillLabel.value.includes('小龙虾'))
const mediaModeLabel = computed(() => {
  if (formState.postType === 'text') {
    return '当前为文本模式'
  }

  return uploaderMode.value === 'video' ? '当前为视频模式' : '当前为图片模式'
})
const createSignals = computed(() => {
  if (!isLoggedIn.value) {
    return [
      { label: '发布', value: '登录后开启' },
      { label: '形式', value: '文字 / 图文 / 视频' },
      { label: '去向', value: '回到社区主场' }
    ]
  }

  return [
    { label: '方向', value: selectedTopics.value.length ? `${selectedTopics.value.length} 个已选` : '待选择' },
    { label: '正文', value: `${contentLength.value}/2000` },
    { label: '素材', value: showUploader.value ? `${attachmentCount.value} 个附件` : '纯文字讨论' }
  ]
})
const createIntroTitle = computed(() => {
  if (hydratingDraft.value) {
    return '正在整理联动内容，稍后就能继续发帖'
  }

  if (prefillLabel.value) {
    if (isAgentPrefill.value) {
      return '小龙虾已把你的口令变成发帖草稿'
    }
    return '把这条资讯变成你的讨论观点'
  }

  return '先写清观点，再决定要不要带图片或视频'
})
const createIntroDescription = computed(() => {
  if (!isLoggedIn.value) {
    return '登录后可发起文字、图片或视频讨论，发布完成会回到社区主场继续互动。'
  }

  if (prefillLabel.value) {
    if (isAgentPrefill.value) {
      return `${prefillLabel.value}，你可以继续改正文、补标题和选择讨论方向。最终发布仍由你手动确认。`
    }
    return hydratingDraft.value
      ? '系统正在同步资讯摘要和封面，整理完成后你可以继续补充自己的判断。'
      : `${prefillLabel.value}，你可以直接补充个人观点、标题和讨论方向。`
  }

  return '先把标题和核心判断写清楚，再选择话题标签与素材，整页会更像社区里的主贴而不是工具表单。'
})
const publishLabel = computed(() => (submitLoading.value ? '发布中...' : '发布'))

const toggleTopic = (topic: string) => {
  if (selectedTopics.value.includes(topic)) {
    selectedTopics.value = selectedTopics.value.filter((item) => item !== topic)
    return
  }

  selectedTopics.value = [...selectedTopics.value, topic]
}

const publishPost = async () => {
  if (submitLoading.value) {
    return
  }

  const originalContent = formState.content
  const prefixLines = [
    draftTitle.value.trim(),
    selectedTopics.value.length ? selectedTopics.value.map((item) => `#${item}`).join(' ') : ''
  ].filter(Boolean)

  formState.content = [prefixLines.join('\n'), originalContent.trim()].filter(Boolean).join('\n\n')

  try {
    await submit()
  } finally {
    formState.content = originalContent
  }
}

onLoad((query) => {
  handlePageLoad(query)
})

onShow(() => {
  void handlePageShow()
})
</script>

<template>
  <view class="create-post-page">
    <AppPageHeader subtitle="发起讨论" :back-url="COMMUNITY_PAGE_ROUTES.center">
      <view class="create-post-header__action" :class="{ 'create-post-header__action--disabled': submitLoading }" @tap="publishPost">
        <text class="create-post-header__action-text">{{ publishLabel }}</text>
      </view>
    </AppPageHeader>

    <MobileSubpageIntroCard
      :eyebrow="isAgentPrefill ? '小龙虾代办' : prefillLabel ? '资讯联动' : '社区主场'"
      :title="createIntroTitle"
      :description="createIntroDescription"
      :stats="createSignals"
    />

    <view v-if="!isLoggedIn" class="page-state-card">
      <text class="page-state-card__title">登录后发起讨论</text>
      <text class="page-state-card__desc">支持文字、图片和视频主贴，发出后会直接回到社区主场继续互动。</text>
      <MobileActionButton @tap="openLogin">去登录</MobileActionButton>
    </view>

    <template v-else>
      <view v-if="prefillLabel" class="prefill-card">
        <text class="prefill-card__title">{{ isAgentPrefill ? '代办状态' : '联动状态' }}</text>
        <text class="prefill-card__desc">
          {{ hydratingDraft ? '正在同步资讯封面与摘要...' : prefillLabel }}
        </text>
      </view>

      <view class="editor-card">
        <view class="editor-card__head">
          <text class="editor-card__eyebrow">主贴标题</text>
          <text class="editor-card__meta">发布到社区热聊</text>
        </view>
        <input v-model.trim="draftTitle" class="editor-card__title-input" type="text" placeholder="请输入标题..." />
        <textarea
          v-model="formState.content"
          class="editor-card__textarea"
          maxlength="2000"
          :disabled="hydratingDraft"
          placeholder="分享你的篮球见解、战术分析或实战心得..."
        />
      </view>

      <view class="topic-section">
        <text class="topic-section__title">讨论方向</text>
        <text class="topic-section__desc">给这条主贴补上 1-2 个方向标签，列表里会更容易被一眼看懂。</text>
        <view class="topic-chip-row">
          <text
            v-for="item in createTopicOptions"
            :key="item"
            class="topic-chip"
            :class="{ 'topic-chip--active': selectedTopics.includes(item) }"
            @tap="toggleTopic(item)"
          >
            # {{ item }}
          </text>
        </view>
      </view>

      <view class="media-section">
        <view class="media-section__head">
          <text class="media-section__title">媒体素材</text>
          <text class="media-section__meta">{{ mediaModeLabel }}</text>
        </view>

        <view class="media-type-row">
          <text
            class="media-type-chip"
            :class="{ 'media-type-chip--active': formState.postType === 'text' }"
            @tap="formState.postType = 'text'"
          >
            文本
          </text>
          <text
            class="media-type-chip"
            :class="{ 'media-type-chip--active': formState.postType === 'image' }"
            @tap="formState.postType = 'image'"
          >
            图文
          </text>
          <text
            class="media-type-chip"
            :class="{ 'media-type-chip--active': formState.postType === 'video' }"
            @tap="formState.postType = 'video'"
          >
            视频
          </text>
        </view>

        <view v-if="showUploader" class="uploader-shell">
          <MobileAttachmentUploader
            v-model="uploadedAttachments"
            :type="uploaderMode"
            :disabled="submitLoading"
          />
        </view>
      </view>

      <view class="tips-card">
        <text class="tips-card__title">写作小贴士</text>
        <text v-for="item in createTips" :key="item" class="tips-card__line">• {{ item }}</text>
        <text class="tips-card__line">• 当前正文 {{ contentLength }}/2000，附件 {{ attachmentCount }} 个。</text>
      </view>

      <MobileActionButton class="primary-cta--block" :loading="submitLoading" @tap="publishPost">
        {{ submitLoading ? '发布中...' : '发布讨论' }}
      </MobileActionButton>
    </template>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>

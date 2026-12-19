<template>
  <div class="community-post-edit-page" ref="pageRootRef" data-agent-key="community-post-edit-root">
    <CommunityHeader />
    <div class="detail-header-row">
      <div class="detail-toolbar">
        <button class="bs-back-button" @click="goBack" title="返回">
          <span class="bs-back-button-box">
            <span class="bs-back-button-elem">
              <svg viewBox="0 0 46 40" xmlns="http://www.w3.org/2000/svg">
                <path d="M46 20.038c0-.7-.3-1.5-.8-2.1l-16-17c-1.1-1-3.2-1.4-4.4-.3-1.2 1.1-1.2 3.3 0 4.4l11.3 11.9H3c-1.7 0-3 1.3-3 3s1.3 3 3 3h33.1l-11.3 11.9c-1 1-1.2 3.3 0 4.4 1.2 1.1 3.3.8 4.4-.3l16-17c.5-.5.8-1.1.8-1.9z"></path>
              </svg>
            </span>
            <span class="bs-back-button-elem">
              <svg viewBox="0 0 46 40">
                <path d="M46 20.038c0-.7-.3-1.5-.8-2.1l-16-17c-1.1-1-3.2-1.4-4.4-.3-1.2 1.1-1.2 3.3 0 4.4l11.3 11.9H3c-1.7 0-3 1.3-3 3s1.3 3 3 3h33.1l-11.3 11.9c-1 1-1.2 3.3 0 4.4 1.2 1.1 3.3.8 4.4-.3l16-17c.5-.5.8-1.1.8-1.9z"></path>
              </svg>
            </span>
          </span>
        </button>
      </div>

      <div class="post-edit-card">
        <div class="community-section-title">发起讨论</div>
        <el-alert v-if="relatedGameId" type="info" :closable="false" class="mb12" show-icon>
          此帖将关联到比赛讨论页
        </el-alert>
        <el-alert v-if="sharePrefillNotice" type="success" :closable="false" class="mb12" show-icon>
          {{ sharePrefillNotice }}
        </el-alert>

        <el-form ref="formRef" :model="form" :rules="rules" label-width="80px" class="post-edit-form" data-agent-key="post-edit-form">
          <el-form-item label="内容" prop="content">
            <el-input
              v-model="form.content"
              type="textarea"
              :rows="6"
              maxlength="2000"
              show-word-limit
              placeholder="说说你的想法..."
              class="bs-input post-edit-textarea"
              data-agent-key="content-input"
            />
          </el-form-item>

          <el-form-item label="分类" prop="postCategory">
            <el-radio-group v-model="form.postCategory" @change="handleCategoryChange">
              <el-radio value="realtime">
                实时动态
                <span class="radio-tip">（所有人可发）</span>
              </el-radio>
              <el-radio value="deep" :disabled="!userStore.canPostDeep()">
                深度专栏
                <span class="radio-tip" v-if="!userStore.canPostDeep()">（需 VIP 或资深用户）</span>
                <span class="radio-tip" v-else>（已认证）</span>
              </el-radio>
            </el-radio-group>
          </el-form-item>

          <el-form-item v-if="showPlayerSelect" label="关联球员" prop="relatedPlayerId">
            <el-input v-model="form.relatedPlayerId" placeholder="请输入球员 ID" />
          </el-form-item>

          <el-form-item label="类型" prop="postType">
            <el-select v-model="form.postType" placeholder="选择类型">
              <el-option label="文本" value="text" />
              <el-option label="图文" value="image" />
              <el-option label="视频" value="video" />
            </el-select>
          </el-form-item>

          <el-form-item v-if="form.postType === 'image'" label="上传图片">
            <PostAttachmentUploader v-model="uploadedAttachments" type="image" />
          </el-form-item>

          <el-form-item v-if="form.postType === 'video'" label="上传视频">
            <PostAttachmentUploader v-model="uploadedAttachments" type="video" />
          </el-form-item>

          <el-form-item>
            <el-button type="primary" :loading="submitting" class="bs-btn-primary" @click="handleSubmit" data-agent-key="submit-button">
              发布
            </el-button>
            <el-button plain @click="goBack">取消</el-button>
          </el-form-item>
        </el-form>
      </div>
    </div>
  </div>
</template>

<script setup name="CommunityPostEdit">
import { computed, getCurrentInstance, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { addPost, uploadPostAttachment } from '@/api/community/post'
import { readCommunityShareDraft, removeCommunityShareDraft } from '@/utils/communityShareDraft'
import { toPostMediaUrlsJson, normalizeCommunityAttachments } from '@/utils/communityAttachment'
import CommunityHeader from '@/components/community/CommunityHeader.vue'
import PostAttachmentUploader from '@/components/community/PostAttachmentUploader.vue'
import useUserStore from '@/store/modules/user'
import { createCommunityPostEditPageContext } from '@/components/ai-agent/page-contexts/communityPostEditPageContext'
import { registerAgentPageContext, unregisterAgentPageContext } from '@/components/ai-agent/support/agentPageContextRegistry'

const { proxy } = getCurrentInstance()
const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const pageRootRef = ref(null)
const formRef = ref(null)
const submitting = ref(false)
const uploadedAttachments = ref([])
const sharePrefillNotice = ref('')
const prefillLock = ref(false)

const relatedGameId = computed(() => route.query.relatedGameId || '')
const shareDraftId = computed(() => String(route.query.shareDraft || ''))
const shareVideoUrl = computed(() => String(route.query.shareVideo || '').trim())
const shareVideoName = computed(() => String(route.query.shareVideoName || 'AI-highlight.mp4').trim())
const queryPostType = computed(() => Number(route.query.postType) || 0)
const showPlayerSelect = computed(() => queryPostType.value === 1)

const form = reactive({
  content: '',
  postType: 'text',
  postCategory: 'realtime',
  relatedGameId: '',
  relatedPlayerId: ''
})

watch(relatedGameId, (value) => {
  form.relatedGameId = value || ''
}, { immediate: true })

watch(() => form.postType, (value, previousValue) => {
  if (prefillLock.value || value === previousValue) return
  uploadedAttachments.value = []
})

function handleCategoryChange(value) {
  if (value === 'deep' && !userStore.canPostDeep()) {
    proxy.$modal.warning('深度专栏需要 VIP 会员或资深用户权限')
    form.postCategory = 'realtime'
  }
}

const rules = {
  content: [{ required: true, message: '内容不能为空', trigger: 'blur' }],
  postType: [{ required: true, message: '请选择类型', trigger: 'change' }],
  postCategory: [{ required: true, message: '请选择分类', trigger: 'change' }]
}

function buildPayload() {
  const payload = {
    ...form,
    mediaUrls: toPostMediaUrlsJson(uploadedAttachments.value)
  }
  if (!payload.relatedGameId) delete payload.relatedGameId
  if (!payload.relatedPlayerId) delete payload.relatedPlayerId
  if (!payload.mediaUrls) delete payload.mediaUrls
  return payload
}

function validateAttachments() {
  if (form.postType === 'image' && uploadedAttachments.value.length === 0) {
    proxy.$modal.msgError('请先上传至少一张图片')
    return false
  }
  if (form.postType === 'video' && uploadedAttachments.value.length === 0) {
    proxy.$modal.msgError('请先上传视频')
    return false
  }
  return true
}

function goBack() {
  router.back()
}

function buildQueryVideoAttachments() {
  if (!shareVideoUrl.value) return []
  return normalizeCommunityAttachments({
    attachments: [{
      url: shareVideoUrl.value,
      thumbnailUrl: '',
      fileName: shareVideoName.value || 'AI-highlight.mp4',
      fileType: 'video'
    }]
  })
}

async function applySharePrefill() {
  prefillLock.value = true
  try {
    let nextContent = ''
    let nextPostCategory = 'realtime'
    let nextPostType = 'text'
    let nextAttachments = []
    let nextNotice = ''

    const storedDraft = readCommunityShareDraft(shareDraftId.value)
    if (storedDraft && typeof storedDraft === 'object') {
      nextContent = String(storedDraft.content || '')
      nextPostCategory = storedDraft.postCategory === 'deep' ? 'deep' : 'realtime'
      const draftAttachments = normalizeCommunityAttachments({ attachments: storedDraft.attachments || [] })
      const fallbackVideoAttachments = buildQueryVideoAttachments()
      nextAttachments = draftAttachments.length ? draftAttachments : fallbackVideoAttachments
      nextPostType = nextAttachments.length ? 'video' : 'text'
      nextNotice = nextAttachments.length
        ? '已根据 AI 报告预填文案和集锦视频，你可以直接修改后发布。'
        : '已根据 AI 报告预填分享文案，你可以直接修改后发布。'
    } else {
      const queryPrefill = String(route.query.prefill || '').trim()
      const queryVideoAttachments = buildQueryVideoAttachments()
      nextContent = queryPrefill
      nextAttachments = queryVideoAttachments
      nextPostType = queryVideoAttachments.length ? 'video' : 'text'
      nextNotice = queryPrefill || queryVideoAttachments.length
        ? (queryVideoAttachments.length
          ? '已预填分享文案和集锦视频，你可以继续修改后发布。'
          : '已预填分享文案，你可以继续修改后发布。')
        : ''
    }

    form.content = nextContent
    form.postCategory = nextPostCategory
    form.postType = nextPostType
    sharePrefillNotice.value = nextNotice
    await nextTick()
    uploadedAttachments.value = nextAttachments
  } finally {
    prefillLock.value = false
  }
}

function buildReturnGameQuery() {
  const query = {}
  if (route.query.returnTab) query.tab = String(route.query.returnTab)
  if (route.query.history === '1') {
    query.history = '1'
    query.matchId = String(route.query.matchId || '')
    query.matchName = String(route.query.matchName || '')
    query.homeTeam = String(route.query.homeTeam || '')
    query.awayTeam = String(route.query.awayTeam || '')
    query.matchDate = String(route.query.matchDate || '')
    query.homeScore = String(route.query.homeScore || '')
    query.awayScore = String(route.query.awayScore || '')
    query.status = String(route.query.status || '')
  }
  query.id = String(relatedGameId.value || '')
  return query
}

function handleSubmit() {
  formRef.value?.validate((valid) => {
    if (!valid || !validateAttachments()) return

    if (form.postCategory === 'deep' && !userStore.canPostDeep()) {
      proxy.$modal.confirm('深度专栏需要 VIP 会员或资深用户权限，是否前往开通？')
        .then(() => {
          router.push('/profile?tab=vip')
        })
        .catch(() => {})
      return
    }

    submitting.value = true
    addPost(buildPayload())
      .then((res) => {
        if (res.code === 201) {
          proxy.$modal.msgSuccess('帖子已提交，待审核通过后显示')
        } else {
          proxy.$modal.msgSuccess('发布成功')
        }
        removeCommunityShareDraft(shareDraftId.value)
        if (relatedGameId.value) {
          router.replace({
            name: 'CommunityGameDetail',
            params: { gameId: relatedGameId.value },
            query: buildReturnGameQuery()
          })
        } else {
          router.replace('/community/post')
        }
      })
      .catch(() => {
        proxy.$modal.msgError('发布失败，请稍后重试')
      })
      .finally(() => {
        submitting.value = false
      })
  })
}

/* ---- Agent 接线 ---- */
const postEditContext = createCommunityPostEditPageContext({
  rootRef: pageRootRef,
  form,
  submitting,
  handleSubmit,
  uploadedAttachments,
  async uploadImage(file) {
    // 自动切换为图文模式
    form.postType = 'image'
    // 等待 Vue 渲染 v-if="form.postType === 'image'" 的上传组件
    await new Promise(r => setTimeout(r, 200))
    try {
      const res = await uploadPostAttachment(file)
      const uploaded = normalizeCommunityAttachments({ attachments: [res.data] })[0]
      if (uploaded) {
        uploadedAttachments.value = [...uploadedAttachments.value, uploaded]
      }
    } catch (e) {
      console.warn('[Agent] 社区帖子图片上传失败:', e?.message)
    }
  }
})

watch(() => route.fullPath, () => {
  applySharePrefill()
}, { immediate: true })

onMounted(() => {
  registerAgentPageContext('community-post-edit', postEditContext)
})

onUnmounted(() => {
  unregisterAgentPageContext('community-post-edit')
})
</script>

<style scoped src="./edit.css"></style>

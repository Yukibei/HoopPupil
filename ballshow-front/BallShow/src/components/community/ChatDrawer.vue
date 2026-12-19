<template>
  <el-drawer
    :model-value="visible"
    title="私信"
    direction="rtl"
    size="560px"
    :before-close="handleClose"
    class="chat-drawer"
  >
    <div class="chat-layout">
      <!-- 左栏：联系人列表 -->
      <div class="chat-contacts">
        <div class="contacts-header">
          <span class="contacts-title">联系人</span>
          <el-button link type="primary" size="small" @click="showUserPicker = !showUserPicker">
            <el-icon><Plus /></el-icon>
          </el-button>
        </div>
        <!-- 用户选择器 -->
        <div v-if="showUserPicker" class="user-picker">
          <el-select
            v-model="pickedUserId"
            filterable
            placeholder="选择用户"
            size="small"
            style="width: 100%"
            @change="handlePickUser"
          >
            <el-option
              v-for="u in chatUsers"
              :key="u.userId"
              :label="u.nickName"
              :value="u.userId"
            />
          </el-select>
        </div>
        <!-- 联系人列表（微信风格） -->
        <div class="contacts-list-wrap">
          <div
            v-for="contact in contacts"
            :key="contact.contactId"
            :class="['contact-item', { active: activeContactId === contact.contactId }]"
            @click="switchContact(contact)"
          >
            <div class="contact-avatar-wrap">
              <UserAvatar :src="contact.contactAvatar" :name="contact.contactNickName" size="sm" />
            </div>
            <div class="contact-info">
              <div class="contact-name-row">
                <span class="contact-name">{{ contact.contactNickName || '用户' }}</span>
                <span class="contact-time">{{ formatTime(contact.lastTime) }}</span>
              </div>
              <div class="contact-last-msg">{{ formatLastMessagePreview(contact) }}</div>
            </div>
            <el-badge v-if="contact.unreadCount > 0" :value="contact.unreadCount" class="contact-badge" />
          </div>
        </div>
        <el-empty v-if="!contacts.length && !contactsLoading" description="暂无联系人" :image-size="48" />
      </div>

      <!-- 右栏：聊天区域 -->
      <div class="chat-main">
        <template v-if="activeContactId">
          <div class="chat-main-header">
            <span>{{ activeContactName }}</span>
          </div>
          <ChatMessageList
            ref="msgListRef"
            :messages="displayMessages"
            :current-user-id="currentUserId"
            :current-user-avatar="currentUserAvatar"
            :current-user-name="currentUserName"
            :loading="historyLoading"
          />
          <div class="chat-input-area">
            <el-input
              v-model="inputText"
              type="textarea"
              :rows="2"
              maxlength="500"
              show-word-limit
              placeholder="输入消息..."
              @keydown.enter.exact.prevent="handleSend"
            />
            <el-button type="primary" :loading="sending" class="send-btn" @click="handleSend">
              发送
            </el-button>
          </div>
        </template>
        <el-empty v-else description="选择联系人开始聊天" :image-size="80" />
      </div>
    </div>
  </el-drawer>
</template>

<script setup name="ChatDrawer">
import { Plus } from '@element-plus/icons-vue'
import UserAvatar from './UserAvatar.vue'
import ChatMessageList from './ChatMessageList.vue'
import {
  sendMessage,
  getChatHistory,
  getContacts,
  getChatUsers,
  markAsRead
} from '@/api/community/chat'
import useUserStore from '@/store/modules/user'

const props = defineProps({
  visible: { type: Boolean, default: false },
  targetUserId: { type: [String, Number], default: null }
})

const emit = defineEmits(['update:visible'])

const userStore = useUserStore()
const currentUserId = computed(() => userStore.id)
const currentUserAvatar = computed(() => userStore.avatar || '')
const currentUserName = computed(() => userStore.nickName || userStore.name || '')
const msgListRef = ref(null)

const contacts = ref([])
const contactsLoading = ref(false)
const chatUsers = ref([])
const showUserPicker = ref(false)
const pickedUserId = ref(null)

const activeContactId = ref(null)
const activeContactName = ref('')
const activeContactAvatar = ref('')

const messages = ref([])
const historyLoading = ref(false)
const inputText = ref('')
const sending = ref(false)

let pollTimer = null

const displayMessages = computed(() => {
  return messages.value
})

function truncate(str, len) {
  if (!str) return ''
  return str.length > len ? str.substring(0, len) + '...' : str
}

function formatLastMessagePreview(contact) {
  if (!contact) return ''
  const type = contact.msgType
  const content = contact.content || ''
  if (type === 2 || /\.(gif|jpe?g|png|webp|bmp)(\?|$)/i.test(content)) return '[图片]'
  if (type === 3) return '[表情]'
  if (/\.(mp4|webm|mov|avi)(\?|$)/i.test(content) || type === 4) return '[视频]'
  if (/^https?:\/\//.test(content)) return '[图片]'
  return truncate(content, 20)
}

function formatTime(timeStr) {
  if (!timeStr) return ''
  const date = new Date(timeStr)
  const now = new Date()
  const diff = now - date
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  if (days < 7) return `${days}天前`
  return timeStr.split(' ')[0]
}

function handleClose() {
  emit('update:visible', false)
}

function loadContacts() {
  contactsLoading.value = true
  getContacts().then((res) => {
    contacts.value = res.data || []
  }).finally(() => {
    contactsLoading.value = false
  })
}

function loadChatUsers() {
  getChatUsers().then((res) => {
    chatUsers.value = res.data || []
  })
}

function switchContact(contact) {
  activeContactId.value = contact.contactId
  activeContactName.value = contact.contactNickName || '用户'
  activeContactAvatar.value = contact.contactAvatar || ''
  loadHistory()
  markAsRead(contact.contactId)
  contact.unreadCount = 0
}

function switchToUser(userId, nickName, avatar) {
  activeContactId.value = userId
  activeContactName.value = nickName || '用户'
  activeContactAvatar.value = avatar || ''
  loadHistory()
  markAsRead(userId)
}

function handlePickUser(userId) {
  const user = chatUsers.value.find((u) => u.userId === userId)
  if (user) {
    // 检查是否已在联系人列表中
    const existing = contacts.value.find((c) => c.contactId === userId)
    if (existing) {
      switchContact(existing)
    } else {
      switchToUser(userId, user.nickName, user.avatar)
    }
  }
  showUserPicker.value = false
  pickedUserId.value = null
}

function loadHistory() {
  if (!activeContactId.value) return
  historyLoading.value = true
  getChatHistory(activeContactId.value, { pageNum: 1, pageSize: 50 }).then((res) => {
    // 后端返回旧到新正序，聊天需要新的在下面，所以要反转
    messages.value = (res.rows || []).reverse()
    nextTick(() => msgListRef.value?.scrollToBottom())
  }).finally(() => {
    historyLoading.value = false
  })
}

function handleSend() {
  const text = inputText.value.trim()
  if (!text || sending.value) return
  sending.value = true
  sendMessage({
    receiverId: activeContactId.value,
    content: text,
    msgType: 1
  }).then((res) => {
    inputText.value = ''
    // 将新消息添加到列表末尾（因为 messages 已经是新的在下面）
    messages.value.push(res.data)
    msgListRef.value?.scrollToBottom()
    loadContacts()
  }).finally(() => {
    sending.value = false
  })
}

function startPoll() {
  stopPoll()
  pollTimer = setInterval(() => {
    if (!props.visible || !activeContactId.value) return
    if (document.visibilityState !== 'visible') return
    getChatHistory(activeContactId.value, { pageNum: 1, pageSize: 50 }).then((res) => {
      messages.value = res.rows || []
    })
    loadContacts()
  }, 15000)
}

function stopPoll() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

// 外部传入 targetUserId 时自动打开对应会话
function tryOpenTarget() {
  if (!props.targetUserId) return
  const targetId = Number(props.targetUserId)
  const existing = contacts.value.find((c) => Number(c.contactId) === targetId)
  if (existing) {
    switchContact(existing)
  } else {
    // 从 chatUsers 里找
    const user = chatUsers.value.find((u) => Number(u.userId) === targetId)
    switchToUser(targetId, user?.nickName, user?.avatar)
  }
}

watch(() => props.visible, (val) => {
  if (val) {
    loadContacts()
    loadChatUsers()
    startPoll()
    nextTick(() => tryOpenTarget())
  } else {
    stopPoll()
    activeContactId.value = null
    messages.value = []
  }
})

watch(() => props.targetUserId, () => {
  if (props.visible && props.targetUserId) {
    nextTick(() => tryOpenTarget())
  }
})

onUnmounted(() => { stopPoll() })
</script>

<style scoped>
.chat-layout {
  display: flex;
  height: 100%;
  min-height: 400px;
}

.chat-contacts {
  width: 240px;
  min-width: 240px;
  display: flex;
  flex-direction: column;
  border-right: 1px solid rgba(0, 0, 0, 0.08);
  background: #fff;
}

.contacts-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  font-weight: 600;
  font-size: 15px;
  color: #191919;
}

.user-picker {
  padding: 8px 12px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

.contacts-list-wrap {
  flex: 1;
  overflow-y: auto;
}

/* 微信风格聊天卡片 */
.contact-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  cursor: pointer;
  transition: background 0.15s ease;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  background: #fff;
}

.contact-item:hover {
  background: #f5f5f5;
}

.contact-item.active {
  background: #e7e7eb;
}

.contact-item.active:hover {
  background: #e0e0e0;
}

.contact-avatar-wrap {
  flex-shrink: 0;
}

.contact-info {
  flex: 1;
  min-width: 0;
}

.contact-name-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}

.contact-name {
  font-weight: 500;
  font-size: 15px;
  color: #191919;
}

.contact-time {
  font-size: 12px;
  color: #b2b2b2;
  flex-shrink: 0;
}

.contact-last-msg {
  font-size: 13px;
  color: #888;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.contact-badge {
  flex-shrink: 0;
}

.chat-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: #f5f5f5;
}

/* 聊天消息区域 */
.chat-main :deep(.chat-message-list) {
  background: #f5f5f5;
}

.chat-main-header {
  padding: 14px 16px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.08);
  background: #fff;
  font-weight: 500;
  font-size: 16px;
  color: #191919;
}

.chat-input-area {
  display: flex;
  align-items: flex-end;
  gap: 10px;
  padding: 12px 16px;
  background: #fff;
  border-top: 1px solid rgba(0, 0, 0, 0.06);
}

.chat-input-area .el-input {
  flex: 1;
}

.send-btn {
  flex-shrink: 0;
}
</style>

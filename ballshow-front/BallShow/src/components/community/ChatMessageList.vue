<template>
  <div class="chat-message-list" ref="listRef">
    <el-skeleton v-if="loading" :rows="4" animated />
    <el-empty v-else-if="!messages.length" description="暂无消息" :image-size="80" />
    <template v-else>
      <template v-for="(msg, index) in messages" :key="msg.id">
        <!-- 时间分隔线 -->
        <div v-if="shouldShowTimeDivider(index)" class="chat-time-divider">
          <span class="time-text">{{ formatChatTime(msg.sendTime) }}</span>
        </div>
        <!-- 消息气泡：支持右键菜单 -->
        <div
          :class="['chat-bubble-row', isMine(msg) ? 'mine' : 'theirs']"
          @contextmenu.prevent="onMessageContextMenu($event, msg)"
        >
          <UserAvatar
            v-if="!isMine(msg)"
            :src="msg.senderAvatar"
            :name="msg.senderName"
            size="sm"
            class="bubble-avatar"
          />
          <div class="bubble-body">
            <!-- 文本消息 -->
            <div v-if="msg.msgType === 1" class="bubble-content">{{ msg.content }}</div>
            <!-- 图片消息 -->
            <el-image
              v-else-if="msg.msgType === 2"
              :src="getMsgContentUrl(msg.content)"
              :preview-src-list="[getMsgContentUrl(msg.content)]"
              :initial-index="0"
              fit="cover"
              class="bubble-image"
              :preview-teleported="true"
            />
            <!-- 表情消息 -->
            <img
              v-else-if="msg.msgType === 3"
              :src="getEmojiContentUrl(msg.content)"
              :alt="msg.name"
              class="bubble-emoji"
              @error="handleEmojiError"
            />
            <div class="bubble-time">{{ formatChatTime(msg.sendTime) }}</div>
          </div>
          <UserAvatar
            v-if="isMine(msg)"
            :src="currentUserAvatar || msg.senderAvatar"
            :name="currentUserName || msg.senderName"
            size="sm"
            class="bubble-avatar"
          />
        </div>
      </template>
    </template>
    <!-- 消息右键菜单（Teleport 到 body 避免被裁剪） -->
    <Teleport to="body">
      <div
        v-show="contextMenuVisible"
        class="chat-msg-context-menu-backdrop"
        @click="closeContextMenu"
      />
      <Transition name="msg-menu">
        <div
          v-show="contextMenuVisible"
          class="chat-msg-context-menu"
          :style="{ left: contextMenuX + 'px', top: contextMenuY + 'px' }"
          @click.stop
        >
          <div class="msg-menu-item" @click="handleMenuAction('copy')">
            <span>复制</span>
          </div>
          <div class="msg-menu-item" @click="handleMenuAction('edit')">
            <span>编辑</span>
          </div>
          <div class="msg-menu-item" @click="handleMenuAction('saveAs')">
            <span>另存为...</span>
          </div>
          <div class="msg-menu-item" @click="handleMenuAction('openInWindow')">
            <span>用窗口打开</span>
          </div>
          <div class="msg-menu-item" @click="handleMenuAction('forward')">
            <span>转发...</span>
          </div>
          <div class="msg-menu-item" @click="handleMenuAction('favorite')">
            <span>收藏</span>
          </div>
          <div class="msg-menu-item" @click="handleMenuAction('remind')">
            <span>提醒</span>
          </div>
          <div class="msg-menu-item" @click="handleMenuAction('multiSelect')">
            <span>多选</span>
          </div>
          <div class="msg-menu-item" @click="handleMenuAction('quote')">
            <span>引用</span>
          </div>
          <div class="msg-menu-divider" />
          <div class="msg-menu-item danger" @click="handleMenuAction('delete')">
            <span>删除</span>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup name="ChatMessageList">
import UserAvatar from './UserAvatar.vue'
import { isExternal } from '@/utils/validate'
import { baseUrl } from '@/utils/common'
import { resolveEmojiUrl } from '@/utils/community/emojiSupport'

const props = defineProps({
  messages: { type: Array, default: () => [] },
  currentUserId: { type: [String, Number], default: '' },
  currentUserAvatar: { type: String, default: '' },
  currentUserName: { type: String, default: '' },
  loading: { type: Boolean, default: false }
})

const emit = defineEmits(['context-action'])

const listRef = ref(null)
const contextMenuVisible = ref(false)
const contextMenuX = ref(0)
const contextMenuY = ref(0)
const contextMenuMsg = ref(null)

function onMessageContextMenu(e, msg) {
  contextMenuMsg.value = msg
  contextMenuX.value = e.clientX
  contextMenuY.value = e.clientY
  contextMenuVisible.value = true
  nextTick(() => adjustMenuPosition())
}

function adjustMenuPosition() {
  nextTick(() => {
    const menu = document.querySelector('.chat-msg-context-menu')
    if (!menu) return
    const rect = menu.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    let x = contextMenuX.value
    let y = contextMenuY.value
    if (x + rect.width > vw) x = vw - rect.width - 8
    if (y + rect.height > vh) y = vh - rect.height - 8
    if (x < 8) x = 8
    if (y < 8) y = 8
    contextMenuX.value = x
    contextMenuY.value = y
  })
}

function closeContextMenu() {
  contextMenuVisible.value = false
  contextMenuMsg.value = null
}

function handleMenuAction(action) {
  const msg = contextMenuMsg.value
  closeContextMenu()
  if (!msg) return
  emit('context-action', { action, msg })
  // 复制：文本复制内容，图片/表情复制链接
  if (action === 'copy') {
    const text = msg.msgType === 1 ? (msg.content || '') : (getMsgContentUrl(msg.content) || '')
    if (text) navigator.clipboard?.writeText(text).catch(() => {})
  }
}

function isMine(msg) {
  // senderId 是发送者 ID（兼容后端 snake_case 的 sender_id）
  const senderId = msg.senderId ?? msg.sender_id
  const myId = Number(props.currentUserId)
  // 如果当前用户 ID 无效（空字符串/0），默认返回 false
  if (!myId) return false
  return Number(senderId) === myId
}

// 处理消息内容的 URL（表情包、图片等）
function getMsgContentUrl(url) {
  if (!url) return ''
  if (isExternal(url)) return url
  if (url.indexOf(baseUrl) === -1) {
    return baseUrl + url
  }
  return url
}

function getEmojiContentUrl(url) {
  return resolveEmojiUrl(url)
}

// 表情包加载失败时使用降级显示
function handleEmojiError(e) {
  e.target.style.display = 'none'
}

/**
 * 微信风格时间格式化
 * - 当天消息：HH:mm
 * - 昨天：昨天 HH:mm
 * - 7天内：星期几 HH:mm
 * - 超过7天：YYYY-MM-DD HH:mm
 */
function formatChatTime(timeStr) {
  if (!timeStr) return ''
  const date = new Date(timeStr)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const msgDate = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const diffDays = Math.floor((today - msgDate) / 86400000)

  const timePart = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`

  if (diffDays === 0) {
    return timePart
  } else if (diffDays === 1) {
    return `昨天 ${timePart}`
  } else if (diffDays < 7) {
    const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
    return `${weekdays[date.getDay()]} ${timePart}`
  } else {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${timePart}`
  }
}

/**
 * 判断是否需要显示时间分隔线
 * 间隔超过5分钟显示时间
 */
function shouldShowTimeDivider(index) {
  if (index === 0) return true
  const prevMsg = props.messages[index - 1]
  const currMsg = props.messages[index]
  if (!prevMsg || !currMsg) return true

  const prevTime = new Date(prevMsg.sendTime).getTime()
  const currTime = new Date(currMsg.sendTime).getTime()
  const diffMinutes = (currTime - prevTime) / 60000

  return diffMinutes >= 5
}

function scrollToBottom() {
  nextTick(() => {
    if (listRef.value) {
      listRef.value.scrollTop = listRef.value.scrollHeight
    }
  })
}

watch(() => props.messages.length, () => { scrollToBottom() })

onMounted(() => {
  document.addEventListener('click', closeContextMenu)
})
onUnmounted(() => {
  document.removeEventListener('click', closeContextMenu)
})

defineExpose({ scrollToBottom })
</script>

<style scoped>
.chat-message-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.chat-time-divider {
  text-align: center;
  padding: 8px 0;
}

.time-text {
  background: rgba(0, 0, 0, 0.08);
  color: #999;
  font-size: 12px;
  padding: 4px 12px;
  border-radius: 4px;
}

.chat-bubble-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

/* 我的消息：整行靠右，顺序为 [气泡][头像]，头像贴右边缘 */
.chat-bubble-row.mine {
  align-self: flex-end;
}

.bubble-avatar {
  flex-shrink: 0;
}

.bubble-body {
  max-width: 70%;
  display: flex;
  flex-direction: column;
}

.chat-bubble-row.mine .bubble-body {
  align-items: flex-end;
}

.bubble-content {
  background: #fff;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 14px;
  line-height: 1.5;
  word-break: break-word;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.chat-bubble-row.mine .bubble-content {
  background: #667eea;
  color: #fff;
}

.bubble-image {
  max-width: 200px;
  max-height: 200px;
  border-radius: 8px;
  cursor: pointer;
}

.bubble-emoji {
  max-width: 60px;
  max-height: 60px;
}

.bubble-time {
  font-size: 11px;
  color: #999;
  margin-top: 4px;
}

/* 消息右键菜单 */
.chat-msg-context-menu-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1999;
}

.chat-msg-context-menu {
  position: fixed;
  z-index: 2000;
  min-width: 160px;
  padding: 6px 0;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
  border: 1px solid rgba(0, 0, 0, 0.06);
}

.msg-menu-item {
  padding: 8px 16px;
  font-size: 14px;
  color: #333;
  cursor: pointer;
  transition: background 0.15s;
}

.msg-menu-item:hover {
  background: #f5f5f5;
}

.msg-menu-item.danger {
  color: #ee0a24;
}

.msg-menu-item.danger:hover {
  background: #fff1f0;
}

.msg-menu-divider {
  height: 1px;
  margin: 4px 0;
  background: rgba(0, 0, 0, 0.08);
}

.msg-menu-enter-active,
.msg-menu-leave-active {
  transition: opacity 0.15s ease, transform 0.1s ease;
}

.msg-menu-enter-from,
.msg-menu-leave-to {
  opacity: 0;
  transform: scale(0.96);
}
</style>

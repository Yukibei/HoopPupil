<template>
  <div class="emoji-picker">
    <div class="emoji-tabs">
      <span
        v-for="(list, cat) in emojiGroup"
        :key="cat"
        :class="['emoji-tab', { active: activeCategory === cat }]"
        @click="activeCategory = cat"
      >
        {{ getCategoryLabel(cat) }}
      </span>
    </div>
    <div class="emoji-list">
      <template v-for="emoji in currentEmojis" :key="emoji.id">
        <img
          v-show="!emojiLoadFail[emoji.id]"
          :src="getEmojiUrl(emoji.url)"
          :alt="emoji.name"
          class="emoji-item"
          @click="selectEmoji(emoji)"
          @error="onEmojiImgError(emoji.id)"
        />
        <span
          v-show="emojiLoadFail[emoji.id]"
          class="emoji-item emoji-item-fail"
          :title="emoji.name"
          @click="selectEmoji(emoji)"
        >{{ getEmojiFallbackText(emoji.name) }}</span>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, reactive } from 'vue'
import { getEmojiGroup } from '@/api/community/emoji'
import { getEmojiFallbackText, resolveEmojiUrl } from '@/utils/community/emojiSupport'

const emit = defineEmits(['select'])

const emojiGroup = ref({})
const activeCategory = ref('default')
/** 记录加载失败的表情 id，用于显示占位文字 */
const emojiLoadFail = reactive({})

const currentEmojis = computed(() => {
  return emojiGroup.value[activeCategory.value] || []
})

// 与聊天消息一致：相对路径拼 baseUrl，http(s) 直接使用
function getEmojiUrl(url) {
  return resolveEmojiUrl(url)
}

function getCategoryLabel(cat) {
  const map = {
    default: '默认',
    face: '表情',
    gesture: '手势',
    object: '物品'
  }
  return map[cat] || cat
}

function onEmojiImgError(id) {
  emojiLoadFail[id] = true
}

function selectEmoji(emoji) {
  emit('select', {
    type: 'emoji',
    content: resolveEmojiUrl(emoji.url),
    name: emoji.name
  })
}

onMounted(() => {
  getEmojiGroup().then(res => {
    if (res.code === 200) {
      emojiGroup.value = res.data || {}
      console.log('Emoji groups loaded:', Object.keys(emojiGroup.value))
      const cats = Object.keys(emojiGroup.value)
      if (cats.length) activeCategory.value = cats[0]
    }
  }).catch(() => {})
})
</script>

<style scoped>
.emoji-picker {
  --emoji-panel-bg: rgba(255, 255, 255, 0.96);
  --emoji-panel-border: rgba(15, 23, 42, 0.08);
  --emoji-panel-shadow: 0 18px 42px rgba(15, 23, 42, 0.16);
  --emoji-panel-text: #334155;
  --emoji-panel-muted: #64748b;
  --emoji-tab-hover-bg: #f5f7fb;
  --emoji-tab-active-bg: var(--bs-primary, #ff4d4f);
  --emoji-tab-active-shadow: 0 12px 24px rgba(255, 77, 77, 0.18);
  --emoji-item-hover-bg: #eef2ff;
  --emoji-fail-bg: #f8fafc;
  --emoji-fail-color: #475569;
  width: 320px;
  max-height: 240px;
  background: var(--emoji-panel-bg);
  border: 1px solid var(--emoji-panel-border);
  border-radius: 12px;
  box-shadow: var(--emoji-panel-shadow);
  overflow: hidden;
  backdrop-filter: blur(18px);
}

.emoji-tabs {
  display: flex;
  padding: 8px;
  border-bottom: 1px solid var(--emoji-panel-border);
  gap: 8px;
  overflow-x: auto;
}

.emoji-tab {
  padding: 4px 12px;
  font-size: 12px;
  cursor: pointer;
  border-radius: 999px;
  white-space: nowrap;
  color: var(--emoji-panel-muted);
  transition: background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}

.emoji-tab:hover {
  background: var(--emoji-tab-hover-bg);
  color: var(--emoji-panel-text);
}

.emoji-tab.active {
  background: var(--emoji-tab-active-bg);
  color: #fff;
  box-shadow: var(--emoji-tab-active-shadow);
}

.emoji-list {
  display: flex;
  flex-wrap: wrap;
  padding: 8px;
  gap: 4px;
  max-height: 180px;
  overflow-y: auto;
}

.emoji-item {
  width: 36px;
  height: 36px;
  cursor: pointer;
  border-radius: 4px;
  transition: transform 0.2s;
}

.emoji-item:hover {
  transform: scale(1.2);
  background: var(--emoji-item-hover-bg);
}

.emoji-item-fail {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: var(--emoji-fail-color);
  background: var(--emoji-fail-bg);
}

:global(html.dark .emoji-picker),
:global(html.theme-dark .emoji-picker),
:global(body.theme-dark .emoji-picker) {
  --emoji-panel-bg: rgba(24, 24, 27, 0.96);
  --emoji-panel-border: rgba(113, 113, 122, 0.34);
  --emoji-panel-shadow: 0 18px 42px rgba(0, 0, 0, 0.46);
  --emoji-panel-text: #f8fafc;
  --emoji-panel-muted: #d4d4d8;
  --emoji-tab-hover-bg: rgba(63, 63, 70, 0.82);
  --emoji-tab-active-bg: rgba(63, 63, 70, 0.96);
  --emoji-tab-active-shadow: 0 12px 24px rgba(0, 0, 0, 0.28);
  --emoji-item-hover-bg: rgba(63, 63, 70, 0.68);
  --emoji-fail-bg: rgba(63, 63, 70, 0.74);
  --emoji-fail-color: #f8fafc;
}
</style>

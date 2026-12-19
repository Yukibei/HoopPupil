<script setup lang="ts">
import { computed } from 'vue'
import type { AssistantActionStep } from '../../../../api/ai/assistant/index'
import { formatDateTime } from '../../../../utils/format'
import type { AssistantViewMessage } from '../model'
import AssistantCoachAvatar from './AssistantCoachAvatar.vue'
import { assistantCoachName, assistantCoachRole } from '../content'

interface MarkdownBlockBase {
  key: string
  type: string
}

interface MarkdownHeadingBlock extends MarkdownBlockBase {
  type: 'heading'
  level: number
  text: string
}

interface MarkdownParagraphBlock extends MarkdownBlockBase {
  type: 'paragraph'
  html: string
}

interface MarkdownListBlock extends MarkdownBlockBase {
  type: 'list'
  ordered: boolean
  items: string[]
}

interface MarkdownCodeBlock extends MarkdownBlockBase {
  type: 'code'
  language: string
  code: string
}

interface MarkdownDividerBlock extends MarkdownBlockBase {
  type: 'divider'
}

type MarkdownBlock = MarkdownHeadingBlock | MarkdownParagraphBlock | MarkdownListBlock | MarkdownCodeBlock | MarkdownDividerBlock

const props = defineProps<{
  latestPlan: string
  actionSteps: AssistantActionStep[]
  messages: AssistantViewMessage[]
  followUpPrompts: string[]
}>()

const emit = defineEmits<{
  (event: 'send-prompt', prompt: string): void
  (event: 'open-route', path: string): void
}>()

const escapeHtml = (value: string) =>
  String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const renderInlineMarkdown = (value: string) => {
  let html = escapeHtml(String(value || '').replace(/\r/g, '').replace(/<br\s*\/?>/gi, '\n'))
  html = html.replace(/`([^`]+)`/g, '<text class="assistant-md__inline-code">$1</text>')
  html = html.replace(/\*\*([^*]+)\*\*/g, '<text class="assistant-md__strong">$1</text>')
  html = html.replace(/__([^_]+)__/g, '<text class="assistant-md__strong">$1</text>')
  html = html.replace(/\*([^*]+)\*/g, '<text class="assistant-md__em">$1</text>')
  html = html.replace(/_([^_]+)_/g, '<text class="assistant-md__em">$1</text>')
  html = html.replace(/\n/g, '<br/>')
  return html
}

const parseMarkdownBlocks = (value: string, messageId: string): MarkdownBlock[] => {
  const lines = String(value || '').replace(/\r/g, '').split('\n')
  const blocks: MarkdownBlock[] = []
  let index = 0
  let keySeed = 0

  const nextKey = (type: string) => `${messageId}-${type}-${keySeed++}`

  while (index < lines.length) {
    const line = lines[index]
    const trimmed = line.trim()

    if (!trimmed) {
      index += 1
      continue
    }

    const codeMatch = trimmed.match(/^```(.*)$/)
    if (codeMatch) {
      const language = codeMatch[1].trim()
      index += 1
      const codeLines: string[] = []
      while (index < lines.length && !lines[index].trim().startsWith('```')) {
        codeLines.push(lines[index])
        index += 1
      }
      if (index < lines.length) {
        index += 1
      }
      blocks.push({ key: nextKey('code'), type: 'code', language, code: codeLines.join('\n') })
      continue
    }

    if (/^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
      blocks.push({ key: nextKey('divider'), type: 'divider' })
      index += 1
      continue
    }

    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/)
    if (headingMatch) {
      blocks.push({
        key: nextKey('heading'),
        type: 'heading',
        level: headingMatch[1].length,
        text: headingMatch[2]
      })
      index += 1
      continue
    }

    const orderedMatch = trimmed.match(/^\d+\.\s+(.+)$/)
    const unorderedMatch = trimmed.match(/^[-*]\s+(.+)$/)
    if (orderedMatch || unorderedMatch) {
      const ordered = Boolean(orderedMatch)
      const items: string[] = []
      while (index < lines.length) {
        const current = lines[index].trim()
        const match = ordered ? current.match(/^\d+\.\s+(.+)$/) : current.match(/^[-*]\s+(.+)$/)
        if (!match) {
          break
        }
        items.push(match[1])
        index += 1
      }
      blocks.push({ key: nextKey('list'), type: 'list', ordered, items })
      continue
    }

    const paragraphLines: string[] = []
    while (index < lines.length) {
      const current = lines[index]
      const currentTrimmed = current.trim()
      if (!currentTrimmed) {
        index += 1
        break
      }
      if (/^```/.test(currentTrimmed) || /^(#{1,3})\s+/.test(currentTrimmed) || /^[-*]\s+/.test(currentTrimmed) || /^\d+\.\s+/.test(currentTrimmed) || /^---+$/.test(currentTrimmed) || /^\*\*\*+$/.test(currentTrimmed)) {
        break
      }
      paragraphLines.push(currentTrimmed)
      index += 1
    }
    blocks.push({
      key: nextKey('paragraph'),
      type: 'paragraph',
      html: renderInlineMarkdown(paragraphLines.join('\n'))
    })
  }

  return blocks
}

const messageBlocks = computed(() =>
  Object.fromEntries(
    props.messages.map((item) => [item.id, parseMarkdownBlocks(item.content || '', item.id)])
  )
)
</script>

<template>
  <view class="assistant-chat-identity">
    <view class="assistant-chat-identity__avatar">
      <AssistantCoachAvatar />
    </view>
    <view class="assistant-chat-identity__copy">
      <text class="assistant-chat-identity__name">{{ assistantCoachName }}</text>
      <text class="assistant-chat-identity__role">{{ assistantCoachRole }}</text>
    </view>
  </view>

  <view v-if="props.latestPlan || props.actionSteps.length" class="assistant-context-card">
    <text v-if="props.latestPlan" class="assistant-context-card__plan">{{ props.latestPlan }}</text>
    <view v-if="props.actionSteps.length" class="assistant-context-card__actions">
      <view
        v-for="(item, index) in props.actionSteps.slice(0, 3)"
        :key="item.actionId || `${item.kind || 'action'}-${item.summary || 'step'}-${index}`"
        class="assistant-context-card__action"
      >
        <view class="assistant-context-card__action-copy">
          <text class="assistant-context-card__action-title">{{ item.summary || item.kind || '执行动作' }}</text>
          <text class="assistant-context-card__action-meta">{{ item.kind || 'action' }}</text>
        </view>
        <view v-if="item.payload?.route" class="assistant-context-card__action-cta" @tap="emit('open-route', item.payload.route)">
          <text class="assistant-context-card__action-cta-text">打开</text>
        </view>
      </view>
    </view>
  </view>

  <view class="assistant-message-board">
    <view class="assistant-message-board__body">
      <view
        v-for="item in props.messages"
        :id="`assistant-msg-${item.id}`"
        :key="item.id"
        class="assistant-message"
        :class="{ 'assistant-message--mine': item.role === 'user' }"
      >
        <view v-if="item.role === 'assistant'" class="assistant-message__avatar">
          <AssistantCoachAvatar />
        </view>

        <view class="assistant-message__bubble" :class="{ 'assistant-message__bubble--mine': item.role === 'user' }">
          <view v-if="item.content" class="assistant-message__markdown">
            <template v-for="block in messageBlocks[item.id]" :key="block.key">
              <text v-if="block.type === 'heading'" class="assistant-md__heading" :class="`assistant-md__heading--h${block.level}`">
                {{ block.text }}
              </text>
              <rich-text
                v-else-if="block.type === 'paragraph'"
                class="assistant-md__paragraph"
                :nodes="`<div style=&quot;color:inherit;&quot;>${block.html}</div>`"
              />
              <view v-else-if="block.type === 'list'" class="assistant-md__list">
                <view v-for="(listItem, listIndex) in block.items" :key="`${block.key}-${listIndex}`" class="assistant-md__list-item">
                  <text class="assistant-md__list-marker">{{ block.ordered ? `${listIndex + 1}.` : '•' }}</text>
                  <rich-text
                    class="assistant-md__list-text"
                    :nodes="`<div style=&quot;color:inherit;&quot;>${renderInlineMarkdown(listItem)}</div>`"
                  />
                </view>
              </view>
              <view v-else-if="block.type === 'code'" class="assistant-md__code-block">
                <text v-if="block.language" class="assistant-md__code-lang">{{ block.language }}</text>
                <text class="assistant-md__code-text">{{ block.code }}</text>
              </view>
              <view v-else-if="block.type === 'divider'" class="assistant-md__divider" />
            </template>
          </view>
          <text v-else class="assistant-message__text">
            {{ item.streamStatus === 'streaming' ? '正在整理建议...' : '暂无回复' }}
          </text>
          <view class="assistant-message__meta">
            <text class="assistant-message__meta-text">
              {{ item.createTime ? formatDateTime(item.createTime, '刚刚') : '刚刚' }}
            </text>
            <text v-if="item.role === 'assistant' && item.modelName" class="assistant-message__meta-text">
              {{ item.modelName }}
            </text>
            <text v-if="item.streamStatus === 'streaming'" class="assistant-message__meta-text">生成中</text>
            <text v-else-if="item.streamStatus === 'stopped'" class="assistant-message__meta-text">已停止</text>
            <text v-else-if="item.streamStatus === 'failed'" class="assistant-message__meta-text">失败</text>
          </view>
          <text v-if="item.errorMessage" class="assistant-message__error">{{ item.errorMessage }}</text>
        </view>
      </view>
    </view>
  </view>

  <view v-if="props.followUpPrompts.length" class="assistant-followups">
    <view class="assistant-followups__list">
      <view
        v-for="prompt in props.followUpPrompts"
        :key="prompt"
        class="assistant-followups__item"
        @tap="emit('send-prompt', prompt)"
      >
        <text class="assistant-followups__item-text">{{ prompt }}</text>
      </view>
    </view>
  </view>
</template>

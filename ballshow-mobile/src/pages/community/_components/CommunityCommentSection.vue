<script setup lang="ts">
import type { NormalizedCommunityComment, NormalizedCommunityPost } from '../../../utils/content'

interface Props {
  currentPost: NormalizedCommunityPost
  comments: NormalizedCommunityComment[]
  loadingComments: boolean
  commentError: string
  commentLength: number
  submittingComment: boolean
  canSubmitComment: boolean
  modelValue: string
}

defineProps<Props>()

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void
  (event: 'submit'): void
}>()

const updateContent = (event: Event) => {
  const payload = event as Event & { detail?: { value?: string } }
  emit('update:modelValue', payload.detail?.value || '')
}

const submit = () => {
  emit('submit')
}
</script>

<template>
  <view class="comment-card comment-card--composer">
    <view class="section-head">
      <view>
        <text class="section-head__eyebrow">Comment Studio</text>
        <text class="section-head__title">发布评论</text>
      </view>
      <text class="section-head__tip">{{ commentLength }}/500</text>
    </view>
    <text class="section-head__desc">把观点说得更具体，能更快形成有效讨论。</text>
    <textarea
      class="comment-input"
      :value="modelValue"
      maxlength="500"
      placeholder="说点什么，和大家一起讨论这条内容..."
      @input="updateContent"
    />
    <view class="comment-composer__footer">
      <text class="comment-composer__hint">本帖当前已有 {{ currentPost.commentCount }} 条公开评论。</text>
      <button class="comment-submit" :disabled="!canSubmitComment" :loading="submittingComment" @tap="submit">
        发布评论
      </button>
    </view>
  </view>

  <view class="comment-card comment-card--list">
    <view class="section-head">
      <view>
        <text class="section-head__eyebrow">Thread Replies</text>
        <text class="section-head__title">评论列表</text>
      </view>
      <text class="section-head__tip">
        {{ loadingComments ? '刷新中...' : `共 ${currentPost.commentCount} 条` }}
      </text>
    </view>

    <view v-if="commentError" class="inline-status inline-status--error">
      <text>{{ commentError }}</text>
    </view>

    <view v-else-if="loadingComments && !comments.length" class="inline-status">
      <text>评论加载中...</text>
    </view>

    <view v-else-if="!comments.length" class="inline-status">
      <text>还没有人发言，先来占据第一条评论。</text>
    </view>

    <view v-for="(comment, index) in comments" :key="comment.commentId" class="comment-item">
      <text class="comment-item__serial">{{ (index + 1).toString().padStart(2, '0') }}</text>

      <view class="comment-item__body">
        <view class="comment-item__top">
          <view class="comment-item__identity">
            <image v-if="comment.avatar" class="comment-item__avatar" :src="comment.avatar" mode="aspectFill" />
            <view v-else class="comment-item__avatar comment-item__avatar--placeholder">
              <text class="comment-item__avatar-text">{{ (comment.nickName || 'U').slice(0, 1) }}</text>
            </view>

            <view class="comment-item__copy">
              <text class="comment-item__author">{{ comment.nickName }}</text>
              <text class="comment-item__time">{{ comment.createTime }}</text>
            </view>
          </view>

          <text class="comment-item__meta">点赞 {{ comment.likeCount }}</text>
        </view>

        <text class="comment-item__content">{{ comment.content }}</text>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../post/_shared.scss' as post;

.comment-card {
  @include post.surface-card();

  margin-bottom: 20rpx;
}

.section-head,
.comment-composer__footer,
.comment-item,
.comment-item__top {
  display: flex;
  justify-content: space-between;
  gap: 18rpx;
}

.section-head {
  align-items: flex-start;
}

.section-head__eyebrow,
.section-head__title,
.section-head__tip,
.section-head__desc,
.comment-composer__hint,
.comment-item__serial,
.comment-item__author,
.comment-item__time,
.comment-item__meta,
.comment-item__content,
.comment-item__avatar-text {
  display: block;
}

.section-head__eyebrow {
  @include post.pill();
}

.section-head__title {
  margin-top: 12rpx;
  @include post.title(34rpx);
}

.section-head__tip,
.section-head__desc,
.comment-composer__hint,
.comment-item__time,
.comment-item__meta {
  @include post.meta();
}

.section-head__desc {
  margin-top: 12rpx;
}

.comment-input {
  @include post.soft-block(24rpx, 24rpx, var(--surface-card-soft, rgba(248, 250, 252, 0.84)));

  width: 100%;
  min-height: 200rpx;
  margin-top: 22rpx;
  box-sizing: border-box;
  font-size: 26rpx;
  line-height: 1.76;
  color: var(--shell-text-strong, #111827);
}

.comment-composer__footer {
  align-items: center;
  margin-top: 20rpx;
}

.comment-composer__hint {
  flex: 1;
}

.comment-submit {
  @include post.primary-button(80rpx);

  margin: 0;
  padding: 0 28rpx;
}

.comment-submit[disabled] {
  opacity: 0.42;
  box-shadow: none;
}

.inline-status {
  padding: 24rpx 0 4rpx;
  @include post.body();
  color: var(--shell-text-muted, #6b7280);
}

.inline-status--error {
  color: #b42318;
}

.comment-item {
  @include post.soft-block(24rpx, 26rpx, var(--surface-card-soft, rgba(248, 250, 252, 0.84)));

  align-items: flex-start;
  margin-top: 20rpx;
}

.comment-item__serial {
  min-width: 48rpx;
  padding: 8rpx 12rpx;
  border-radius: 999rpx;
  background: var(--surface-card-tint, rgba(52, 120, 246, 0.08));
  font-size: 20rpx;
  font-weight: 700;
  text-align: center;
  color: var(--shell-accent, #3478f6);
}

.comment-item__body,
.comment-item__copy {
  flex: 1;
  min-width: 0;
}

.comment-item__identity {
  display: flex;
  align-items: center;
  gap: 14rpx;
  min-width: 0;
}

.comment-item__avatar {
  width: 72rpx;
  height: 72rpx;
  flex-shrink: 0;
  border-radius: 22rpx;
  border: 2rpx solid var(--surface-card-border-soft, rgba(15, 23, 42, 0.06));
  background: var(--surface-card-tint, rgba(52, 120, 246, 0.08));
}

.comment-item__avatar--placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
}

.comment-item__avatar-text {
  font-size: 26rpx;
  font-weight: 700;
  color: var(--shell-accent, #3478f6);
}

.comment-item__author {
  font-size: 26rpx;
  font-weight: 700;
  line-height: 1.4;
  color: var(--shell-text-strong, #111827);
}

.comment-item__content {
  margin-top: 18rpx;
  font-size: 26rpx;
  line-height: 1.82;
  color: var(--shell-text-strong, #111827);
}
</style>

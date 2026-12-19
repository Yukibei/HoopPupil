<script setup lang="ts">
import { computed } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import MobileListShell from '../_components/shells/MobileListShell.vue'
import MobileCardSkeleton from '../_components/MobileCardSkeleton.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import MobileSubpageIntroCard from '../_components/shells/MobileSubpageIntroCard.vue'
import MessageInlineIcon from './_components/MessageInlineIcon.vue'
import { getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { useChatUsersPage } from '../../hooks/message/useChatUsersPage'

const { loading, errorMessage, keyword, filteredUsers, isLoggedIn, buildDetailUrl, loadChatUsers } =
  useChatUsersPage()
const userSignals = computed(() => {
  if (!isLoggedIn.value) {
    return [
      { label: '联系人', value: '登录后查看' },
      { label: '动作', value: '搜索并开聊' },
      { label: '场景', value: '从消息页继续' }
    ]
  }

  return [
    { label: '联系人', value: `${filteredUsers.value.length} 人` },
    { label: '搜索', value: keyword.value ? '已筛选' : '全部' },
    { label: '动作', value: '直接发起会话' }
  ]
})

const openLogin = () => openLoginPage({ redirect: getCurrentPageUrl() })

const openChat = (userId: string, name: string, avatar: string, isOnline: boolean) => {
  uni.navigateTo({ url: buildDetailUrl({ userId, nickName: name, avatar, isOnline }) })
}

onShow(() => void loadChatUsers())
onPullDownRefresh(async () => { await loadChatUsers(); uni.stopPullDownRefresh() })
</script>

<template>
  <MobileListShell class="chat-users-shell" title="发起会话" :subtitle="`${filteredUsers.length} 人`">
    <MobileSubpageIntroCard
      eyebrow="消息中心"
      title="先找到联系人，再进入聊天"
      description="把搜索和可聊天用户收在一页里，减少从社区、我的或消息中心来回切换。"
      :stats="userSignals"
    />

    <view v-if="isLoggedIn" class="search-bar">
      <MessageInlineIcon name="search" class="search-icon" />
      <input v-model.trim="keyword" class="search-input" placeholder="搜索用户..." />
    </view>

    <view v-if="!isLoggedIn" class="state-wrap">
      <MobileStateCard title="登录后发起会话" message="登录后可搜索用户并开始聊天" button-text="去登录" @action="openLogin" />
    </view>

    <view v-else-if="errorMessage" class="state-wrap">
      <MobileStateCard title="加载失败" :message="errorMessage" tone="error" button-text="重试" @action="loadChatUsers" />
    </view>

    <MobileCardSkeleton v-else-if="loading && !filteredUsers.length" :count="4" />

    <view v-else-if="!filteredUsers.length" class="state-wrap">
      <MobileStateCard message="未找到匹配用户" />
    </view>

    <template v-else>
      <view
        v-for="user in filteredUsers"
        :key="user.userId"
        class="user-item"
        @tap="openChat(user.userId, user.nickName, user.avatar, user.isOnline)"
      >
        <image v-if="user.avatar" class="user-item__avatar" :src="user.avatar" mode="aspectFill" />
        <view v-else class="user-item__avatar user-item__avatar--empty">
          <text class="user-item__initial">{{ user.nickName.slice(0, 1) }}</text>
        </view>
        <view class="user-item__body">
          <text class="user-item__name">{{ user.nickName }}</text>
        </view>
        <view class="user-item__action">
          <MessageInlineIcon name="arrow" />
        </view>
      </view>
    </template>
  </MobileListShell>
</template>

<style scoped src="./users.scss" lang="scss"></style>

<template>
  <div class="community-detail-page community-chat-page">
    <CommunityHeader />
    <!-- 宸ュ叿鏍?+ 绗竴寮犲崱鐗?-->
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
      <div class="chat-layout-inline bs-card" style="flex:1">
      <!-- 宸︿晶锛氳仈绯讳汉鍒楄〃 -->
      <div class="chat-contacts">
        <div class="contacts-header">
          <span class="contacts-title">
            <el-icon><ChatLineSquare /></el-icon>
            消息
          </span>
          <!-- 涓夊渾鐞冭Е鍙戞寜閽?-->
          <button
            class="new-chat-btn menu-trigger"
            :class="{ expanded: menuExpanded }"
            @click="menuExpanded = !menuExpanded"
            title="联系人 / 收藏 / 朋友圈"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 5v14M5 12h14" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
        </div>

        <!-- 涓夊渾鐞冭彍鍗?-->
        <transition name="balls">
          <div v-show="menuExpanded" class="three-balls">
            <button
              type="button"
              class="ball-item"
              :class="{ active: mainView === 'contacts' }"
              @click="setMainView('contacts')"
              title="联系人"
            >
              <span class="ball-icon"><el-icon><User /></el-icon></span>
              <span class="ball-label">联系人</span>
            </button>
            <button
              type="button"
              class="ball-item"
              :class="{ active: mainView === 'favorites' }"
              @click="setMainView('favorites')"
              title="全部收藏"
            >
              <span class="ball-icon"><el-icon><Star /></el-icon></span>
              <span class="ball-label">收藏</span>
            </button>
            <button
              type="button"
              class="ball-item"
              :class="{ active: mainView === 'moments' }"
              @click="setMainView('moments')"
              title="朋友圈"
            >
              <span class="ball-icon"><el-icon><PictureFilled /></el-icon></span>
              <span class="ball-label">朋友圈</span>
            </button>
          </div>
        </transition>

        <!-- 鑱旂郴浜烘ā寮忥細鎼滅储 + 鍙戣捣鑱婂ぉ鍏ュ彛 -->
        <template v-if="mainView === 'contacts'">
        <div class="contacts-actions">
          <button type="button" class="action-link" @click="showUserPicker = true">
            <el-icon><Plus /></el-icon>
            发起聊天
          </button>
        </div>
        <!-- 鏂板缓鑱婂ぉ寮圭獥 -->
        <el-dialog
          v-model="showUserPicker"
          title="发起聊天"
          width="480px"
          :close-on-click-modal="false"
          class="new-chat-dialog"
          append-to-body
        >
          <div class="new-chat-modal">
            <div class="new-chat-search">
              <svg class="search-icon" viewBox="0 0 24 24">
                <path d="M21.53 20.47l-3.66-3.66C19.195 15.24 20 13.214 20 11c0-4.97-4.03-9-9-9s-9 4.03-9 9 4.03 9 9 9c2.215 0 4.24-.804 5.808-2.13l3.66 3.66c.147.146.34.22.53.22s.385-.073.53-.22c.295-.293.295-.767.002-1.06zM3.5 11c0-4.135 3.365-7.5 7.5-7.5s7.5 3.365 7.5 7.5-3.365 7.5-7.5 7.5-7.5-3.365-7.5-7.5z"/>
              </svg>
              <input
                v-model="userSearchKw"
                type="text"
                placeholder="搜索用户名..."
                class="search-input"
              />
            </div>
            <div class="new-chat-user-list">
              <div
                v-for="u in filteredChatUsers"
                :key="u.userId"
                class="new-chat-user-item"
                @click="handlePickUser(u)"
              >
                <UserAvatar :src="u.avatar" :name="u.nickName" size="md" />
                <span class="user-name">{{ u.nickName }}</span>
              </div>
              <el-empty v-if="!filteredChatUsers.length" description="暂无用户" :image-size="60" />
            </div>
          </div>
        </el-dialog>

        <!-- 鎼滅储鑱旂郴浜?-->
        <div class="contacts-search">
          <div class="search-box">
            <input
              v-model="contactSearch"
              type="text"
              class="search__input"
              placeholder="搜索联系人"
            />
            <button class="search__button">
              <svg class="search__icon" aria-hidden="true" viewBox="0 0 24 24">
                <g>
                  <path d="M21.53 20.47l-3.66-3.66C19.195 15.24 20 13.214 20 11c0-4.97-4.03-9-9-9s-9 4.03-9 9 4.03 9 9 9c2.215 0 4.24-.804 5.808-2.13l3.66 3.66c.147.146.34.22.53.22s.385-.073.53-.22c.295-.293.295-.767.002-1.06zM3.5 11c0-4.135 3.365-7.5 7.5-7.5s7.5 3.365 7.5 7.5-3.365 7.5-7.5 7.5-7.5-3.365-7.5-7.5z"></path>
                </g>
              </svg>
            </button>
          </div>
        </div>

        <div class="contacts-list">
          <div
            v-for="contact in filteredContacts"
            :key="contact.contactId"
            :class="['contact-item', { active: activeContactId === contact.contactId }]"
            @click="switchContact(contact)"
          >
            <div class="contact-avatar-wrap">
              <UserAvatar :src="contact.contactAvatar" :name="contact.contactNickName" size="md" />
              <span v-if="contact.unreadCount > 0 && contact.isMuted !== 1" class="online-dot" />
            </div>
            <div class="contact-info">
              <div class="contact-name-row">
                <span class="contact-name">
                  {{ contact.contactNickName || '用户' }}
                  <el-icon v-if="contact.isMuted === 1" class="mute-icon" :size="12" title="免打扰"><Close /></el-icon>
                </span>
                <span class="contact-time">
                  <el-icon v-if="contact.isPinned === 1" class="pin-icon" :size="12" title="已置顶"><Top /></el-icon>
                  {{ formatTime(contact.lastTime) }}
                </span>
              </div>
              <div class="contact-last-msg">{{ formatLastMessagePreview(contact) }}</div>
            </div>
            <el-badge v-if="contact.unreadCount > 0 && contact.isMuted !== 1" :value="contact.unreadCount" class="contact-badge" />
            <span v-else-if="contact.unreadCount > 0 && contact.isMuted === 1" class="muted-dot" />
          </div>
          <el-empty v-if="!filteredContacts.length && !contactsLoading" description="暂无联系人" :image-size="48" />
          <el-skeleton v-if="contactsLoading" :rows="4" animated />
        </div>
        </template>

        <!-- 鏀惰棌妯″紡锛氬乏渚у垎绫?-->
        <template v-else-if="mainView === 'favorites'">
          <div class="side-categories">
            <div class="side-cat-title">收藏</div>
            <div
              v-for="cat in favoriteCategories"
              :key="cat.id"
              :class="['side-cat-item', { active: favoriteCategory === cat.id }]"
              @click="favoriteCategory = cat.id"
            >
              <el-icon><component :is="cat.icon" /></el-icon>
              <span>{{ cat.name }}</span>
            </div>
          </div>
        </template>

        <!-- 鏈嬪弸鍦堟ā寮忥細宸︿晶浠呮爣棰?-->
        <template v-else-if="mainView === 'moments'">
          <div class="side-moments-header">
            <span class="side-moments-title">朋友圈</span>
            <p class="side-moments-desc">发帖动态</p>
          </div>
        </template>
      </div>

      <!-- 鍙充晶锛氫富鍐呭鍖猴紙鑱婂ぉ / 鏀惰棌 / 鏈嬪弸鍦堬級 -->
      <div class="chat-main">
        <!-- 鑱旂郴浜烘ā寮忥細鑱婂ぉ绐楀彛 -->
        <template v-if="mainView === 'contacts'">
        <template v-if="activeContactId">
          <div class="chat-main-header">
            <span class="header-title">{{ activeContactName }}</span>
            <div class="header-actions">
              <el-button link class="header-icon-btn" title="聊天记录" @click="showChatHistory">
                <el-icon><ChatDotRound /></el-icon>
              </el-button>
              <el-dropdown trigger="click" @command="(cmd) => handleCall(cmd)">
                <el-button link class="header-icon-btn" title="通话">
                  <el-icon><Phone /></el-icon>
                </el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="voice">
                      <el-icon><Phone /></el-icon>
                      语音通话
                    </el-dropdown-item>
                    <el-dropdown-item command="video">
                      <el-icon><VideoCamera /></el-icon>
                      视频通话
                    </el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
              <el-button link class="header-icon-btn" title="更多" @click="detailPanelVisible = true">
                <el-icon><MoreFilled /></el-icon>
              </el-button>
            </div>
          </div>
          <div class="chat-message-list-wrap">
            <ChatMessageList
              ref="msgListRef"
              :messages="displayMessages"
              :current-user-id="currentUserId"
              :current-user-avatar="currentUserAvatar"
              :current-user-name="currentUserName"
              :loading="historyLoading"
              @context-action="handleMessageContextAction"
            />
          </div>
          <div class="chat-input-area">
            <div class="input-wrapper">
              <div class="input-inner">
                <textarea
                  v-model="inputText"
                  class="chat-textarea"
                  placeholder="输入消息..."
                  maxlength="500"
                  rows="2"
                  @keydown.enter.exact="handleSend"
                ></textarea>
                <div class="input-footer">
                  <div class="input-tools">
                    <button type="button" class="tool-btn" title="表情" @click.stop="handleEmoji">
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="10"></circle>
                        <path d="M8 14s1.5 2 4 2 4-2 4-2"></path>
                        <line x1="9" y1="9" x2="9.01" y2="9"></line>
                        <line x1="15" y1="9" x2="15.01" y2="9"></line>
                      </svg>
                    </button>
                    <div v-if="showEmojiPanel" class="emoji-popover-wrap" @click.stop>
                      <EmojiPicker class="emoji-popover" @select="onEmojiSelect" />
                    </div>
                    <button type="button" class="tool-btn" title="收藏" @click="handleFavorite">
                      <svg viewBox="0 0 24 24" height="20" width="20" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10s-4.477 10-10 10m-2.29-2.333A17.9 17.9 0 0 1 8.027 13H4.062a8.01 8.01 0 0 0 5.648 6.667M10.03 13c.151 2.439.848 4.73 1.97 6.752A15.9 15.9 0 0 0 13.97 13" fill="currentColor"></path>
                      </svg>
                    </button>
                    <button type="button" class="tool-btn" title="上传图片" @click="triggerFileInput">
                      <svg viewBox="0 0 24 24" height="20" width="20" xmlns="http://www.w3.org/2000/svg">
                        <path d="M4 5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zm0 10a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zm10 0a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1zm0-8h6m-3-3v6" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" stroke="currentColor" fill="none"></path>
                      </svg>
                    </button>
                  </div>
                  <!-- 闅愯棌鐨勬枃浠惰緭鍏ユ -->
                  <input
                    ref="fileInputRef"
                    type="file"
                    accept="image/*"
                    style="display: none"
                    @change="handleFileChange"
                  />
                  <button
                    type="button"
                    class="send-btn"
                    :disabled="!inputText.trim() || sending"
                    @click="handleSend"
                  >
                    <i class="send-icon">
                      <svg viewBox="0 0 512 512" width="18" height="18">
                        <path fill="currentColor" d="M473 39.05a24 24 0 0 0-25.5-5.46L47.47 185h-.08a24 24 0 0 0 1 45.16l.41.13l137.3 58.63a16 16 0 0 0 15.54-3.59L422 80a7.07 7.07 0 0 1 10 10L226.66 310.26a16 16 0 0 0-3.59 15.54l58.65 137.38c.06.2.12.38.19.57c3.2 9.27 11.3 15.81 21.09 16.25h1a24.63 24.63 0 0 0 23-15.46L478.39 64.62A24 24 0 0 0 473 39.05"></path>
                      </svg>
                    </i>
                  </button>
                </div>
              </div>
            </div>
          </div>
          <!-- 鐐瑰嚮浠绘剰澶勫叧闂〃鎯呴潰鏉?-->
          <div
            v-if="showEmojiPanel"
            class="emoji-panel-mask"
            @click="showEmojiPanel = false"
          />
          <!-- 鍙充晶璇︽儏闈㈡澘锛氫粠 header 楂樺害鍒拌亰澶╁崱鐗囧簳 -->
          <Transition name="slide-right">
            <div v-show="detailPanelVisible" class="chat-detail-panel">
              <div class="detail-panel-header">
                <span class="detail-panel-title">聊天信息</span>
                <el-button link class="detail-close-btn" @click="detailPanelVisible = false">
                  <el-icon><Close /></el-icon>
                </el-button>
              </div>
              <div class="detail-panel-body">
                <div class="detail-user-row">
                  <UserAvatar :src="activeContactAvatar" :name="activeContactName" size="lg" />
                  <div class="detail-add-cell" @click="handleCreateGroup">
                    <el-icon :size="28"><Plus /></el-icon>
                    <span>添加</span>
                  </div>
                </div>
                <div class="detail-menu">
                  <div class="detail-menu-item" @click="handleSearchChat">
                    <span>查找聊天内容</span>
                    <el-icon><ArrowRight /></el-icon>
                  </div>
                  <div class="detail-menu-item">
                    <span>消息免打扰</span>
                    <el-switch v-model="muteNotify" size="small" />
                  </div>
                  <div class="detail-menu-item">
                    <span>置顶聊天</span>
                    <el-switch v-model="pinChat" size="small" />
                  </div>
                  <div class="detail-menu-item danger" @click="handleClearHistory">
                    <span>清空聊天记录</span>
                  </div>
                </div>
              </div>
            </div>
          </Transition>
          <div v-if="detailPanelVisible" class="detail-panel-mask" @click="detailPanelVisible = false" />
        </template>
        <div v-else class="chat-empty">
          <div class="empty-illustration">
            <el-icon :size="80"><ChatLineSquare /></el-icon>
          </div>
          <p class="empty-title">选择联系人开始聊天</p>
          <p class="empty-hint">从联系人列表选择或搜索用户发起对话</p>
        </div>
        </template>

        <!-- 鏀惰棌妯″紡锛氬叏閮ㄦ敹钘忓垪琛?-->
        <div v-else-if="mainView === 'favorites'" class="main-panel main-favorites">
          <div class="panel-header">
            <span class="panel-title">{{ favoriteCategoryLabel }}</span>
          </div>
          <div class="panel-body">
            <el-skeleton v-if="favoriteLoading" :rows="4" animated />
            <template v-else-if="favoriteList.length">
              <div
                v-for="item in favoriteList"
                :key="item.id"
                class="favorite-item"
                @click="handleFavoriteClick(item)"
              >
                <UserAvatar :src="item.targetUserAvatar" :name="item.targetUserName" size="md" />
                <div class="favorite-info">
                  <div class="favorite-target-type">{{ getTargetTypeLabel(item.targetType) }}</div>
                  <div class="favorite-content">{{ item.targetContent || '收藏内容' }}</div>
                  <div class="favorite-time">{{ formatTime(item.createTime) }}</div>
                </div>
              </div>
            </template>
            <el-empty v-else description="暂无收藏内容" :image-size="80" />
          </div>
        </div>

        <!-- 鏈嬪弸鍦堟ā寮忥細鍙戝笘鍒楄〃 -->
        <div v-else-if="mainView === 'moments'" class="main-panel main-moments">
          <div class="panel-header">
            <span class="panel-title">朋友圈</span>
            <div class="panel-actions">
              <el-select v-model="momentsPostType" placeholder="类型" size="small" clearable style="width: 100px" @change="loadMomentsList">
                <el-option label="全部" value="" />
                <el-option label="文本" value="text" />
                <el-option label="图文" value="image" />
                <el-option label="视频" value="video" />
              </el-select>
            </div>
          </div>
          <div class="panel-body moments-feed">
            <el-skeleton v-if="momentsLoading" :rows="5" animated />
            <template v-else>
              <PostCard
                v-for="item in momentsList"
                :key="item.postId"
                :post="item"
                :show-delete="isMyPost(item)"
                :current-user-id="currentUserId"
                :following-ids="followingIds"
                :follow-loading="togglingFollowUserId === Number(item.userId)"
                @like="handleMomentsLike"
                @detail="goPostDetail"
                @delete="handleMomentsRemove"
                @follow="handleMomentsFollow"
                @chat="handleMomentsChat"
              />
              <el-empty v-if="!momentsList.length" description="暂无动态" />
              <div v-if="momentsTotal > 0" class="moments-pagination">
                <el-button
                  v-if="momentsList.length < momentsTotal"
                  text
                  type="primary"
                  @click="loadMoreMoments"
                >
                  加载更多
                </el-button>
              </div>
            </template>
          </div>
        </div>
      </div>
      </div>
    </div>

    <!-- 鑱婂ぉ璁板綍寮圭獥 -->
    <el-dialog
      v-model="chatHistoryVisible"
      :title="'与 ' + activeContactName + ' 的聊天记录'"
      width="600px"
      :close-on-click-modal="true"
      class="chat-history-dialog"
      append-to-body
    >
      <div class="chat-history-modal">
        <div class="chat-history-search">
          <svg class="search-icon" viewBox="0 0 24 24">
            <path d="M21.53 20.47l-3.66-3.66C19.195 15.24 20 13.214 20 11c0-4.97-4.03-9-9-9s-9 4.03-9 9 4.03 9 9 9c2.215 0 4.24-.804 5.808-2.13l3.66 3.66c.147.146.34.22.53.22s.385-.073.53-.22c.295-.293.295-.767.002-1.06zM3.5 11c0-4.135 3.365-7.5 7.5-7.5s7.5 3.365 7.5 7.5-3.365 7.5-7.5 7.5-7.5-3.365-7.5-7.5z"/>
          </svg>
          <input
            v-model="chatHistorySearch"
            type="text"
            placeholder="搜索聊天记录..."
            class="search-input"
            @keydown.enter="searchChatHistory"
          />
          <button class="search-btn" @click="searchChatHistory">搜索</button>
        </div>
        <div class="chat-history-list">
          <template v-if="chatHistoryList.length">
            <div
              v-for="msg in chatHistoryList"
              :key="msg.id"
              :class="['chat-history-item', isMyMessage(msg) ? 'mine' : 'theirs']"
            >
              <UserAvatar
                v-if="!isMyMessage(msg)"
                :src="msg.senderAvatar"
                :name="msg.senderName"
                size="sm"
                class="history-avatar"
              />
              <div class="history-content">
                <div class="history-meta">
                  <span class="history-name">{{ isMyMessage(msg) ? '我' : (msg.senderName || '用户') }}</span>
                  <span class="history-time">{{ formatMsgTime(msg.sendTime) }}</span>
                </div>
                <div class="history-bubble">
                  <template v-if="msg.msgType === 1">{{ msg.content }}</template>
                  <img
                    v-else-if="msg.msgType === 2"
                    :src="getMsgContentUrl(msg.content)"
                    class="history-image"
                    @click="previewImage(msg.content)"
                  />
                  <img
                    v-else-if="msg.msgType === 3"
                    :src="getEmojiContentUrl(msg.content)"
                    class="history-emoji"
                  />
                  <span v-else class="history-unknown">[消息]</span>
                </div>
              </div>
              <UserAvatar
                v-if="isMyMessage(msg)"
                :src="currentUserAvatar"
                :name="currentUserName"
                size="sm"
                class="history-avatar"
              />
            </div>
            <div v-if="chatHistoryHasMore" class="load-more">
              <el-button class="load-more-btn" :loading="chatHistoryLoading" @click="loadMoreChatHistory">
                加载更多
              </el-button>
            </div>
          </template>
          <el-empty v-else-if="!chatHistoryLoading" description="暂无聊天记录" :image-size="60" />
          <el-skeleton v-if="chatHistoryLoading" :rows="4" animated />
        </div>
      </div>
    </el-dialog>

  </div>
</template>

<script setup name="CommunityChat">
import { Plus, ChatLineSquare, Search, ChatDotRound, Phone, MoreFilled, Sunny, Star, Folder, Crop, Close, ArrowRight, User, PictureFilled, Link, Document, VideoCamera, Top } from '@element-plus/icons-vue'
import CommunityHeader from '@/components/community/CommunityHeader.vue'
import UserAvatar from '@/components/community/UserAvatar.vue'
import EmojiPicker from '@/components/EmojiPicker/index.vue'
import ChatMessageList from '@/components/community/ChatMessageList.vue'
import PostCard from '@/components/community/PostCard.vue'
import {
  sendMessage,
  getChatHistory,
  getContacts,
  getChatUsers,
  markAsRead,
  clearHistory,
  getChatSetting,
  updateMute,
  updatePin
} from '@/api/community/chat'
import { upload } from '@/api/upload'
import { toggleFavorite, getFavoriteList } from '@/api/community/favorite'
import { listPost, removePost } from '@/api/community/post'
import { toggleLike } from '@/api/community/like'
import { listFollowing, toggleFollow } from '@/api/community/follow'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from '@/utils/element-message'
import { bsConfirm } from '@/utils/bs-dialog'
import useUserStore from '@/store/modules/user'
import { getToken } from '@/utils/auth'
import { connect as wsConnect, subscribe as wsSubscribe, send as wsSend, connected as wsConnected } from '@/utils/websocket'
import { resolveEmojiUrl } from '@/utils/community/emojiSupport'
import { emitChatUnreadSync } from '@/utils/communityChatUnreadSync'
import { useChatCallCenter } from '@/components/community/chatCallCenter'
import { buildDraftContact, ensureDraftContact } from './chatContactsSupport'

const router = useRouter()
const route = useRoute()

function goBack() {
  router.replace('/community/post')
}

function goToUserProfile(userId) {
  router.push({ name: 'CommunityPost', query: { userId } })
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

function formatMsgTime(timeStr) {
  if (!timeStr) return ''
  const date = new Date(timeStr)
  const now = new Date()
  const isToday = date.toDateString() === now.toDateString()
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  const isYesterday = date.toDateString() === yesterday.toDateString()

  const time = date.toTimeString().slice(0, 5)
  if (isToday) return time
  if (isYesterday) return `昨天 ${time}`

  return date.toLocaleDateString() + ' ' + time
}

function isMyMessage(msg) {
  return Number(msg.senderId) === Number(currentUserId.value)
}

function getMsgContentUrl(content) {
  if (!content) return ''
  if (content.startsWith('http')) return content
  return import.meta.env.VITE_BASE_API + content
}

function getEmojiContentUrl(content) {
  return resolveEmojiUrl(content)
}

function previewImage(url) {
  const imageUrl = url.startsWith('http') ? url : import.meta.env.VITE_BASE_API + url
  window.open(imageUrl, '_blank')
}
const userStore = useUserStore()
const currentUserId = computed(() => userStore.id)
const currentUserAvatar = computed(() => userStore.avatar || '')
const currentUserName = computed(() => userStore.nickName || userStore.name || '')
const msgListRef = ref(null)

function syncNavbarUnreadAfterRead(readDelta = 0) {
  emitChatUnreadSync({
    readDelta,
    refreshDelay: 280
  })
}

function markConversationRead(senderId, readDelta = 0) {
  const safeSenderId = Number(senderId)
  if (!Number.isFinite(safeSenderId) || safeSenderId <= 0) {
    return Promise.resolve(false)
  }

  syncNavbarUnreadAfterRead(readDelta)
  return markAsRead(safeSenderId)
    .then(() => true)
    .catch(() => false)
}

const targetUserId = computed(() => route.query.userId || null)
const targetChatNonce = computed(() => route.query.chatNonce || null)

const contacts = ref([])
const contactsLoading = ref(false)
const chatUsers = ref([])
const showUserPicker = ref(false)
const pickedUserId = ref(null)
const contactSearch = ref('')
const userSearchKw = ref('')

const menuExpanded = ref(false)
const mainView = ref('contacts')

watch([targetUserId, targetChatNonce], ([userId, nonce], [prevUserId, prevNonce]) => {
  if (userId === prevUserId && nonce === prevNonce) return
  mainView.value = 'contacts'
  menuExpanded.value = false
  if (!userId) return
  if (contacts.value.length || chatUsers.value.length) {
    tryOpenTarget()
    return
  }
  loadChatUsers()
  loadContacts().then(tryOpenTarget)
})

const favoriteCategories = [
  { id: 'all', name: '全部收藏', icon: Star },
  { id: 'post', name: '帖子', icon: Document },
  { id: 'comment', name: '评论', icon: ChatDotRound },
  { id: 'user', name: '用户', icon: User }
]
const favoriteCategory = ref('all')

// 监听分类变化，重新加载收藏列表
watch(favoriteCategory, () => {
  if (mainView.value === 'favorites') {
    loadFavoriteList()
  }
})
const favoriteCategoryLabel = computed(() => favoriteCategories.find(c => c.id === favoriteCategory.value)?.name || '全部收藏')

// 鏀惰棌鍒楄〃鐩稿叧
const favoriteList = ref([])
const favoriteLoading = ref(false)
const favoriteModalVisible = ref(false) // 鏀惰棌寮圭獥鏄剧ず鐘舵€?
const momentsList = ref([])
const momentsLoading = ref(false)
const momentsTotal = ref(0)
const momentsPostType = ref('')
const momentsPageNum = ref(1)
const momentsPageSize = 10
const followingIds = ref([])
const togglingFollowUserId = ref(0)

function setMainView(view) {
  mainView.value = view
  if (view === 'moments') loadMomentsList()
  if (view === 'favorites') loadFavoriteList()
}

function loadMomentsList() {
  momentsPageNum.value = 1
  momentsList.value = []
  fetchMomentsPage()
}

function loadFavoriteList() {
  favoriteLoading.value = true
  const targetType = favoriteCategory.value === 'all' ? null : favoriteCategory.value
  getFavoriteList(targetType).then((res) => {
    favoriteList.value = res.data || []
  }).finally(() => { favoriteLoading.value = false })
}

function getTargetTypeLabel(type) {
  const map = { post: '帖子', comment: '评论', user: '用户' }
  return map[type] || type
}

function handleFavoriteClick(item) {
  if (item.targetType === 'user') {
    // 璺宠浆鍒扮敤鎴蜂富椤垫垨鍙戣捣鑱婂ぉ
    mainView.value = 'contacts'
    switchToUser(item.targetUserId, item.targetUserName, item.targetUserAvatar)
  } else if (item.targetType === 'post') {
    router.push({ path: `/community/post/detail/${item.targetId}` })
  }
  loadContacts()
}

function loadMoreMoments() {
  momentsPageNum.value += 1
  fetchMomentsPage()
}

function fetchMomentsPage() {
  momentsLoading.value = true
  listPost({
    pageNum: momentsPageNum.value,
    pageSize: momentsPageSize,
    postType: momentsPostType.value || undefined
  }).then((res) => {
    const rows = (res.rows || []).map((row) => ({ ...row, liked: !!row.liked }))
    if (momentsPageNum.value === 1) momentsList.value = rows
    else momentsList.value = [...momentsList.value, ...rows]
    momentsTotal.value = res.total || 0
  }).finally(() => { momentsLoading.value = false })
}

function isMyPost(row) {
  return Number(row.userId) === Number(currentUserId.value)
}

function goPostDetail(post) {
  router.push({ path: `/community/post/detail/${post.postId}` })
}

function handleMomentsLike(post) {
  const old = !!post.liked
  toggleLike({ targetType: 'post', targetId: post.postId }).then(() => {
    post.liked = !old
    post.likeCount = (post.likeCount || 0) + (old ? -1 : 1)
  }).catch(() => {})
}

function handleMomentsRemove(post) {
  bsConfirm('确定删除该动态？', { title: '提示',
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    removePost(post.postId).then(() => {
      momentsList.value = momentsList.value.filter((p) => p.postId !== post.postId)
      momentsTotal.value = Math.max(0, momentsTotal.value - 1)
      ElMessage.success('已删除')
    })
  }).catch(() => {})
}

function handleMomentsFollow(row) {
  const uid = Number(row.userId)
  togglingFollowUserId.value = uid
  toggleFollow(uid).then(() => {
    if (followingIds.value.includes(uid)) followingIds.value = followingIds.value.filter((id) => id !== uid)
    else followingIds.value = [...followingIds.value, uid]
  }).finally(() => { togglingFollowUserId.value = 0 })
}

function handleMomentsChat(row) {
  mainView.value = 'contacts'
  const existing = contacts.value.find((c) => c.contactId === row.userId)
  if (existing) switchContact(existing)
  else switchToUser(row.userId, row.nickName, row.avatar)
}

const filteredChatUsers = computed(() => {
  const kw = userSearchKw.value.trim().toLowerCase()
  if (!kw) return chatUsers.value
  return chatUsers.value.filter((u) =>
    String(u.nickName || '').toLowerCase().includes(kw)
  )
})

const activeContactId = ref(null)
const activeContactName = ref('')
const activeContactAvatar = ref('')
const messages = ref([])
const historyLoading = ref(false)
const inputText = ref('')
const showEmojiPanel = ref(false)
const sending = ref(false)
const detailPanelVisible = ref(false)
const fileInputRef = ref(null)
const uploading = ref(false)
const muteNotify = ref(false)
const pinChat = ref(false)
let settingLoading = false // 闃叉 watch 鍦ㄥ姞杞芥椂瑙﹀彂 API

/** 鍔犺浇鎸囧畾鑱旂郴浜虹殑鑱婂ぉ璁剧疆 */
function loadChatSettingForContact(targetId) {
  settingLoading = true
  getChatSetting(targetId).then(res => {
    const s = res.data
    muteNotify.value = s?.isMuted === 1
    pinChat.value = s?.isPinned === 1
  }).catch(() => {
    muteNotify.value = false
    pinChat.value = false
  }).finally(() => {
    settingLoading = false
  })
}

watch(muteNotify, (val) => {
  if (settingLoading || !activeContactId.value) return
  updateMute(activeContactId.value, val).then(() => {
    ElMessage.success(val ? '已开启免打扰' : '已关闭免打扰')
    loadContacts()
  })
})

watch(pinChat, (val) => {
  if (settingLoading || !activeContactId.value) return
  updatePin(activeContactId.value, val).then(() => {
    ElMessage.success(val ? '已置顶' : '已取消置顶')
    loadContacts()
  })
})

// 鑱婂ぉ璁板綍寮圭獥
const chatHistoryVisible = ref(false)
const chatHistoryList = ref([])
const chatHistoryLoading = ref(false)
const chatHistorySearch = ref('')
const chatHistoryPage = ref(1)
const chatHistoryTotal = ref(0)
const chatHistoryHasMore = ref(false)

const { startCall: startGlobalCall } = useChatCallCenter()

function handleCall(type = 'voice') {
  if (!activeContactId.value) {
    ElMessage.warning('请先选择一个联系人')
    return
  }
  startGlobalCall({
    type,
    targetId: activeContactId.value,
    targetName: activeContactName.value,
    targetAvatar: activeContactAvatar.value
  })
}

let pollTimer = null
let chatSub = null

function showChatHistory() {
  chatHistorySearch.value = ''
  chatHistoryPage.value = 1
  chatHistoryList.value = []
  chatHistoryVisible.value = true
  loadChatHistory()
}

function loadChatHistory() {
  if (!activeContactId.value) return
  chatHistoryLoading.value = true
  getChatHistory(activeContactId.value, {
    pageNum: chatHistoryPage.value,
    pageSize: 20,
    keyword: chatHistorySearch.value || undefined
  }).then((res) => {
    if (chatHistoryPage.value === 1) {
      chatHistoryList.value = res.rows || []
    } else {
      chatHistoryList.value = [...chatHistoryList.value, ...(res.rows || [])]
    }
    chatHistoryTotal.value = res.total || 0
    chatHistoryHasMore.value = chatHistoryList.value.length < chatHistoryTotal.value
  }).finally(() => { chatHistoryLoading.value = false })
}

function loadMoreChatHistory() {
  if (!chatHistoryHasMore.value || chatHistoryLoading.value) return
  chatHistoryPage.value += 1
  loadChatHistory()
}

function searchChatHistory() {
  chatHistoryPage.value = 1
  chatHistoryList.value = []
  loadChatHistory()
}

function handleCreateGroup() {
  ElMessage.info('创建群聊敬请期待')
}

function handleSearchChat() {
  showChatHistory()
}

function handleClearHistory() {
  bsConfirm('确定清空与对方的聊天记录吗？', { title: '提示',
    confirmButtonText: '清空',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    clearHistory(activeContactId.value).then(() => {
      messages.value = []
      ElMessage.success('已清空')
    })
  }).catch(() => {})
}

/** 娑堟伅鍙抽敭鑿滃崟鎿嶄綔 */
function handleMessageContextAction({ action, msg }) {
  const isMyMsg = Number(msg.senderId) === Number(currentUserId.value)
  switch (action) {
    case 'copy':
      ElMessage.success('已复制到剪贴板')
      break
    case 'edit':
      if (isMyMsg && msg.msgType === 1) {
        ElMessage.info('编辑消息功能敬请期待')
      } else {
        ElMessage.warning('仅支持编辑自己发送的文本消息')
      }
      break
    case 'saveAs':
      if (msg.msgType === 2 || msg.msgType === 3) {
        ElMessage.info('另存为功能敬请期待')
      } else {
        ElMessage.info('仅支持对图片/表情另存为')
      }
      break
    case 'openInWindow':
      ElMessage.info('窗口打开功能敬请期待')
      break
    case 'forward':
      ElMessage.info('转发功能敬请期待')
      break
    case 'favorite':
      ElMessage.success('已添加收藏')
      break
    case 'remind':
      ElMessage.info('提醒功能敬请期待')
      break
    case 'multiSelect':
      ElMessage.info('多选功能敬请期待')
      break
    case 'quote':
      if (msg.msgType === 1 && msg.content) {
        inputText.value = `「引用」${msg.content}\n`
      } else {
        inputText.value = '「引用」[图片]\n'
      }
      ElMessage.success('已插入引用，可在输入框编辑后发送')
      break
    case 'delete':
      if (isMyMsg) {
        bsConfirm('确定删除这条消息？', { title: '提示',
          confirmButtonText: '删除',
          cancelButtonText: '取消',
          type: 'warning'
        }).then(() => {
          messages.value = messages.value.filter((m) => m.id !== msg.id)
          ElMessage.success('已删除')
        }).catch(() => {})
      } else {
        ElMessage.warning('仅能删除自己发送的消息')
      }
      break
    default:
      break
  }
}

// 鍔熻兘鎸夐挳鐐瑰嚮澶勭悊
function handleEmoji() {
  showEmojiPanel.value = !showEmojiPanel.value
}

function onEmojiSelect(emoji) {
  if (!activeContactId.value) return
  sendMessage({
    receiverId: activeContactId.value,
    msgType: 3,
    content: emoji.content || emoji.url
  }).then(res => {
    if (res.code === 200 && res.data) {
      appendChatMessage(asMyMessage(res.data))
      msgListRef.value?.scrollToBottom()
      loadContacts()
    } else {
      ElMessage.error(res.msg || '表情发送失败')
    }
  }).catch(() => {
    ElMessage.error('表情发送失败')
  })
  showEmojiPanel.value = false
}

function handleFavorite() {
  // 鎵撳紑鏀惰棌鍒楄〃寮圭獥锛岃鐢ㄦ埛閫夋嫨瑕佸彂閫佺殑鏀惰棌鍐呭
  if (!activeContactId.value) {
    ElMessage.warning('请先选择一个联系人')
    return
  }
  // 鍔犺浇鏀惰棌鍒楄〃
  loadFavoriteList()
  favoriteModalVisible.value = true
}

// 选择收藏内容并发送
function handleSelectFavorite(item) {
  if (!item) return

  // 鏍规嵁鏀惰棌绫诲瀷鍙戦€佷笉鍚岀被鍨嬬殑娑堟伅
  if (item.targetType === 'image' || item.targetContent?.startsWith('http')) {
    // 鍥剧墖娑堟伅
    sendMessage({
      receiverId: activeContactId.value,
      content: item.targetContent,
      msgType: 2 // 鍥剧墖
    }).then((res) => {
      if (res.code === 200 && res.data) {
        appendChatMessage(asMyMessage(res.data))
        msgListRef.value?.scrollToBottom()
        loadContacts()
        ElMessage.success('已发送')
      }
    })
  } else {
    // 鏂囨湰娑堟伅
    sendMessage({
      receiverId: activeContactId.value,
      content: item.targetContent || '收藏内容',
      msgType: 1 // 鏂囨湰
    }).then((res) => {
      if (res.code === 200 && res.data) {
        appendChatMessage(asMyMessage(res.data))
        msgListRef.value?.scrollToBottom()
        loadContacts()
        ElMessage.success('已发送')
      }
    })
  }

  favoriteModalVisible.value = false
}

function triggerFileInput() {
  fileInputRef.value?.click()
}

function handleFileChange(event) {
  const file = event.target.files?.[0]
  if (!file) return

  // 检查文件类型
  if (!file.type.startsWith('image/')) {
    ElMessage.warning('请选择图片文件')
    return
  }

  // 妫€鏌ユ枃浠跺ぇ灏?(鏈€澶?10MB)
  if (file.size > 10 * 1024 * 1024) {
    ElMessage.warning('图片大小不能超过 10MB')
    return
  }

  uploading.value = true
  const formData = new FormData()
  formData.append('file', file)

  upload(formData).then((res) => {
    if (res.code === 200) {
      // 发送图片消息
      const imageUrl = res.url
      sendMessage({
        receiverId: activeContactId.value,
        content: imageUrl,
        msgType: 2 // 2=鍥剧墖
      }).then((res2) => {
        if (res2.data) appendChatMessage(asMyMessage(res2.data))
        msgListRef.value?.scrollToBottom()
        loadContacts()
      })
    } else {
      ElMessage.error(res.msg || '涓婁紶澶辫触')
    }
  }).finally(() => {
    uploading.value = false
    // 清空文件输入框
    event.target.value = ''
  })
}

function handleUploadFile() {
  triggerFileInput()
}

const filteredContacts = computed(() => {
  const kw = contactSearch.value.trim().toLowerCase()
  if (!kw) return contacts.value
  return contacts.value.filter((c) =>
    String(c.contactNickName || '').toLowerCase().includes(kw)
  )
})

const displayMessages = computed(() => messages.value)

/** 鍙戦€佹垚鍔熷悗鍚堝苟褰撳墠鐢ㄦ埛淇℃伅锛岀‘淇濇湰浜烘秷鎭紙鍚浘鐗?琛ㄦ儏锛夋樉绀哄湪鍙充晶 */
function appendChatMessage(message) {
  // 发送响应和实时推送可能以任意顺序到达。
  if (message.id != null && messages.value.some(item => String(item.id) === String(message.id))) {
    return false
  }
  messages.value.push(message)
  return true
}

function asMyMessage(msg) {
  if (!msg) return msg
  return {
    ...msg,
    senderId: currentUserId.value,
    senderName: currentUserName.value,
    senderAvatar: currentUserAvatar.value
  }
}

function truncate(str, len) {
  if (!str) return ''
  return str.length > len ? str.substring(0, len) + '...' : str
}

/** 宸︿晶浼氳瘽鍒楄〃鏈€鍚庝竴鏉℃秷鎭瑙堬細鍥剧墖/瑙嗛/鍔ㄥ浘鏄剧ず涓?[鍥剧墖] [瑙嗛]锛屼笉鏄剧ず閾炬帴 */
function formatLastMessagePreview(contact) {
  if (!contact) return ''
  const type = contact.msgType
  const content = contact.content || ''
  if (type === 2 || /\.(gif|jpe?g|png|webp|bmp)(\?|$)/i.test(content)) return '[图片]'
  if (type === 3) return '[表情]'
  if (/\.(mp4|webm|mov|avi)(\?|$)/i.test(content) || type === 4) return '[视频]'
  if (/^https?:\/\//.test(content)) return '[图片]'
  return truncate(content, 24)
}

function loadContacts() {
  contactsLoading.value = true
  return getContacts().then((res) => {
    // 鍚庣杩斿洖 sendTime锛屽墠绔渶瑕佹槧灏勪负 lastTime
    const nextContacts = (res.data || []).map(contact => ({
      ...contact,
      lastTime: contact.sendTime
    }))
    contacts.value = activeContactId.value && activeContactName.value
      ? ensureDraftContact(nextContacts, buildDraftContact({
        userId: activeContactId.value,
        nickName: activeContactName.value,
        avatar: activeContactAvatar.value
      }))
      : nextContacts
  }).finally(() => { contactsLoading.value = false })
}

function loadChatUsers() {
  getChatUsers().then((res) => { chatUsers.value = res.data || [] })
}

function switchContact(contact) {
  activeContactId.value = contact.contactId
  activeContactName.value = contact.contactNickName || '用户'
  activeContactAvatar.value = contact.contactAvatar || ''
  muteNotify.value = contact.isMuted === 1
  pinChat.value = contact.isPinned === 1
  loadHistory()
  markConversationRead(contact.contactId, contact.unreadCount)
  contact.unreadCount = 0
}

function switchToUser(userId, nickName, avatar = '') {
  activeContactId.value = userId
  activeContactName.value = nickName || '用户'
  activeContactAvatar.value = avatar
  contacts.value = ensureDraftContact(contacts.value, buildDraftContact({
    userId,
    nickName: activeContactName.value,
    avatar
  }))
  loadChatSettingForContact(userId)
  loadHistory()
  markConversationRead(userId)
}

function handlePickUser(user) {
  if (!user) return
  const userId = user.userId
  const existing = contacts.value.find((c) => c.contactId === userId)
  if (existing) switchContact(existing)
  else switchToUser(userId, user.nickName, user.avatar)
  showUserPicker.value = false
  userSearchKw.value = ''
}

function loadHistory() {
  if (!activeContactId.value) return
  historyLoading.value = true
  getChatHistory(activeContactId.value, { pageNum: 1, pageSize: 50 }).then((res) => {
    // 鍚庣杩斿洖鐨勬槸鏃у埌鏂扮殑姝ｅ簭锛岃亰澶╅渶瑕佹柊鐨勫湪涓嬮潰锛屾墍浠ヨ鍙嶈浆
    messages.value = (res.rows || []).reverse()
    nextTick(() => msgListRef.value?.scrollToBottom())
  }).finally(() => { historyLoading.value = false })
}

function handleSend(event) {
  if (event?.isComposing) return
  event?.preventDefault()
  if (event?.repeat) return
  const text = inputText.value.trim()
  if (!text || sending.value) return
  sending.value = true

  // 优先通过 WebSocket 发送
  const sent = wsSend('/app/chat.send', {
    receiverId: activeContactId.value,
    content: text,
    msgType: 1
  })

  if (sent) {
    // WebSocket 鍙戦€佹垚鍔燂紝娑堟伅浼氶€氳繃璁㈤槄鍥炶皟鎻掑叆
    inputText.value = ''
    sending.value = false
  } else {
    // fallback 鍒?HTTP
    sendMessage({ receiverId: activeContactId.value, content: text, msgType: 1 }).then((res) => {
      inputText.value = ''
      if (res.data) appendChatMessage(asMyMessage(res.data))
      msgListRef.value?.scrollToBottom()
      loadContacts()
    }).finally(() => { sending.value = false })
  }
}

function tryOpenTarget() {
  if (!targetUserId.value) return
  const tid = Number(targetUserId.value)
  const existing = contacts.value.find((c) => Number(c.contactId) === tid)
  if (existing) switchContact(existing)
  else {
    const user = chatUsers.value.find((u) => Number(u.userId) === tid)
    switchToUser(tid, user?.nickName)
  }
}

function startPoll() {
  // WebSocket 宸叉帴绠″疄鏃舵帹閫侊紝淇濈暀浣庨杞浣滀负鍏滃簳锛?0绉掞級
  pollTimer = setInterval(() => {
    if (document.visibilityState !== 'visible') return
    loadContacts()
  }, 60000)
}

/** 澶勭悊 WebSocket 鎺ㄩ€佺殑鑱婂ぉ娑堟伅 */
function handleWsChatMessage(data) {
  // 宸茶鍥炴墽
  if (data.type === 'read') return

  // 姝ｅ父鑱婂ぉ娑堟伅
  const msg = data
  const isCurrentChat = activeContactId.value &&
    (Number(msg.senderId) === Number(activeContactId.value) ||
     Number(msg.receiverId) === Number(activeContactId.value))

  if (isCurrentChat) {
    const mine = Number(msg.senderId) === Number(currentUserId.value)
    if (!appendChatMessage(mine ? asMyMessage(msg) : msg)) return
    if (!mine) {
      wsSend('/app/chat.read', { senderId: msg.senderId })
      syncNavbarUnreadAfterRead(1)
    }
    msgListRef.value?.scrollToBottom()
  }
  // 刷新联系人列表排序
  loadContacts()
}

/** 鍒濆鍖?WebSocket 璁㈤槄锛堣繛鎺ュ凡鐢?permission.js 鍦ㄥ簲鐢ㄧ骇寤虹珛锛?*/
function initWebSocket() {
  const token = getToken()
  if (!token) return

  // 濡傛灉搴旂敤绾ц繛鎺ュ皻鏈氨缁紝纭繚杩炴帴锛堝吋瀹圭洿鎺ヨ闂亰澶╅〉鐨勫満鏅級
  if (!wsConnected.value) {
    wsConnect(token)
  }

  // 绛夊緟杩炴帴鎴愬姛鍚庡啀璁㈤槄
  const trySubscribe = () => {
    chatSub = wsSubscribe('/user/queue/chat', handleWsChatMessage)
    if (!chatSub) {
      setTimeout(trySubscribe, 500)
    }
  }
  setTimeout(trySubscribe, 800)
}

onMounted(() => {
  loadContacts().then(tryOpenTarget)
  loadChatUsers()
  listFollowing().then((res) => {
    followingIds.value = (res.data || []).map((item) => Number(item.followeeId)).filter((id) => !!id)
  }).catch(() => {})
  initWebSocket()
  startPoll()
})

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
  if (chatSub) chatSub.unsubscribe()
})
</script>

<style scoped>
.community-chat-page {
  --chat-detail-panel-bg: rgba(255, 255, 255, 0.96);
  --chat-detail-panel-border: rgba(15, 23, 42, 0.08);
  --chat-detail-panel-shadow: -14px 0 36px rgba(15, 23, 42, 0.12);
  --chat-detail-panel-hover: #f8fafc;
  --chat-detail-panel-surface: rgba(248, 250, 252, 0.92);
  --chat-detail-panel-dash: rgba(148, 163, 184, 0.45);
  --chat-menu-divider: rgba(0, 0, 0, 0.06);
  --chat-menu-item-bg: rgba(255, 255, 255, 0.68);
  --chat-menu-item-hover: rgba(15, 23, 42, 0.06);
  --chat-menu-item-text: #1f2937;
  --chat-menu-icon-bg: rgba(15, 23, 42, 0.05);
  --chat-menu-icon-color: #475569;
  --chat-menu-active-bg: var(--bs-primary);
  --chat-menu-active-text: #ffffff;
  --chat-menu-active-icon-bg: rgba(255, 255, 255, 0.18);
  --chat-menu-active-shadow: 0 12px 24px rgba(15, 23, 42, 0.18);
}

:global(html.dark .community-chat-page),
:global(html.theme-dark .community-chat-page),
:global(body.theme-dark .community-chat-page) {
  --chat-detail-panel-bg: rgba(24, 24, 27, 0.96);
  --chat-detail-panel-border: rgba(113, 113, 122, 0.28);
  --chat-detail-panel-shadow: -18px 0 40px rgba(0, 0, 0, 0.36);
  --chat-detail-panel-hover: rgba(63, 63, 70, 0.62);
  --chat-detail-panel-surface: rgba(39, 39, 42, 0.88);
  --chat-detail-panel-dash: rgba(113, 113, 122, 0.38);
  --chat-menu-divider: rgba(113, 113, 122, 0.22);
  --chat-menu-item-bg: rgba(39, 39, 42, 0.72);
  --chat-menu-item-hover: rgba(63, 63, 70, 0.82);
  --chat-menu-item-text: #f4f4f5;
  --chat-menu-icon-bg: rgba(255, 255, 255, 0.06);
  --chat-menu-icon-color: #e4e4e7;
  --chat-menu-active-bg: var(--bs-primary);
  --chat-menu-active-text: #ffffff;
  --chat-menu-active-icon-bg: rgba(255, 255, 255, 0.18);
  --chat-menu-active-shadow: 0 16px 32px rgba(0, 0, 0, 0.34);
}

.chat-layout-inline {
  margin-top: 0;
  padding: 0;
  min-height: 600px;
  height: 70vh;
  max-height: 800px;
  max-width: 1200px;
  margin-left: auto;
  margin-right: auto;
  display: flex;
  overflow: hidden;
}

.chat-contacts {
  width: 280px;
  min-width: 280px;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-right: 1px solid rgba(0, 0, 0, 0.08);
}

.contacts-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

/* 鏂板缓鑱婂ぉ鎸夐挳 - Mac 椋庢牸鐧借壊姣涚幓鐠?*/
.new-chat-btn {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: var(--bs-text-primary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);

  svg {
    width: 14px;
    height: 14px;
    transition: transform 0.3s ease;
  }

  &:hover {
    background: rgba(255, 255, 255, 0.95);
    transform: scale(1.1);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  }

  &:active {
    transform: scale(0.95);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
  }

  &.active {
    background: rgba(255, 255, 255, 0.95);

    svg {
      transform: rotate(45deg);
    }
  }
}

/* 鐢ㄦ埛閫夋嫨鍣ㄥ鍣?*/
.user-picker {
  padding: 12px 14px;
  background: linear-gradient(180deg, var(--el-color-primary-light-9) 0%, transparent 100%);
  border-bottom: 1px solid var(--el-color-primary-light-8);
  animation: slideDown 0.25s ease-out;
}

.user-picker-label {
  font-size: 12px;
  color: var(--bs-text-tertiary);
  margin-bottom: 8px;
  font-weight: 500;
  letter-spacing: 0.5px;
}

/* 鐢ㄦ埛閫夐」 */
.user-option {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 0;

  .user-name {
    font-size: 14px;
    color: var(--bs-text-primary);
  }
}

/* 涓夊渾鐞冭彍鍗?*/
.three-balls {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--chat-menu-divider);
}

.ball-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: var(--chat-menu-item-bg);
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: left;
  font-size: 14px;
  color: var(--chat-menu-item-text);
}

.ball-item:hover {
  background: var(--chat-menu-item-hover);
}

.ball-item.active {
  background: var(--chat-menu-active-bg);
  color: var(--chat-menu-active-text);
  font-weight: 500;
  box-shadow: var(--chat-menu-active-shadow);
}

.ball-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--chat-menu-icon-bg);
  color: var(--chat-menu-icon-color);
  font-size: 14px;
}

.ball-item.active .ball-icon {
  background: var(--chat-menu-active-icon-bg);
  color: var(--chat-menu-active-text);
}

.ball-label {
  flex: 1;
}

.menu-trigger.expanded svg {
  transform: rotate(45deg);
}

.balls-enter-active,
.balls-leave-active {
  transition: all 0.25s ease;
}

.balls-enter-from,
.balls-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.contacts-actions {
  padding: 8px 14px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

.action-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 0;
  border: none;
  background: none;
  font-size: 13px;
  color: var(--bs-primary);
  cursor: pointer;
}

.action-link:hover {
  color: var(--bs-primary-dark);
}

/* 宸︿晶鍒嗙被锛堟敹钘忥級 */
.side-categories {
  padding: 12px 0;
}

.side-cat-title {
  font-size: 12px;
  color: var(--bs-text-tertiary);
  padding: 0 14px 8px;
  margin-bottom: 4px;
}

.side-cat-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border: none;
  background: none;
  width: 100%;
  cursor: pointer;
  font-size: 14px;
  color: var(--bs-text-primary);
  transition: background 0.2s;
  text-align: left;
}

.side-cat-item:hover {
  background: rgba(0, 0, 0, 0.05);
}

.side-cat-item.active {
  background: var(--el-color-primary-light-9);
  color: var(--bs-primary);
}

.side-cat-item .el-icon {
  font-size: 18px;
}

/* 鏈嬪弸鍦堝乏渚?*/
.side-moments-header {
  padding: 16px 14px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

.side-moments-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--bs-text-primary);
  display: block;
}

.side-moments-desc {
  font-size: 12px;
  color: var(--bs-text-tertiary);
  margin: 4px 0 0;
}

/* 涓诲唴瀹归潰鏉匡紙鏀惰棌/鏈嬪弸鍦堬級 */
.main-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: #fcfcfc;
}

.main-panel .panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px;
  border-bottom: 1px solid var(--bs-border);
  flex-shrink: 0;
  background: #fff;
}

.main-panel .panel-title {
  font-weight: 600;
  font-size: 16px;
  color: var(--bs-text-primary);
}

.main-panel .panel-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.main-favorites .panel-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.favorite-item {
  display: flex;
  gap: 12px;
  padding: 12px;
  background: #fff;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s;
}

.favorite-item:hover {
  background: var(--bs-bg-light);
}

.favorite-info {
  flex: 1;
  min-width: 0;
}

.favorite-target-type {
  font-size: 12px;
  color: var(--bs-text-tertiary);
  margin-bottom: 4px;
}

.favorite-content {
  font-size: 14px;
  color: var(--bs-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.favorite-time {
  font-size: 12px;
  color: var(--bs-text-tertiary);
  margin-top: 4px;
}

.moments-feed {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.moments-pagination {
  padding: 16px 0;
  text-align: center;
}

/* 鏂板缓鑱婂ぉ寮圭獥 */
.new-chat-modal {
  display: flex;
  flex-direction: column;
  height: 400px;
}

.new-chat-search {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  background: var(--chat-history-search-bg);
  border-radius: 10px;
  margin-bottom: 16px;

  .search-icon {
    width: 18px;
    height: 18px;
    fill: var(--chat-history-search-icon);
    flex-shrink: 0;
  }

  .search-input {
    flex: 1;
    border: none;
    background: transparent;
    font-size: 14px;
    color: var(--bs-text-primary);
    outline: none;

    &::placeholder {
      color: var(--bs-text-tertiary);
    }
  }
}

.new-chat-user-list {
  flex: 1;
  overflow-y: auto;

  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-thumb {
    background: var(--chat-history-scrollbar);
    border-radius: 3px;
  }
}

.new-chat-user-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  cursor: pointer;
  transition: background 0.2s ease;
  border-radius: 8px;
  margin-bottom: 4px;

  &:hover {
    background: #f0f0f5;
  }

  .user-name {
    font-size: 14px;
    color: var(--bs-text-primary);
    font-weight: 500;
  }
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.25s ease;
}

.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

.contacts-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  font-size: 16px;
  color: var(--bs-text-primary);
}

/* 鎼滅储妗?- 鍏叡甯冨眬锛堜寒鑹?娣辫壊鍏辩敤锛?*/
.contacts-search {
  padding: 10px 14px;
  border-bottom: 1px solid #e0e0e5;
  flex-shrink: 0;

  .search-box {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-radius: 8px;
    padding: 2px;
  }

  .search__input {
    font-family: inherit;
    font-size: 13px;
    background: transparent;
    border: none;
    padding: 8px 12px 8px 14px;
    border-radius: 8px;
    width: 100%;
    transition: all ease-in-out 0.2s;
    outline: none;

    &:focus {
      background: transparent;
    }
  }

  .search__button {
    border: none;
    background: transparent;
    padding: 6px 10px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .search__icon {
    height: 16px;
    width: 16px;
    transition: fill 0.2s ease;
  }
}

/* 鏆楅粦妯″紡 - 鎼滅储妗嗛鑹?*/
html.dark .contacts-search {
  border-bottom-color: #3b3b3d;

  .search-box {
    background: #2f2f30;
  }

  .search__input {
    color: #e0e0e0;

    &::placeholder {
      color: var(--bs-text-tertiary);
    }
  }

  .search__icon {
    fill: #888;
  }

  .search__button:hover .search__icon {
    fill: #e0e0e0;
  }
}

/* 鏆楅粦妯″紡 - 鏂板缓鑱婂ぉ鎸夐挳 */
html.dark .new-chat-btn {
  background: rgba(60, 60, 65, 0.9);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  color: #e0e0e0;

  &:hover {
    background: rgba(80, 80, 85, 0.95);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
  }

  &:active {
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
  }

  &.active {
    background: rgba(80, 80, 85, 0.95);
  }
}

html.dark .three-balls {
  border-bottom-color: #3b3b3d;
}

html.dark .ball-item {
  background: var(--chat-menu-item-bg);
  color: var(--chat-menu-item-text);
}

html.dark .ball-item:hover {
  background: var(--chat-menu-item-hover);
}

html.dark .ball-item.active {
  background: var(--chat-menu-active-bg);
  color: var(--chat-menu-active-text);
}

html.dark .ball-item.active .ball-icon {
  background: var(--chat-menu-active-icon-bg);
  color: var(--chat-menu-active-text);
}

html.dark .contacts-actions {
  border-bottom-color: #3b3b3d;
}

html.dark .action-link {
  color: var(--bs-primary-light);
}

html.dark .action-link:hover {
  color: var(--bs-primary-light);
}

html.dark .side-cat-title {
  color: var(--bs-text-tertiary);
}

html.dark .side-cat-item {
  color: #e0e0e0;
}

html.dark .side-cat-item:hover {
  background: rgba(255, 255, 255, 0.06);
}

html.dark .side-cat-item.active {
  background: var(--el-color-primary-light-7);
  color: var(--bs-primary-light);
}

html.dark .side-moments-header {
  border-bottom-color: #3b3b3d;
}

html.dark .side-moments-title {
  color: #e0e0e0;
}

html.dark .side-moments-desc {
  color: var(--bs-text-tertiary);
}

html.dark .main-panel {
  background: #1e1e1f;
}

html.dark .main-panel .panel-header {
  background: #2c2c2e;
  border-bottom-color: #3b3b3d;
}

html.dark .main-panel .panel-title {
  color: #e0e0e0;
}

/* 鏆楅粦妯″紡 - 鐢ㄦ埛閫夋嫨鍣?*/
html.dark .user-picker {
  background: linear-gradient(180deg, var(--el-color-primary-light-8) 0%, transparent 100%);
  border-bottom-color: var(--el-color-primary-light-7);
}

html.dark .user-picker-label {
  color: var(--bs-text-tertiary);
}

html.dark .user-option .user-name {
  color: #e0e0e0;
}

/* 鏆楅粦妯″紡 - 鏂板缓鑱婂ぉ寮圭獥 */
html.dark .new-chat-modal {
  .new-chat-search {
    background: #2c2c2e;

    .search-icon {
      fill: #888;
    }

    .search-input {
      color: #e0e0e0;

      &::placeholder {
        color: var(--bs-text-tertiary);
      }
    }
  }

  .new-chat-user-item {
    &:hover {
      background: #3b3b3d;
    }

    .user-name {
      color: #e0e0e0;
    }
  }
}

/* 浜壊妯″紡 */
html.light {
  /* 鎼滅储妗?*/
  .contacts-search {
    border-bottom-color: #e0e0e5;

    .search-box {
      background: #f4f4f6;
    }

    .search__input {
      color: var(--bs-text-primary);

      &::placeholder {
        color: var(--bs-text-tertiary);
      }
    }

    .search__icon {
      fill: #999;
    }

    .search__button:hover .search__icon {
      fill: #333;
    }
  }

  /* 鏂板缓鑱婂ぉ鎸夐挳 - 鐧借壊姣涚幓鐠冿紙浜壊妯″紡锛?*/
  .new-chat-btn {
    background: rgba(255, 255, 255, 0.8);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    color: var(--bs-text-primary);

    &:hover {
      background: rgba(255, 255, 255, 0.95);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }

    &:active {
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
    }

    &.active {
      background: rgba(255, 255, 255, 0.95);
    }
  }

  /* 鐢ㄦ埛閫夋嫨鍣?*/
  .user-picker {
    background: linear-gradient(180deg, var(--el-color-primary-light-9) 0%, transparent 100%);
    border-bottom-color: var(--el-color-primary-light-8);
  }

  .user-picker-label {
    color: #666;
  }

  .user-option .user-name {
    color: var(--bs-text-primary);
  }
}

.contacts-list {
  flex: 1;
  overflow-y: auto;
  padding: 0;
}

/* 鏆楅粦妯″紡 - 鑱旂郴浜洪」 */
html.dark .contact-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  cursor: pointer;
  transition: background 0.2s ease;
  border-bottom: 1px solid #3b3b3d;
  background: transparent;
}

html.dark .contact-item:hover {
  background: #2f2f30;
}

html.dark .contact-item.active {
  background: var(--el-color-danger, #e53935);
}

html.dark .contact-item.active:hover {
  background: #b91c1c;
}

html.dark .contact-name {
  color: #e0e0e0;
}

html.dark .contact-time {
  color: var(--bs-text-tertiary);
}

html.dark .contact-last-msg {
  color: var(--bs-text-tertiary);
}

html.dark .contact-item.active .contact-name,
html.dark .contact-item.active .contact-time,
html.dark .contact-item.active .contact-last-msg {
  color: #fff;
}

.contact-avatar-wrap {
  position: relative;
  flex-shrink: 0;
}

.online-dot {
  position: absolute;
  bottom: 2px;
  right: 2px;
  width: 10px;
  height: 10px;
  background: #67c23a;
  border-radius: 50%;
  border: 2px solid #282828;
}

.muted-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #909399;
  flex-shrink: 0;
  margin-left: 4px;
}

.mute-icon {
  color: #909399;
  margin-left: 2px;
  vertical-align: middle;
}

.pin-icon {
  color: #e6a23c;
  margin-right: 2px;
  vertical-align: middle;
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

/* 浜壊妯″紡 - 鍩虹鏍峰紡 */
html.light .contact-name {
  font-weight: 500;
  font-size: 15px;
  color: var(--bs-text-primary);
}

html.light .contact-time {
  font-size: 12px;
  flex-shrink: 0;
  color: var(--bs-text-tertiary);
}

html.light .contact-last-msg {
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: #666;
}

/* 鏆楅粦妯″紡 - 鍩虹鏍峰紡 */
html.dark .contact-name {
  font-weight: 500;
  font-size: 15px;
  color: #e0e0e0;
}

html.dark .contact-time {
  font-size: 12px;
  flex-shrink: 0;
  color: var(--bs-text-tertiary);
}

html.dark .contact-last-msg {
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--bs-text-tertiary);
}

/* 鏆楅粦妯″紡 - 鑱婂ぉ涓诲尯鍩?*/
html.dark .chat-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #1e1e1f;
  position: relative;
}

html.dark .chat-main-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid #3b3b3d;
  background: transparent;
}

html.dark .header-title {
  font-weight: 500;
  font-size: 16px;
  color: #e0e0e0;
}

html.dark .header-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

html.dark .header-icon-btn {
  padding: 6px;
  font-size: 20px;
  color: var(--bs-text-tertiary);
}

html.dark .header-icon-btn:hover {
  color: #e0e0e0;
}

/* 浜壊妯″紡 - 鑱婂ぉ澶撮儴 */
html.light .chat-main-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid var(--bs-border);
  background: transparent;
}

html.light .header-title {
  font-weight: 500;
  font-size: 16px;
  color: var(--bs-text-primary);
}

html.light .header-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

html.light .header-icon-btn {
  padding: 6px;
  font-size: 20px;
  color: #666;
}

html.light .header-icon-btn:hover {
  color: var(--bs-text-primary);
}

/* 鍙充晶璇︽儏闈㈡澘锛氫笌 header 榻愰珮鍒拌亰澶╁崱鐗囧簳 */
.chat-detail-panel {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 280px;
  background: var(--chat-detail-panel-bg);
  border-left: 1px solid var(--chat-detail-panel-border);
  box-shadow: var(--chat-detail-panel-shadow);
  z-index: 10;
  display: flex;
  flex-direction: column;
  backdrop-filter: blur(18px);
}

.detail-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid var(--chat-detail-panel-border);
}

.detail-close-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border-radius: 999px;
  border: 1px solid var(--chat-detail-panel-border);
  background: var(--chat-detail-panel-surface);
  color: var(--bs-text-secondary);
  transition: border-color 0.2s ease, background-color 0.2s ease, transform 0.2s ease;
}

.detail-close-btn:hover {
  transform: translateY(-1px);
  border-color: rgba(255, 77, 77, 0.36);
  background: var(--chat-detail-panel-hover);
  color: var(--bs-text-primary);
}

.detail-panel-title {
  font-size: 16px;
  font-weight: 500;
  color: var(--bs-text-primary);
}

.detail-panel-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px 0;
}

.detail-user-row {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 0 16px 20px;
  border-bottom: 1px solid var(--chat-detail-panel-border);
}

.detail-add-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border: 1px dashed var(--chat-detail-panel-dash);
  border-radius: 8px;
  background: var(--chat-detail-panel-surface);
  color: var(--bs-text-tertiary);
  font-size: 12px;
  cursor: pointer;
  transition: border-color 0.2s ease, color 0.2s ease, background-color 0.2s ease;
}

.detail-add-cell:hover {
  border-color: var(--bs-primary);
  color: var(--bs-primary);
  background: var(--chat-detail-panel-hover);
}

.detail-menu {
  padding: 8px 0;
}

.detail-menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  font-size: 15px;
  color: var(--bs-text-primary);
  cursor: pointer;
}

.detail-menu-item:hover:not(.danger) {
  background: var(--chat-detail-panel-hover);
}

.detail-menu-item.danger {
  color: var(--el-color-danger, #ee0a24);
  margin-top: 8px;
}

.slide-right-enter-active,
.slide-right-leave-active {
  transition: transform 0.2s ease;
}

.slide-right-enter-from,
.slide-right-leave-to {
  transform: translateX(100%);
}

.detail-panel-mask {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.3);
  z-index: 9;
}

.chat-empty {
  position: absolute;
  inset: 0;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
}

.empty-illustration {
  display: flex;
  margin-bottom: 20px;
  opacity: 0.3;
}

.empty-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--bs-text-primary);
  margin: 0 0 8px;
}

.empty-hint {
  font-size: 14px;
  color: var(--bs-text-tertiary);
  margin: 0;
}

.user-option {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 鏂板缓鑱婂ぉ涓嬫媺妗嗙編鍖?*/
.new-chat-dropdown {
  border: none !important;
  border-radius: 12px !important;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15) !important;
  padding: 8px !important;
  background: #fff !important;

  .el-select-dropdown__item {
    border-radius: 8px !important;
    padding: 8px 12px !important;
    margin: 2px 0 !important;
    transition: all 0.2s ease !important;

    &:hover {
      background: var(--el-color-primary-light-9) !important;
    }

    &.selected {
      background: var(--el-color-primary-light-5) !important;
      color: var(--bs-primary) !important;
      font-weight: 500 !important;
    }
  }

  .el-select-dropdown__empty {
    padding: 20px !important;
    color: #999 !important;
  }
}

/* 鏆楅粦妯″紡 */
html.dark .new-chat-dropdown {
  background: #2c2c2e !important;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5) !important;

  .el-select-dropdown__item {
    color: #e0e0e0 !important;

    &:hover {
      background: var(--el-color-primary-light-7) !important;
    }

    &.selected {
      background: var(--el-color-primary-light-7) !important;
      color: #a5b4fc !important;
    }
  }

  .el-select-dropdown__empty {
    color: #888 !important;
  }

  .el-popper__arrow::before {
    background: #2c2c2e !important;
  }
}

/* 鑱婂ぉ涓诲尯鍩燂細鍥哄畾楂樺害锛屾秷鎭尯鍙粴鍔?*/
.chat-main {
  flex: 1;
  align-self: stretch;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  position: relative;
}

.chat-main-header {
  flex-shrink: 0;
}

.chat-message-list-wrap {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.chat-input-area {
  flex-shrink: 0;
}

/* 琛ㄦ儏闈㈡澘锛氱偣鍑讳换鎰忓鍏抽棴 */
.emoji-panel-mask {
  position: absolute;
  inset: 0;
  z-index: 99;
}

.emoji-popover-wrap {
  position: absolute;
  bottom: 50px;
  left: 10px;
  z-index: 100;
}

.emoji-popover {
  position: relative;
  bottom: auto;
  left: auto;
}

/* 鏀惰棌寮圭獥鏍峰紡 */
.favorite-modal-content {
  max-height: 400px;
  overflow-y: auto;
}

/* 鏀惰棌鎶藉眽鏍峰紡 - 鍥哄畾鍦ㄨ亰澶╂鍙充晶 */
.favorite-drawer {
  position: absolute !important;
  z-index: 100;
}

.favorite-drawer .el-drawer__body {
  padding: 16px;
  overflow-y: auto;
}

.favorite-drawer-content {
  height: 100%;
  overflow-y: auto;
}

.favorite-drawer-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s;
  margin-bottom: 8px;
  border: 1px solid #eee;
}

.favorite-drawer-item:hover {
  background: var(--bs-bg-light);
}

.favorite-drawer-image {
  width: 60px;
  height: 60px;
  object-fit: cover;
  border-radius: 6px;
  flex-shrink: 0;
}

.favorite-drawer-text {
  flex: 1;
  font-size: 14px;
  color: var(--bs-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.favorite-drawer-info {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.favorite-drawer-type {
  font-size: 12px;
  color: var(--bs-text-tertiary);
}

.favorite-drawer-time {
  font-size: 11px;
  color: #bbb;
}

/* 鏆楅粦妯″紡 */
html.dark .favorite-drawer-item {
  border-color: #3b3b3d;
}

html.dark .favorite-drawer-item:hover {
  background: #2f2f30;
}

html.dark .favorite-drawer-text {
  color: #e0e0e0;
}

html.dark .favorite-drawer-type {
  color: var(--bs-text-tertiary);
}

html.dark .favorite-drawer-time {
  color: #666;
}

.favorite-modal-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s;
  margin-bottom: 8px;
  border: 1px solid #eee;
}

.favorite-modal-item:hover {
  background: var(--bs-bg-light);
}

.favorite-modal-image {
  width: 60px;
  height: 60px;
  object-fit: cover;
  border-radius: 6px;
  flex-shrink: 0;
}

.favorite-modal-text {
  flex: 1;
  font-size: 14px;
  color: var(--bs-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.favorite-modal-info {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.favorite-modal-type {
  font-size: 12px;
  color: var(--bs-text-tertiary);
}

.favorite-modal-time {
  font-size: 11px;
  color: #bbb;
}

/* 鏆楅粦妯″紡 */
html.dark .favorite-modal-item {
  border-color: #3b3b3d;
}

html.dark .favorite-modal-item:hover {
  background: #2f2f30;
}

html.dark .favorite-modal-text {
  color: #e0e0e0;
}

html.dark .favorite-modal-type {
  color: var(--bs-text-tertiary);
}

html.dark .favorite-modal-time {
  color: #666;
}

/* 鑱婂ぉ璁板綍寮圭獥鏍峰紡 */
.chat-history-modal {
  --chat-history-search-bg: #f5f5f7;
  --chat-history-search-icon: #94a3b8;
  --chat-history-bubble-bg: #f0f0f5;
  --chat-history-name: #64748b;
  --chat-history-scrollbar: #d7dde6;
  --chat-load-more-bg: rgba(255, 77, 77, 0.08);
  --chat-load-more-border: rgba(255, 77, 77, 0.18);
  --chat-load-more-text: var(--bs-primary);
  display: flex;
  flex-direction: column;
  height: 500px;
}

:global(html.dark .chat-history-modal),
:global(html.theme-dark .chat-history-modal),
:global(body.theme-dark .chat-history-modal) {
  --chat-history-search-bg: rgba(47, 47, 48, 0.92);
  --chat-history-search-icon: #94a3b8;
  --chat-history-bubble-bg: #3b3b3d;
  --chat-history-name: #cbd5e1;
  --chat-history-scrollbar: rgba(148, 163, 184, 0.3);
  --chat-load-more-bg: rgba(255, 77, 77, 0.16);
  --chat-load-more-border: rgba(255, 77, 77, 0.26);
  --chat-load-more-text: #ffd5d5;
}

.chat-history-search {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  background: #f5f5f7;
  border-radius: 10px;
  margin-bottom: 16px;

  .search-icon {
    width: 18px;
    height: 18px;
    fill: #999;
    flex-shrink: 0;
  }

  .search-input {
    flex: 1;
    border: none;
    background: transparent;
    font-size: 14px;
    color: var(--bs-text-primary);
    outline: none;

    &::placeholder {
      color: var(--bs-text-tertiary);
    }
  }

  .search-btn {
    padding: 6px 16px;
    border: none;
    border-radius: 6px;
    background: var(--bs-primary);
    color: #fff;
    font-size: 13px;
    cursor: pointer;
    transition: background 0.2s;

    &:hover {
      background: var(--bs-primary-dark);
    }
  }
}

.chat-history-list {
  flex: 1;
  overflow-y: auto;

  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-thumb {
    background: #ddd;
    border-radius: 3px;
  }
}

.chat-history-item {
  display: flex;
  gap: 10px;
  padding: 10px 0;

  &.mine {
    flex-direction: row-reverse;

    .history-content {
      align-items: flex-end;
    }

    .history-bubble {
      background: var(--bs-primary);
      color: #fff;
    }

    .history-meta {
      flex-direction: row-reverse;
    }
  }
}

.history-avatar {
  flex-shrink: 0;
}

.history-content {
  display: flex;
  flex-direction: column;
  max-width: 70%;
}

.history-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
  font-size: 12px;
}

.history-name {
  color: var(--chat-history-name);
}

.history-time {
  color: var(--bs-text-tertiary);
}

.history-bubble {
  padding: 10px 14px;
  border-radius: 12px;
  background: var(--chat-history-bubble-bg);
  color: var(--bs-text-primary);
  font-size: 14px;
  line-height: 1.5;
  word-break: break-word;
}

.history-image {
  max-width: 200px;
  max-height: 200px;
  border-radius: 8px;
  cursor: pointer;
}

.history-emoji {
  width: 60px;
  height: 60px;
  object-fit: contain;
}

.history-unknown {
  color: var(--bs-text-tertiary);
  font-style: italic;
}

.load-more {
  text-align: center;
  padding: 12px 0;
}

.load-more-btn {
  min-height: 36px;
  padding: 0 18px;
  border-radius: 999px;
  border: 1px solid var(--chat-load-more-border);
  background: var(--chat-load-more-bg);
  color: var(--chat-load-more-text);
  font-size: 13px;
  font-weight: 600;
  transition: transform 0.2s ease, background-color 0.2s ease, border-color 0.2s ease;
}

.load-more-btn:hover {
  transform: translateY(-1px);
  border-color: rgba(255, 77, 77, 0.32);
  background: rgba(255, 77, 77, 0.14);
}

:global(.chat-history-dialog .el-dialog__headerbtn) {
  top: 18px;
  right: 18px;
  width: 32px;
  height: 32px;
  border: 1px solid rgba(148, 163, 184, 0.26);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.2s ease, background-color 0.2s ease, transform 0.2s ease;
}

:global(.chat-history-dialog .el-dialog__headerbtn:hover) {
  transform: translateY(-1px);
  border-color: rgba(255, 77, 77, 0.36);
  background: rgba(255, 245, 245, 0.96);
}

:global(.chat-history-dialog .el-dialog__close) {
  color: var(--bs-text-secondary);
  font-size: 16px;
}

/* 鏆楅粦妯″紡 */
html.dark .chat-history-search {
  background: #2f2f30;

  .search-icon {
    fill: #888;
  }

  .search-input {
    color: #e0e0e0;

    &::placeholder {
      color: var(--bs-text-tertiary);
    }
  }

  .search-btn {
    background: var(--bs-primary);

    &:hover {
      background: #5a6fd6;
    }
  }
}

html.dark .chat-history-item {
  &.mine .history-bubble {
    background: var(--bs-primary);
    color: #fff;
  }
}

html.dark .history-bubble {
  background: #3b3b3d;
  color: #e0e0e0;
}

html.dark .history-name {
  color: #aaa;
}

html.dark .history-time {
  color: var(--bs-text-tertiary);
}

html.dark .history-unknown {
  color: var(--bs-text-tertiary);
}

:global(html.dark .chat-history-search),
:global(html.theme-dark .chat-history-search),
:global(body.theme-dark .chat-history-search) {
  background: var(--chat-history-search-bg);
}

:global(html.dark .chat-history-dialog .el-dialog__headerbtn),
:global(html.theme-dark .chat-history-dialog .el-dialog__headerbtn),
:global(body.theme-dark .chat-history-dialog .el-dialog__headerbtn) {
  border-color: rgba(113, 113, 122, 0.32);
  background: rgba(39, 39, 42, 0.92);
}

:global(html.dark .chat-history-dialog .el-dialog__headerbtn:hover),
:global(html.theme-dark .chat-history-dialog .el-dialog__headerbtn:hover),
:global(body.theme-dark .chat-history-dialog .el-dialog__headerbtn:hover) {
  border-color: rgba(255, 77, 77, 0.42);
  background: rgba(63, 63, 70, 0.82);
}

</style>

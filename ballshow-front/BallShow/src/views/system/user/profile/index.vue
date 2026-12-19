<template>
  <div ref="pageRootRef" class="profile-page">
    <div class="profile-page__shell">
      <header class="profile-page__sidebar">
        <h1 data-agent-key="profile-title">个人中心</h1>
        <nav class="profile-nav" aria-label="个人中心栏目">
          <RouterLink
            v-for="section in sections"
            :key="section.id"
            :to="section.path"
            :aria-current="activeSection === section.id ? 'page' : undefined"
          >
            <component :is="section.icon" aria-hidden="true" />
            {{ section.label }}
          </RouterLink>
        </nav>
        <RouterLink class="profile-page__back" to="/index">
          <ArrowLeft aria-hidden="true" /> 返回首页
        </RouterLink>
      </header>

      <div class="profile-page__content">
        <BasketballProfile v-if="activeSection === 'basketball'" :display-name="displayName" />

        <section v-else-if="activeSection === 'resetPwd'" aria-labelledby="profile-security-title" data-agent-key="profile-security-card">
          <h2 id="profile-security-title" class="profile-section-title">修改密码</h2>
          <ResetPwd />
        </section>

        <section v-else :aria-busy="loading" aria-labelledby="profile-account-title" :data-agent-key="accountPanelKey">
          <h2 id="profile-account-title" class="profile-section-title">{{ activeSection === 'connections' ? '第三方账号' : '账号资料' }}</h2>
          <el-skeleton v-if="loading && !account" animated :rows="5" />
          <el-alert v-if="errorMessage" class="profile-account__notice" :title="errorMessage" type="error" show-icon :closable="false">
            <el-button link type="primary" :disabled="loading" @click="fetchProfile">重新加载</el-button>
          </el-alert>

          <template v-if="account">
            <SocialAccounts v-if="activeSection === 'connections'" :providers="profile.socialProviders" @refresh="fetchProfile" />
            <template v-else>
              <UserAvatar :display-name="displayName" :user-name="account.userName" :avatar-frame="avatarFrame" @updated="handleAvatarUpdated" />
              <UserInfo :user="account" @updated="handleProfileUpdated" />

              <section class="profile-facts" aria-labelledby="profile-facts-title">
                <h3 id="profile-facts-title">账号信息</h3>
                <dl>
                  <div><dt>角色</dt><dd>{{ profile.roleGroup || '未分配' }}</dd></div>
                  <div><dt>部门</dt><dd>{{ account.dept?.deptName || '未绑定' }}</dd></div>
                  <div><dt>岗位</dt><dd>{{ profile.postGroup || '未分配' }}</dd></div>
                  <div><dt>加入时间</dt><dd>{{ joinDate }}</dd></div>
                </dl>
              </section>
            </template>
          </template>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup name="Profile">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, Basketball, Connection, Lock, User } from '@element-plus/icons-vue'
import { getUserProfile } from '@/api/system/user'
import { checkPermi } from '@/utils/permission'
import { registerAgentPageContext, unregisterAgentPageContext } from '@/components/ai-agent/support/agentPageContextRegistry'
import { createUserProfilePageContext } from '@/components/ai-agent/page-contexts/userProfilePageContext.js'
import useUserStore from '@/store/modules/user'
import useBballProfileStore from '@/store/modules/bballProfile'
import UserAvatar from './userAvatar.vue'
import UserInfo from './userInfo.vue'
import ResetPwd from './resetPwd.vue'
import SocialAccounts from './SocialAccounts.vue'
import BasketballProfile from './basketball/BasketballProfile.vue'

const route = useRoute()
const userStore = useUserStore()
const bballProfileStore = useBballProfileStore()
const pageRootRef = ref(null)
const profile = ref(null)
const loading = ref(false)
const errorMessage = ref('')
const canViewBasketball = computed(() => checkPermi(['basketball:profile:query']))
const sectionOptions = [
  { id: 'account', label: '账号资料', path: '/user/profile', icon: User },
  { id: 'resetPwd', label: '修改密码', path: '/user/profile/resetPwd', icon: Lock },
  { id: 'connections', label: '第三方账号', path: '/user/profile/connections', icon: Connection },
  { id: 'basketball', label: '篮球资料', path: '/user/profile/basketball', icon: Basketball }
]
const sections = computed(() => sectionOptions.filter(section => section.id !== 'basketball' || canViewBasketball.value))
const activeSection = computed(() => sections.value.find(section => section.id === route.params.activeTab)?.id || 'account')
const accountPanelKey = computed(() => activeSection.value === 'connections' ? 'profile-social-card' : 'profile-main-card')
const account = computed(() => profile.value?.data)
const displayName = computed(() => account.value?.nickName || userStore.nickName || userStore.name || '我的账户')
const avatarFrame = computed(() => bballProfileStore.avatarFrame)
const joinDate = computed(() => account.value?.createTime ? String(account.value.createTime).slice(0, 10) : '未记录')

async function fetchProfile() {
  if (loading.value) return
  loading.value = true
  errorMessage.value = ''
  try {
    const response = await getUserProfile()
    if (!response.data) throw new Error('暂时无法读取账号资料，请重试。')
    profile.value = { ...response, socialProviders: response.socialProviders || [] }
    const { userId, userName, nickName, avatar } = response.data
    userStore.applyProfile({ userId, userName, nickName, avatar })
  } catch (error) {
    errorMessage.value = error?.message || '无法获取个人资料，请稍后重试。'
  } finally {
    loading.value = false
  }
}

function handleProfileUpdated(payload) {
  profile.value.data = { ...account.value, ...payload }
  userStore.applyProfile(payload)
}

function handleAvatarUpdated({ avatar }) {
  profile.value.data.avatar = avatar
  userStore.setAvatar(avatar)
}

watch(activeSection, section => {
  if ((section === 'account' || section === 'connections') && !account.value) fetchProfile()
  if (section === 'account' && canViewBasketball.value) bballProfileStore.fetchProfile()
}, { immediate: true })

onMounted(() => registerAgentPageContext('user-profile', createUserProfilePageContext({ rootRef: pageRootRef })))
onBeforeUnmount(() => unregisterAgentPageContext('user-profile'))
</script>

<style scoped src="./components/profilePage.css"></style>
<style src="./components/profileControls.css"></style>

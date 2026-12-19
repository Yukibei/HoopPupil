<template>
  <div class="account-avatar">
    <AvatarWithFrame :avatar-url="currentAvatar" :avatar-frame="avatarFrame" size="badge" alt="" />
    <div class="account-avatar__identity">
      <strong>{{ displayName }}</strong>
      <span v-if="userName && userName !== displayName">{{ userName }}</span>
    </div>
    <el-button class="account-avatar__action" @click="dialogOpen = true">
      <el-icon aria-hidden="true"><Camera /></el-icon>更换头像
    </el-button>

    <AvatarUploadDialog
      v-model="dialogOpen"
      :current-avatar="currentAvatar"
      :display-name="displayName"
      @updated="emit('updated', $event)"
    />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { Camera } from '@element-plus/icons-vue'
import AvatarWithFrame from '@/components/AvatarWithFrame/index.vue'
import useUserStore from '@/store/modules/user'
import AvatarUploadDialog from './components/AvatarUploadDialog.vue'

defineProps({
  displayName: { type: String, required: true },
  userName: { type: String, default: '' },
  avatarFrame: { type: String, default: '' }
})

const emit = defineEmits(['updated'])
const userStore = useUserStore()
const dialogOpen = ref(false)
const currentAvatar = computed(() => userStore.avatar || '/logo.png')
</script>

<style scoped>
.account-avatar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 16px;
  margin-bottom: 22px;
  padding: 16px;
  border-radius: 20px;
  background: linear-gradient(110deg, #e2eeff, #eef2fc 60%, #e1f4f3);
}

.account-avatar > :deep(.avatar-with-frame) { width: 64px; height: 64px; flex: none; }
.account-avatar__identity { display: grid; gap: 4px; min-width: 0; overflow-wrap: anywhere; }
.account-avatar__identity strong { font-size: 17px; font-weight: 650; }
.account-avatar__identity span { color: var(--profile-muted); font-size: 13px; }
.account-avatar__identity { flex: 1 1 120px; }
.account-avatar__action { flex: none; margin-left: auto; }
.account-avatar__action .el-icon { margin-right: 6px; }
@container (max-width: 420px) {
  .account-avatar__action { width: 100%; }
}
</style>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useFullscreen } from '@vueuse/core'
import { ArrowDown, FullScreen, Setting, SwitchButton, User } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import AvatarWithFrame from '@/components/AvatarWithFrame/index.vue'
import useUserStore from '@/store/modules/user'
import useBballProfileStore from '@/store/modules/bballProfile'
import { confirmLogout } from '@/utils/logout-confirm'

const emit = defineEmits<{ setLayout: [] }>()
const user = useUserStore()
const profile = useBballProfileStore()
const router = useRouter()
const open = ref(false)
const { toggle: toggleFullscreen } = useFullscreen()
type AccountCommand = 'profile' | 'fullscreen' | 'settings' | 'logout'

async function handleCommand(command: AccountCommand) {
  switch (command) {
    case 'profile': await router.push({ name: 'Profile' }); break
    case 'fullscreen':
      try { await toggleFullscreen() } catch { ElMessage.error('当前无法切换全屏') }
      break
    case 'settings': emit('setLayout'); break
    case 'logout': confirmLogout(() => user.logOut()); break
  }
}
</script>

<template>
  <el-dropdown trigger="click" placement="bottom-end" popper-class="workspace-account-menu" @command="handleCommand" @visible-change="open = $event">
    <button type="button" class="workspace-account-trigger" aria-label="账户菜单" aria-haspopup="menu" :aria-expanded="open">
      <AvatarWithFrame :avatar-url="user.avatar" :avatar-frame="profile.avatarFrame" size="small" />
      <span>{{ user.nickName || user.name || '我的账户' }}</span><ArrowDown />
    </button>
    <template #dropdown>
      <el-dropdown-menu>
        <li class="workspace-account-heading" role="presentation"><strong>{{ user.nickName || user.name }}</strong><span>智瞳篮途 · 我的账户</span></li>
        <el-dropdown-item command="profile" :icon="User">个人中心</el-dropdown-item>
        <el-dropdown-item command="fullscreen" :icon="FullScreen">切换全屏</el-dropdown-item>
        <el-dropdown-item command="settings" :icon="Setting">界面设置</el-dropdown-item>
        <el-dropdown-item command="logout" :icon="SwitchButton" divided class="workspace-account-logout">退出登录</el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<style scoped>
.workspace-account-trigger { display: flex; align-items: center; gap: 10px; padding: 5px 8px; min-height: 44px; border: 1px solid transparent; border-radius: 14px; background: transparent; color: var(--ws-ink); font: inherit; cursor: pointer; }
.workspace-account-trigger:hover, .workspace-account-trigger[aria-expanded='true'] { background: var(--ws-surface); border-color: var(--ws-line); }
.workspace-account-trigger > span { max-width: 96px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }
.workspace-account-trigger > svg { width: 12px; height: 12px; color: var(--ws-muted); }
@media (max-width: 600px) { .workspace-account-trigger { padding: 4px; gap: 4px; } .workspace-account-trigger > span { display: none; } }
</style>

<style>
.workspace-account-menu.el-popper { width: 228px; padding: 7px; border: 1px solid var(--ws-line); border-radius: 17px; background: var(--ws-surface); box-shadow: 0 16px 48px rgb(20 35 65 / .12); }
.workspace-account-menu .el-dropdown-menu { padding: 0; background: transparent; }
.workspace-account-menu .el-dropdown-menu__item { gap: 8px; min-height: 39px; padding: 8px 12px; border-radius: 9px; color: var(--ws-ink); font-size: 12px; }
.workspace-account-menu .el-dropdown-menu__item:not(.is-disabled):focus { background: var(--ws-paper); color: var(--ws-accent); }
.workspace-account-menu .el-dropdown-menu__item--divided { border-color: var(--ws-line); }
.workspace-account-menu .workspace-account-heading { display: flex; flex-direction: column; gap: 6px; padding: 12px; margin-bottom: 6px; border-bottom: 1px solid var(--ws-line); }
.workspace-account-heading strong { color: var(--ws-ink); font-size: 13px; }
.workspace-account-heading span { color: var(--ws-muted); font-size: 10px; }
.workspace-account-menu .workspace-account-logout { color: #b94747; }
.workspace-account-menu .el-popper__arrow::before { background: var(--ws-surface); border-color: var(--ws-line); }
</style>

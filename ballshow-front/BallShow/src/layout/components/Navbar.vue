<template>
  <div class="navbar" :class="'nav' + settingsStore.navType">
    <hamburger v-if="!workspace" id="hamburger-container" :is-active="appStore.sidebar.opened" class="hamburger-container" @toggleClick="toggleSideBar" />
    <breadcrumb v-if="!workspace && settingsStore.navType == 1" id="breadcrumb-container" class="breadcrumb-container" />
    <top-nav v-if="!workspace && settingsStore.navType == 2" id="topmenu-container" class="topmenu-container" />
    <template v-if="!workspace && settingsStore.navType == 3">
      <logo v-show="settingsStore.sidebarLogo" :collapse="false"></logo>
      <top-bar id="topbar-container" class="topbar-container" />
    </template>
    <navbar-global-search v-if="!workspace && appStore.device !== 'mobile'" class="navbar-search-anchor" />

    <div class="right-menu">
      <!-- 私信消息入口 -->
      <div class="right-menu-item chat-entry">
        <el-badge
          class="chat-entry-badge"
          :class="{ 'is-alerting': chatBellAnimated, 'has-unread': unreadCount > 0 }"
          :value="unreadCount"
          :hidden="unreadCount <= 0"
          :max="99"
        >
          <button
            type="button"
            class="chat-entry-btn"
            :class="{ 'is-alerting': chatBellAnimated, 'has-unread': unreadCount > 0 }"
            aria-label="聊天消息"
            @click="goChat"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              width="24"
              height="24"
              aria-hidden="true"
              focusable="false"
            >
              <path
                fill="currentColor"
                d="M20 17h2v2H2v-2h2v-7a8 8 0 1 1 16 0v7zm-2 0v-7a6 6 0 1 0-12 0v7h12zm-9 4h6v2H9v-2z"
              ></path>
            </svg>
          </button>
        </el-badge>
      </div>

      <!-- 源码入口（立方体悬停） -->
      <a
        id="ruo-yi-git"
        class="right-menu-item github-cube-entry"
        :style="githubCubeStyle"
        :href="SOURCE_REPO_URL"
        target="_blank"
        rel="noopener noreferrer"
      >
        <div class="github-cube-button">
          <div class="github-cube-icon">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 0.296997C5.37 0.296997 0 5.67 0 12.297C0 17.6 3.438 22.097 8.205 23.682C8.805 23.795 9.025 23.424 9.025 23.105C9.025 22.82 9.015 22.065 9.01 21.065C5.672 21.789 4.968 19.455 4.968 19.455C4.422 18.07 3.633 17.7 3.633 17.7C2.546 16.956 3.717 16.971 3.717 16.971C4.922 17.055 5.555 18.207 5.555 18.207C6.625 20.042 8.364 19.512 9.05 19.205C9.158 18.429 9.467 17.9 9.81 17.6C7.145 17.3 4.344 16.268 4.344 11.67C4.344 10.36 4.809 9.29 5.579 8.45C5.444 8.147 5.039 6.927 5.684 5.274C5.684 5.274 6.689 4.952 8.984 6.504C9.944 6.237 10.964 6.105 11.984 6.099C13.004 6.105 14.024 6.237 14.984 6.504C17.264 4.952 18.269 5.274 18.269 5.274C18.914 6.927 18.509 8.147 18.389 8.45C19.154 9.29 19.619 10.36 19.619 11.67C19.619 16.28 16.814 17.295 14.144 17.59C14.564 17.95 14.954 18.686 14.954 19.81C14.954 21.416 14.939 22.706 14.939 23.096C14.939 23.411 15.149 23.786 15.764 23.666C20.565 22.092 24 17.592 24 12.297C24 5.67 18.627 0.296997 12 0.296997Z"
                fill="currentColor"
              ></path>
            </svg>
          </div>
          <div class="github-cube-body">
            <span class="github-cube-side github-cube-front">hover me</span>
            <span class="github-cube-side github-cube-top">check it on github</span>
          </div>
        </div>
      </a>

      <!-- 主题模式：昼夜开关 -->
      <div class="right-menu-item theme-switch-wrapper">
        <label class="theme-toggle-switch" @click.prevent.stop="toggleTheme($event)">
          <input
            id="navbar-theme-checkbox"
            class="theme-toggle-input"
            :checked="!settingsStore.isDark"
            type="checkbox"
            tabindex="-1"
            aria-hidden="true"
            @click.prevent.stop
          />
          <span class="theme-toggle-slider">
            <span class="theme-toggle-star theme-toggle-star-1"></span>
            <span class="theme-toggle-star theme-toggle-star-2"></span>
            <span class="theme-toggle-star theme-toggle-star-3"></span>
            <svg viewBox="0 0 16 16" class="theme-toggle-cloud" aria-hidden="true">
              <path
                transform="matrix(.77976 0 0 .78395-299.99-418.63)"
                fill="#fff"
                d="m391.84 540.91c-.421-.329-.949-.524-1.523-.524-1.351 0-2.451 1.084-2.485 2.435-1.395.526-2.388 1.88-2.388 3.466 0 1.874 1.385 3.423 3.182 3.667v.034h12.73v-.006c1.775-.104 3.182-1.584 3.182-3.395 0-1.747-1.309-3.186-2.994-3.379.007-.106.011-.214.011-.322 0-2.707-2.271-4.901-5.072-4.901-2.073 0-3.856 1.202-4.643 2.925"
              ></path>
            </svg>
          </span>
        </label>
      </div>

      <WorkspaceAccountMenu v-if="workspace" @set-layout="setLayout" />
      <div v-else class="avatar-container right-menu-item hover-effect">
        <el-popover trigger="click" placement="bottom-end" :width="190">
          <template #reference>
            <button type="button" class="avatar-wrapper" aria-label="账户菜单" style="background: transparent; border: 0; color: inherit">
              <AvatarWithFrame :avatar-url="userStore.avatar" :avatar-frame="bballProfileStore.avatarFrame" size="small" />
              <span class="user-nickname">{{ userStore.nickName }}</span>
            </button>
          </template>
          <Dock @setLayout="setLayout" />
        </el-popover>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue'
import Breadcrumb from '@/components/Breadcrumb'
import TopNav from '@/components/TopNav'
import TopBar from './TopBar'
import Logo from './Sidebar/Logo'
import Hamburger from '@/components/Hamburger'
import Dock from '@/components/Dock'
import WorkspaceAccountMenu from '../workspace/account/WorkspaceAccountMenu.vue'
import NavbarGlobalSearch from '@/components/NavbarGlobalSearch'
import useAppStore from '@/store/modules/app'
import useUserStore from '@/store/modules/user'
import useSettingsStore from '@/store/modules/settings'
import useBballProfileStore from '@/store/modules/bballProfile'
import AvatarWithFrame from '@/components/AvatarWithFrame/index.vue'
import { useWorkspaceMessages } from '../workspace/account/useWorkspaceMessages'
import { confirmLogout } from '@/utils/logout-confirm'

defineProps({ workspace: Boolean })

const appStore = useAppStore()
const userStore = useUserStore()
const settingsStore = useSettingsStore()
const bballProfileStore = useBballProfileStore()

/** 与 RuoYi/Git 组件一致的源码链接，改为锚点打开便于新样式 */
const SOURCE_REPO_URL = 'https://github.com/Yukibei'
const githubCubeStyle = computed(() => ({
  '--github-cube-accent': settingsStore.isDark ? '#ef4444' : '#2563eb',
  '--github-cube-border': settingsStore.isDark ? 'rgba(255, 255, 255, 0.9)' : 'rgba(15, 23, 42, 0.14)',
  '--github-cube-icon-bg': settingsStore.isDark ? '#ffffff' : '#f8fafc',
  '--github-cube-icon-fg': '#222229',
  '--github-cube-shadow': settingsStore.isDark ? 'none' : '0 8px 18px rgba(15, 23, 42, 0.08)'
}))
const { unreadCount, chatAlerting, goChat } = useWorkspaceMessages()
const chatBellAnimated = computed(() => chatAlerting.value)
const isTransitioning = ref(false)

function toggleSideBar() {
  appStore.toggleSideBar()
}

function handleCommand(command) {
  switch (command) {
    case "setLayout":
      setLayout()
      break
    case "logout":
      logout()
      break
    default:
      break
  }
}

function logout() {
  confirmLogout(() => userStore.logOut())
}

const emits = defineEmits(['setLayout'])
function setLayout() {
  emits('setLayout')
}

async function toggleTheme(event) {
  if (isTransitioning.value) {
    return
  }
  const x = event?.clientX || window.innerWidth / 2
  const y = event?.clientY || window.innerHeight / 2
  const wasDark = settingsStore.isDark
  const nextDark = !wasDark
  const nextSideTheme = nextDark ? 'theme-dark' : 'theme-light'

  const isReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const isSupported = document.startViewTransition && !isReducedMotion

  if (!isSupported) {
    settingsStore.setDarkMode(nextDark)
    // 同步 sideTheme
    settingsStore.sideTheme = nextSideTheme
    return
  }

  try {
    isTransitioning.value = true
    document.documentElement.style.setProperty('--theme-transition-x', `${x}px`)
    document.documentElement.style.setProperty('--theme-transition-y', `${y}px`)
    document.documentElement.setAttribute('data-theme-transition', nextDark ? 'shrink-old' : 'expand-new')
    const transition = document.startViewTransition(async () => {
      settingsStore.setDarkMode(nextDark)
      // 同步 sideTheme
      settingsStore.sideTheme = nextSideTheme
      await nextTick()
    })
    await transition.ready

    const endRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
    const clipPath = nextDark
      ? [`circle(${endRadius}px at ${x}px ${y}px)`, `circle(0px at ${x}px ${y}px)`]
      : [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`]
    document.documentElement.animate(
      {
        clipPath
      }, {
        duration: 880,
        easing: "cubic-bezier(0.4, 0, 0.2, 1)",
        fill: "forwards",
        pseudoElement: nextDark ? "::view-transition-old(root)" : "::view-transition-new(root)"
      }
    )
    await transition.finished
  } catch (error) {
    console.warn("View transition failed, falling back to immediate toggle:", error)
    settingsStore.setDarkMode(nextDark)
    settingsStore.sideTheme = nextSideTheme
  } finally {
    document.documentElement.removeAttribute('data-theme-transition')
    document.documentElement.style.removeProperty('--theme-transition-x')
    document.documentElement.style.removeProperty('--theme-transition-y')
    isTransitioning.value = false
  }
}
</script>

<style lang='scss' scoped>
.navbar.nav3 {
  .hamburger-container {
    display: none !important;
  }
}

.navbar {
  height: var(--bs-navbar-height);
  padding-bottom: 12px;
  box-sizing: border-box;
  overflow: visible;
  position: relative;
  background: var(--bs-bg-dark, #ffffff);
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  display: flex;
  align-items: flex-end;
  // padding: 0 8px;
  box-sizing: border-box;

  .hamburger-container {
    line-height: 50px;
    height: 50px;
    cursor: pointer;
    transition: background 0.3s;
    -webkit-tap-highlight-color: transparent;
    display: flex;
    align-items: center;
    flex-shrink: 0;
    margin-right: 8px;

    &:hover {
      background: rgba(0, 0, 0, 0.025);
    }
  }

  .breadcrumb-container {
    flex-shrink: 0;
  }

  .topmenu-container {
    position: absolute;
    left: 50px;
  }

  .topbar-container {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    overflow: hidden;
    margin-left: 8px;
  }

  .errLog-container {
    display: inline-block;
    vertical-align: top;
  }

  /* 全局搜索锚点：移出 right-menu，靠 navbar 左侧；与右侧菜单垂直对齐后整体下沉 5px */
  .navbar-search-anchor {
    align-self: center;
    margin-left: 24px;
    transform: translateY(5px);
  }

.right-menu {
  height: calc(var(--bs-navbar-height) - 12px);
  display: flex;
  align-items: center;
  gap: 14px;
  margin-left: auto;

  &:focus {
    outline: none;
  }

    .right-menu-item {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0 6px;
      height: auto;
      font-size: 18px;
      color: #5a5e66;

      &.hover-effect {
        cursor: pointer;
        transition: background 0.3s;
        height: 100%;

        &:hover {
          background: rgba(0, 0, 0, 0.025);
        }
      }

      &.theme-switch-wrapper {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 52px;
        padding: 0 0 0 4px;
        line-height: 0;
      }
    }

    .chat-entry {
      display: flex;
      align-items: center;
      padding: 0 2px;
      --chat-entry-color: var(--bs-text-secondary);
      --chat-entry-hover-color: #0f172a;
      --chat-entry-bg: rgba(17, 18, 22, 0.04);
      --chat-entry-border: rgba(15, 23, 42, 0.1);
      --chat-entry-hover-bg: rgba(17, 18, 22, 0.08);
      --chat-entry-hover-border: rgba(15, 23, 42, 0.16);
      --chat-entry-active-bg: rgba(17, 18, 22, 0.1);
      --chat-entry-shadow: 0 6px 16px rgba(15, 23, 42, 0.08);
      --chat-entry-hover-shadow: 0 10px 24px rgba(15, 23, 42, 0.12);
      --chat-entry-active-shadow: 0 0 0 3px rgba(15, 23, 42, 0.08);
      --chat-entry-unread-bg: rgba(15, 23, 42, 0.08);
      --chat-entry-unread-border: rgba(15, 23, 42, 0.18);
      --chat-entry-unread-shadow: 0 12px 24px rgba(15, 23, 42, 0.12);
      --chat-entry-unread-color: #111827;
      --chat-entry-badge-bg: linear-gradient(135deg, #fb7185 0%, #ef4444 52%, #be123c 100%);
      --chat-entry-badge-color: #fffaf7;
      --chat-entry-badge-border: rgba(255, 255, 255, 0.9);
      --chat-entry-badge-shadow: 0 10px 18px rgba(239, 68, 68, 0.2), 0 0 0 1px rgba(148, 163, 184, 0.08);
      --chat-entry-alert-bg: rgba(17, 18, 22, 0.12);
      --chat-entry-alert-border: rgba(239, 68, 68, 0.28);
      --chat-entry-alert-shadow: 0 14px 30px rgba(239, 68, 68, 0.16);
      --chat-entry-alert-color: #0f172a;

      .chat-entry-btn {
        background: var(--chat-entry-bg) !important;
        background-color: var(--chat-entry-bg) !important;
        background-image: none !important;
        border: 1px solid var(--chat-entry-border) !important;
        border-color: var(--chat-entry-border) !important;
        box-shadow: none !important;
        outline: none !important;
        appearance: none;
        -webkit-appearance: none;
        width: 38px;
        height: 38px;
        padding: 0;
        border-radius: 999px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        line-height: 0;
        position: relative;
        overflow: visible;
        color: var(--chat-entry-color);
        box-shadow: var(--chat-entry-shadow) !important;
        transition: color 0.25s ease, background-color 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease, transform 0.3s ease;

        &::after {
          content: '';
          position: absolute;
          inset: -4px;
          border-radius: inherit;
          border: 1px solid color-mix(in srgb, var(--chat-entry-alert-border) 72%, transparent);
          opacity: 0;
          pointer-events: none;
        }

        &:hover {
          background: var(--chat-entry-hover-bg);
          color: var(--chat-entry-hover-color);
          border-color: var(--chat-entry-hover-border) !important;
          box-shadow: var(--chat-entry-hover-shadow) !important;
          transform: translateY(-1px);
        }

        &:focus,
        &:focus-visible,
        &:active {
          background: var(--chat-entry-active-bg) !important;
          background-color: var(--chat-entry-active-bg) !important;
          border-color: var(--chat-entry-hover-border) !important;
          box-shadow: var(--chat-entry-active-shadow) !important;
          outline: none !important;
        }

        &.has-unread {
          color: var(--chat-entry-unread-color);
          background: var(--chat-entry-unread-bg) !important;
          border-color: var(--chat-entry-unread-border) !important;
          box-shadow: var(--chat-entry-unread-shadow) !important;
        }

        &.is-alerting {
          animation: chat-entry-alert 1.25s ease-in-out infinite;
          color: var(--chat-entry-alert-color);
          background: var(--chat-entry-alert-bg) !important;
          border-color: var(--chat-entry-alert-border) !important;
          box-shadow: var(--chat-entry-alert-shadow) !important;

          &::after {
            opacity: 1;
            animation: chat-entry-ping 1.8s ease-out infinite;
          }

          svg {
            animation: chat-entry-ring 1.15s cubic-bezier(0.36, 0.07, 0.19, 0.97) infinite;
            transform-origin: 50% 12%;
          }
        }

        svg {
          display: block;
          width: 18px;
          height: 18px;
          background: transparent !important;
          border-radius: 0 !important;
          overflow: visible;
          flex-shrink: 0;

          path {
            stroke: none !important;
          }
        }
      }

      .chat-entry-badge {
        display: inline-flex;
        align-items: center;

        :deep(.el-badge__content.is-fixed) {
          top: 0;
          right: -7px;
          min-width: 20px;
          height: 20px;
          padding: 0 6px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 999px;
          border: 1.5px solid var(--chat-entry-badge-border);
          background: var(--chat-entry-badge-bg) !important;
          color: var(--chat-entry-badge-color) !important;
          box-shadow: var(--chat-entry-badge-shadow);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          font-size: 10px;
          font-weight: 700;
          line-height: 1;
          letter-spacing: 0.01em;
          transform: translateZ(0);
        }
      }

      .chat-entry-badge.has-unread {
        :deep(.el-badge__content.is-fixed) {
          transform: translate3d(0, 0, 0);
        }
      }

      .chat-entry-badge.is-alerting {
        :deep(.el-badge__content.is-fixed) {
          animation: chat-entry-badge-pop 1.15s ease-in-out infinite;
        }
      }
    }

    .github-cube-entry {
      text-decoration: none;
      color: inherit;
      display: inline-flex;
      align-items: center;
      align-self: center;
      height: auto !important;
      min-height: 0;
      padding: 0;
      margin-right: 10px;
      line-height: 0;
      font-size: 14px;

      .github-cube-button {
        display: flex;
        border: 3px solid var(--github-cube-border);
        width: fit-content;
        height: fit-content;
        cursor: pointer;
        overflow: hidden;
        transition: border-color 0.4s ease;
        box-shadow: var(--github-cube-shadow, none);
      }

      .github-cube-icon {
        background-color: var(--github-cube-icon-bg);
        padding: 8px 8px 4px 8px;
        color: var(--github-cube-icon-fg);
      }

      .github-cube-icon svg {
        width: 20px;
        height: 20px;
        display: block;
      }

      .github-cube-body {
        transition: all 0.4s;
        transform-style: preserve-3d;
        width: 164px;
        height: 16px;
        position: relative;
      }

      .github-cube-button:hover {
        border-color: var(--github-cube-accent);
      }

      .github-cube-button:hover .github-cube-body {
        transform: rotateX(90deg);
      }

      .github-cube-side {
        position: absolute;
        height: 38px;
        width: 164px;
        display: flex;
        justify-content: center;
        align-items: center;
        font-size: 11px;
        line-height: 1;
        text-align: center;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        font-weight: bold;
        box-sizing: border-box;
        padding-top: 0;
        padding-bottom: 5px;
      }

      .github-cube-front {
        background: #222229;
        color: #fff;
        transform: translate3d(0, 0, 1em);
      }

      .github-cube-top {
        background: var(--github-cube-accent);
        color: #fff;
        transform: rotateX(-90deg) translate3d(0, 10px, 2em);
      }
    }

    .avatar-container {
      margin-right: 0;
      padding: 0 4px 0 8px;
      height: 100%;
      display: flex;
      align-items: center;
      position: relative;

      .avatar-wrapper {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 4px 8px;
        border-radius: 20px;
        transition: background 0.2s ease;
        cursor: pointer;

        &:hover {
          background: rgba(255, 255, 255, 0.06);
        }

        .user-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          object-fit: cover;
          border: 1px solid var(--bs-border);
          flex-shrink: 0;
        }

        .user-nickname {
          display: none;
          font-size: 13px;
          font-weight: 500;
          color: var(--bs-text-primary);
          max-width: 100px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        &:hover .user-nickname {
          display: inline-block;
        }

        i {
          margin-left: 2px;
          font-size: 12px;
          color: var(--bs-text-tertiary);
        }
      }

      // 不可见桥接层：填充头像与 dock 之间的空隙，防止 hover 断联
      &::after {
        content: '';
        position: absolute;
        top: 100%;
        right: 0;
        width: 100%;
        height: 14px; // 覆盖 gap
        background: transparent;
        pointer-events: none;
      }

      &:hover::after {
        pointer-events: auto; // hover 时桥接可交互
      }

      /* dock 下拉面板 */
      :deep(.avatar-dock) {
        position: absolute;
        top: calc(100% + 6px);
        right: 0;
        opacity: 0;
        transform: translateY(-4px);
        pointer-events: none;
        transition: opacity 0.2s ease, transform 0.2s ease;
        z-index: 30;
      }

      &:hover :deep(.avatar-dock) {
        opacity: 1;
        transform: translateY(0);
        pointer-events: auto;
      }
    }
  }
}

@keyframes chat-entry-swing {
  0%, 100% {
    transform: rotate(0deg);
  }

  20% {
    transform: rotate(-18deg);
  }

  40% {
    transform: rotate(16deg);
  }

  60% {
    transform: rotate(-12deg);
  }

  80% {
    transform: rotate(8deg);
  }
}

@keyframes chat-entry-ring {
  0%, 100% {
    transform: rotate(0deg);
  }

  12% {
    transform: rotate(-18deg);
  }

  24% {
    transform: rotate(16deg);
  }

  36% {
    transform: rotate(-13deg);
  }

  48% {
    transform: rotate(11deg);
  }

  60% {
    transform: rotate(-7deg);
  }

  72% {
    transform: rotate(4deg);
  }
}

@keyframes chat-entry-alert {
  0%,
  100% {
    transform: translateY(0) scale(1);
  }

  18% {
    transform: translateY(-1px) scale(1.03) rotate(-8deg);
  }

  36% {
    transform: translateY(-2px) scale(1.04) rotate(7deg);
  }

  54% {
    transform: translateY(-1px) scale(1.02) rotate(-5deg);
  }

  72% {
    transform: translateY(0) scale(1.01) rotate(4deg);
  }
}

@keyframes chat-entry-breathe {
  0%, 100% {
    transform: translateY(0) scale(1);
  }

  50% {
    transform: translateY(-1px) scale(1.03);
  }
}

@keyframes chat-entry-ping {
  0% {
    opacity: 0.8;
    transform: scale(0.92);
  }

  70%,
  100% {
    opacity: 0;
    transform: scale(1.22);
  }
}

@keyframes chat-entry-badge-pop {
  0%,
  100% {
    transform: translate3d(0, 0, 0) scale(1);
  }

  45% {
    transform: translate3d(0, -1px, 0) scale(1.08);
  }
}

/* Theme Switch — all values in em to maintain proportion */
.theme-toggle-switch {
  font-size: 13px;
  position: relative;
  display: inline-block;
  width: 4em;
  height: 2.2em;
  border-radius: 30px;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
  line-height: 1;
  flex-shrink: 0;
}

.theme-toggle-input {
  opacity: 0;
  width: 0;
  height: 0;
  position: absolute;
}

.theme-toggle-slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #2a2a2a;
  transition: 0.4s;
  border-radius: 30px;
  overflow: hidden;
}

.theme-toggle-slider:before {
  position: absolute;
  content: "";
  height: 1.2em;
  width: 1.2em;
  border-radius: 20px;
  left: 0.5em;
  bottom: 0.5em;
  transition: 0.4s;
  transition-timing-function: cubic-bezier(0.81, -0.04, 0.38, 1.5);
  box-shadow: inset 8px -4px 0px 0px #fff;
}

.theme-toggle-input:checked + .theme-toggle-slider {
  background-color: #00a6ff;
}

.theme-toggle-input:checked + .theme-toggle-slider:before {
  transform: translateX(1.8em);
  box-shadow: inset 15px -4px 0px 15px #ffcf48;
}

.theme-toggle-star {
  background-color: #fff;
  border-radius: 50%;
  position: absolute;
  width: 5px;
  height: 5px;
  transition: all 0.4s;
}

.theme-toggle-star-1 {
  left: 2.5em;
  top: 0.5em;
}

.theme-toggle-star-2 {
  left: 2.2em;
  top: 1.2em;
}

.theme-toggle-star-3 {
  left: 3em;
  top: 0.9em;
}

.theme-toggle-input:checked ~ .theme-toggle-slider .theme-toggle-star {
  opacity: 0;
}

.theme-toggle-cloud {
  width: 3.5em;
  position: absolute;
  bottom: -1.4em;
  left: -1.1em;
  opacity: 0;
  transition: all 0.4s;
}

.theme-toggle-input:checked ~ .theme-toggle-slider .theme-toggle-cloud {
  opacity: 1;
}
</style>

<style lang='scss'>
html.dark .navbar,
html.theme-dark .navbar {
  background: var(--bs-bg-darkest, #0a0a0c);
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.06);
}

html.dark .navbar .right-menu .chat-entry,
html.theme-dark .navbar .right-menu .chat-entry {
  --chat-entry-color: rgba(248, 250, 252, 0.94) !important;
  --chat-entry-hover-color: #ffffff !important;
  --chat-entry-bg: rgba(255, 255, 255, 0.04) !important;
  --chat-entry-border: rgba(255, 255, 255, 0.1) !important;
  --chat-entry-hover-bg: rgba(255, 255, 255, 0.08) !important;
  --chat-entry-hover-border: rgba(255, 255, 255, 0.16) !important;
  --chat-entry-active-bg: rgba(255, 255, 255, 0.1) !important;
  --chat-entry-shadow: none !important;
  --chat-entry-hover-shadow: none !important;
  --chat-entry-active-shadow: none !important;
  --chat-entry-unread-bg: rgba(239, 68, 68, 0.16) !important;
  --chat-entry-unread-border: rgba(248, 113, 113, 0.22) !important;
  --chat-entry-unread-shadow: none !important;
  --chat-entry-unread-color: #fecaca !important;
  --chat-entry-badge-bg: linear-gradient(135deg, #fb7185 0%, #ef4444 48%, #be123c 100%) !important;
  --chat-entry-badge-color: #fffaf7 !important;
  --chat-entry-badge-border: rgba(10, 10, 12, 0.86) !important;
  --chat-entry-badge-shadow: 0 10px 18px rgba(0, 0, 0, 0.36), 0 0 0 1px rgba(255, 255, 255, 0.05) !important;
  --chat-entry-alert-bg: rgba(255, 255, 255, 0.08) !important;
  --chat-entry-alert-border: rgba(248, 113, 113, 0.32) !important;
  --chat-entry-alert-shadow: 0 14px 30px rgba(239, 68, 68, 0.18) !important;
  --chat-entry-alert-color: #fff1f2 !important;
}

html.dark .navbar .right-menu .chat-entry .chat-entry-btn,
html.theme-dark .navbar .right-menu .chat-entry .chat-entry-btn {
  background: var(--chat-entry-bg) !important;
  background-color: var(--chat-entry-bg) !important;
  border: 1px solid var(--chat-entry-border) !important;
  border-color: var(--chat-entry-border) !important;
  box-shadow: none !important;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}

html.dark .navbar .right-menu .chat-entry .chat-entry-btn:hover,
html.theme-dark .navbar .right-menu .chat-entry .chat-entry-btn:hover {
  background: var(--chat-entry-hover-bg) !important;
  background-color: var(--chat-entry-hover-bg) !important;
  border-color: var(--chat-entry-hover-border) !important;
  box-shadow: none !important;
}

html.dark .navbar .right-menu .chat-entry .chat-entry-btn:focus,
html.dark .navbar .right-menu .chat-entry .chat-entry-btn:focus-visible,
html.dark .navbar .right-menu .chat-entry .chat-entry-btn:active,
html.theme-dark .navbar .right-menu .chat-entry .chat-entry-btn:focus,
html.theme-dark .navbar .right-menu .chat-entry .chat-entry-btn:focus-visible,
html.theme-dark .navbar .right-menu .chat-entry .chat-entry-btn:active {
  background: var(--chat-entry-active-bg) !important;
  background-color: var(--chat-entry-active-bg) !important;
  border-color: var(--chat-entry-hover-border) !important;
  box-shadow: none !important;
}

html.dark .navbar .right-menu .chat-entry .chat-entry-btn.has-unread,
html.theme-dark .navbar .right-menu .chat-entry .chat-entry-btn.has-unread {
  background: var(--chat-entry-unread-bg) !important;
  background-color: var(--chat-entry-unread-bg) !important;
  border-color: var(--chat-entry-unread-border) !important;
  box-shadow: none !important;
}

html.dark .navbar .right-menu .chat-entry .chat-entry-btn.is-alerting,
html.theme-dark .navbar .right-menu .chat-entry .chat-entry-btn.is-alerting {
  background: var(--chat-entry-alert-bg) !important;
  background-color: var(--chat-entry-alert-bg) !important;
  border-color: var(--chat-entry-alert-border) !important;
  box-shadow: var(--chat-entry-alert-shadow) !important;
}

html.dark .navbar .right-menu .chat-entry .chat-entry-btn svg,
html.theme-dark .navbar .right-menu .chat-entry .chat-entry-btn svg {
  width: 18px;
  height: 18px;
  background: transparent !important;
  border-radius: 0 !important;
  filter: none;
  overflow: visible;
}

html.dark .navbar .right-menu .chat-entry .chat-entry-btn svg path,
html.theme-dark .navbar .right-menu .chat-entry .chat-entry-btn svg path {
  stroke: none !important;
}
</style>

<template>
  <div class="community-header">
    <div class="header-left">
      <h1 class="page-title header-title">社区</h1>
    </div>

    <div class="header-center">
      <div class="group">
        <svg viewBox="0 0 24 24" aria-hidden="true" class="icon">
          <g>
            <path
              d="M21.53 20.47l-3.66-3.66C19.195 15.24 20 13.214 20 11c0-4.97-4.03-9-9-9s-9 4.03-9 9 4.03 9 9 9c2.215 0 4.24-.804 5.808-2.13l3.66 3.66c.147.146.34.22.53.22s.385-.073.53-.22c.295-.293.295-.767.002-1.06zM3.5 11c0-4.135 3.365-7.5 7.5-7.5s7.5 3.365 7.5 7.5-3.365 7.5-7.5 7.5-7.5-3.365-7.5-7.5z"
            ></path>
          </g>
        </svg>
        <input
          ref="searchRef"
          v-model="searchText"
          class="input"
          type="search"
          placeholder="搜人、搜帖子、搜球场... Ctrl+P"
          @keydown.enter="handleSearch"
        />
      </div>
    </div>

    <div class="header-right">
      <el-button class="header-action-btn" @click="handleHistoryGames">
        <el-icon><Calendar /></el-icon>
        历史比赛
      </el-button>
      <el-button class="header-action-btn primary" @click="handleNewPost">
        <el-icon><EditPen /></el-icon>
        发起讨论
      </el-button>
      <el-button class="header-action-btn" @click="handleMatchup">
        <el-icon><Trophy /></el-icon>
        约战
      </el-button>
    </div>
  </div>
</template>

<script setup name="CommunityHeader">
import { EditPen, Trophy, Calendar } from '@element-plus/icons-vue'

const emit = defineEmits(['search', 'open-history'])
const router = useRouter()
const searchRef = ref(null)
const searchText = ref('')

function handleSearch() {
  const kw = searchText.value.trim()
  if (kw) {
    emit('search', kw)
  }
}

function handleNewPost() {
  router.push({ name: 'CommunityPostEdit' })
}

function handleHistoryGames() {
  emit('open-history')
}

function handleMatchup() {
  router.push('/basketball/court')
}

/* Ctrl+P 全局聚焦搜索框 */
function onKeydown(e) {
  if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
    e.preventDefault()
    searchRef.value?.focus()
  }
}

onMounted(() => { document.addEventListener('keydown', onKeydown) })
onUnmounted(() => { document.removeEventListener('keydown', onKeydown) })
</script>

<style scoped>
.header-center {
  flex: 1;
  display: flex;
  justify-content: center;
  max-width: 400px;
}

.group {
  display: flex;
  line-height: 28px;
  align-items: center;
  position: relative;
  width: 100%;
  max-width: 280px;
}

.input {
  width: 100%;
  height: 40px;
  line-height: 28px;
  padding: 0 1rem;
  padding-left: 2.5rem;
  border: 2px solid transparent;
  border-radius: 8px;
  outline: none;
  background-color: #f3f3f4;
  color: #0d0c22;
  transition: 0.3s ease;
}

.input::placeholder {
  color: #9e9ea7;
}

.input:focus,
.input:hover {
  outline: none;
  border-color: rgba(234, 226, 183, 0.4);
  background-color: #fff;
  box-shadow: 0 0 0 4px rgb(234 226 183 / 10%);
}

.icon {
  position: absolute;
  left: 1rem;
  fill: #9e9ea7;
  width: 1rem;
  height: 1rem;
}

.header-action-btn {
  position: relative;
  font-size: 15px;
  font-weight: 500;
  text-transform: none;
  padding: 0.7em 1.8em;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border-radius: 6em;
  transition: all 0.2s;
  border: none;
  font-family: inherit;
  color: #333;
  background-color: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.header-action-btn:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.15);
}

.header-action-btn:active {
  transform: translateY(-1px);
  box-shadow: 0 5px 10px rgba(0, 0, 0, 0.12);
}

.header-action-btn::after {
  content: "";
  display: inline-block;
  height: 100%;
  width: 100%;
  border-radius: 100px;
  position: absolute;
  top: 0;
  left: 0;
  z-index: -1;
  transition: all 0.4s;
  background-color: #fff;
}

.header-action-btn:hover::after {
  transform: scaleX(1.4) scaleY(1.6);
  opacity: 0;
}

.header-action-btn .el-icon {
  margin-right: 6px;
  font-size: 16px;
}

/* 主按钮样式（发起讨论） */
.header-action-btn.primary {
  color: #fff;
  background-color: #333;
}

.header-action-btn.primary::after {
  background-color: #333;
}

.header-action-btn.primary:hover {
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.25);
}
</style>

<template>
  <div>
    <div class="tab-header">
      <el-button class="market-header-btn publish-btn" @click="$emit('publish')">
        <svg xmlns="http://www.w3.org/2000/svg" class="arr-2" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M16.1716 10.9999L10.8076 5.63589L12.2218 4.22168L20 11.9999L12.2218 19.778L10.8076 18.3638L16.1716 12.9999H4V10.9999H16.1716Z"></path>
        </svg>
        <span class="btn-text">发布球鞋</span>
        <span class="circle"></span>
        <svg xmlns="http://www.w3.org/2000/svg" class="arr-1" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M16.1716 10.9999L10.8076 5.63589L12.2218 4.22168L20 11.9999L12.2218 19.778L10.8076 18.3638L16.1716 12.9999H4V10.9999H16.1716Z"></path>
        </svg>
      </el-button>
      <el-tooltip content="刷新列表" placement="top" :show-after="200">
        <el-button class="market-header-btn refresh-icon-btn" @click="fetchMyShoes" aria-label="刷新列表">
          <el-icon><Refresh /></el-icon>
        </el-button>
      </el-tooltip>
    </div>
    <el-table v-loading="loading" :data="shoeList" border stripe class="market-table">
      <el-table-column label="ID" prop="shoeId" width="70" align="center" />
      <el-table-column label="名称" prop="shoeName" min-width="126" show-overflow-tooltip />
      <el-table-column label="品牌" prop="brand" width="92" align="center" />
      <el-table-column label="价格" width="92" align="center">
        <template #default="{ row }">{{ row.price }} 元</template>
      </el-table-column>
      <el-table-column label="成色" width="104" align="center">
        <template #default="{ row }">
          <el-tag :type="conditionType(row.condition)" size="small">{{ conditionLabel(row.condition) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="92" align="center">
        <template #default="{ row }">
          <el-tag :type="statusType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="创建时间" prop="createTime" width="152" align="center" />
      <el-table-column label="操作" width="210" fixed="right" align="center" class-name="market-op-column">
        <template #default="{ row }">
          <div class="market-op-btns">
            <el-tooltip content="编辑" placement="top" :show-after="200">
              <el-button class="op-icon-btn edit" @click="$emit('edit', row)">
                <el-icon><Edit /></el-icon>
              </el-button>
            </el-tooltip>
            <el-tooltip v-if="row.status === '0'" content="下架" placement="top" :show-after="200">
              <el-button class="op-icon-btn toggle-down" @click="handleToggle(row, '1')">
                <el-icon><Download /></el-icon>
              </el-button>
            </el-tooltip>
            <el-tooltip v-if="row.status === '1'" content="上架" placement="top" :show-after="200">
              <el-button class="op-icon-btn toggle-up" @click="handleToggle(row, '0')">
                <el-icon><Upload /></el-icon>
              </el-button>
            </el-tooltip>
            <el-tooltip content="删除" placement="top" :show-after="200">
              <el-button class="op-icon-btn delete" @click="handleDelete(row)">
                <el-icon><Delete /></el-icon>
              </el-button>
            </el-tooltip>
          </div>
        </template>
      </el-table-column>
    </el-table>
    <pagination
      class="market-pagination"
      v-show="total > 0"
      :total="total"
      v-model:page="query.pageNum"
      v-model:limit="query.pageSize"
      @pagination="fetchMyShoes"
    />
  </div>
</template>

<script setup>
import { getCurrentInstance, ref, reactive } from 'vue'
import { Edit, Upload, Download, Delete, Refresh } from '@element-plus/icons-vue'
import { listShoe, delShoe, toggleShoeStatus } from '@/api/market/shoe'
import { CONDITION_MAP, SHOE_STATUS_MAP, SHOE_STATUS_TYPE } from '../constants'

const { proxy } = getCurrentInstance()
defineEmits(['publish', 'edit'])

function conditionLabel(c) { return CONDITION_MAP[c]?.label || '全新' }
function conditionType(c) { return CONDITION_MAP[c]?.type || 'success' }
function statusText(s) { return SHOE_STATUS_MAP[s] || '未知' }
function statusType(s) { return SHOE_STATUS_TYPE[s] || 'info' }

const loading = ref(false)
const shoeList = ref([])
const total = ref(0)
const query = reactive({ pageNum: 1, pageSize: 10, mine: true })

function fetchMyShoes() {
  loading.value = true
  listShoe(query).then((res) => {
    shoeList.value = res.rows || []
    total.value = res.total || 0
  }).finally(() => { loading.value = false })
}

function handleDelete(row) {
  proxy.$modal.confirm(`确认删除球鞋"${row.shoeName}"吗?`).then(() => delShoe(row.shoeId)).then(() => {
    proxy.$modal.msgSuccess('删除成功')
    fetchMyShoes()
  }).catch(() => {})
}

function handleToggle(row, status) {
  const label = status === '0' ? '上架' : '下架'
  proxy.$modal.confirm(`确认${label}球鞋"${row.shoeName}"吗?`).then(() => {
    return toggleShoeStatus(row.shoeId, status)
  }).then(() => {
    proxy.$modal.msgSuccess(label + '成功')
    fetchMyShoes()
  }).catch(() => {})
}

defineExpose({ fetchMyShoes })
</script>

<style scoped>
.tab-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  padding: 0 10px;
}

.market-header-btn {
  height: 38px;
  border-radius: 999px;
  padding: 0 18px;
  font-weight: 700;
  letter-spacing: 0.2px;
  border: 1px solid transparent;
  transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease, color 0.2s ease;
}

.market-header-btn:hover {
  transform: translateY(-1px);
}

.market-header-btn:active {
  transform: translateY(0);
}

.publish-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  overflow: hidden;
  color: #fff !important;
  border: 2px solid transparent;
  padding: 0 28px;
  background: linear-gradient(160deg, rgba(59, 130, 246, 0.96), rgba(37, 99, 235, 0.9));
  box-shadow:
    0 10px 22px rgba(37, 99, 235, 0.26),
    inset 0 1px 0 rgba(255, 255, 255, 0.28);
  transition: all 0.6s cubic-bezier(0.23, 1, 0.32, 1);
}

.publish-btn:hover {
  border-radius: 12px;
  box-shadow:
    0 14px 28px rgba(37, 99, 235, 0.32),
    0 0 0 2px rgba(59, 130, 246, 0.2),
    inset 0 1px 0 rgba(255, 255, 255, 0.34);
  filter: saturate(1.08);
}

.publish-btn svg {
  position: absolute;
  width: 20px;
  fill: #ffffff;
  z-index: 3;
  transition: all 0.8s cubic-bezier(0.23, 1, 0.32, 1);
}

.publish-btn .arr-1 {
  right: 12px;
}

.publish-btn .arr-2 {
  left: -25%;
}

.publish-btn .circle {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 20px;
  height: 20px;
  background-color: rgba(255, 255, 255, 0.32);
  border-radius: 50%;
  opacity: 0;
  transition: all 0.8s cubic-bezier(0.23, 1, 0.32, 1);
}

.publish-btn .btn-text {
  position: relative;
  z-index: 2;
  transform: translateX(-10px);
  transition: all 0.8s cubic-bezier(0.23, 1, 0.32, 1);
}

.publish-btn:hover .arr-1 {
  right: -25%;
}

.publish-btn:hover .arr-2 {
  left: 12px;
}

.publish-btn:hover .btn-text {
  transform: translateX(10px);
}

.publish-btn:hover .circle {
  width: 220px;
  height: 220px;
  opacity: 1;
}

.publish-btn:active {
  transform: scale(0.96);
  box-shadow: 0 0 0 4px rgba(96, 165, 250, 0.55);
}

/* 我的发布 - 发布球鞋按钮暗色主题（黑红） */
:global(html.dark) .publish-btn,
:global(html.theme-dark) .publish-btn,
:global(body.dark) .publish-btn,
:global(body.theme-dark) .publish-btn,
:global(.dark) .publish-btn,
:global(.theme-dark) .publish-btn {
  color: #ffe4e6 !important;
  border-color: rgba(239, 68, 68, 0.62);
  background: linear-gradient(160deg, rgba(22, 22, 22, 0.98), rgba(12, 12, 12, 0.96));
  box-shadow:
    0 10px 22px rgba(239, 68, 68, 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

:global(html.dark) .publish-btn svg,
:global(html.theme-dark) .publish-btn svg,
:global(body.dark) .publish-btn svg,
:global(body.theme-dark) .publish-btn svg,
:global(.dark) .publish-btn svg,
:global(.theme-dark) .publish-btn svg {
  fill: #ffe4e6;
}

:global(html.dark) .publish-btn .circle,
:global(html.theme-dark) .publish-btn .circle,
:global(body.dark) .publish-btn .circle,
:global(body.theme-dark) .publish-btn .circle,
:global(.dark) .publish-btn .circle,
:global(.theme-dark) .publish-btn .circle {
  background-color: rgba(239, 68, 68, 0.35);
}

:global(html.dark) .publish-btn:hover,
:global(html.theme-dark) .publish-btn:hover,
:global(body.dark) .publish-btn:hover,
:global(body.theme-dark) .publish-btn:hover,
:global(.dark) .publish-btn:hover,
:global(.theme-dark) .publish-btn:hover {
  box-shadow:
    0 14px 28px rgba(239, 68, 68, 0.34),
    0 0 0 2px rgba(239, 68, 68, 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.14);
  filter: saturate(1.02);
}

:global(html.dark) .publish-btn:active,
:global(html.theme-dark) .publish-btn:active,
:global(body.dark) .publish-btn:active,
:global(body.theme-dark) .publish-btn:active,
:global(.dark) .publish-btn:active,
:global(.theme-dark) .publish-btn:active {
  box-shadow: 0 0 0 4px rgba(239, 68, 68, 0.55);
}

.refresh-icon-btn {
  width: 38px;
  min-width: 38px;
  padding: 0;
  border-radius: 12px;
  color: var(--bs-primary);
  background:
    linear-gradient(160deg, rgba(255, 255, 255, 0.88), rgba(241, 245, 249, 0.75));
  border: 1px solid color-mix(in srgb, var(--bs-primary) 40%, var(--bs-border));
  box-shadow:
    0 8px 16px rgba(var(--bs-primary-rgb, 22, 119, 255), 0.2),
    inset 0 1px 0 rgba(255, 255, 255, 0.7);
}

.refresh-icon-btn:hover {
  color: #fff;
  border-color: transparent;
  background: linear-gradient(160deg, rgba(59, 130, 246, 0.96), rgba(37, 99, 235, 0.9));
  box-shadow:
    0 12px 22px rgba(var(--bs-primary-rgb, 22, 119, 255), 0.28),
    0 0 0 2px rgba(59, 130, 246, 0.2);
}


:global(html.dark) .refresh-icon-btn,
:global(html.theme-dark) .refresh-icon-btn,
:global(body.dark) .refresh-icon-btn,
:global(body.theme-dark) .refresh-icon-btn,
:global(.dark) .refresh-icon-btn,
:global(.theme-dark) .refresh-icon-btn {
  color: #f87171;
  background: linear-gradient(160deg, rgba(30, 41, 59, 0.86), rgba(15, 23, 42, 0.78));
  border-color: rgba(239, 68, 68, 0.45);
  box-shadow:
    0 8px 16px rgba(239, 68, 68, 0.18),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

:global(html.dark) .refresh-icon-btn:hover,
:global(html.theme-dark) .refresh-icon-btn:hover,
:global(body.dark) .refresh-icon-btn:hover,
:global(body.theme-dark) .refresh-icon-btn:hover,
:global(.dark) .refresh-icon-btn:hover,
:global(.theme-dark) .refresh-icon-btn:hover {
  color: #fff;
  background: linear-gradient(160deg, rgba(239, 68, 68, 0.96), rgba(185, 28, 28, 0.9));
  box-shadow:
    0 12px 22px rgba(239, 68, 68, 0.3),
    0 0 0 2px rgba(239, 68, 68, 0.22);
}

.refresh-icon-btn :deep(.el-icon) {
  font-size: 16px;
}

.market-table :deep(.el-table__header th) {
  font-weight: 600;
  color: var(--bs-text-secondary);
  background: linear-gradient(135deg, color-mix(in srgb, var(--bs-primary) 10%, transparent), color-mix(in srgb, var(--bs-bg-darker) 90%, transparent));
}

.market-table :deep(.el-table__header th),
.market-table :deep(.el-table__body td) {
  padding: 12px 14px;
}

.market-table :deep(.el-table__body tr:nth-child(2n) > td) {
  background: color-mix(in srgb, var(--bs-bg-dark-hover) 72%, transparent);
}

.market-table :deep(.el-table__row:hover > td) {
  background: color-mix(in srgb, var(--bs-primary) 8%, var(--bs-bg-dark-hover)) !important;
}

.market-table :deep(.el-tag) {
  border-radius: 999px;
  border: none;
  font-weight: 600;
  padding: 0 10px;
}

.market-op-btns {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
}

.market-op-btns .op-icon-btn {
  width: 30px;
  height: 30px;
  padding: 0;
  border-radius: 999px;
  border: 1px solid var(--bs-border);
  background: color-mix(in srgb, var(--bs-bg-dark) 80%, transparent);
  color: var(--bs-text-secondary);
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease, color 0.18s ease;
}

.market-op-btns .op-icon-btn:hover {
  transform: translateY(-1px);
}

.market-op-btns .op-icon-btn :deep(.el-icon) {
  font-size: 14px;
}

.market-op-btns .op-icon-btn.edit:hover {
  color: var(--bs-primary);
  border-color: color-mix(in srgb, var(--bs-primary) 60%, var(--bs-border));
  box-shadow: 0 8px 16px rgba(var(--bs-primary-rgb, 22, 119, 255), 0.22);
}

.market-op-btns .op-icon-btn.toggle-down:hover,
.market-op-btns .op-icon-btn.toggle-up:hover {
  color: #f59e0b;
  border-color: rgba(245, 158, 11, 0.6);
  box-shadow: 0 8px 16px rgba(245, 158, 11, 0.24);
}

.market-op-btns .op-icon-btn.delete:hover {
  color: #ef4444;
  border-color: rgba(239, 68, 68, 0.6);
  box-shadow: 0 8px 16px rgba(239, 68, 68, 0.24);
}

.market-pagination {
  margin-top: 16px;
}

.market-pagination :deep(.el-pagination .btn-prev),
.market-pagination :deep(.el-pagination .btn-next),
.market-pagination :deep(.el-pagination .el-pager li) {
  min-width: 32px;
  height: 32px;
  border-radius: 10px;
  border: 1px solid var(--bs-border);
  background: var(--bs-bg-dark);
  color: var(--bs-text-secondary);
  transition: all var(--bs-transition-base);
}

.market-pagination :deep(.el-pagination .el-pager li.is-active) {
  color: #fff;
  border-color: transparent;
  background: linear-gradient(135deg, var(--bs-primary), var(--bs-primary-light));
  box-shadow: var(--bs-shadow-glow-primary);
}
</style>

<style lang="scss">
/* 非 scoped 强覆盖，确保黑夜模式发布按钮稳定命中黑红主题 */
html.dark .publish-btn,
html.theme-dark .publish-btn,
body.dark .publish-btn,
body.theme-dark .publish-btn,
.dark .publish-btn,
.theme-dark .publish-btn {
  color: #ffe4e6 !important;
  border-color: rgba(239, 68, 68, 0.68) !important;
  background-color: #111111 !important;
  background-image: linear-gradient(160deg, rgba(24, 24, 24, 0.98), rgba(9, 9, 9, 0.98)) !important;
  box-shadow:
    0 10px 22px rgba(239, 68, 68, 0.26),
    inset 0 1px 0 rgba(255, 255, 255, 0.08) !important;
}

html.dark .publish-btn:hover,
html.theme-dark .publish-btn:hover,
body.dark .publish-btn:hover,
body.theme-dark .publish-btn:hover,
.dark .publish-btn:hover,
.theme-dark .publish-btn:hover {
  box-shadow:
    0 14px 28px rgba(239, 68, 68, 0.36),
    0 0 0 2px rgba(239, 68, 68, 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.14) !important;
}

html.dark .publish-btn svg,
html.theme-dark .publish-btn svg,
body.dark .publish-btn svg,
body.theme-dark .publish-btn svg,
.dark .publish-btn svg,
.theme-dark .publish-btn svg {
  fill: #ffe4e6 !important;
}

html.dark .publish-btn .circle,
html.theme-dark .publish-btn .circle,
body.dark .publish-btn .circle,
body.theme-dark .publish-btn .circle,
.dark .publish-btn .circle,
.theme-dark .publish-btn .circle {
  background-color: rgba(239, 68, 68, 0.38) !important;
}
</style>

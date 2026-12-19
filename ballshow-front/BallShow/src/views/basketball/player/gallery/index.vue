<template>
  <div class="app-container gallery-page">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-content">
        <div class="header-text">
          <h1 class="page-title">图库管理</h1>
          <p class="page-desc">管理图片库、关联比赛与球员、场景标签等数据</p>
        </div>
        <div class="header-stats">
          <div class="stat-pill">
            <span class="stat-num">{{ total }}</span>
            <span class="stat-label">图片总数</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 搜索和操作栏 -->
    <el-card class="search-card" shadow="never">
      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" class="search-form">
        <el-form-item label="图片路径" prop="imgUrl" class="search-item">
          <el-input v-model="queryParams.imgUrl" placeholder="图片路径关键词" clearable class="search-input" @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="比赛ID" prop="matchId" class="search-item">
          <el-input v-model="queryParams.matchId" placeholder="比赛ID" clearable class="search-input" @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="球员ID" prop="playerId" class="search-item">
          <el-input v-model="queryParams.playerId" placeholder="球员ID" clearable class="search-input" @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="场景标签" prop="sceneTag" class="search-item">
          <el-input v-model="queryParams.sceneTag" placeholder="投篮/运球/防守" clearable class="search-input" @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="来源" prop="source" class="search-item">
          <el-input v-model="queryParams.source" placeholder="upload/capture" clearable class="search-input" @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item class="search-actions">
          <el-button type="primary" @click="handleQuery" class="btn-primary">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="resetQuery" class="btn-default">
            <el-icon><Refresh /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>

      <el-divider />

      <div class="table-actions">
        <div class="action-left">
          <el-button type="primary" @click="handleAdd" v-hasPermi="['basketball:gallery:add']" class="btn-add">
            <el-icon><Plus /></el-icon>
            新增
          </el-button>
          <el-button type="success" plain :disabled="single" @click="handleUpdate()" v-hasPermi="['basketball:gallery:edit']" class="btn-edit">
            <el-icon><Edit /></el-icon>
            修改
          </el-button>
          <el-button type="danger" plain :disabled="multiple" @click="handleDelete()" v-hasPermi="['basketball:gallery:remove']" class="btn-danger">
            <el-icon><Delete /></el-icon>
            删除
          </el-button>
          <el-button @click="handleExport" v-hasPermi="['basketball:gallery:export']" class="btn-export">
            <el-icon><Download /></el-icon>
            导出
          </el-button>
        </div>
        <div class="action-right">
          <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" />
        </div>
      </div>
    </el-card>

    <!-- 数据表格 -->
    <el-card class="table-card" shadow="never">
      <div class="table-wrapper">
      <el-table v-loading="loading" :data="galleryList" @selection-change="handleSelectionChange" class="gallery-table" row-key="imgId" style="width: 100%" table-layout="fixed">
        <el-table-column type="selection" width="52" align="center" />
        <el-table-column label="图片ID" align="center" prop="imgId" min-width="95" />
        <el-table-column label="图片" align="center" min-width="120" class-name="gallery-img-column">
          <template #default="scope">
            <div class="gallery-img-cell">
            <el-image
              v-if="scope.row.imgUrl || scope.row.img_url"
              :src="getImgUrl(scope.row.imgUrl || scope.row.img_url)"
              :preview-src-list="[getImgUrl(scope.row.imgUrl || scope.row.img_url)]"
              fit="cover"
              class="gallery-thumb"
            >
              <template #error>
                <div class="gallery-thumb gallery-thumb--error"><el-icon><Picture /></el-icon><span>加载失败</span></div>
              </template>
            </el-image>
            <span v-else class="text-muted">-</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="比赛ID" align="center" prop="matchId" min-width="95" class-name="gallery-match-column" />
        <el-table-column label="球员ID" align="center" prop="playerId" min-width="95" class-name="gallery-player-column" />
        <el-table-column label="场景标签" align="center" prop="sceneTag" min-width="100" class-name="gallery-scene-column" show-overflow-tooltip />
        <el-table-column label="来源" align="center" prop="source" min-width="90" class-name="gallery-source-column" show-overflow-tooltip />
        <el-table-column label="算法ID" align="center" min-width="100" class-name="gallery-algo-column" show-overflow-tooltip>
          <template #default="scope">
            {{ getDisplayAlgoId(scope.row, scope.$index) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="180" fixed="right" class-name="gallery-op-column">
          <template #default="scope">
            <div class="gallery-op-btns">
              <el-button type="primary" size="small" class="op-btn op-btn--edit" @click="handleUpdate(scope.row)" v-hasPermi="['basketball:gallery:edit']">
                <el-icon><Edit /></el-icon> 修改
              </el-button>
              <el-button type="danger" size="small" plain class="op-btn op-btn--del" @click="handleDelete(scope.row)" v-hasPermi="['basketball:gallery:remove']">
                <el-icon><Delete /></el-icon> 删除
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      </div>
      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />
    </el-card>

    <!-- 添加或修改对话框 -->
    <el-dialog :title="title" v-model="open" width="520px" append-to-body>
      <el-form ref="galleryRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="关联比赛ID" prop="matchId">
          <el-input v-model="form.matchId" placeholder="请输入关联比赛ID" />
        </el-form-item>
        <el-form-item label="关联球员ID" prop="playerId">
          <el-input v-model="form.playerId" placeholder="请输入关联球员ID" />
        </el-form-item>
        <el-form-item label="图片存储路径" prop="imgUrl">
          <el-input v-model="form.imgUrl" placeholder="请输入图片存储路径" />
        </el-form-item>
        <el-form-item label="算法侧图片ID" prop="imgLabel">
          <el-input v-model="form.imgLabel" placeholder="请输入算法侧图片ID" />
        </el-form-item>
        <el-form-item label="场景标签" prop="sceneTag">
          <el-input v-model="form.sceneTag" placeholder="投篮/运球/防守" />
        </el-form-item>
        <el-form-item label="来源" prop="source">
          <el-input v-model="form.source" placeholder="upload/capture" />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" placeholder="请输入内容" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="cancel">取 消</el-button>
        <el-button type="primary" @click="submitForm">确 定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="Gallery">
import { getCurrentInstance, ref, reactive, toRefs, onMounted } from 'vue'
import { Search, Refresh, Plus, Delete, Download, Edit, Picture } from '@element-plus/icons-vue'
import { listGallery, getGallery, delGallery, addGallery, updateGallery } from '@/api/basketball/player/gallery'

const { proxy } = getCurrentInstance()
const galleryList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const title = ref('')

const data = reactive({
  form: {},
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    matchId: null,
    playerId: null,
    imgUrl: null,
    imgLabel: null,
    imgType: null,
    sceneTag: null,
    source: null,
    fileSize: null,
    imgWidth: null,
    imgHeight: null
  },
  rules: {
    imgUrl: [{ required: true, message: '图片存储路径不能为空', trigger: 'blur' }]
  }
})

const { queryParams, form, rules } = toRefs(data)

function getDisplayAlgoId(row, index) {
  const val = row.imgLabel ?? row.img_label ?? ''
  if (val && String(val).trim()) return val
  const id = row.imgId ?? row.img_id
  return id != null ? `ALG_${id}` : `ALG_P${String(index + 1).padStart(4, '0')}`
}

function getImgUrl(url) {
  if (!url || typeof url !== 'string') return ''
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  let path = url.startsWith('/') ? url : '/' + url
  // 图库路径映射：/gallery/xxx → /reid-gallery/xxx（后端从 reid.gallery.image-dir 即 bounding_box_test 目录提供）
  // /profile/reid/gallery/xxx 由通用 profile 上传路径提供，直接使用
  if (path.startsWith('/gallery/')) path = '/reid-gallery/' + path.slice(8)
  const base = (import.meta.env.VITE_APP_BASE_API || '').replace(/\/$/, '')
  return base ? base + path : path
}

function getList() {
  loading.value = true
  listGallery(queryParams.value).then(response => {
    galleryList.value = response.rows || []
    total.value = response.total || 0
  }).finally(() => { loading.value = false })
}

function cancel() {
  open.value = false
  reset()
}

function reset() {
  form.value = {
    imgId: null,
    matchId: null,
    playerId: null,
    imgUrl: null,
    imgLabel: null,
    imgType: null,
    sceneTag: null,
    source: null,
    fileSize: null,
    imgWidth: null,
    imgHeight: null,
    remark: null,
    delFlag: null
  }
  proxy.resetForm('galleryRef')
}

function handleQuery() {
  queryParams.value.pageNum = 1
  getList()
}

function resetQuery() {
  proxy.resetForm('queryRef')
  handleQuery()
}

function handleSelectionChange(selection) {
  ids.value = selection.map(item => item.imgId)
  single.value = selection.length !== 1
  multiple.value = !selection.length
}

function handleAdd() {
  reset()
  open.value = true
  title.value = '添加图库'
}

function handleUpdate(row) {
  reset()
  const _imgId = row?.imgId ?? (Array.isArray(ids.value) ? ids.value[0] : ids.value)
  if (!_imgId) return
  getGallery(_imgId).then(response => {
    form.value = response.data || response
    open.value = true
    title.value = '修改图库'
  })
}

function submitForm() {
  proxy.$refs.galleryRef.validate(valid => {
    if (!valid) return
    if (form.value.imgId != null) {
      updateGallery(form.value).then(() => {
        proxy.$modal.msgSuccess('修改成功')
        open.value = false
        getList()
      })
    } else {
      addGallery(form.value).then(() => {
        proxy.$modal.msgSuccess('新增成功')
        open.value = false
        getList()
      })
    }
  })
}

function handleDelete(row) {
  const raw = row?.imgId ?? ids.value
  const _imgIds = Array.isArray(raw) ? raw.join(',') : raw
  proxy.$modal.confirm('是否确认删除选中的图库数据？').then(() => {
    return delGallery(_imgIds)
  }).then(() => {
    getList()
    proxy.$modal.msgSuccess('删除成功')
  }).catch(() => {})
}

function handleExport() {
  proxy.download('basketball/gallery/export', { ...queryParams.value }, `gallery_${new Date().getTime()}.xlsx`)
}

onMounted(() => getList())
</script>

<style scoped>
.gallery-page {
  display: flex;
  flex-direction: column;
  padding: 20px 0 0 0;
  min-height: calc(100vh - 160px);
}

.page-header { margin-bottom: 12px; flex-shrink: 0; }
.header-content {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 16px 24px;
  background: linear-gradient(135deg, var(--bs-bg-dark) 0%, var(--bs-bg-darker) 100%);
  border-radius: 16px;
  border: 1px solid var(--bs-border);
}
.header-text { flex: 1; }
.page-title { font-size: 22px; font-weight: 700; color: var(--bs-text-primary); margin: 0 0 4px 0; }
.page-desc { font-size: 14px; color: var(--bs-text-secondary); margin: 0; }
.header-stats { flex-shrink: 0; }
.stat-pill {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 20px;
  background: var(--bs-bg-dark-hover);
  border-radius: 12px;
  border: 1px solid var(--bs-border);
}
.stat-num { font-size: 24px; font-weight: 700; color: var(--bs-primary); }
.stat-label { font-size: 12px; color: var(--bs-text-tertiary); }

.search-card { margin-bottom: 12px; border-radius: 12px; flex-shrink: 0; }
.search-form { display: flex; flex-wrap: wrap; gap: 16px; }
.search-item { flex: 1; min-width: 160px; margin-bottom: 0; }
.search-form :deep(.el-form-item) { align-items: center; margin-bottom: 0; }
.search-form :deep(.el-form-item__label) { line-height: 32px; }
.search-input { width: 100%; }
.search-actions { display: flex; gap: 10px; margin-left: auto; }
.btn-primary, .btn-default, .btn-add, .btn-danger, .btn-export {
  display: flex; align-items: center; gap: 6px; padding: 10px 16px; border-radius: 8px; font-weight: 500;
}
.table-actions { display: flex; justify-content: space-between; align-items: center; }
.action-left, .action-right { display: flex; gap: 10px; }

.table-card {
  border-radius: 12px;
  width: 100%;
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 360px;
}
.table-card :deep(.el-card__body) {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.table-wrapper {
  flex: 1;
  min-height: 300px;
  overflow: auto;
}
.gallery-table { --el-table-border-color: var(--bs-border); --el-table-header-bg-color: var(--bs-bg-darker); width: 100% !important; }
.gallery-table :deep(.el-table) { width: 100% !important; }
.gallery-table :deep(.el-table__header th),
.gallery-table :deep(.el-table__body td) { padding: 12px 16px; }
.gallery-table :deep(.el-table__header th .cell),
.gallery-table :deep(.el-table__body td .cell) { display: flex; justify-content: center; align-items: center; }
.gallery-table :deep(.gallery-match-column),
.gallery-table :deep(.gallery-player-column),
.gallery-table :deep(.gallery-scene-column) { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gallery-table :deep(.gallery-op-column) { min-width: 180px; }
.gallery-table :deep(.el-table__header th) {
  font-weight: 600;
  color: var(--bs-text-secondary);
  background: linear-gradient(135deg, color-mix(in srgb, var(--bs-primary) 10%, transparent), color-mix(in srgb, var(--bs-bg-darker) 90%, transparent));
}
.gallery-table :deep(.el-table__body tr:nth-child(2n) > td) {
  background: color-mix(in srgb, var(--bs-bg-dark-hover) 72%, transparent);
}
.gallery-table :deep(.el-table__row:hover > td) { background: color-mix(in srgb, var(--bs-primary) 8%, var(--bs-bg-dark-hover)) !important; }
.gallery-table :deep(.gallery-source-column),
.gallery-table :deep(.gallery-algo-column) { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gallery-table :deep(.gallery-img-column) { text-align: center !important; }
.gallery-table :deep(.gallery-img-column .cell) { display: flex; justify-content: center; align-items: center; }
.gallery-img-cell { display: flex; justify-content: center; align-items: center; width: 100%; }
.gallery-op-btns { display: flex; align-items: center; justify-content: center; gap: 6px; flex-shrink: 0; }
.gallery-op-btns .op-btn { margin: 0; padding: 5px 10px; font-size: 12px; border-radius: 999px; display: inline-flex; align-items: center; gap: 3px; white-space: nowrap; font-weight: 600; transition: all var(--bs-transition-base); }
.gallery-op-btns .op-btn:hover { transform: translateY(-1px); }
.gallery-op-btns .op-btn--edit { font-weight: 500; }
.gallery-op-btns .op-btn--del:hover { font-weight: 500; }
.gallery-thumb {
  width: 80px;
  height: 80px;
  border-radius: 8px;
  object-fit: cover;
  display: block;
}
.gallery-thumb--error {
  width: 80px;
  height: 80px;
  border-radius: 8px;
  background: var(--bs-bg-dark-hover);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--bs-text-tertiary);
  font-size: 11px;
  gap: 2px;
}
.text-muted { color: var(--bs-text-tertiary); font-size: 13px; }

.table-card :deep(.el-pagination .btn-prev),
.table-card :deep(.el-pagination .btn-next),
.table-card :deep(.el-pagination .el-pager li) {
  min-width: 32px;
  height: 32px;
  border-radius: 10px;
  border: 1px solid var(--bs-border);
  background: var(--bs-bg-dark);
  color: var(--bs-text-secondary);
  transition: all var(--bs-transition-base);
}

.table-card :deep(.el-pagination .el-pager li.is-active) {
  color: #fff;
  border-color: transparent;
  background: linear-gradient(135deg, var(--bs-primary), var(--bs-primary-light));
  box-shadow: var(--bs-shadow-glow-primary);
}
</style>

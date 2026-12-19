<template>
  <div class="feature-page report-page-wrap analysis-theme-page">
    <div class="feature-page-header">
      <h1 class="feature-page-title">
        <el-icon><Document /></el-icon>
        分析报告
      </h1>
    </div>

    <div class="feature-content">
      <!-- 操作栏 -->
      <div class="report-toolbar">
        <el-button @click="goBack">
          <el-icon><Back /></el-icon> 返回
        </el-button>
        <el-button type="primary" @click="exportPDF" :loading="exporting">
          <el-icon><Download /></el-icon> 导出 PDF
        </el-button>
      </div>

      <!-- 加载状态 -->
      <div v-if="pageLoading" class="loading-wrap">
        <el-skeleton animated :rows="10" />
      </div>

      <!-- 报告内容 -->
      <div v-else-if="reportData" class="report-container">
        <ReportLayout ref="reportRef" :report-data="reportData" />
      </div>

      <el-empty v-else description="未找到报告数据" />
    </div>
  </div>
</template>

<script setup name="PoseReport">
import { ref, onMounted, getCurrentInstance } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Document, Back, Download } from '@element-plus/icons-vue'
import { getScoutReport } from '@/api/scout'
import { getPoseTask } from '@/api/pose'
import ReportLayout from '@/views/ai-pose/components/report/ReportLayout.vue'

const { proxy } = getCurrentInstance()
const route = useRoute()
const router = useRouter()

const reportRef = ref(null)
const reportData = ref(null)
const pageLoading = ref(true)
const exporting = ref(false)

function goBack() {
  router.back()
}

async function loadReport() {
  pageLoading.value = true
  const taskId = route.params.taskId
  if (!taskId) {
    pageLoading.value = false
    return
  }

  try {
    // 优先从球探报告接口获取
    const res = await getScoutReport(taskId)
    reportData.value = res.data
  } catch {
    try {
      // fallback: 从 pose task 接口获取
      const res = await getPoseTask(taskId)
      reportData.value = res.data
    } catch {
      proxy.$modal.msgError('加载报告失败')
    }
  } finally {
    pageLoading.value = false
  }
}

async function exportPDF() {
  if (!reportRef.value) return
  exporting.value = true

  try {
    // 动态导入 html2canvas 和 jsPDF（后续统一安装）
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import('html2canvas'),
      import('jspdf')
    ])

    const el = reportRef.value.$el || reportRef.value
    // 切换浅色背景辅助截图
    el.classList.add('report-light-mode')

    const canvas = await html2canvas(el, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff'
    })

    const imgData = canvas.toDataURL('image/jpeg', 0.95)
    const pdf = new jsPDF('p', 'mm', 'a4')
    const pageWidth = 210
    const pageHeight = 297
    const imgHeight = (canvas.height * pageWidth) / canvas.width
    let position = 0

    while (position < imgHeight) {
      if (position > 0) pdf.addPage()
      pdf.addImage(imgData, 'JPEG', 0, -position, pageWidth, imgHeight)
      position += pageHeight
    }

    pdf.save(`BallShow-Report-${route.params.taskId || Date.now()}.pdf`)
    el.classList.remove('report-light-mode')
    proxy.$modal.msgSuccess('PDF 导出成功')
  } catch (err) {
    console.error('PDF export error:', err)
    proxy.$modal.msgError('PDF 导出失败，请确认已安装 html2canvas 和 jspdf 依赖')
  } finally {
    exporting.value = false
  }
}

onMounted(() => { loadReport() })
</script>

<style scoped>
.report-page-wrap {
  padding: 20px;
  min-height: 100%;
  background: var(--bs-bg-darkest);
  position: relative;
  overflow: hidden;
}

/* 背景装饰 */
.report-page-wrap::before {
  content: '';
  position: fixed;
  bottom: -200px;
  left: -100px;
  width: 400px;
  height: 400px;
  background: var(--bs-accent-gold);
  filter: blur(100px);
  opacity: 0.06;
  pointer-events: none;
  z-index: 0;
}

.report-toolbar {
  display: flex;
  justify-content: space-between;
  margin-bottom: 20px;
  padding: 16px 20px;
  background: var(--bs-bg-dark);
  border-radius: 16px;
  border: 1px solid var(--bs-border);
}

/* 工具栏按钮统一样式 */
.report-toolbar .el-button {
  border-radius: 10px;
  font-weight: 500;
}

.report-toolbar .el-button--primary {
  background: linear-gradient(135deg, var(--bs-primary), var(--bs-primary-light)) !important;
  border: none !important;
}

.report-toolbar .el-button--primary:hover {
  box-shadow: var(--bs-shadow-glow-primary);
  transform: translateY(-1px);
}

.loading-wrap {
  padding: 40px 0;
}

.report-container {
  border-radius: 16px;
  overflow: hidden;
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  box-shadow: var(--bs-shadow-md);
}
</style>

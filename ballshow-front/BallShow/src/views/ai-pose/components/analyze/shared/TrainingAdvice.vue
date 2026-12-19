<template>
  <div class="advice-wrap">
    <h4 class="advice-title">
      <el-icon><Opportunity /></el-icon>
      训练建议
    </h4>

    <!-- 评分等级 -->
    <div class="level-badge" :style="{ borderColor: level.color }">
      <span class="level-dot" :style="{ background: level.color }"></span>
      <span class="level-text" :style="{ color: level.color }">{{ level.label }}</span>
      <span class="level-score">{{ actionScore.toFixed(0) }} 分</span>
    </div>

    <!-- 建议列表 -->
    <div class="advice-list">
      <div v-for="(item, idx) in adviceList" :key="idx" class="advice-item">
        <span class="advice-idx">{{ idx + 1 }}</span>
        <span class="advice-text">{{ item }}</span>
      </div>
    </div>

    <!-- 推荐练习 -->
    <div class="practice-section">
      <div class="practice-label">推荐训练</div>
      <div class="practice-tags">
        <el-tag v-for="(p, i) in practices" :key="i" effect="dark" round size="small"
          :type="i === 0 ? 'primary' : i === 1 ? 'success' : 'warning'">
          {{ p }}
        </el-tag>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Opportunity } from '@element-plus/icons-vue'
import useSettingsStore from '@/store/modules/settings'

const settingsStore = useSettingsStore()

const props = defineProps({
  actionType: { type: String, default: 'shoot' },
  actionScore: { type: Number, default: 0 },
  actionLabel: { type: String, default: '投篮' }
})

// 评分等级
const level = computed(() => {
  const s = props.actionScore
  if (s >= 90) return { label: '优秀', color: '#67C23A' }
  if (s >= 70) return { label: '良好', color: settingsStore.isDark ? '#f87171' : '#409EFF' }
  if (s >= 50) return { label: '一般', color: '#E6A23C' }
  return { label: '需改进', color: '#F56C6C' }
})

// 各动作的建议库
const ADVICE_DB = {
  shoot: {
    high: ['保持当前投篮手型，注意比赛中的节奏稳定性'],
    mid: ['肘部内收保持85-95度，避免外翻', '投篮前屈膝蓄力，重心下沉后再起跳'],
    low: ['出手时手腕自然下压跟随，食指指向篮筐', '双脚与肩同宽，保持身体重心稳定', '注意投篮的整体节奏感，做到一气呵成'],
    base: ['从近距离开始练习基本手型', '每次投篮前检查脚步站位', '练习接球后快速调整投篮准备姿势', '增加核心力量训练提高稳定性']
  },
  dribble: {
    high: ['保持节奏变化，尝试加入更多变向组合'],
    mid: ['手指触球而非手掌，增加球感控制', '运球时保持抬头观察场上形势'],
    low: ['降低重心，球体反弹高度不超过腰部', '左右手均衡练习，避免偏手', '增加体前变向运球的熟练度'],
    base: ['从原地低运球开始建立手感', '练习双手交替运球各100次', '跑动中保持运球节奏稳定', '增加手指和手腕力量训练']
  },
  pass: {
    high: ['尝试更多样的传球角度和方式'],
    mid: ['传球时手臂前推要干脆有力', '注意提前判断队友跑位路线'],
    low: ['双手持球于胸前，保持传球的稳定起点', '传球后手指指向目标方向', '练习不同距离的传球力度控制'],
    base: ['从胸前双手传球开始练习', '练习击地传球的角度控制', '两人对传练习提升精准度', '增加手臂和肩部力量']
  },
  defend: {
    high: ['保持侧滑步的灵活性，注意横向切换速度'],
    mid: ['双手展开保持平衡，扩大防守面积', '脚步横向移动时避免交叉步'],
    low: ['屈膝降低重心是防守的基本功', '保持与进攻者适当距离，不要过于贴身', '注意脚步移动的节奏和方向预判'],
    base: ['练习基本防守站位和屈膝姿势', '滑步训练每组30秒×5组', '一对一防守跟随练习', '增加腿部力量和敏捷性训练']
  },
  layup: {
    high: ['尝试加入反手和抛投等高难度上篮'],
    mid: ['注意起跳步的节奏，一大步蓄力+一小步起跳', '上篮时保持身体控制，避免失去平衡'],
    low: ['持球后跨大步接球是第一步', '起跳后单手挑篮注意手腕柔和', '练习左右手均能完成上篮'],
    base: ['从三步上篮基本功开始', '左右两侧各练习30次', '增加身体协调性训练', '练习不同角度的上篮路线']
  },
  dunk: {
    high: ['尝试不同起跳方式和空中动作变化'],
    mid: ['加速助跑时注意最后一步的蓄力节奏', '起跳后身体充分伸展，增加滞空感'],
    low: ['双脚起跳和单脚起跳都要练习', '持球后保持稳定，避免空中失球', '增加弹跳高度是扣篮的基础'],
    base: ['先从摸篮板/篮筐开始训练弹跳', '深蹲和跳箱训练提升爆发力', '练习助跑起跳的步伐节奏', '单手持球起跳练习空中控球']
  }
}

// 推荐练习库
const PRACTICE_DB = {
  shoot: ['罚球线定点×50', '45度三分×30', '急停跳投×20'],
  dribble: ['低位换手×100', '胯下运球×50', '背后运球×50'],
  pass: ['胸前传球×30', '击地传球×30', '单手长传×20'],
  defend: ['滑步×3组', '之字形移动×5组', '1v1防守×10分钟'],
  layup: ['三步上篮×30', '反手上篮×20', '欧洲步×20'],
  dunk: ['弹跳训练×3组', '助跑起跳×20', '摸高练习×15']
}

function uniqList(list) {
  return [...new Set(list.filter(Boolean))]
}

// 根据评分选取建议，并稳定展示约 6 条
const adviceList = computed(() => {
  const db = ADVICE_DB[props.actionType] || ADVICE_DB.shoot
  const s = props.actionScore
  let primary = []
  let secondary = []

  if (s >= 90) {
    primary = [...db.high, ...db.mid]
    secondary = [...db.low, ...db.base]
  } else if (s >= 70) {
    primary = [...db.mid, ...db.high, ...db.low]
    secondary = [...db.base]
  } else if (s >= 50) {
    primary = [...db.low, ...db.mid]
    secondary = [...db.base, ...db.high]
  } else {
    primary = [...db.base, ...db.low]
    secondary = [...db.mid, ...db.high]
  }

  const merged = uniqList([...primary, ...secondary])
  return merged.slice(0, 6)
})

const practices = computed(() => PRACTICE_DB[props.actionType] || PRACTICE_DB.shoot)
</script>

<style scoped>
/* 默认：白天模式 - 蓝白浅色系 */
.advice-wrap {
  background:
    radial-gradient(circle, rgba(148, 163, 184, 0.22) 1.1px, transparent 1.2px),
    linear-gradient(160deg, rgba(255, 255, 255, 0.97), rgba(241, 245, 249, 0.95));
  background-size: 22px 22px, 100% 100%;
  border: 1px solid rgba(191, 219, 254, 0.82);
  border-radius: 16px;
  padding: 20px;
  color: #0f172a;
  box-shadow: 0 8px 20px rgba(148, 163, 184, 0.22);
  transition: all 0.3s ease;
}

.advice-wrap:hover {
  box-shadow: 0 8px 24px rgba(14, 165, 233, 0.22);
  border-color: rgba(14, 165, 233, 0.5) !important;
}

.advice-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 16px;
}

.advice-title .el-icon { color: #f59e0b; }

/* 评分等级 */
.level-badge {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  border: 1px solid;
  border-radius: 10px;
  background: rgba(14, 165, 233, 0.08);
  margin-bottom: 16px;
}

.level-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.level-text { font-size: 14px; font-weight: 700; color: #0f172a; }
.level-score { margin-left: auto; font-size: 20px; font-weight: 800; color: #0f172a; }

/* 建议列表 */
.advice-list { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; }

.advice-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 14px;
  background: rgba(14, 165, 233, 0.06);
  border-radius: 8px;
}

.advice-idx {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: rgba(14, 165, 233, 0.15);
  color: #0284c7;
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.advice-text { font-size: 13px; color: #334155; line-height: 1.5; }

/* 推荐练习 */
.practice-section {
  padding-top: 12px;
  border-top: 1px solid rgba(14, 165, 233, 0.15);
}

.practice-label {
  font-size: 13px;
  font-weight: 600;
  color: #64748b;
  margin-bottom: 10px;
}

.practice-tags { display: flex; flex-wrap: wrap; gap: 8px; }

/* ===== 黑天模式 - 黑红深色系 ===== */
:global(html.dark) .advice-wrap,
:global(html.theme-dark) .advice-wrap,
:global(body.dark) .advice-wrap,
:global(body.theme-dark) .advice-wrap,
:global(.dark) .advice-wrap,
:global(.theme-dark) .advice-wrap {
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid rgba(248, 113, 113, 0.35);
  box-shadow: 0 4px 16px rgba(248, 113, 113, 0.15);
}

:global(html.dark) .advice-title,
:global(html.theme-dark) .advice-title,
:global(body.dark) .advice-title,
:global(body.theme-dark) .advice-title,
:global(.dark) .advice-title,
:global(.theme-dark) .advice-title {
  color: #fff;
}

:global(html.dark) .advice-title .el-icon,
:global(html.theme-dark) .advice-title .el-icon,
:global(body.dark) .advice-title .el-icon,
:global(body.theme-dark) .advice-title .el-icon,
:global(.dark) .advice-title .el-icon,
:global(.theme-dark) .advice-title .el-icon {
  color: #fbbf24;
}

:global(html.dark) .level-badge,
:global(html.theme-dark) .level-badge,
:global(body.dark) .level-badge,
:global(body.theme-dark) .level-badge,
:global(.dark) .level-badge,
:global(.theme-dark) .level-badge {
  background: rgba(255, 255, 255, 0.03);
}

:global(html.dark) .level-text,
:global(html.theme-dark) .level-text,
:global(body.dark) .level-text,
:global(body.theme-dark) .level-text,
:global(.dark) .level-text,
:global(.theme-dark) .level-text {
  color: #fff;
}

:global(html.dark) .level-score,
:global(html.theme-dark) .level-score,
:global(body.dark) .level-score,
:global(body.theme-dark) .level-score,
:global(.dark) .level-score,
:global(.theme-dark) .level-score {
  color: rgba(255, 255, 255, 0.85);
}

:global(html.dark) .advice-item,
:global(html.theme-dark) .advice-item,
:global(body.dark) .advice-item,
:global(body.theme-dark) .advice-item,
:global(.dark) .advice-item,
:global(.theme-dark) .advice-item {
  background: rgba(255, 255, 255, 0.04);
}

:global(html.dark) .advice-idx,
:global(html.theme-dark) .advice-idx,
:global(body.dark) .advice-idx,
:global(body.theme-dark) .advice-idx,
:global(.dark) .advice-idx,
:global(.theme-dark) .advice-idx {
  background: rgba(248, 113, 113, 0.16);
  color: #fca5a5;
}

:global(html.dark) .advice-text,
:global(html.theme-dark) .advice-text,
:global(body.dark) .advice-text,
:global(body.theme-dark) .advice-text,
:global(.dark) .advice-text,
:global(.theme-dark) .advice-text {
  color: rgba(255, 255, 255, 0.75);
}

:global(html.dark) .practice-section,
:global(html.theme-dark) .practice-section,
:global(body.dark) .practice-section,
:global(body.theme-dark) .practice-section,
:global(.dark) .practice-section,
:global(.theme-dark) .practice-section {
  border-top-color: rgba(255, 255, 255, 0.06);
}

:global(html.dark) .practice-label,
:global(html.theme-dark) .practice-label,
:global(body.dark) .practice-label,
:global(body.theme-dark) .practice-label,
:global(.dark) .practice-label,
:global(.theme-dark) .practice-label {
  color: rgba(255, 255, 255, 0.55);
}
</style>

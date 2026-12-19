<template>
  <div class="static-insight-panel">
    <div class="panel-heading">
      <div class="title-wrap">
        <h4 class="panel-title">
          <el-icon><MagicStick /></el-icon>
          单帧增强诊断
        </h4>
        <p class="panel-subtitle">点击指标查看动作建议</p>
      </div>
      <span class="panel-badge">{{ summaryBadge }}</span>
    </div>

    <div class="insight-grid">
      <section v-for="group in groups" :key="group.title" class="insight-section">
        <h5 class="section-title">
          <el-icon><component :is="group.icon" /></el-icon>
          {{ group.title }}
        </h5>
        <details v-for="item in group.items" :key="item.key" class="insight-card" :class="`level-${item.level}`">
          <summary>
            <span class="item-name">{{ item.label }}</span>
            <span class="current-value">{{ item.value }}</span>
            <span class="item-state">{{ item.state }}</span>
            <span class="target-value">参考 {{ item.target }}</span>
          </summary>
          <p class="item-tip">{{ item.tip }}</p>
        </details>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Aim, MagicStick, ScaleToOriginal } from '@element-plus/icons-vue'
import { buildPoseMetrics } from '@/views/ai-pose/training/trainingDribbleGeometry'

const props = defineProps({
  keypoints: { type: Array, default: () => [] },
  actionType: { type: String, default: 'shoot' },
  postureMetrics: { type: Object, default: () => null }
})

const ACTION_RANGES = {
  shoot: { elbow: [80, 100], knee: [120, 155], release: [2, 18], shoulder: [1.3, 1.6] },
  pass: { elbow: [85, 115], knee: [125, 160], release: [-4, 10], shoulder: [1.2, 1.55] },
  dribble: { elbow: [95, 130], knee: [110, 145], release: [-25, 4], shoulder: [1.15, 1.45] },
  defend: { elbow: [100, 140], knee: [105, 140], release: [-12, 8], shoulder: [1.2, 1.55] },
  layup: { elbow: [85, 110], knee: [115, 150], release: [6, 24], shoulder: [1.2, 1.55] },
  dunk: { elbow: [125, 170], knee: [120, 160], release: [10, 28], shoulder: [1.2, 1.6] }
}

function getKeypointMap(points = []) {
  return points.reduce((map, point, index) => {
    if (!point) return map
    const name = point.name || point.jointName || point.joint || `kp_${index}`
    map[name] = point
    return map
  }, {})
}

function distance(a, b) {
  if (!a || !b) return 0
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function angleBetween(a, b, c) {
  if (!a || !b || !c) return 0
  const v1 = { x: a.x - b.x, y: a.y - b.y }
  const v2 = { x: c.x - b.x, y: c.y - b.y }
  const dot = v1.x * v2.x + v1.y * v2.y
  const mag1 = Math.hypot(v1.x, v1.y)
  const mag2 = Math.hypot(v2.x, v2.y)
  if (mag1 < 1e-8 || mag2 < 1e-8) return 0
  const cos = Math.max(-1, Math.min(1, dot / (mag1 * mag2)))
  return Math.acos(cos) * 180 / Math.PI
}

function toPercent(value) {
  return `${Math.abs(value * 100).toFixed(1)}%`
}

function toDegrees(value) {
  return `${Number(value || 0).toFixed(1)}°`
}

function toRatio(value) {
  return Number(value || 0).toFixed(2)
}

function evaluateRange(value, min, max, loose = 0) {
  if (value >= min && value <= max) {
    return 'good'
  }
  if (value >= min - loose && value <= max + loose) {
    return 'watch'
  }
  return 'alert'
}

function evaluateUpperLimit(value, limit, loose = 0) {
  if (value <= limit) {
    return 'good'
  }
  if (value <= limit + loose) {
    return 'watch'
  }
  return 'alert'
}

function stateText(level) {
  if (level === 'good') return '稳定'
  if (level === 'watch') return '注意'
  return '调整'
}

function dominantSide(metrics) {
  if (!metrics.leftWrist) return 'right'
  if (!metrics.rightWrist) return 'left'
  return metrics.rightWrist.y <= metrics.leftWrist.y ? 'right' : 'left'
}

const keypointMap = computed(() => getKeypointMap(props.keypoints))
const poseMetrics = computed(() => buildPoseMetrics(keypointMap.value))
const profile = computed(() => ACTION_RANGES[props.actionType] || ACTION_RANGES.shoot)

const summaryBadge = computed(() => {
  const overall = Number(props.postureMetrics?.overall_score || props.postureMetrics?.overallScore || 0)
  return overall > 0 ? `深检 ${overall.toFixed(0)}` : '增强分析'
})

const angleItems = computed(() => {
  const metrics = poseMetrics.value
  const activeSide = dominantSide(metrics)
  const shoulder = activeSide === 'right' ? metrics.rightShoulder : metrics.leftShoulder
  const elbow = activeSide === 'right' ? metrics.rightElbow : metrics.leftElbow
  const wrist = activeSide === 'right' ? metrics.rightWrist : metrics.leftWrist
  const hip = activeSide === 'right' ? metrics.rightHip : metrics.leftHip
  const knee = activeSide === 'right' ? keypointMap.value.right_knee : keypointMap.value.left_knee
  const ankle = activeSide === 'right' ? keypointMap.value.right_ankle : keypointMap.value.left_ankle
  const otherHip = activeSide === 'right' ? metrics.leftHip : metrics.rightHip

  const elbowAngle = angleBetween(shoulder, elbow, wrist)
  const kneeAngle = angleBetween(hip, knee, ankle)
  const releaseHeight = shoulder && elbow ? (shoulder.y - elbow.y) * 100 : 0
  const hipWidth = distance(hip, otherHip)
  const shoulderOpenness = hipWidth > 0 ? metrics.shoulderWidth / hipWidth : 1.3

  const elbowLevel = evaluateRange(elbowAngle, profile.value.elbow[0], profile.value.elbow[1], 12)
  const kneeLevel = evaluateRange(kneeAngle, profile.value.knee[0], profile.value.knee[1], 15)
  const releaseLevel = evaluateRange(releaseHeight, profile.value.release[0], profile.value.release[1], 6)
  const shoulderLevel = evaluateRange(shoulderOpenness, profile.value.shoulder[0], profile.value.shoulder[1], 0.12)

  return [
    {
      key: 'elbow',
      label: activeSide === 'right' ? '右侧肘角' : '左侧肘角',
      value: toDegrees(elbowAngle),
      target: `${profile.value.elbow[0]}° - ${profile.value.elbow[1]}°`,
      level: elbowLevel,
      state: stateText(elbowLevel),
      tip: elbowLevel === 'good' ? '出手折叠关系自然，动作完成度更高。' : '肘部开合偏离参考区间，建议结合镜前空手动作修正。'
    },
    {
      key: 'knee',
      label: '蓄力膝角',
      value: toDegrees(kneeAngle),
      target: `${profile.value.knee[0]}° - ${profile.value.knee[1]}°`,
      level: kneeLevel,
      state: stateText(kneeLevel),
      tip: kneeLevel === 'good' ? '下肢蓄力角度合理，整体发力更连贯。' : '膝部弯曲不在理想区间，容易影响起跳与发力稳定。'
    },
    {
      key: 'release',
      label: '抬臂高度',
      value: `${releaseHeight.toFixed(1)}%`,
      target: `${profile.value.release[0]}% - ${profile.value.release[1]}%`,
      level: releaseLevel,
      state: stateText(releaseLevel),
      tip: releaseLevel === 'good' ? '抬臂高度与动作类型匹配，出手轮廓更稳定。' : '抬臂高度偏低或偏高，建议在单帧定格下反复校准。'
    },
    {
      key: 'shoulder',
      label: '肩髋展开比',
      value: toRatio(shoulderOpenness),
      target: `${profile.value.shoulder[0]} - ${profile.value.shoulder[1]}`,
      level: shoulderLevel,
      state: stateText(shoulderLevel),
      tip: shoulderLevel === 'good' ? '肩髋展开关系自然，姿态显得更舒展。' : '肩髋展开比例偏离较大，站姿与上肢打开程度需要再微调。'
    }
  ]
})

const balanceItems = computed(() => {
  const metrics = poseMetrics.value
  const shoulderTilt = metrics.leftShoulder && metrics.rightShoulder
    ? Math.abs(metrics.leftShoulder.y - metrics.rightShoulder.y)
    : 0
  const hipTilt = metrics.leftHip && metrics.rightHip
    ? Math.abs(metrics.leftHip.y - metrics.rightHip.y)
    : 0
  const trunkOffset = metrics.shoulderCenter && metrics.hipCenter
    ? Math.abs(metrics.shoulderCenter.x - metrics.hipCenter.x)
    : 0
  const ankleWidth = distance(keypointMap.value.left_ankle, keypointMap.value.right_ankle)
  const stanceRatio = metrics.shoulderWidth > 0 ? ankleWidth / metrics.shoulderWidth : 1

  const shoulderLevel = evaluateUpperLimit(shoulderTilt, 0.03, 0.03)
  const hipLevel = evaluateUpperLimit(hipTilt, 0.03, 0.03)
  const trunkLevel = evaluateUpperLimit(trunkOffset, 0.04, 0.05)
  const stanceLevel = evaluateRange(stanceRatio, 0.85, 1.2, 0.15)

  return [
    {
      key: 'shoulder-tilt',
      label: '肩线平衡',
      value: toPercent(shoulderTilt),
      target: '< 3.0%',
      level: shoulderLevel,
      state: stateText(shoulderLevel),
      tip: shoulderLevel === 'good' ? '双肩保持稳定，有利于提高出手一致性。' : '双肩高低差较明显，重心容易向一侧偏移。'
    },
    {
      key: 'hip-tilt',
      label: '髋线平衡',
      value: toPercent(hipTilt),
      target: '< 3.0%',
      level: hipLevel,
      state: stateText(hipLevel),
      tip: hipLevel === 'good' ? '下盘横向平衡稳定，支撑链路更完整。' : '髋部左右承重不均，建议注意支撑腿的落位。'
    },
    {
      key: 'trunk',
      label: '躯干中线',
      value: toPercent(trunkOffset),
      target: '< 4.0%',
      level: trunkLevel,
      state: stateText(trunkLevel),
      tip: trunkLevel === 'good' ? '躯干中线控制稳定，整体姿态更容易重复。' : '躯干中线偏移较大，说明当前帧的重心控制还不够稳。'
    },
    {
      key: 'stance',
      label: '支撑底盘',
      value: toRatio(stanceRatio),
      target: '0.85 - 1.20',
      level: stanceLevel,
      state: stateText(stanceLevel),
      tip: stanceLevel === 'good' ? '站距与肩宽接近，底盘支撑较自然。' : '站距过窄或过宽都会影响单帧稳定性与动作还原。'
    }
  ]
})

const groups = computed(() => [
  { title: '关键角度诊断', icon: Aim, items: angleItems.value },
  { title: '重心与对称诊断', icon: ScaleToOriginal, items: balanceItems.value }
])
</script>

<style scoped lang="scss" src="./staticInsight.scss"></style>

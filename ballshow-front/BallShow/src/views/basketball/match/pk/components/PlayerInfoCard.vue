<template>
  <el-card shadow="never" class="info-card" :style="{ '--player-color': color }">
    <div class="info-card__glow"></div>

    <div class="info-card__head">
      <div>
        <span class="info-card__eyebrow">{{ eyebrow }}</span>
        <div class="info-card__name">{{ player.playerName || '--' }}</div>
        <div class="info-card__team">{{ player.teamName || '未选择球队' }}</div>
      </div>

      <div class="info-card__avatar">
        <el-icon :size="30"><UserFilled /></el-icon>
      </div>
    </div>

    <div class="info-card__headline-grid">
      <article class="headline-item">
        <span>出场</span>
        <strong>{{ player.gamesPlayed ?? 0 }}</strong>
      </article>
      <article class="headline-item">
        <span>场均得分</span>
        <strong>{{ fmtNum(player.avgPoints) }}</strong>
      </article>
      <article class="headline-item">
        <span>投篮命中率</span>
        <strong>{{ fmtPct(player.fgPct) }}</strong>
      </article>
    </div>

    <div class="info-card__stat-grid">
      <article class="stat-item">
        <span class="stat-item__label">篮板</span>
        <strong class="stat-item__value">{{ fmtNum(player.avgRebounds) }}</strong>
      </article>
      <article class="stat-item">
        <span class="stat-item__label">助攻</span>
        <strong class="stat-item__value">{{ fmtNum(player.avgAssists) }}</strong>
      </article>
      <article class="stat-item">
        <span class="stat-item__label">抢断</span>
        <strong class="stat-item__value">{{ fmtNum(player.avgSteals) }}</strong>
      </article>
      <article class="stat-item">
        <span class="stat-item__label">盖帽</span>
        <strong class="stat-item__value">{{ fmtNum(player.avgBlocks) }}</strong>
      </article>
      <article class="stat-item">
        <span class="stat-item__label">三分</span>
        <strong class="stat-item__value">{{ fmtPct(player.threePct) }}</strong>
      </article>
      <article class="stat-item">
        <span class="stat-item__label">罚球</span>
        <strong class="stat-item__value">{{ fmtPct(player.ftPct) }}</strong>
      </article>
    </div>
  </el-card>
</template>

<script setup>
import { UserFilled } from '@element-plus/icons-vue'

defineProps({
  player: { type: Object, default: () => ({}) },
  color: { type: String, default: '#4f46e5' },
  eyebrow: { type: String, default: 'PLAYER' }
})

function fmtNum(value) {
  if (value == null || value === '') return '--'
  const numeric = Number(value)
  return Number.isNaN(numeric) ? '--' : (numeric % 1 === 0 ? numeric : numeric.toFixed(1))
}

function fmtPct(value) {
  if (value == null || value === '') return '--'
  const numeric = Number(value)
  return Number.isNaN(numeric) ? '--' : `${(numeric * 100).toFixed(1)}%`
}
</script>

<style scoped>
.info-card {
  position: relative;
  overflow: hidden;
  border-radius: 28px;
  border: 1px solid color-mix(in srgb, var(--bs-border) 82%, transparent);
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--bs-bg-dark) 86%, transparent), color-mix(in srgb, var(--bs-bg-darker) 94%, transparent)),
    linear-gradient(135deg, color-mix(in srgb, var(--player-color) 10%, transparent), transparent 55%);
  box-shadow: none;
}

.info-card :deep(.el-card__body) {
  display: flex;
  min-height: 520px;
  flex-direction: column;
  padding: 22px;
}

.info-card__glow {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(circle at top right, color-mix(in srgb, var(--player-color) 16%, transparent), transparent 34%);
}

.info-card__head,
.info-card__headline-grid,
.info-card__stat-grid {
  position: relative;
  z-index: 1;
}

.info-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 22px;
}

.info-card__eyebrow,
.headline-item span,
.stat-item__label {
  display: inline-flex;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.45;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--bs-text-tertiary);
}

.info-card__name,
.headline-item strong,
.stat-item__value {
  display: block;
  color: var(--bs-text-primary);
}

.info-card__eyebrow {
  padding: 7px 11px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--player-color) 12%, transparent);
  color: color-mix(in srgb, var(--player-color) 82%, white);
}

.info-card__name {
  margin-top: 12px;
  font-size: 28px;
  font-weight: 800;
  line-height: 1.14;
}

.info-card__team {
  margin-top: 8px;
  color: var(--bs-text-secondary);
}

.info-card__avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 72px;
  height: 72px;
  border-radius: 24px;
  background: linear-gradient(135deg, var(--player-color), color-mix(in srgb, var(--player-color) 70%, white));
  color: #fff;
  box-shadow: 0 18px 32px color-mix(in srgb, var(--player-color) 30%, transparent);
}

.info-card__headline-grid,
.info-card__stat-grid {
  display: grid;
  gap: 20px;
}

.info-card__headline-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: 25px;
  margin-bottom: 20px;
  grid-auto-rows: auto;
}

.headline-item,
.stat-item {
  display: flex;
  aspect-ratio: 1 / 0.9;
  min-height: 108px;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  padding: 15px 14px 14px;
  border-radius: 22px;
  border: 1px solid color-mix(in srgb, var(--bs-border) 80%, transparent);
  background: color-mix(in srgb, var(--bs-bg-dark) 78%, transparent);
}

.headline-item span,
.stat-item__label {
  color: color-mix(in srgb, var(--bs-text-secondary) 90%, var(--player-color) 10%);
}

.headline-item strong {
  margin-top: auto;
  font-size: 24px;
  line-height: 1.04;
  letter-spacing: -0.03em;
}

.info-card__stat-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: auto;
  row-gap: 20px;
  align-content: start;
}

.stat-item__value {
  margin-top: auto;
  font-size: 20px;
  line-height: 1.06;
  letter-spacing: -0.02em;
  font-weight: 800;
}

@media (max-width: 900px) {
  .info-card :deep(.el-card__body) {
    min-height: auto;
  }

  .info-card__headline-grid,
  .info-card__stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .headline-item,
  .stat-item {
    aspect-ratio: auto;
    min-height: 96px;
  }
}
</style>

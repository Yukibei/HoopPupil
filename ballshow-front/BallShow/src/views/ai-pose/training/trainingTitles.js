/**
 * 训练称号体系
 *
 * 每种模式有独立的分段阈值和称号。
 * 称号分 6 级: 无名小卒 → 新秀 → 精英 → 全明星 → MVP → 传奇
 */

/**
 * @typedef {Object} TitleTier
 * @property {string} key - 称号标识
 * @property {string} label - 称号名称
 * @property {number} minScore - 最低分数
 * @property {string} color - 主题色 (CSS)
 * @property {string} icon - 图标 emoji
 * @property {string} description - 称号描述
 */

const TITLE_TIERS = {
  rookie:    { key: 'rookie',    label: '无名小卒', color: '#9ca3af', icon: '🏃', description: '每段传奇都从第一步开始' },
  rising:    { key: 'rising',    label: '新秀',     color: '#60a5fa', icon: '⭐', description: '崭露头角的新星' },
  elite:     { key: 'elite',     label: '精英',     color: '#a78bfa', icon: '💎', description: '稳定发挥的实力派' },
  allstar:   { key: 'allstar',   label: '全明星',   color: '#f59e0b', icon: '🌟', description: '技压群雄的表演者' },
  mvp:       { key: 'mvp',       label: 'MVP',      color: '#ef4444', icon: '🏆', description: '无可争议的最有价值球员' },
  legendary: { key: 'legendary', label: '传奇',     color: '#c084fc', icon: '👑', description: '篮球殿堂级的存在' }
}

/** 各模式的分数阈值 (越难的模式阈值越低) */
const MODE_THRESHOLDS = {
  dribble_touch: [
    { tier: 'rookie',    minScore: 0 },
    { tier: 'rising',    minScore: 60 },
    { tier: 'elite',     minScore: 150 },
    { tier: 'allstar',   minScore: 300 },
    { tier: 'mvp',       minScore: 500 },
    { tier: 'legendary', minScore: 800 }
  ],
  shooting_form: [
    { tier: 'rookie',    minScore: 0 },
    { tier: 'rising',    minScore: 40 },
    { tier: 'elite',     minScore: 100 },
    { tier: 'allstar',   minScore: 200 },
    { tier: 'mvp',       minScore: 350 },
    { tier: 'legendary', minScore: 550 }
  ],
  defense_slide: [
    { tier: 'rookie',    minScore: 0 },
    { tier: 'rising',    minScore: 40 },
    { tier: 'elite',     minScore: 100 },
    { tier: 'allstar',   minScore: 180 },
    { tier: 'mvp',       minScore: 300 },
    { tier: 'legendary', minScore: 480 }
  ],
  spot_shooting: [
    { tier: 'rookie',    minScore: 0 },
    { tier: 'rising',    minScore: 50 },
    { tier: 'elite',     minScore: 130 },
    { tier: 'allstar',   minScore: 250 },
    { tier: 'mvp',       minScore: 420 },
    { tier: 'legendary', minScore: 650 }
  ],
  free_throw: [
    { tier: 'rookie',    minScore: 0 },
    { tier: 'rising',    minScore: 40 },
    { tier: 'elite',     minScore: 80 },
    { tier: 'allstar',   minScore: 140 },
    { tier: 'mvp',       minScore: 180 },
    { tier: 'legendary', minScore: 200 }
  ],
  crossover_drill: [
    { tier: 'rookie',    minScore: 0 },
    { tier: 'rising',    minScore: 50 },
    { tier: 'elite',     minScore: 120 },
    { tier: 'allstar',   minScore: 240 },
    { tier: 'mvp',       minScore: 400 },
    { tier: 'legendary', minScore: 650 }
  ],
  free_practice: [
    { tier: 'rookie',    minScore: 0 },
    { tier: 'rising',    minScore: 30 },
    { tier: 'elite',     minScore: 80 },
    { tier: 'allstar',   minScore: 160 },
    { tier: 'mvp',       minScore: 280 },
    { tier: 'legendary', minScore: 450 }
  ]
}

// ─── 查询 API ─────────────────────────────────────────────

/**
 * 根据模式和分数获取当前称号
 * @param {string} mode - 训练模式 key
 * @param {number} score - 分数
 * @returns {TitleTier} 称号信息
 */
export function getTitle(mode, score) {
  const thresholds = MODE_THRESHOLDS[mode] || MODE_THRESHOLDS.free_practice
  let matched = thresholds[0]

  for (const threshold of thresholds) {
    if (score >= threshold.minScore) {
      matched = threshold
    }
  }

  return { ...TITLE_TIERS[matched.tier], minScore: matched.minScore }
}

/**
 * 获取某模式的下一个称号目标
 * @returns {{ nextTitle: TitleTier|null, scoreNeeded: number }}
 */
export function getNextTitle(mode, score) {
  const thresholds = MODE_THRESHOLDS[mode] || MODE_THRESHOLDS.free_practice

  for (const threshold of thresholds) {
    if (score < threshold.minScore) {
      return {
        nextTitle: { ...TITLE_TIERS[threshold.tier], minScore: threshold.minScore },
        scoreNeeded: threshold.minScore - score
      }
    }
  }

  return { nextTitle: null, scoreNeeded: 0 } // 已达最高
}

/**
 * 获取某模式的所有称号列表（含进度信息）
 */
export function getAllTitles(mode, currentScore = 0) {
  const thresholds = MODE_THRESHOLDS[mode] || MODE_THRESHOLDS.free_practice

  return thresholds.map((threshold, idx) => {
    const nextThreshold = thresholds[idx + 1]
    const tier = TITLE_TIERS[threshold.tier]
    const unlocked = currentScore >= threshold.minScore
    const isCurrent = unlocked && (!nextThreshold || currentScore < nextThreshold.minScore)

    return {
      ...tier,
      minScore: threshold.minScore,
      maxScore: nextThreshold ? nextThreshold.minScore - 1 : Infinity,
      unlocked,
      isCurrent,
      progress: unlocked
        ? (nextThreshold ? Math.min(1, (currentScore - threshold.minScore) / (nextThreshold.minScore - threshold.minScore)) : 1)
        : 0
    }
  })
}

/**
 * 判断是否解锁了新称号 (对比上一次分数)
 * @returns {{ unlocked: boolean, oldTitle: TitleTier, newTitle: TitleTier }}
 */
export function checkTitleUpgrade(mode, oldScore, newScore) {
  const oldTitle = getTitle(mode, oldScore)
  const newTitle = getTitle(mode, newScore)
  return {
    unlocked: newTitle.key !== oldTitle.key,
    oldTitle,
    newTitle
  }
}

const LATEST_UNLOCKED_STORAGE_KEY = 'ballshow.training.latest-achievements'

export const ACHIEVEMENT_CATEGORIES = [
  { key: 'milestone', title: '训练里程碑', icon: '\u{1F3C6}' },
  { key: 'streak', title: '连续坚持', icon: '\u{1F525}' },
  { key: 'combo', title: '节奏与连击', icon: '\u26A1' },
  { key: 'performance', title: '得分与效率', icon: '\u{1F3AF}' },
  { key: 'growth', title: '综合成长', icon: '\u{1F4C8}' },
]

const ACHIEVEMENT_META = {
  first_session: { category: 'milestone', target: 1 },
  sessions_10: { category: 'milestone', target: 10 },
  sessions_50: { category: 'milestone', target: 50 },
  sessions_100: { category: 'milestone', target: 100 },
  streak_3: { category: 'streak', target: 3 },
  streak_7: { category: 'streak', target: 7 },
  streak_30: { category: 'streak', target: 30 },
  combo_10: { category: 'combo', target: 10 },
  combo_20: { category: 'combo', target: 20 },
  score_200: { category: 'performance', target: 200 },
  score_500: { category: 'performance', target: 500 },
  accuracy_90: { category: 'performance', target: 90 },
  all_modes_tried: { category: 'growth', target: 4 },
  multi_mode_day: { category: 'growth', target: 3 },
  duration_60min: { category: 'growth', target: 60 },
}

const DEFAULT_ACHIEVEMENTS = [
  { achievementKey: 'first_session', name: '初次训练', icon: '\u{1F3AF}', description: '完成第一场互动训练' },
  { achievementKey: 'sessions_10', name: '训练达人', icon: '\u{1F525}', description: '累计完成 10 场训练' },
  { achievementKey: 'sessions_50', name: '训练狂人', icon: '\u{1F4AA}', description: '累计完成 50 场训练' },
  { achievementKey: 'sessions_100', name: '训练传奇', icon: '\u{1F3C6}', description: '累计完成 100 场训练' },
  { achievementKey: 'streak_3', name: '三日坚持', icon: '\u{1F525}', description: '连续训练 3 天' },
  { achievementKey: 'streak_7', name: '一周不懈', icon: '\u2B50', description: '连续训练 7 天' },
  { achievementKey: 'streak_30', name: '月度坚持', icon: '\u{1F451}', description: '连续训练 30 天' },
  { achievementKey: 'combo_10', name: '连击高手', icon: '\u26A1', description: '单次训练达成 10 连击' },
  { achievementKey: 'combo_20', name: '连击大师', icon: '\u{1F31F}', description: '单次训练达成 20 连击' },
  { achievementKey: 'score_200', name: '得分能手', icon: '\u{1F3C0}', description: '单次训练得分达到 200' },
  { achievementKey: 'score_500', name: '得分王者', icon: '\u{1F48E}', description: '单次训练得分达到 500' },
  { achievementKey: 'accuracy_90', name: '精准射手', icon: '\u{1F3AF}', description: '单次训练准确率达到 90%' },
  { achievementKey: 'all_modes_tried', name: '全面发展', icon: '\u{1F31F}', description: '体验全部 4 种以上训练模式' },
  { achievementKey: 'multi_mode_day', name: '多面手', icon: '\u{1F3AD}', description: '一天内完成 3 种不同模式训练' },
  { achievementKey: 'duration_60min', name: '一小时战士', icon: '\u23F0', description: '单日累计训练时长达到 60 分钟' },
]

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function resolveCurrentValue(progress, target, unlocked) {
  if (unlocked) {
    return target
  }

  return clamp(Math.round((Number(progress) || 0) * target), 0, target)
}

function normalizeAchievement(source = {}, latestUnlockedKeys = []) {
  const key = source.achievementKey
  const meta = ACHIEVEMENT_META[key] || { category: 'growth', target: 1 }
  const unlocked = Boolean(source.unlocked)
  const latestSet = new Set(latestUnlockedKeys)

  return {
    id: key,
    achievementKey: key,
    name: source.name,
    icon: source.icon,
    description: source.description,
    category: meta.category,
    target: meta.target,
    unlocked,
    progress: clamp(Number(source.progress) || 0, 0, 1),
    current: resolveCurrentValue(source.progress, meta.target, unlocked),
    unlockedDate: source.unlockedAt || '',
    isNew: unlocked && latestSet.has(key),
  }
}

export function buildAchievementCategories(achievementList = [], latestUnlockedKeys = []) {
  const serverMap = new Map(
    achievementList
      .filter((item) => item && item.achievementKey)
      .map((item) => [item.achievementKey, item]),
  )

  return ACHIEVEMENT_CATEGORIES.map((category) => ({
    ...category,
    items: DEFAULT_ACHIEVEMENTS
      .map((defaults) => normalizeAchievement(serverMap.get(defaults.achievementKey) || defaults, latestUnlockedKeys))
      .filter((item) => item.category === category.key),
  }))
}

export function getTotalAchievementCount() {
  return DEFAULT_ACHIEVEMENTS.length
}

export function countUnlockedAchievements(categories = []) {
  return categories.reduce(
    (total, category) => total + category.items.filter((item) => item.unlocked).length,
    0,
  )
}

export function persistLatestUnlockedAchievements(achievements = []) {
  if (typeof window === 'undefined') {
    return
  }

  const keys = achievements
    .map((item) => item?.achievementKey)
    .filter(Boolean)

  if (!keys.length) {
    return
  }

  window.sessionStorage.setItem(LATEST_UNLOCKED_STORAGE_KEY, JSON.stringify(keys))
}

export function consumeLatestUnlockedAchievementKeys() {
  if (typeof window === 'undefined') {
    return []
  }

  try {
    const raw = window.sessionStorage.getItem(LATEST_UNLOCKED_STORAGE_KEY)
    window.sessionStorage.removeItem(LATEST_UNLOCKED_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch {
    return []
  }
}

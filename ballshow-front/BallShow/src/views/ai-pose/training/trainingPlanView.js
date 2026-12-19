export const TRAINING_PLAN_CATEGORY_LABELS = {
  all: '\u5168\u90e8',
  shooting: '\u6295\u7bee',
  dribble: '\u8fd0\u7403',
  defense: '\u9632\u5b88',
  comprehensive: '\u7efc\u5408',
  mixed: '\u7efc\u5408',
}

export const TRAINING_PLAN_CATEGORY_ICONS = {
  shooting: '\u{1F3AF}',
  dribble: '\u{1F3C0}',
  defense: '\u{1F6E1}\uFE0F',
  comprehensive: '\u{1F3BD}',
  mixed: '\u{1F3BD}',
}

export function getTrainingPlanCategoryLabel(category) {
  return TRAINING_PLAN_CATEGORY_LABELS[category] || category || '\u7efc\u5408'
}

export function getTrainingPlanCategoryIcon(category) {
  return TRAINING_PLAN_CATEGORY_ICONS[category] || '\u{1F3AF}'
}

export function parsePlanStages(stagesJson) {
  try {
    return typeof stagesJson === 'string' ? JSON.parse(stagesJson) : (stagesJson || [])
  } catch {
    return []
  }
}

export function normalizePlanTemplate(template = {}) {
  return {
    templateId: template.templateId,
    name: template.name || '',
    description: template.description || '',
    icon: template.coverIcon || getTrainingPlanCategoryIcon(template.category),
    category: template.category || 'comprehensive',
    difficulty: Number(template.difficulty || 1),
    totalDays: Number(template.durationDays || 0),
    joined: Boolean(template.joined),
    currentDay: Number(template.currentDay || 0),
    progressPercent: Number(template.progressPercent || 0),
    progressStatus: template.progressStatus || '',
    stagesJson: template.stagesJson || '[]',
  }
}

export function normalizePlanProgress(progress = {}) {
  return {
    progressId: progress.progressId,
    templateId: progress.templateId,
    name: progress.planName || '',
    icon: progress.coverIcon || getTrainingPlanCategoryIcon(progress.category),
    category: progress.category || 'comprehensive',
    totalDays: Number(progress.durationDays || 0),
    currentDay: Number(progress.currentDay || 0),
    currentStage: Number(progress.currentStage || 0),
    progressPercent: Number(progress.progressPercent || 0),
    completedDayCount: Number(progress.completedDayCount || 0),
    status: progress.status || '',
    startedAt: progress.startedAt || '',
    lastActiveAt: progress.lastActiveAt || '',
    completedDaysJson: progress.completedDaysJson || '{}',
    todayDrills: Array.isArray(progress.todayDrills) ? progress.todayDrills : [],
    nextDayDrills: Array.isArray(progress.nextDayDrills) ? progress.nextDayDrills : [],
    todayTitle: progress.todayTitle || '',
    stagesJson: progress.stagesJson || '[]',
  }
}

import { getTrainingModeLabel } from '../../trainingModeConfig.js'

const categoryColors = { shooting: 'family', dribble: 'business', defense: 'holiday', comprehensive: 'etc', mixed: 'etc' }

export function dayKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function moveDays(date, amount) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount)
}

export function calendarDays(date, view) {
  if (view === 'day') return [date]
  const firstDay = view === 'week' ? date : new Date(date.getFullYear(), date.getMonth(), 1)
  const start = moveDays(firstDay, -firstDay.getDay())
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0)
  const length = view === 'week' ? 7 : Math.ceil((firstDay.getDay() + lastDay.getDate()) / 7) * 7
  return Array.from({ length }, (_, index) => moveDays(start, index))
}

export function calendarEvents(plans) {
  const byDay = new Map()
  for (const plan of plans) {
    let completedDays
    try { completedDays = JSON.parse(plan.completedDaysJson || '{}') } catch { continue }
    for (const [trainingDay, entry] of Object.entries(completedDays || {})) {
      if (!Array.isArray(entry?.drills)) continue
      for (const [index, drill] of entry.drills.entries()) {
        const stamp = /^(\d{4}-\d{2}-\d{2})[ T]([01]\d|2[0-3]):([0-5]\d)/.exec(drill?.completedAt || '')
        if (!stamp) continue
        const [, date, hour, minute] = stamp
        const events = byDay.get(date) || []
        events.push({
          id: `${plan.progressId ?? plan.templateId}-${trainingDay}-${index}`,
          templateId: plan.templateId,
          planName: plan.name,
          trainingDay,
          date,
          title: getTrainingModeLabel(drill.mode),
          time: `${hour}:${minute}`,
          hour: Number(hour),
          minute: Number(minute),
          color: categoryColors[plan.category] || 'etc'
        })
        byDay.set(date, events)
      }
    }
  }
  for (const events of byDay.values()) events.sort((left, right) => left.time.localeCompare(right.time))
  return byDay
}

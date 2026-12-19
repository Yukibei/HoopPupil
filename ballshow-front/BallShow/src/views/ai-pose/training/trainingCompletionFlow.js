import { completeDailyGoal, completePlanDrill } from '@/api/training'

function parsePositiveInt(value) {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

export async function syncTrainingCompletion(recordId, mode, routeQuery = {}) {
  if (!recordId) {
    return {
      goalCompleted: false,
      planCompleted: false,
      messages: [],
    }
  }

  const messages = []
  let goalCompleted = false
  let planCompleted = false

  try {
    await completeDailyGoal({ recordId })
    goalCompleted = true
    messages.push('\u4eca\u65e5\u76ee\u6807\u5df2\u66f4\u65b0')
  } catch {
    // Ignore completion side effects when the primary training record is already saved.
  }

  const templateId = parsePositiveInt(routeQuery.planId)
  const day = parsePositiveInt(routeQuery.day)

  if (templateId && day) {
    try {
      await completePlanDrill(templateId, { day, mode, recordId })
      planCompleted = true
      messages.push(`\u8ba1\u5212 Day ${day} \u5df2\u63a8\u8fdb`)
    } catch {
      // Ignore duplicate or out-of-date plan drill completions.
    }
  }

  return {
    goalCompleted,
    planCompleted,
    messages,
  }
}

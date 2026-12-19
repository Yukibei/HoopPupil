import request from '@/utils/request'

// ─── 训练记录 ────────────────────────────────────────────

/** 保存一次训练记录 */
export function saveTrainingRecord(data) {
  return request({ url: '/training/record', method: 'post', data })
}

/** 查询历史记录（分页） */
export function getTrainingRecords(params) {
  return request({ url: '/training/records', method: 'get', params })
}

/** 各模式最佳记录 */
export function getBestRecords() {
  return request({ url: '/training/best-records', method: 'get' })
}

/** 训练趋势（按天聚合） */
export function getTrainingTrends(params, options = {}) {
  return request({ url: '/training/trends', method: 'get', params, ...options })
}

/** 训练总统计 */
export function getTrainingSummary(options = {}) {
  return request({ url: '/training/stats/summary', method: 'get', ...options })
}

/** 指定月份各模式最佳分数（雷达图月度对比） */
export function getMonthlyBest(params) {
  return request({ url: '/training/monthly-best', method: 'get', params })
}

/** 删除训练记录 */
export function deleteTrainingRecords(recordIds) {
  return request({ url: '/training/record/' + recordIds, method: 'delete' })
}

/** 查询某次训练的投篮明细 */
export function getShotDetails(recordId) {
  return request({ url: '/training/record/' + recordId + '/shots', method: 'get' })
}

// ─── 成就 ─────────────────────────────────────────────────

/** 用户成就列表 */
export function getAchievements() {
  return request({ url: '/training/achievements', method: 'get' })
}

/** 检查并解锁成就（训练结束时调用） */
export function checkAchievements(recordId) {
  return request({ url: '/training/achievements/check', method: 'post', data: { recordId } })
}

// ─── 每日目标 ──────────────────────────────────────────────

/** 获取今日目标 */
export function getDailyGoal() {
  return request({ url: '/training/daily-goal', method: 'get' })
}

/** 标记每日目标完成（幂等，重复调用不弹错误提示） */
export function completeDailyGoal(data) {
  return request({ url: '/training/daily-goal/complete', method: 'post', data, silentError: true })
}

/** 打卡日历 */
export function getDailyGoalCalendar(params) {
  return request({ url: '/training/daily-goal/calendar', method: 'get', params })
}

// ─── 训练计划 ──────────────────────────────────────────────

/** 计划模板列表 */
export function getTrainingPlans(params) {
  return request({ url: '/training/plans', method: 'get', params })
}

/** 计划模板详情 */
export function getTrainingPlan(templateId) {
  return request({ url: '/training/plans/' + templateId, method: 'get' })
}

/** 加入计划 */
export function joinTrainingPlan(templateId) {
  return request({ url: '/training/plans/' + templateId + '/join', method: 'post' })
}

/** 我的进行中计划列表 */
export function getMyActivePlans() {
  return request({ url: '/training/plans/my-plans', method: 'get' })
}

/** 我的计划进度 */
export function getPlanProgress(templateId) {
  return request({ url: '/training/plans/' + templateId + '/progress', method: 'get' })
}

/** 今日训练任务 */
export function getPlanTodayDrills(templateId) {
  return request({ url: '/training/plans/' + templateId + '/today', method: 'get' })
}

/** 完成某项训练 */
export function completePlanDrill(templateId, data) {
  return request({ url: '/training/plans/' + templateId + '/complete-drill', method: 'post', data })
}

/** 暂停计划 */
export function pausePlan(templateId) {
  return request({ url: '/training/plans/' + templateId + '/pause', method: 'post' })
}

/** 放弃计划 */
export function abandonPlan(templateId) {
  return request({ url: '/training/plans/' + templateId + '/abandon', method: 'post' })
}

// ─── Battle 对战 ──────────────────────────────────────────

/** 发起挑战 */
export function createChallenge(data) {
  return request({ url: '/training/challenge', method: 'post', data })
}

/** 接受挑战 */
export function acceptChallenge(id) {
  return request({ url: '/training/challenge/' + id + '/accept', method: 'post' })
}

/** 提交应战成绩 */
export function completeChallenge(id, data) {
  return request({ url: '/training/challenge/' + id + '/complete', method: 'post', data })
}

/** 查询挑战详情 */
export function getChallenge(id) {
  return request({ url: '/training/challenge/' + id, method: 'get' })
}

/** 我的挑战列表 */
export function getMyChallenges(params) {
  return request({ url: '/training/challenges', method: 'get', params })
}

/** 对战结果 */
export function getChallengeResult(id) {
  return request({ url: '/training/challenge/' + id + '/result', method: 'get' })
}

/** 取消挑战 */
export function cancelChallenge(id) {
  return request({ url: '/training/challenge/' + id, method: 'delete' })
}

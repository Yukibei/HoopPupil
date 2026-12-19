import { readFileSync } from 'node:fs'
import {
  buildPoseTrainingPlanView,
  buildWeeklyPlanTrack,
  resolveTrainingPlanModeTarget
} from '../../src/pages/ai/pose/training/plan/trainingPlanView.ts'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const assertTruthy = (value: unknown, message: string) => {
  if (!value) {
    throw new Error(message)
  }
}

const run = () => {
  const routesContent = readFileSync(new URL('../../src/utils/pageRoutes.ts', import.meta.url), 'utf8')
  assertEqual(
    routesContent.includes("poseTrainingPlan: '/pages/ai/pose/training/plan/index'"),
    true,
    'page routes should expose training plan page'
  )
  assertEqual(
    routesContent.includes("poseTrainingRecords: '/pages/ai/pose/training/records/index'"),
    true,
    'page routes should expose training records page'
  )

  const pageContent = readFileSync(new URL('../../src/pages/ai/pose/training/plan/index.vue', import.meta.url), 'utf8')
  assertEqual(
    pageContent.includes('class="pose-training-plan-page"'),
    true,
    'plan page should expose page shell class'
  )
  assertEqual(
    pageContent.includes('class="plan-stage-card"'),
    true,
    'plan page should expose stage card class'
  )

  const planView = buildPoseTrainingPlanView({
    mode: 'shooting_form',
    difficulty: 2,
    streakDays: 4,
    attemptCount: 3,
    bestScore: 84,
    completedCount: 1
  })

  assertEqual(planView.heroTitle, '今日训练计划', 'plan view should expose hero title')
  assertEqual(planView.planTitle, '投篮训练 · 中等强度', 'plan view should expose plan title')
  assertEqual(planView.summaryCards[0]?.value, '4 天', 'plan view should expose streak summary')
  assertEqual(planView.stageCards[1]?.title, '核心训练', 'plan view should expose core stage')
  assertEqual(planView.primaryAction.route, '/pages/ai/pose/training/index', 'primary action should start training review page')
  assertEqual(planView.secondaryAction.route, '/pages/ai/pose/training/records/index', 'secondary action should lead to records page')
  assertEqual(planView.weeklyTrack[3]?.active, true, 'weekly plan track should mark current day active')

  const target = resolveTrainingPlanModeTarget('defense_slide')
  assertEqual(target, '防守', 'plan mode target should map defense mode label')

  const weeklyTrack = buildWeeklyPlanTrack(2)
  assertEqual(weeklyTrack.length, 7, 'weekly plan track should expose seven days')
  assertEqual(weeklyTrack[0]?.completed, true, 'weekly plan track should mark earlier days completed')

  console.log('Pose training plan tests passed.')
}

run()

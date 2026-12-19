import { readFileSync } from 'node:fs'
import {
  LIVE_TRAINING_MODES,
  modeRequiresBallTracking,
  modeRequiresRemoteShot,
  modeUsesShotTracking
} from '../../src/pages/ai/pose/live-training/liveTrainingModes.ts'
import {
  buildTrainingWsCandidates,
  buildTrainingWsUrl,
  looksLikeDevServerHost
} from '../../src/pages/ai/pose/live-training/trainingSocketFactory.ts'
import {
  applyShotEvent,
  applyTrainingFrame,
  createLiveTrainingUiState,
  decorateTrainingTargets,
  getDefaultTrainingCoachLabel,
  getInitialTrainingState,
  getModeBallLabel,
  syncTrainingModeState,
  type LiveTrainingUiState
} from '../../src/pages/ai/pose/live-training/liveTrainingOrchestrator.ts'
import { calcFreeThrowScore, calcSpotShootingScore } from '../../src/pages/ai/pose/live-training/liveTrainingShotScoring.ts'
import { createDynamicDribbleTargetQueue } from '../../src/pages/ai/pose/live-training/dribbleTouchTargets.ts'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const assertDeepEqual = (actual: unknown, expected: unknown, message: string) => {
  const actualJson = JSON.stringify(actual)
  const expectedJson = JSON.stringify(expected)
  if (actualJson !== expectedJson) {
    throw new Error(`${message}: expected ${expectedJson}, received ${actualJson}`)
  }
}

const createUiState = (overrides: Partial<LiveTrainingUiState> = {}): LiveTrainingUiState => ({
  isRunning: false,
  selectedMode: 'dribble_touch',
  score: 0,
  accuracy: 0,
  streak: 0,
  bestStreak: 0,
  shotAttempts: 0,
  shotsMade: 0,
  shotPercentage: 0,
  elapsedSeconds: 0,
  phaseLabel: '待开始',
  coachLabel: getDefaultTrainingCoachLabel(),
  ...overrides
})

const run = () => {
  const pageContent = readFileSync(new URL('../../src/pages/ai/pose/live-training/index.vue', import.meta.url), 'utf8')

  assertEqual(pageContent.includes('const headerBackUrl = AI_PAGE_ROUTES.center'), true, 'live training page should resolve header back url in script scope')
  assertEqual(pageContent.includes(':back-url="headerBackUrl"'), true, 'live training page should bind header back url via local constant')
  assertEqual(pageContent.includes(':back-url="AI_PAGE_ROUTES.center"'), false, 'live training page should avoid direct route object dereference in template')
  assertEqual(pageContent.includes('class="live-training-screen"'), true, 'live training page should expose page shell')
  assertEqual(pageContent.includes("<style scoped lang=\"scss\">\n@import './index.scss';\n</style>"), true, 'live training page should inline-import its scss so app builds keep the training shell styled')
  assertEqual(pageContent.includes('<style scoped src="./index.scss"'), false, 'live training page should avoid external style src that can drop styles in app builds')
  assertEqual(pageContent.includes('<AppPageHeader v-if="!isExpanded" subtitle="实战训练"'), true, 'live training page should use shared app page header')
  assertEqual(pageContent.includes('class="training-stage-card"'), true, 'live training page should expose camera stage card')
  assertEqual(pageContent.includes('class="training-mode-strip-shell"'), true, 'live training page should render integrated selector shell')
  assertEqual(pageContent.includes('class="training-mode-strip__hint"'), true, 'live training page should render selector hint copy')
  assertEqual(pageContent.includes('左右滑动或点击切换'), true, 'selector hint should describe swipe and tap switching')
  assertEqual(pageContent.includes('class="training-mode-strip__summary"'), true, 'live training page should render current mode summary')
  assertEqual(pageContent.includes('selectedModeMeta.value.description'), true, 'live training page should bind selected mode description summary')
  assertEqual(pageContent.includes(':scroll-into-view="modeScrollTarget"'), true, 'live training page should keep active mode pill visible')
  assertEqual(pageContent.includes('@scroll="handleModeStripScroll"'), true, 'mode strip should react to actual scroll position')
  assertEqual(pageContent.includes('uni.createSelectorQuery().in(pageInstance)'), true, 'mode fade state should query actual strip geometry')
  assertEqual(pageContent.includes("'training-mode-pill--disabled': (isRunning && item.key !== selectedMode) || (isAppPlusRuntime && !isAppModeEnabled(item.key))"), true, 'inactive or app-unsupported pills should weaken while training')
  assertEqual(pageContent.includes('v-if="showModeFadeLeft"'), true, 'left fade should depend on actual scroll state')
  assertEqual(pageContent.includes('v-if="showModeFadeRight"'), true, 'right fade should depend on actual scroll state')
  assertEqual(LIVE_TRAINING_MODES.length, 6, 'live training should expose six modes like web')
  assertEqual(LIVE_TRAINING_MODES[0]?.key, 'dribble_touch', 'live training mode order should match web')
  assertEqual(LIVE_TRAINING_MODES[5]?.key, 'crossover_drill', 'live training should include crossover drill')
  assertEqual(pageContent.includes('class="training-status-strip__item training-status-strip__item--mode"'), true, 'status strip should render three horizontal items')
  assertEqual(pageContent.includes('training-stage-card__status-badge'), true, 'live training stage should render compact phase badge in the top-left corner')
  assertEqual(pageContent.includes("<view v-if=\"!isRunning\" class=\"training-stage-card__status-badge\">"), true, 'stage should hide the top-left status badge while training is running')
  assertEqual(pageContent.includes('ref="videoHostRef" class="training-stage-card__media-layer"'), true, 'live training should expose passive video host layer')
  assertEqual(pageContent.includes('<view v-show="isRunning || isStarting" ref="videoHostRef" class="training-stage-card__media-layer"></view>'), true, 'video host should expose the h5 media layer while training')
  assertEqual(pageContent.includes('training-start-sheet-mask'), true, 'live training should render custom start prompt overlay instead of system modal')
  assertEqual(pageContent.includes('建议横屏放大后再训练'), true, 'custom start prompt should explain fullscreen recommendation in-page')
  assertEqual(pageContent.includes('confirmExpandedTraining'), true, 'custom start prompt should expose expand confirmation handler')
  assertEqual(pageContent.includes('dismissStartPrompt'), true, 'custom start prompt should expose dismiss handler')
  assertEqual(pageContent.includes('class="training-recent-card__badge"'), true, 'recent result card should render centered status badge')
  assertEqual(pageContent.includes('class="training-targets-strip"'), false, 'running stage should no longer render target strip over video')
  assertEqual(pageContent.includes("{{ isExpanded ? '退出全屏' : '横屏放大' }}"), true, 'stage should expose fullscreen toggle copy')
  assertEqual(pageContent.includes("{{ isMirrored ? '前置镜像' : '后置视角' }}"), false, 'stage should no longer expose mirror toggle once canvas handles projection itself')
  assertEqual(pageContent.includes('横屏放大'), true, 'page should prompt users to expand horizontally for live training')
  assertEqual(pageContent.includes('v-for="item in trainingHudStats"'), true, 'running state should render runtime hud metrics')
  assertEqual(pageContent.includes('v-for="item in modeSpecificMetrics"'), true, 'page should render mode specific metrics')
  assertEqual(pageContent.includes('v-if="shotBreakdownRows.length && hasResolvedShotStats"'), true, 'shot modes should expose score breakdown board only when resolved shot stats exist')
  assertEqual(pageContent.includes('v-if="trainingSummary"'), true, 'page should expose training summary sheet after stop')
  assertEqual(pageContent.includes('训练结束'), true, 'summary sheet should render end-of-session title')
  assertEqual(pageContent.includes('liveMomentum && isRunning'), true, 'running stage should expose momentum feedback card')
  assertEqual(pageContent.includes('class="training-stage-debug-bar"'), false, 'stage should no longer render debug bar over video')
  assertEqual(pageContent.includes('class="training-stage-ball-box"'), false, 'stage should not render duplicate basketball box dom overlay')
  assertEqual(pageContent.includes('class="training-stage-tracking-point"'), false, 'stage should not render duplicate tracking point dom overlay')
  assertEqual(pageContent.includes('resolveTargetPointStyle(target)'), false, 'stage target points should no longer rely on duplicated dom overlay positioning')
  assertEqual(pageContent.includes('const recentBoardTitle = computed(() => {'), true, 'recent card title should vary by mode')
  assertEqual(pageContent.includes('class="training-stage-card__menu"'), false, 'stage hud should not render redundant menu button')
  assertEqual(pageContent.includes('class="training-bottom-nav"'), false, 'live training subpage should not render bottom nav')
  assertEqual(pageContent.includes('@tap="!isRunning && isAppModeEnabled(item.key) && selectMode(item.key)"'), true, 'mode switch should be blocked while running or app-unsupported')
  assertEqual(pageContent.includes(":class=\"{ 'training-action-bar__button--pending': isStarting }\""), true, 'start button should expose pending visual state while connecting camera')
  assertEqual(pageContent.includes('关闭结果'), true, 'summary sheet should expose close result action')
  assertEqual(pageContent.includes('再来一轮'), true, 'summary sheet should expose restart action')

  assertEqual(modeRequiresBallTracking('dribble_touch'), true, 'dribble mode should require ball tracking')
  assertEqual(modeRequiresBallTracking('crossover_drill'), true, 'crossover mode should require ball tracking')
  assertEqual(modeRequiresBallTracking('spot_shooting'), true, 'spot shooting should require ball tracking for real shot feedback')
  assertEqual(modeUsesShotTracking('spot_shooting'), true, 'spot shooting should remain a shot tracking mode')
  assertEqual(modeRequiresRemoteShot('spot_shooting'), false, 'spot shooting should not require the remote shot pipeline')
  assertEqual(modeRequiresRemoteShot('free_throw'), false, 'free throw should not require the remote shot pipeline')

  assertEqual(looksLikeDevServerHost({ origin: 'http://127.0.0.1:5174', protocol: 'http:', host: '127.0.0.1:5174', hostname: '127.0.0.1' }), true, 'vite dev host should be recognized as dev server')
  assertEqual(looksLikeDevServerHost({ origin: 'https://api.hooppupil.me', protocol: 'https:', host: 'api.hooppupil.me', hostname: 'api.hooppupil.me' }), false, 'production api host should not be treated as dev server')
  assertEqual(
    buildTrainingWsUrl('https://api.hooppupil.me/training/ws', { origin: 'https://api.hooppupil.me', protocol: 'https:', host: 'api.hooppupil.me', hostname: 'api.hooppupil.me' }),
    'wss://api.hooppupil.me/training/ball/ws',
    'http training endpoint should convert to ball websocket endpoint'
  )

  assertDeepEqual(
    buildTrainingWsCandidates(
      { origin: 'http://127.0.0.1:5174', protocol: 'http:', host: '127.0.0.1:5174', hostname: '127.0.0.1' },
      { VITE_API_BASE_URL: '/dev-api', VITE_APP_TRAINING_WS_URL: 'ws://10.0.0.8:8000/training/ball/ws' }
    ),
    [
      'ws://10.0.0.8:8000/training/ball/ws',
      'ws://127.0.0.1:5174/training/ball/ws',
      'ws://127.0.0.1:8000/training/ball/ws'
    ],
    'dev candidates should prioritize explicit training websocket, then local proxy, before localhost fallback'
  )

  assertDeepEqual(
    buildTrainingWsCandidates(
      { origin: 'http://127.0.0.1:5174', protocol: 'http:', host: '127.0.0.1:5174', hostname: '127.0.0.1' },
      { VITE_API_BASE_URL: '/dev-api' }
    ),
    [
      'ws://127.0.0.1:5174/training/ball/ws',
      'ws://127.0.0.1:8000/training/ball/ws'
    ],
    'dev candidates should still include proxied training websocket when no explicit websocket env is provided'
  )

  assertDeepEqual(
    buildTrainingWsCandidates(
      { origin: 'https://api.hooppupil.me', protocol: 'https:', host: 'api.hooppupil.me', hostname: 'api.hooppupil.me' },
      { VITE_API_BASE_URL: 'https://api.hooppupil.me' }
    ),
    [
      'wss://api.hooppupil.me/training/ball/ws',
      'ws://localhost:8000/training/ball/ws',
      'ws://127.0.0.1:8000/training/ball/ws'
    ],
    'production candidates should prioritize stable api websocket before local detector fallbacks'
  )

  const ballTrackingContent = readFileSync(new URL('../../src/pages/ai/pose/live-training/useRemoteBallTracking.ts', import.meta.url), 'utf8')
  assertEqual(ballTrackingContent.includes('const CONNECT_TIMEOUT_MS = 6000'), true, 'ball tracking websocket timeout should cover slow local detector warmup')

  const pageLogicContent = readFileSync(new URL('../../src/pages/ai/pose/live-training/useLivePoseTrainingPage.ts', import.meta.url), 'utf8')
  assertEqual(pageLogicContent.includes("const selectedMode = ref<LiveTrainingModeKey>('dribble_touch')"), true, 'live training should default to dribble touch on mobile app and h5')
  assertEqual(pageLogicContent.includes("isAppPlusRuntime ? 'shooting_form' : 'dribble_touch'"), false, 'live training should not default app runtime to shooting form')
  assertEqual(pageLogicContent.includes('resolveDribbleControlFallback'), true, 'dribble touch should keep the control-hand helper visible when ball tracking is absent')
  assertEqual(
    pageLogicContent.includes('point: null') && pageLogicContent.includes('box: null') && pageLogicContent.includes('no-real-ball-point'),
    true,
    'dribble touch should not score or draw a fake basketball from the hand fallback'
  )
  assertEqual(pageLogicContent.includes('handBox: currentHandBox.value'), true, 'live training overlay state should expose the control hand box')
  const poseDetectionContent = readFileSync(new URL('../../src/pages/ai/pose/live-training/trainingPoseDetection.ts', import.meta.url), 'utf8')
  assertEqual(poseDetectionContent.includes('resolveLandmarkConfidence'), true, 'pose detection should normalize landmark confidence before filtering keypoints')
  assertEqual(poseDetectionContent.includes('typeof landmark.presence === \'number\''), true, 'pose detection should accept MediaPipe presence when visibility is absent')
  assertEqual(poseDetectionContent.includes('Number.isFinite(landmark.x) && Number.isFinite(landmark.y) ? 1 : 0'), true, 'pose detection should keep valid coordinate-only landmarks visible')
  assertEqual(poseDetectionContent.includes('const FLICKER_HOLD_MS = 250'), true, 'pose detection should hold the last reliable keypoints briefly when detector output flickers')
  assertEqual(poseDetectionContent.includes("console.log('[FLICKER] reuse-last-keypoints'"), true, 'pose detection should log each browser pose reuse for flicker diagnosis')
  assertEqual(poseDetectionContent.includes('mergeLowConfidenceKeypoints(rawKeypoints)'), true, 'pose detection should reuse individual previous keypoints when only one point drops below confidence')
  const bridgeContent = readFileSync(new URL('../../src/pages/ai/pose/live-training/_components/AppPoseRenderBridge.vue', import.meta.url), 'utf8')
  assertEqual(bridgeContent.includes('resolveLandmarkConfidence(landmark)'), true, 'renderjs bridge should use normalized landmark confidence for App pose results')
  const browserFrameSourceContent = readFileSync(new URL('../../src/pages/ai/pose/live-training/createBrowserTrainingFrameSource.ts', import.meta.url), 'utf8')
  assertEqual(browserFrameSourceContent.includes("video.style.objectFit = 'cover'"), true, 'live training video should use cover to fill the entire preview stage')
  assertEqual(browserFrameSourceContent.includes("video.style.opacity = '0'"), true, 'h5 live training should hide the raw video layer and keep a single canvas-composited preview')
  assertEqual(browserFrameSourceContent.includes("video.style.visibility = 'hidden'"), true, 'raw preview element should stay hidden to avoid duplicate mirrored screens')
  assertEqual(pageLogicContent.includes('const toggleMirrorMode = () => {'), false, 'live training page should stop toggling a second mirror layer in h5 preview')

  assertDeepEqual(
    getInitialTrainingState('spot_shooting'),
    {
      phaseLabel: '待开始',
      coachLabel: '选好模式后开启摄像头，系统会开始实时动作跟踪。',
      targetHint: '目标：对准固定篮筐位，持续完成稳定定点投篮。',
      activeTargetId: 1,
      targetCursor: 0,
      dynamicTarget: null,
      ballServiceStatus: 'idle',
      score: 0,
      accuracy: 0,
      reps: 0,
      streak: 0,
      bestStreak: 0,
      elapsedSeconds: 0,
      shotAttempts: 0,
      shotsMade: 0,
      shotPercentage: 0,
      poseDebugMessage: '等待姿态模型',
      targetStatuses: { 1: 'active' },
      targetStartedAt: 0,
      targetDurationMs: 0,
      targetExpiresAt: 0,
      targetTimeLeftMs: 0,
      challengeDurationMs: 0,
      challengeStartedAt: 0,
      challengeExpiresAt: 0,
      challengeTimeLeftMs: 0,
      challengeCompleted: false,
      lastHitFeedback: null,
      progressionType: 'shot_event_anchor',
      lastResolvedTargetId: null,
      lastResolvedAt: 0,
      lastShotOutcome: null,
      lastShotEventId: null
    },
    'orchestrator should expose deterministic initial state for shot modes'
  )

  assertEqual(getModeBallLabel('spot_shooting', 'online', true, true), '篮球已识别', 'shot modes should report recognized basketball once online')
  assertEqual(getModeBallLabel('spot_shooting', 'connecting', false, false), '投篮链路连接中', 'shot modes should expose shot pipeline connection status')
  assertEqual(getModeBallLabel('defense_slide', 'idle', false, false), '本模式不启用', 'defense mode should still avoid ball tracking dependency')

  assertDeepEqual(
    createLiveTrainingUiState(createUiState({ selectedMode: 'spot_shooting', isRunning: true, shotAttempts: 12, shotsMade: 7, shotPercentage: 58, score: 88, accuracy: 41, reps: 0, elapsedSeconds: 36, phaseLabel: '定点出手' })),
    {
      heroMetrics: [
        { key: 'duration', label: '训练时长', value: '36s', hint: '定点投篮' },
        { key: 'attempts', label: '出手次数', value: '12', hint: '命中 7 球' },
        { key: 'shotPct', label: '命中率', value: '58%', hint: '命中 7/12' }
      ],
      performanceCards: [
        { key: 'score', label: '训练得分', value: '88', hint: '综合动作与评分结果' },
        { key: 'accuracy', label: '识别稳定度', value: '41%', hint: '骨架关键点平均置信度' },
        { key: 'shotPct', label: '命中率', value: '58%', hint: '命中 7/12' }
      ],
      trainingHudStats: [
        { key: 'score', label: '得分', value: '88' },
        { key: 'shotPct', label: '命中率', value: '58%' },
        { key: 'timer', label: '时间', value: '36s' }
      ]
    },
    'orchestrator should centralize live shot UI derivations'
  )

  assertDeepEqual(
    syncTrainingModeState(getInitialTrainingState('dribble_touch'), 'crossover_drill'),
    {
      phaseLabel: '待开始',
      coachLabel: '选好模式后开启摄像头，系统会开始实时动作跟踪。',
      targetHint: '目标：完成左右手之间的快速变向并保持球路连续。',
      activeTargetId: 1,
      targetCursor: 0,
      dynamicTarget: null,
      ballServiceStatus: 'idle',
      score: 0,
      accuracy: 0,
      reps: 0,
      streak: 0,
      bestStreak: 0,
      elapsedSeconds: 0,
      shotAttempts: 0,
      shotsMade: 0,
      shotPercentage: 0,
      poseDebugMessage: '等待姿态模型',
      targetStatuses: { 1: 'active', 2: 'pending', 3: 'pending', 4: 'pending', 5: 'pending' },
      targetStartedAt: 0,
      targetDurationMs: 2200,
      targetExpiresAt: 0,
      targetTimeLeftMs: 2200,
      challengeDurationMs: 0,
      challengeStartedAt: 0,
      challengeExpiresAt: 0,
      challengeTimeLeftMs: 0,
      challengeCompleted: false,
      lastHitFeedback: null,
      progressionType: 'ordered_targets',
      lastResolvedTargetId: null,
      lastResolvedAt: 0,
      lastShotOutcome: null,
      lastShotEventId: null
    },
    'mode switch should re-sync training state from orchestrator defaults'
  )

  const dribbleStateWithoutHit = applyTrainingFrame('dribble_touch', getInitialTrainingState('dribble_touch'), {
    trackingPoint: null,
    repIncrement: false,
    phaseLabel: '等待篮球入镜',
    coachLabel: '继续找球',
    targetHint: '沿顺序命中触点',
    score: 72,
    now: 900
  })
  assertEqual(dribbleStateWithoutHit.score, 0, 'dribble mode should not overwrite cumulative score with per-frame confidence before any hit')

  const initialDribbleTargets = createDynamicDribbleTargetQueue(0)
  const firstDribbleTarget = initialDribbleTargets[0]
  if (!firstDribbleTarget) {
    throw new Error('dribble touch should provide an initial active target')
  }

  const dribbleStateAfterFirstHit = applyTrainingFrame('dribble_touch', getInitialTrainingState('dribble_touch'), {
    trackingPoint: null,
    ballBox: {
      x: firstDribbleTarget.x - 0.04,
      y: firstDribbleTarget.y - 0.04,
      w: 0.08,
      h: 0.08
    },
    repIncrement: false,
    phaseLabel: '右侧低点',
    coachLabel: '继续推进',
    targetHint: '沿顺序命中触点',
    score: 72,
    now: 1000
  })
  assertEqual(dribbleStateAfterFirstHit.score, 8, 'dribble mode should gain score when the basketball hits the active target')
  assertEqual(dribbleStateAfterFirstHit.reps, 1, 'single target hit should increment hit count for ordered target modes')
  assertEqual(dribbleStateAfterFirstHit.targetCursor, 1, 'ordered target modes should advance cursor after hit')
  assertEqual(decorateTrainingTargets('dribble_touch', dribbleStateAfterFirstHit)[1]?.side, 'right', 'dribble touch should refresh to the opposite-side target after a hit')
  assertEqual(dribbleStateAfterFirstHit.streak, 1, 'ordered target modes should increment streak on every target hit')
  assertEqual(dribbleStateAfterFirstHit.lastHitFeedback?.scoreDelta, 8, 'dribble hits should expose score feedback for the shell overlay')
  assertDeepEqual(
    decorateTrainingTargets('dribble_touch', dribbleStateAfterFirstHit).map((item) => item.status),
    ['pending', 'active', 'pending', 'pending'],
    'dribble touch should expose a visible ordered queue after refreshing the active target'
  )
  assertDeepEqual(
    decorateTrainingTargets('dribble_touch', dribbleStateAfterFirstHit).map((item) => item.id),
    [1, 2, 3, 4],
    'dribble touch should keep fixed visible labels after a hit'
  )
  assertDeepEqual(
    decorateTrainingTargets('dribble_touch', getInitialTrainingState('dribble_touch')).map((item) => `${item.id}:${item.status}:${item.side}:${item.x},${item.y}`),
    ['1:active:left:0.187,0.821', '2:pending:right:0.798,0.558', '3:pending:left:0.237,0.553', '4:pending:right:0.841,0.749'],
    'dribble touch initial queue should start at 1 and alternate left/right high-low positions'
  )

  const dribbleStateAfterSecondHit = applyTrainingFrame('dribble_touch', {
    ...getInitialTrainingState('dribble_touch'),
    score: 18,
    targetCursor: 1,
    activeTargetId: 2,
    dynamicTarget: { id: 2, x: 0.795, y: 0.558, label: '右侧高触点', side: 'right', height: 'high', badgePlacement: 'right-high', status: 'active' },
    targetStatuses: { 1: 'pending', 2: 'active', 3: 'pending', 4: 'pending' },
    streak: 1,
    bestStreak: 1
  }, {
    trackingPoint: null,
    ballBox: {
      x: 0.758,
      y: 0.518,
      w: 0.08,
      h: 0.08
    },
    repIncrement: false,
    phaseLabel: '左侧低点',
    coachLabel: '完成轮次',
    targetHint: '沿顺序命中触点',
    score: 80,
    now: 1600
  })
  assertEqual(dribbleStateAfterSecondHit.score, 26, 'dribble mode should keep cumulative score after each target hit')
  assertEqual(dribbleStateAfterSecondHit.reps, 1, 'ordered target modes should increment reps after a target hit')
  assertEqual(dribbleStateAfterSecondHit.targetCursor, 2, 'dribble touch should keep generating new targets instead of resetting a fixed round')
  assertEqual(decorateTrainingTargets('dribble_touch', dribbleStateAfterSecondHit)[2]?.side, 'left', 'dribble touch should alternate sides after every target refresh')
  assertEqual(dribbleStateAfterSecondHit.streak, 2, 'ordered target modes should increment streak on consecutive hits')

  const dribbleStateAfterTimeout = applyTrainingFrame('dribble_touch', {
    ...getInitialTrainingState('dribble_touch'),
    targetStartedAt: 1000,
    targetExpiresAt: 3200,
    targetTimeLeftMs: 0
  }, {
    trackingPoint: null,
    repIncrement: false,
    targetTimedOut: true,
    phaseLabel: '等待篮球入镜',
    coachLabel: '目标超时刷新',
    targetHint: '沿顺序命中触点',
    score: 72,
    now: 3400
  })
  assertEqual(dribbleStateAfterTimeout.score, 0, 'timed-out dribble target should refresh without awarding score')
  assertEqual(dribbleStateAfterTimeout.targetCursor, 0, 'timed-out dribble target should wait for a real hit')
  assertEqual(decorateTrainingTargets('dribble_touch', dribbleStateAfterTimeout)[0]?.id, 1, 'timed-out dribble target should stay visible until hit')
  assertEqual(dribbleStateAfterTimeout.streak, 0, 'timed-out dribble target should reset streak')

  const shootingFormStateAfterRepIncrement = applyTrainingFrame('shooting_form', getInitialTrainingState('shooting_form'), {
    trackingPoint: null,
    repIncrement: true,
    phaseLabel: '出手窗口',
    coachLabel: '完成一轮动作',
    targetHint: '完成投篮动作流',
    score: 86,
    now: 1800
  })
  assertEqual(shootingFormStateAfterRepIncrement.reps, 1, 'shooting flow should increment reps from repIncrement')
  assertEqual(shootingFormStateAfterRepIncrement.targetCursor, 0, 'shooting flow should not depend on target cursor progression')

  const spotStateAfterSpatialHit = applyTrainingFrame('spot_shooting', getInitialTrainingState('spot_shooting'), {
    trackingPoint: { x: 0.5, y: 0.24 },
    repIncrement: true,
    phaseLabel: '定点出手',
    coachLabel: '等待结果',
    targetHint: '锁定篮筐',
    score: 88,
    now: 2000
  })
  assertEqual(spotStateAfterSpatialHit.shotAttempts, 0, 'shot modes should not infer attempts from frame progression')
  assertEqual(spotStateAfterSpatialHit.reps, 0, 'shot modes should not use fixed target hit to increment reps')
  assertDeepEqual(
    decorateTrainingTargets('spot_shooting', spotStateAfterSpatialHit).map((item) => item.status),
    ['active'],
    'shot anchor target should stay active until a shot event arrives'
  )

  const spotStateAfterShotEvent = applyShotEvent('spot_shooting', getInitialTrainingState('spot_shooting'), {
    shotId: 'spot-1',
    result: 'make',
    zone: 'three_point',
    arcHeight: 0.72,
    releasePointY: 0.31,
    now: 2300
  })
  assertEqual(spotStateAfterShotEvent.shotAttempts, 1, 'shot events should increment attempts for spot shooting')
  assertEqual(spotStateAfterShotEvent.shotsMade, 1, 'make event should increment made count for spot shooting')
  assertEqual(spotStateAfterShotEvent.shotPercentage, 100, 'shot percentage should derive from attempts and makes')
  assertEqual(spotStateAfterShotEvent.lastShotEventId, 'spot-1', 'shot modes should store last processed shot event id for de-duplication')
  assertDeepEqual(
    decorateTrainingTargets('spot_shooting', spotStateAfterShotEvent).map((item) => item.status),
    ['hit'],
    'spot shooting target should flash hit state after make event'
  )

  const spotStateAfterDuplicate = applyShotEvent('spot_shooting', spotStateAfterShotEvent, {
    shotId: 'spot-1',
    result: 'make',
    zone: 'three_point',
    now: 2400
  })
  assertEqual(spotStateAfterDuplicate.shotAttempts, 1, 'duplicate shot events should be ignored')

  const freeThrowStateAfterMiss = applyShotEvent('free_throw', {
    ...getInitialTrainingState('free_throw'),
    streak: 3,
    bestStreak: 3,
    shotAttempts: 3,
    shotsMade: 2,
    shotPercentage: 67
  }, {
    shotId: 'ft-2',
    result: 'miss',
    arcHeight: 0.64,
    releasePointY: 0.28,
    now: 2600
  })
  assertEqual(freeThrowStateAfterMiss.shotAttempts, 4, 'free throw miss should still count as an attempt')
  assertEqual(freeThrowStateAfterMiss.shotsMade, 2, 'free throw miss should not increment made count')
  assertEqual(freeThrowStateAfterMiss.streak, 0, 'free throw miss should reset streak')
  assertDeepEqual(
    decorateTrainingTargets('free_throw', freeThrowStateAfterMiss).map((item) => item.status),
    ['completed'],
    'free throw target should flash completed state after miss event'
  )

  assertDeepEqual(
    calcSpotShootingScore([]),
    { score: 0, breakdown: { hitRate: 0, zoneCompletion: 0, heatmapCoverage: 0, zonesAttempted: 0, zonesMade: 0 } },
    'spot scoring should return zero breakdown for empty shots'
  )
  assertEqual(
    calcSpotShootingScore([
      { make: true, zone: 'three_point' },
      { make: true, zone: 'corner_three' },
      { make: false, zone: 'paint' }
    ]).breakdown.zonesAttempted,
    3,
    'spot scoring should count distinct attempted zones'
  )
  assertEqual(
    calcFreeThrowScore([
      { make: true, arcHeight: 0.7, releasePointY: 0.31 },
      { make: true, arcHeight: 0.71, releasePointY: 0.32 },
      { make: false, arcHeight: 0.69, releasePointY: 0.3 },
      { make: true, arcHeight: 0.7, releasePointY: 0.31 }
    ]).breakdown.longestStreak,
    2,
    'free throw scoring should calculate longest streak'
  )

  const modesContent = readFileSync(new URL('../../src/pages/ai/pose/live-training/liveTrainingModes.ts', import.meta.url), 'utf8')
  assertEqual(modesContent.includes('const resolveHeadTopBoundary = (keypointMap: KeypointMap) => {'), true, 'dribble snapshot should compute a head boundary to reject false ball detections on the face')
  assertEqual(modesContent.includes('rawTrackingPoint.y <= headTop + 0.04'), true, 'dribble snapshot should only accept ball detections below the face area')

  const canvasContent = readFileSync(new URL('../../src/pages/ai/pose/live-training/trainingCanvas.ts', import.meta.url), 'utf8')
  assertEqual(canvasContent.includes('drawWidth: width'), true, 'training canvas should project overlays across the filled preview stage')
  assertEqual(canvasContent.includes('drawDribbleTargets'), true, 'training canvas should expose a dedicated dribble drawer')
  assertEqual(canvasContent.includes("dribble: drawDribbleTargets"), true, 'dribble mode should use dedicated dribble target drawer')
  assertEqual(canvasContent.includes('resolveDribbleBadgeCenter'), false, 'dribble target numbers should sit on the actual target point instead of an offset badge')
  assertEqual(canvasContent.includes('const directionToCenter = point.x < width / 2 ? 1 : -1'), false, 'dribble target rendering should not offset badges toward screen center')
  assertEqual(canvasContent.includes('context.fillText(String(target.id), point.x, point.y + 1)'), true, 'dribble target id should be drawn at the touch point')
  assertEqual(canvasContent.includes('const badgeRadius = target.height === \'high\' ? 46 : 52'), false, 'dribble badge should no longer use oversized radii')
  assertEqual(canvasContent.includes("context.fillStyle = isActive ? 'rgba(253, 224, 71, 1)' : 'rgba(250, 204, 21, 0.98)'"), false, 'dribble mode should no longer render every target with the previous full-strength yellow fill')
  assertEqual(canvasContent.includes("gradient.addColorStop(0, 'rgba(249, 115, 22, 0.98)')"), false, 'dribble targets should avoid gradient badge styling that looks detached from the touch point')
  assertEqual(canvasContent.includes('context.fillText(target.label, badgeCenter.x, badgeCenter.y + badgeRadius + 24)'), false, 'dribble mode should stop placing label with a fixed oversized offset')
  assertEqual(canvasContent.includes('resetTrainingOverlayState'), true, 'training canvas should expose overlay reset helper')
  assertEqual(canvasContent.includes('smoothKeypointMap'), true, 'training canvas should smooth keypoints like web canvas')
  assertEqual(canvasContent.includes('const FLICKER_HOLD_MS = 250'), true, 'training canvas should keep drawing the last reliable pose during short weak-frame gaps')
  assertEqual(canvasContent.includes("console.log('[FLICKER] reuse-last-keypoints'"), true, 'training canvas should log pose reuse so real-device flicker ratio can be counted')
  assertEqual(canvasContent.includes('resolveFlickerSafeKeypoints(options.keypoints, now)'), true, 'training canvas should guard keypoints before clearing and redrawing the overlay')
  assertEqual(canvasContent.includes('drawOverlayHud'), true, 'training canvas should render overlay hud with runtime labels')
  assertEqual(canvasContent.includes('const stageScale = Math.min(width / 390, height / 320)'), true, 'dribble overlay sizing should scale with current preview stage instead of fixed viewport pixels')
  assertEqual(canvasContent.includes("context.fillStyle = isActive ? 'rgba(249, 115, 22, 0.96)' : 'rgba(250, 204, 21, 0.74)'"), true, 'dribble mode should render an orange active target while keeping pending targets visible but lighter')
  assertEqual(canvasContent.includes('const coreRadius = resolveScaledLength(isActive ? 21 : 16, width, height, 13, 23)'), true, 'dribble target circles should stay legible while reducing the previous oversized visual weight')
  assertEqual(canvasContent.includes('const badgeRadius = target.height === \'high\' ? 34 : 38'), false, 'dribble badge should no longer use fixed oversized radii')
  assertEqual(canvasContent.includes('const horizontalOffset = resolveScaledLength(target.height === \'high\' ? 46 : 54, width, height, 32, 56)'), false, 'dribble target circles should not use an offset badge placement')
  assertEqual(canvasContent.includes('context.fillText(target.label, badgeCenter.x, badgeCenter.y + labelOffsetY)'), false, 'dribble badge should not add a second text label under the numbered badge')
  assertEqual(canvasContent.includes('fitVisualBallBox'), true, 'basketball overlay should use shared fitted visual ball geometry')
  assertEqual(canvasContent.includes('const BALL_BOX_MAX_SIZE = 0.34'), true, 'basketball overlay should keep close-up balls covered without drawing an oversized ring')
  assertEqual(canvasContent.includes('* 0.55'), false, 'basketball overlay should not keep the old undersized visual fit ratio')
  assertEqual(canvasContent.includes('drawTrackingPoint(context, width, height, visibleBallBox ? null : visibleTrackingPoint'), true, 'basketball overlay should hide the helper tracking dot when the real ball is visible')
  assertEqual(canvasContent.includes('resolveVisibleTrackingPoint'), true, 'training canvas should hold tracking point across short empty frames')
  assertEqual(canvasContent.includes('resolveVideoProjection'), true, 'training canvas should project overlays with video cover geometry')
  assertEqual(canvasContent.includes('drawModeTargets(options.mode, context, width, height, options.targets, options.mirrored, projection)'), true, 'training canvas should route target rendering through mode dispatcher')
  assertEqual(canvasContent.includes('trainingCanvasModes'), true, 'mode drawer dispatcher should exist after refactor')
  assertEqual(canvasContent.includes('getLiveTrainingDrawerKey'), true, 'training canvas should resolve drawer key from mode meta')
  assertEqual(canvasContent.includes('drawModeTargets('), true, 'training canvas should route target rendering through mode dispatcher')
  const dribbleTargetsContent = readFileSync(new URL('../../src/pages/ai/pose/live-training/dribbleTouchTargets.ts', import.meta.url), 'utf8')
  assertEqual(
    dribbleTargetsContent.includes('id: safeSlot + 1') && dribbleTargetsContent.includes('resolveDynamicDribbleActiveSlot'),
    true,
    'dribble targets should keep four fixed visible slot labels while the active slot advances'
  )
  const dribbleChallengeContent = readFileSync(new URL('../../src/pages/ai/pose/live-training/dribbleTouchChallenge.ts', import.meta.url), 'utf8')
  assertEqual(
    dribbleChallengeContent.includes('targetDurationMs: 0'),
    true,
    'dribble targets should not auto-refresh before a real basketball hit'
  )

  console.log('Live training tests passed.')
}

run()

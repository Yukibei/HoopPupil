export function createBaseTrainingSessionState(now, options = {}) {
  const timerDisplayMode = options.timerDisplayMode || 'countdown'
  return {
    started_at: now,
    elapsed_sec: '0.0',
    score: 0,
    combo: 0,
    max_combo: 0,
    targets_hit: 0,
    targets_total: 0,
    current_target_id: 1,
    current_target_label: '',
    next_target_label: '',
    level_label: options.levelLabel || 'LIVE',
    recognition_overlay_seconds: Number(options.recognitionOverlaySeconds || 0),
    show_pose_overlay: options.showPoseOverlay == null ? true : Boolean(options.showPoseOverlay),
    timer_display_mode: timerDisplayMode,
    timer_label: options.timerLabel || (timerDisplayMode === 'elapsed' ? '训练时长' : '剩余时间'),
    session_paused: false,
    pause_label: '',
  }
}

export function tickBaseTrainingSessionState(state, now) {
  const startedAt = Number(state.started_at || now)
  return {
    ...state,
    elapsed_sec: ((Math.max(0, now - startedAt)) / 1000).toFixed(1),
    session_paused: false,
    pause_label: '',
  }
}

export function pauseTrainingSessionClock(state, now, patch = {}) {
  const elapsedSec = Math.max(0, Number(state.elapsed_sec || 0))
  return {
    ...state,
    ...patch,
    started_at: now - elapsedSec * 1000,
    frame_now: now,
    session_paused: true,
  }
}

export function buildTrainingSummary(state) {
  const hitCount = Number(state.targets_hit || 0)
  // 投篮模式: targets_total = 实际投篮次数，无需减 1
  // 其他模式: targets_total 包含最后一个未完成的目标，需要减 1
  const mode = state.mode || ''
  const isShotBasedMode = mode === 'spot_shooting' || mode === 'free_throw'
  const completedTargets = isShotBasedMode
    ? Number(state.targets_total || 0)
    : Math.max(Number(state.targets_total || 0) - 1, 0)
  const shotTotal = Number(state.shots_total || state.shot_total || 0)
  const shotsMade = Number(state.shots_made || state.shot_makes || 0)
  return {
    score: Number(state.score || 0),
    max_combo: Number(state.max_combo || 0),
    targets_hit: hitCount,
    accuracy: completedTargets ? Math.round((hitCount / completedTargets) * 100) : (hitCount ? 100 : 0),
    duration_sec: Math.round(Number(state.elapsed_sec || 0)),
    shot_total: shotTotal,
    shots_made: shotsMade,
    shot_pct: shotTotal ? Math.round((shotsMade / shotTotal) * 100) : 0,
  }
}

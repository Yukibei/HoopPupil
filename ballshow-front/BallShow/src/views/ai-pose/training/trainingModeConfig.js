export const DIFFICULTY_RADIUS = {
  1: 0.096,
  2: 0.084,
  3: 0.072,
}

export const TRAINING_MODE_ORDER = [
  'dribble_touch',
  'shooting_form',
  'defense_slide',
  'spot_shooting',
  'free_throw',
  'crossover_drill',
]

export const MODE_SEQUENCES = {
  dribble_touch: [
    { x: 0.64, y: 0.74, label: '\u53f3\u4fa7\u4f4e\u70b9', side: 'right', height: 'low', badgePlacement: 'right-low' },
    { x: 0.60, y: 0.52, label: '\u53f3\u4fa7\u9ad8\u70b9', side: 'right', height: 'high', badgePlacement: 'right-high' },
    { x: 0.40, y: 0.52, label: '\u5de6\u4fa7\u9ad8\u70b9', side: 'left', height: 'high', badgePlacement: 'left-high' },
    { x: 0.36, y: 0.74, label: '\u5de6\u4fa7\u4f4e\u70b9', side: 'left', height: 'low', badgePlacement: 'left-low' },
  ],
  shooting_form: [
    { x: 0.34, y: 0.64, label: '\u8d77\u624b\u533a' },
    { x: 0.4, y: 0.42, label: '\u62ac\u5347\u533a' },
    { x: 0.46, y: 0.22, label: '\u91ca\u653e\u533a' },
  ],
  defense_slide: [
    { x: 0.73, y: 0.6, label: '\u5de6\u6ed1\u70b9' },
    { x: 0.27, y: 0.6, label: '\u53f3\u6ed1\u70b9' },
    { x: 0.5, y: 0.7, label: '\u5f52\u4f4d\u70b9' },
  ],
  spot_shooting: [
    { x: 0.5, y: 0.24, label: '\u7bee\u7b50\u4f4d\u7f6e' },
  ],
  free_throw: [
    { x: 0.5, y: 0.24, label: '\u7bee\u7b50\u4f4d\u7f6e' },
  ],
  crossover_drill: [
    { x: 0.66, y: 0.69, label: '左手控球', side: 'left' },
    { x: 0.34, y: 0.69, label: '右手控球', side: 'right' },
  ],
  free_practice: [],
}

export const MODE_META = {
  dribble_touch: {
    label: '\u8fd0\u7403\u89e6\u70b9',
    title: '\u8fd0\u7403\u89e6\u70b9',
    icon: '\u{1F3C0}',
    desc: '\u805a\u7126\u63a7\u7403\u843d\u70b9\u4e0e\u8282\u594f\u7a33\u5b9a\u6027',
    guide: '\u8ddf\u968f\u987a\u5e8f\u89e6\u70b9\u5b8c\u6210\u4f4e\u8fd0\u3001\u63d0\u62c9\u4e0e\u6362\u624b\uff0c\u53ea\u6709\u624b\u6846\u4e0e\u7403\u6846\u5f62\u6210\u91cd\u53e0\u624d\u4f1a\u8ba1\u5206\u3002',
  },
  shooting_form: {
    label: '\u6295\u7bee\u8bad\u7ec3',
    title: '\u6295\u7bee\u8bad\u7ec3',
    icon: '\u{1F4AA}',
    desc: '\u8ffd\u8e2a\u8d77\u624b\u4e0e\u8ddf\u624b\u7684\u51fa\u624b\u8f68\u8ff9',
    guide: '\u5148\u56de\u5230\u8d77\u624b\u533a\uff0c\u518d\u8ffd\u8e2a\u624b\u8155\u4ece\u4f4e\u5230\u9ad8\u7684\u8fde\u7eed\u8f68\u8ff9\u5b8c\u6210\u4e00\u6b21\u51fa\u624b\uff0c\u91cd\u70b9\u770b\u6298\u81c2\u8def\u5f84\u3001\u51fa\u624b\u9ad8\u5ea6\u4e0e\u9ad8\u70b9\u91ca\u653e\u3002',
  },
  defense_slide: {
    label: '\u9632\u5b88\u811a\u6b65',
    title: '\u9632\u5b88\u811a\u6b65',
    icon: '\u{1F6E1}\uFE0F',
    desc: '\u89c2\u5bdf\u91cd\u5fc3\u6a2a\u79fb\u4e0e\u56de\u6536\u7ad9\u4f4d',
    guide: '\u6cbf\u76ee\u6807\u5b8c\u6210\u6a2a\u79fb\u3001\u7ad9\u7a33\u4e0e\u56de\u6536\uff0c\u6301\u7eed\u5173\u6ce8\u91cd\u5fc3\u4e0e\u811a\u6b65\u56de\u4f4d\u3002',
  },
  spot_shooting: {
    label: '\u5b9a\u70b9\u6295\u7bee',
    title: '\u5b9a\u70b9\u6295\u7bee',
    icon: '\u{1F3AF}',
    desc: '\u5b9e\u65f6\u7edf\u8ba1\u6295\u7bee\u547d\u4e2d\u7387',
    guide: '\u5bf9\u51c6\u7bee\u7b50\u6295\u7bee\uff0c\u7cfb\u7edf\u81ea\u52a8\u5224\u5b9a\u8fdb\u7403\u4e0e\u672a\u8fdb\u7403\u3002',
  },
  free_throw: {
    label: '\u7f5a\u7403\u7ec3\u4e60',
    title: '\u7f5a\u7403\u7ec3\u4e60',
    icon: '\u{26F3}',
    desc: '\u6301\u7eed\u7edf\u8ba1\u7f5a\u7403\u547d\u4e2d\u7387',
    guide: '\u8fde\u7eed\u5b8c\u6210\u7f5a\u7403\uff0c\u6301\u7eed\u8ffd\u8e2a\u547d\u4e2d\u7387\u548c\u51fa\u624b\u7a33\u5b9a\u6027\u3002',
  },
  crossover_drill: {
    label: '\u53d8\u5411\u8fd0\u7403',
    title: '\u53d8\u5411\u8fd0\u7403',
    icon: '\u{1F500}',
    desc: '交替用左右手带球进入目标区',
    guide: '先用左手带球触圈，再换右手。每次等目标换边后再换手。',
  },
  free_practice: {
    label: '\u81ea\u7531\u7ec3\u4e60',
    title: '\u81ea\u7531\u7ec3\u4e60',
    icon: '\u{1F3BD}',
    desc: '\u4ec5\u4fdd\u7559\u9aa8\u67b6\u4e0e\u52a8\u4f5c\u7684\u5b9e\u65f6\u53cd\u9988',
    guide: '\u4fdd\u7559\u9aa8\u67b6\u4e0e\u52a8\u4f5c\u53cd\u9988\uff0c\u81ea\u7531\u89c2\u5bdf\u5f53\u524d\u52a8\u4f5c\u8d28\u91cf\u4e0e\u53d8\u5316\u3002',
  },
}

export const TRAINING_MODE_OPTIONS = TRAINING_MODE_ORDER.map((mode) => ({
  value: mode,
  label: MODE_META[mode].label,
  icon: MODE_META[mode].icon,
  desc: MODE_META[mode].desc,
}))

const MANUAL_POSE_OVERLAY_MODES = new Set([
  'defense_slide',
  'spot_shooting',
  'free_throw',
])

export function getModeMeta(mode) {
  return MODE_META[mode] || MODE_META.free_practice
}

export function supportsManualPoseOverlay(mode) {
  return MANUAL_POSE_OVERLAY_MODES.has(mode)
}

export function getDefaultPoseOverlayVisible(mode) {
  return supportsManualPoseOverlay(mode)
}

export function getTrainingModeLabel(mode) {
  return getModeMeta(mode).label
}

export function getTrainingModeIcon(mode) {
  return getModeMeta(mode).icon
}

export function getTrainingModeDesc(mode) {
  return getModeMeta(mode).desc
}

export function getModeSequence(mode) {
  return MODE_SEQUENCES[mode] || []
}

export function getModeTargetLabel(mode, targetId) {
  if (targetId == null) {
    return getModeMeta(mode).guide
  }

  const sequence = getModeSequence(mode)
  if (!sequence.length) {
    return getModeMeta(mode).guide
  }

  const index = Math.max(0, (Number(targetId) - 1) % sequence.length)
  return sequence[index]?.label || getModeMeta(mode).guide
}

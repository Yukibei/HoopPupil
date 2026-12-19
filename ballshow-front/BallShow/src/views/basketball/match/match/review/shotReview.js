export const shotZones = [
  { code: 'paint', label: '篮下', x: 50, y: 29 },
  { code: 'mid_left', label: '左侧中距离', x: 27, y: 26 },
  { code: 'mid_right', label: '右侧中距离', x: 73, y: 26 },
  { code: 'left_elbow', label: '左肘区', x: 35, y: 52 },
  { code: 'right_elbow', label: '右肘区', x: 65, y: 52 },
  { code: 'top_key', label: '弧顶', x: 50, y: 80 },
  { code: 'left_corner', label: '左底角', x: 9, y: 14 },
  { code: 'right_corner', label: '右底角', x: 91, y: 14 },
  { code: 'left_wing', label: '左侧翼', x: 15, y: 58 },
  { code: 'right_wing', label: '右侧翼', x: 85, y: 58 }
]

export function shotTime(value) {
  if (value == null || value === '' || !Number.isFinite(Number(value)) || Number(value) < 0) return null
  return Number(value)
}

export function formatShotTime(value) {
  const timestamp = shotTime(value)
  if (timestamp == null) return '无时间点'
  const minutes = Math.floor(timestamp / 60)
  const seconds = String(Math.floor(timestamp % 60)).padStart(2, '0')
  return `${minutes}:${seconds}.${Math.floor(timestamp * 10) % 10}`
}

export function isRecordedShot(event) {
  return Boolean(event.playerId && event.zoneCode && (event.fgMade === 0 || event.fgMade === 1))
}

export function taskStatus(task) {
  if (String(task.confirmed) === '1') return '已确认'
  return { 0: '排队中', 1: '分析中', 2: '待确认', 3: '分析失败' }[String(task.status)] || '状态未知'
}

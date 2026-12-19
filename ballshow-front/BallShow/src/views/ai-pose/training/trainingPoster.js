/**
 * 训练结果分享海报生成器
 *
 * 使用 Canvas 2D API 绘制，输出 base64 PNG。
 * 尺寸 750×1000（竖版紧凑，无多余底部空白）。
 */

const W = 750
const H = 1000

const MODE_LABELS = {
  dribble_touch: '运球触点', shooting_form: '投篮训练', defense_slide: '防守脚步',
  spot_shooting: '定点投篮', free_throw: '罚球练习', crossover_drill: '变向运球',
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function drawBackground(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, H)
  grad.addColorStop(0, '#0f172a')
  grad.addColorStop(0.5, '#1e293b')
  grad.addColorStop(1, '#0f172a')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, H)

  ctx.save()
  ctx.globalAlpha = 0.12
  const radial = ctx.createRadialGradient(150, 180, 0, 150, 180, 280)
  radial.addColorStop(0, '#3b82f6')
  radial.addColorStop(1, 'transparent')
  ctx.fillStyle = radial
  ctx.fillRect(0, 0, W, H)

  const radial2 = ctx.createRadialGradient(600, 700, 0, 600, 700, 300)
  radial2.addColorStop(0, '#ef4444')
  radial2.addColorStop(1, 'transparent')
  ctx.fillStyle = radial2
  ctx.fillRect(0, 0, W, H)
  ctx.restore()
}

function drawBrand(ctx) {
  ctx.save()
  ctx.font = '600 16px -apple-system, "Helvetica Neue", Arial, sans-serif'
  ctx.fillStyle = 'rgba(148, 163, 184, 0.6)'
  ctx.textAlign = 'center'
  ctx.fillText('智瞳蓝途 · Hoop Pupil', W / 2, 46)
  ctx.restore()
}

/**
 * 绘制用户信息（头像 + 昵称）
 * 支持真实头像 URL 加载
 */
function drawUserInfo(ctx, userName, avatarImage) {
  const cx = W / 2
  const cy = 120
  const r = 36

  ctx.save()
  if (avatarImage) {
    // 圆形裁切绘制真实头像
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.closePath()
    ctx.clip()
    ctx.drawImage(avatarImage, cx - r, cy - r, r * 2, r * 2)
    ctx.restore()
    // 头像边框（clip 后需重新 save/restore）
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.5)'
    ctx.lineWidth = 2.5
    ctx.stroke()
  } else {
    // 无头像时绘制占位
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(59, 130, 246, 0.15)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.4)'
    ctx.lineWidth = 2
    ctx.stroke()
    // 占位图标
    ctx.font = '600 28px -apple-system, "Helvetica Neue", Arial, sans-serif'
    ctx.fillStyle = 'rgba(59, 130, 246, 0.5)'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('👤', cx, cy)
  }
  ctx.restore()

  ctx.save()
  ctx.font = '700 20px -apple-system, "Helvetica Neue", Arial, sans-serif'
  ctx.fillStyle = '#e2e8f0'
  ctx.textAlign = 'center'
  ctx.fillText(userName || '篮球训练者', cx, cy + r + 28)
  ctx.restore()
}

function drawTitle(ctx, title, mode) {
  ctx.save()
  ctx.textAlign = 'center'

  if (title) {
    ctx.font = '900 48px -apple-system, "Helvetica Neue", Arial, sans-serif'
    ctx.fillStyle = title.color || '#f59e0b'
    ctx.fillText(`${title.icon || ''} ${title.label || ''}`, W / 2, 265)
  }

  ctx.font = '500 20px -apple-system, "Helvetica Neue", Arial, sans-serif'
  ctx.fillStyle = '#94a3b8'
  ctx.fillText(MODE_LABELS[mode] || mode, W / 2, 305)
  ctx.restore()
}

function drawScore(ctx, score, isNewRecord) {
  ctx.save()
  ctx.textAlign = 'center'

  ctx.font = '900 100px -apple-system, "Helvetica Neue", Arial, sans-serif'
  ctx.fillStyle = '#f8fafc'
  ctx.fillText(String(score || 0), W / 2, 440)

  ctx.font = '500 18px -apple-system, "Helvetica Neue", Arial, sans-serif'
  ctx.fillStyle = '#64748b'
  ctx.fillText('最终得分', W / 2, 470)

  if (isNewRecord) {
    const grad = ctx.createLinearGradient(W / 2 - 80, 494, W / 2 + 80, 494)
    grad.addColorStop(0, '#f59e0b')
    grad.addColorStop(1, '#ef4444')
    roundRect(ctx, W / 2 - 78, 484, 156, 32, 16)
    ctx.fillStyle = grad
    ctx.fill()
    ctx.font = '800 13px -apple-system, "Helvetica Neue", Arial, sans-serif'
    ctx.fillStyle = '#ffffff'
    ctx.fillText('NEW RECORD!', W / 2, 505)
  }
  ctx.restore()
}

/**
 * 四项统计均匀分布在 2×2 网格
 */
function drawStats(ctx, summary) {
  const stats = [
    { label: '最高连击', value: String(summary.max_combo || 0) },
    { label: '命中数', value: String(summary.targets_hit || 0) },
    { label: '准确率', value: `${summary.accuracy || 0}%` },
    { label: '用时', value: `${summary.duration_sec || 0}秒` },
  ]

  const gridLeft = 60
  const gridRight = W - 60
  const gridW = gridRight - gridLeft
  const cellW = gridW / 2
  const startY = 550
  const rowH = 100

  // 背景卡片
  roundRect(ctx, gridLeft - 10, startY - 16, gridW + 20, rowH * 2 + 32, 20)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
  ctx.lineWidth = 1
  ctx.stroke()

  stats.forEach((stat, i) => {
    const col = i % 2
    const row = Math.floor(i / 2)
    const cx = gridLeft + col * cellW + cellW / 2
    const cy = startY + row * rowH + rowH / 2

    ctx.save()
    ctx.textAlign = 'center'

    // 值
    ctx.font = '900 38px -apple-system, "Helvetica Neue", Arial, sans-serif'
    ctx.fillStyle = '#f8fafc'
    ctx.fillText(stat.value, cx, cy - 4)

    // 标签
    ctx.font = '600 13px -apple-system, "Helvetica Neue", Arial, sans-serif'
    ctx.fillStyle = '#64748b'
    ctx.fillText(stat.label, cx, cy + 24)
    ctx.restore()
  })

  // 十字分隔线
  ctx.save()
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)'
  ctx.lineWidth = 1
  // 竖线
  ctx.beginPath()
  ctx.moveTo(gridLeft + cellW, startY + 8)
  ctx.lineTo(gridLeft + cellW, startY + rowH * 2 - 8)
  ctx.stroke()
  // 横线
  ctx.beginPath()
  ctx.moveTo(gridLeft + 16, startY + rowH)
  ctx.lineTo(gridRight - 16, startY + rowH)
  ctx.stroke()
  ctx.restore()
}

function drawFooter(ctx) {
  ctx.save()
  ctx.textAlign = 'center'

  // 分隔线
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(120, H - 100)
  ctx.lineTo(W - 120, H - 100)
  ctx.stroke()

  ctx.font = '700 14px -apple-system, "Helvetica Neue", Arial, sans-serif'
  ctx.fillStyle = 'rgba(148, 163, 184, 0.45)'
  ctx.fillText('智瞳蓝途 · AI 篮球训练伙伴', W / 2, H - 60)

  ctx.font = '400 12px -apple-system, "Helvetica Neue", Arial, sans-serif'
  ctx.fillStyle = 'rgba(148, 163, 184, 0.3)'
  ctx.fillText('Hoop Pupil — Train Smarter, Play Better', W / 2, H - 36)

  ctx.restore()
}

/**
 * 加载图片（支持跨域）
 */
function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null)
      return
    }
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

/**
 * 生成训练结果海报
 *
 * @param {Object} options
 * @param {Object} options.summary - 训练总结
 * @param {string} options.mode - 训练模式
 * @param {Object} [options.title] - 称号
 * @param {boolean} [options.isNewRecord] - 是否破纪录
 * @param {string} [options.userName] - 用户昵称
 * @param {string} [options.avatarUrl] - 用户头像 URL
 * @returns {Promise<string>} base64 PNG data URL
 */
export async function generateTrainingPoster(options) {
  const { summary, mode, title, isNewRecord, userName, avatarUrl } = options

  // 预加载头像
  const avatarImage = await loadImage(avatarUrl)

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  drawBackground(ctx)
  drawBrand(ctx)
  drawUserInfo(ctx, userName, avatarImage)
  drawTitle(ctx, title, mode)
  drawScore(ctx, summary?.score, isNewRecord)
  drawStats(ctx, summary || {})
  drawFooter(ctx)

  return canvas.toDataURL('image/png')
}

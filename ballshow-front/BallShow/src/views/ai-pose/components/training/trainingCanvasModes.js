import {
  drawDribbleModeTargets,
  drawDribbleTrackingPoint,
  drawDribbleTrainingHud,
} from './trainingCanvasDribble.js'
import {
  drawShootingModeTargets,
  drawShootingTrackingPoint,
  drawShootingTrainingHud,
} from './trainingCanvasShooting.js'
import {
  drawDefenseModeTargets,
  drawDefenseTrackingPoint,
  drawDefenseTrainingHud,
} from './trainingCanvasDefense.js'
import {
  drawPracticeModeTargets,
  drawPracticeTrackingPoint,
  drawPracticeTrainingHud,
} from './trainingCanvasPractice.js'
import {
  drawSpotShootingTargets,
  drawSpotShootingTrackingPoint,
  drawSpotShootingHud,
  drawFreeThrowTargets,
  drawFreeThrowTrackingPoint,
  drawFreeThrowHud,
  drawCrossoverTargets,
  drawCrossoverTrackingPoint,
  drawCrossoverHud,
} from './trainingCanvasSpotShooting.js'

const MODE_DRAWERS = {
  dribble_touch: {
    drawTargets: drawDribbleModeTargets,
    drawTrackingPoint: drawDribbleTrackingPoint,
    drawHud: drawDribbleTrainingHud,
  },
  shooting_form: {
    drawTargets: drawShootingModeTargets,
    drawTrackingPoint: drawShootingTrackingPoint,
    drawHud: drawShootingTrainingHud,
  },
  defense_slide: {
    drawTargets: drawDefenseModeTargets,
    drawTrackingPoint: drawDefenseTrackingPoint,
    drawHud: drawDefenseTrainingHud,
  },
  spot_shooting: {
    drawTargets: drawSpotShootingTargets,
    drawTrackingPoint: drawSpotShootingTrackingPoint,
    drawHud: drawSpotShootingHud,
  },
  free_throw: {
    drawTargets: drawFreeThrowTargets,
    drawTrackingPoint: drawFreeThrowTrackingPoint,
    drawHud: drawFreeThrowHud,
  },
  crossover_drill: {
    drawTargets: drawCrossoverTargets,
    drawTrackingPoint: drawCrossoverTrackingPoint,
    drawHud: drawCrossoverHud,
  },
  free_practice: {
    drawTargets: drawPracticeModeTargets,
    drawTrackingPoint: drawPracticeTrackingPoint,
    drawHud: drawPracticeTrainingHud,
  },
}

function getModeDrawer(mode) {
  return MODE_DRAWERS[mode] || MODE_DRAWERS.free_practice
}

export function drawModeTargets(ctx, options) {
  const mode = options.mode || 'free_practice'
  getModeDrawer(mode).drawTargets(ctx, options)
}

export function drawModeTrackingPoint(ctx, options) {
  const mode = options.mode || 'free_practice'
  getModeDrawer(mode).drawTrackingPoint(ctx, options)
}

export function drawTrainingGlassHud(ctx, options) {
  const mode = options.state?.mode || 'free_practice'
  getModeDrawer(mode).drawHud(ctx, options)
}

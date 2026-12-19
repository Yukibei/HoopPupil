import { writeDiagnosticLog } from './diagnosticLog'

type AppOrientation = 'portrait-primary' | 'landscape-primary'

type AppPlusOrientationRuntime = typeof globalThis & {
  plus?: {
    screen?: {
      lockOrientation?: (orientation: AppOrientation) => void
    }
  }
}

const ORIENTATION_LOG_PREFIX = '[ballshow-orientation]'

export const lockAppOrientation = (orientation: AppOrientation, reason: string) => {
  // #ifdef APP-PLUS
  try {
    const screen = (globalThis as AppPlusOrientationRuntime).plus?.screen
    if (typeof screen?.lockOrientation !== 'function') {
      writeDiagnosticLog(ORIENTATION_LOG_PREFIX, 'lock skipped', { orientation, reason }, 'warn')
      return false
    }

    screen.lockOrientation(orientation)
    writeDiagnosticLog(ORIENTATION_LOG_PREFIX, 'lock applied', { orientation, reason })
    return true
  } catch (error) {
    writeDiagnosticLog(ORIENTATION_LOG_PREFIX, 'lock failed', {
      orientation,
      reason,
      message: error instanceof Error ? error.message : String(error)
    }, 'warn')
  }
  // #endif

  return false
}

export const lockAppPortrait = (reason: string) => lockAppOrientation('portrait-primary', reason)

export const lockAppLandscape = (reason: string) => lockAppOrientation('landscape-primary', reason)

export function shouldShowCalibrationOverlay({
  isRunning,
  isShotMode,
  calibration,
}) {
  if (!isRunning || !isShotMode || !calibration) {
    return false
  }
  return calibration.phase !== 'calibrated' || Boolean(calibration.fromCache)
}

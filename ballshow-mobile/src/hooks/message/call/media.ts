import type { AppRtcBindTargets } from '../../../utils/app/appRtcCall'
import type { WebRtcMediaRefs } from '../../../pages/message/support/webrtc'
import { getCallMediaElements, setCallMediaElements } from './state'
import type { CallMediaElements } from './types'

const resolveNativeViewId = (value: unknown): string | null => (typeof value === 'string' ? value : null)

export const getMediaRefs = (): WebRtcMediaRefs => ({
  localVideoRef: { value: getCallMediaElements().localVideo },
  remoteAudioRef: { value: getCallMediaElements().remoteAudio },
  remoteVideoRef: { value: getCallMediaElements().remoteVideo }
})

export const getAppRtcTargets = (): AppRtcBindTargets => ({
  localPreviewViewId: resolveNativeViewId(getCallMediaElements().localVideo),
  remoteViewId: resolveNativeViewId(getCallMediaElements().remoteVideo)
})

export const bindCallMediaElements = (elements: CallMediaElements) => {
  setCallMediaElements(elements)
}

export const clearCallMediaElements = () => {
  setCallMediaElements({
    localVideo: null,
    remoteAudio: null,
    remoteVideo: null
  })
}

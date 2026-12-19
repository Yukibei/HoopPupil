import type { LiveTrainingModeKey } from './liveTrainingModes'

type BrowserLocationLike = Pick<Location, 'origin' | 'protocol' | 'host' | 'hostname'>

type TrainingEnvLike = Record<string, string | undefined>

const sanitizeEnvValue = (value: unknown) => String(value || '').trim().replace(/^['"]|['"]$/g, '')

const resolveBrowserLocation = (): BrowserLocationLike | undefined =>
  typeof window === 'undefined' ? undefined : window.location

const resolveOrigin = (locationLike?: BrowserLocationLike) =>
  locationLike?.origin || `${locationLike?.protocol || 'http:'}//${locationLike?.host || 'localhost'}`

export const buildTrainingWsUrl = (rawUrl: string, locationLike = resolveBrowserLocation()) => {
  const resolved = new URL(rawUrl, resolveOrigin(locationLike))
  if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
    resolved.protocol = resolved.protocol === 'https:' ? 'wss:' : 'ws:'
  }
  return resolved.toString().replace(/\/training\/ws$/, '/training/ball/ws')
}

export const looksLikeDevServerHost = (locationLike?: BrowserLocationLike) => {
  const host = String(locationLike?.host || '').toLowerCase()
  return host.includes('5173') || host.includes('5174') || host.includes('localhost') || host.includes('127.0.0.1')
}

export const buildTrainingWsCandidates = (
  locationLike = resolveBrowserLocation(),
  env: TrainingEnvLike = import.meta.env
) => {
  const candidates: string[] = []
  const addCandidate = (rawUrl?: string) => {
    if (!rawUrl) {
      return
    }

    const resolved = buildTrainingWsUrl(rawUrl, locationLike)
    if (!candidates.includes(resolved)) {
      candidates.push(resolved)
    }
  }

  addCandidate(sanitizeEnvValue(env?.VITE_APP_TRAINING_WS_URL))

  const runtimeApiBaseUrl = sanitizeEnvValue(env?.VITE_API_BASE_URL_APP_PLUS || env?.VITE_API_BASE_URL)
  if (runtimeApiBaseUrl && !runtimeApiBaseUrl.startsWith('/')) {
    addCandidate(`${runtimeApiBaseUrl.replace(/\/+$/, '')}/training/ball/ws`)
  }

  addCandidate('/training/ball/ws')

  const hostname = locationLike?.hostname || 'localhost'
  if (hostname && locationLike?.protocol !== 'https:') {
    addCandidate(`http://${hostname}:8000/training/ball/ws`)
  }

  if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
    addCandidate('http://localhost:8000/training/ball/ws')
    addCandidate('http://127.0.0.1:8000/training/ball/ws')
  }

  return candidates
}

export const modeNeedsTrainingBallWs = (mode: LiveTrainingModeKey) => mode === 'dribble_touch' || mode === 'crossover_drill' || mode === 'spot_shooting' || mode === 'free_throw'

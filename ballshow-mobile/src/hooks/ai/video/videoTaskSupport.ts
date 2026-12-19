import type { BasketballPlayer } from '../../../api/basketball.js'
import type { AiVideoCreatePayload, AiVideoCreateSubmission } from '../../../api/ai/video.js'
import { normalizeAiVideoTask } from '../../../utils/ai/video.js'

export interface VideoPlayerOption {
  playerId: string
  playerName: string
  avatarUrl: string
  meta: string
}

export const normalizeVideoPlayerOption = (player: BasketballPlayer): VideoPlayerOption => ({
  playerId: String(player.playerId ?? ''),
  playerName: player.playerName || '未命名球员',
  avatarUrl: player.avatarUrl || '',
  meta: [
    player.position || '未知位置',
    player.jerseyNumber ? `#${player.jerseyNumber}` : '',
    player.height ? `${player.height}cm` : ''
  ]
    .filter((part) => part.length > 0)
    .join(' / ')
})

export const resolveAiVideoId = (data?: AiVideoCreateSubmission) => {
  if (typeof data === 'number' || typeof data === 'string') {
    return String(data)
  }

  if (data && typeof data === 'object' && data.videoId !== undefined && data.videoId !== null) {
    return String(data.videoId)
  }

  return ''
}

export const createPendingAiVideoTask = (videoId: string, payload: AiVideoCreatePayload) =>
  normalizeAiVideoTask({
    videoId,
    playerId: payload.playerId,
    videoType: payload.videoType,
    title: payload.title,
    style: payload.style,
    prompt: payload.prompt,
    duration: payload.duration,
    status: '1'
  })

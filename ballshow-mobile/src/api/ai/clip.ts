import { request, uploadFile, type ApiBasicResponse, type ApiDataResponse, type ApiPagedResponse } from '../http.js'

export interface ClipScoreEvent {
  frameIdx?: number
  timeSec?: number
  personId?: number | string | null
  confidence?: number
  level?: string
  trigger?: string
  isHighlight?: boolean
  // 工作室模式 - 事件级编辑配置(后端 eventsToSegments 会读取这些字段)
  selected?: boolean              // 是否纳入合成,默认按 isHighlight
  preSec?: number                 // 前置预热秒,默认 2.0
  postSec?: number                // 后置秒,默认 1.5
  speed?: number                  // 播放速度,默认 1.0
  title?: string                  // 字幕标题
  transitionAfter?: string        // 'cut' | 'fade' | 'flash' | 'slide'
}

/** 工作室合成配置(对应方案文档 §1.4 ClipComposeConfig)。 */
export interface ClipComposeConfig {
  mode: 'manual' | 'segments' | 'template'
  events?: ClipScoreEvent[]
  personFilter?: number[]
  bgm?: string
  bgmVolume?: number
  watermark?: boolean
  ratio?: '16:9' | '9:16' | '1:1'
  ratioStrategy?: 'pose-follow' | 'center-crop' | 'pad-blur'
  template?: string
  // ASR 留接口位(P2),P0/P1 忽略
  asrEnabled?: boolean
  transcript?: string
}

export interface ClipTask {
  taskId?: number | string
  userId?: number | string
  clipType?: string
  title?: string
  inputVideoUrl?: string
  pythonInputPath?: string
  cachePath?: string
  outputVideoUrl?: string
  coverUrl?: string
  configJson?: string
  editConfigJson?: string
  eventsJson?: string
  reusedFromTaskId?: number | string | null
  events?: ClipScoreEvent[]
  status?: string
  phase?: string
  progress?: number
  segmentCount?: number
  eventCount?: number
  costSeconds?: number
  errorMsg?: string
  isDraft?: number
  draftArchivedAt?: string
  createTime?: string
  updateTime?: string
}

export type ClipTaskCreateSubmission = ClipTask | number | string

export interface ClipTaskListQuery {
  pageNum?: number
  pageSize?: number
  status?: string
  phase?: string
  isDraft?: number
}

/** 快速模式 - 上传后一次性跑完(沿用旧入口,行为不变)。 */
export const createClipTask = (filePath: string, clipCount: number) =>
  uploadFile<ApiDataResponse<ClipTaskCreateSubmission>>({
    url: '/basketball/ai-video/clip-task/create',
    filePath,
    name: 'video',
    formData: {
      clipType: 'trim',
      config: JSON.stringify({ mode: 'auto', clip_count: clipCount })
    }
  })

/** 工作室 - 阶段 1: 仅识别得分事件,完成后任务进入 phase=editing。 */
export const analyzeClipTask = (filePath: string, config?: Record<string, unknown>) =>
  uploadFile<ApiDataResponse<ClipTaskCreateSubmission>>({
    url: '/basketball/ai-video/clip-task/analyze',
    filePath,
    name: 'video',
    formData: {
      clipType: 'trim',
      ...(config ? { config: JSON.stringify(config) } : {})
    }
  })

/** 工作室 - 阶段 2: 用前端编辑后的事件列表合成最终视频。 */
export const composeClipTask = (taskId: number | string, composeConfig: ClipComposeConfig) =>
  request<ApiBasicResponse, { composeConfig: string }>({
    url: `/basketball/ai-video/clip-task/compose/${taskId}`,
    method: 'POST',
    data: { composeConfig: JSON.stringify(composeConfig) }
  })

/** 工作室 - 复用其他任务的 events + cache,直接进入 editing。 */
export const reuseClipTask = (sourceTaskId: number | string) =>
  request<ApiDataResponse<ClipTaskCreateSubmission>, { sourceTaskId: number | string }>({
    url: '/basketball/ai-video/clip-task/reuse',
    method: 'POST',
    data: { sourceTaskId }
  })

export const getClipTaskStatus = (taskId: number | string) =>
  request<ApiDataResponse<ClipTask>>({
    url: `/basketball/ai-video/clip-task/status/${taskId}`,
    method: 'GET'
  })

export const listClipTasks = (query: ClipTaskListQuery) =>
  request<ApiPagedResponse<ClipTask>, ClipTaskListQuery>({
    url: '/basketball/ai-video/clip-task/list',
    method: 'GET',
    data: query
  })

export const deleteClipTasks = (taskIds: string) =>
  request<ApiBasicResponse>({
    url: `/basketball/ai-video/clip-task/${taskIds}`,
    method: 'DELETE'
  })

import request from '@/utils/request'
import { listReport, getReportTask } from '@/api/basketball/venue/aiReport'
import type { ApiData, AssistantMemory, AssistantSkill, PlayerInsight, ReportPage } from './types'

export async function loadSkills(): Promise<ApiData<AssistantSkill[]>> {
  return await request({ url: '/ai/assistant/skills', method: 'get' }) as unknown as ApiData<AssistantSkill[]>
}
export async function loadMemories(): Promise<ApiData<AssistantMemory[]>> {
  return await request({ url: '/ai/assistant/memories', method: 'get' }) as unknown as ApiData<AssistantMemory[]>
}
export async function saveMemory(memory: AssistantMemory): Promise<ApiData<AssistantMemory>> {
  return await request({ url: '/ai/assistant/memories', method: 'post', data: memory }) as unknown as ApiData<AssistantMemory>
}
export function deleteMemory(id: number) {
  return request({ url: `/ai/assistant/memories/${id}`, method: 'delete' })
}
export function cancelAssistantRun(sessionId: number) {
  return request({ url: `/ai/assistant/session/${sessionId}/cancel`, method: 'post' })
}
export async function loadInsights(pageNum: number): Promise<ReportPage> {
  return await listReport({ pageNum, pageSize: 8 }) as unknown as ReportPage
}
export async function readInsight(id: number): Promise<ApiData<PlayerInsight>> {
  return await getReportTask(id) as unknown as ApiData<PlayerInsight>
}

import { ref } from 'vue'
import type { Router } from 'vue-router'
import useUserStore from '@/store/modules/user'
import { ElMessage } from '@/utils/element-message'

interface ChatReply {
  role: string
  content: string
  streamStatus: string
  messageType: string
}

export function isTrainingPlan(reply: ChatReply) {
  return reply.role === 'assistant' && reply.messageType === 'chat' && reply.streamStatus === 'done'
    && /训练|投篮|练习/.test(reply.content) && /分钟|分组|\d+\s*组|热身/.test(reply.content)
    && reply.content.length > 70
}

export function requestsPlanSave(text: string) {
  return !/不要|不用|别|取消|如何|怎么|能否|是否/.test(text)
    && /训练计划|这份计划|这个计划/.test(text)
    && /填入|填写|加入|添加|保存|存入|放入|写入|导入|加到/.test(text)
}

export const planRevision = ref(0)

function storageKey() {
  const id = useUserStore().id
  if (!id) throw new Error('未登录')
  return 'assistant-training-plans:' + id
}

export function readPlans(): string[] {
  const saved: unknown = JSON.parse(localStorage.getItem(storageKey()) || '[]')
  if (!Array.isArray(saved) || !saved.every(item => typeof item === 'string')) throw new Error('计划格式异常')
  return saved
}

export async function savePlan(content: string, router: Router) {
  try {
    const plans = readPlans()
    localStorage.setItem(storageKey(), JSON.stringify([content, ...plans.filter(plan => plan !== content)]))
    planRevision.value++
  } catch {
    ElMessage.error('本机保存失败，请检查登录状态和浏览器存储空间')
    return false
  }
  try {
    await router.push({ name: 'TrainingProgress', query: { tab: 'plans' } })
  } catch {
    ElMessage.warning('已保存到本机，请手动打开训练计划中的计划库')
    return true
  }
  ElMessage.success('已保存到本机的训练计划库')
  return true
}

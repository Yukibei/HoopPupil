import { buildPageUrl } from '../../utils/auth'

export type ChatConversationType = 'contact' | 'assistant'

export const buildChatDetailUrl = (
  id: string,
  name: string,
  avatar: string,
  type: ChatConversationType = 'contact',
  online = false
) =>
  buildPageUrl('/pages/message/detail', {
    id,
    name,
    avatar,
    type,
    online: online ? 'true' : 'false'
  })

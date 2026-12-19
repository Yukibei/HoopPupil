import { defineStore } from 'pinia'
import { getUnreadMessageCount } from '../api/community'
import { useAuthStore } from './auth'

interface MessageState {
  unreadCount: number
}

export const useMessageStore = defineStore('message', {
  state: (): MessageState => ({
    unreadCount: 0
  }),
  actions: {
    async refreshUnreadCount() {
      const authStore = useAuthStore()

      if (!authStore.isLoggedIn) {
        this.unreadCount = 0
        return 0
      }

      try {
        const response = await getUnreadMessageCount()
        this.unreadCount = Number(response.data || 0)
      } catch {
        this.unreadCount = 0
      }

      return this.unreadCount
    },
    clearUnreadCount() {
      this.unreadCount = 0
    }
  }
})

import { getUserProfile } from '@/api/basketball/player/profile'

const useBballProfileStore = defineStore('bballProfile', {
  state: () => ({
    avatarFrame: ''
  }),
  actions: {
    async fetchProfile() {
      try {
        const res = await getUserProfile()
        const data = res.data ?? res
        this.avatarFrame = data?.avatarFrame || ''
      } catch {
        this.avatarFrame = ''
      }
    },
    setAvatarFrame(frame) {
      this.avatarFrame = frame || ''
    }
  }
})

export default useBballProfileStore

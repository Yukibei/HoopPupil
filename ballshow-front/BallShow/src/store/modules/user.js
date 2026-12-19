import router from '@/router'
import { bsConfirm } from '@/utils/bs-dialog'
import { login, logout, getInfo } from '@/api/login'
import { getVipStatus } from '@/api/system/vip'
import { getToken, setToken, removeToken, getRefreshToken, setRefreshToken, removeRefreshToken } from '@/utils/auth'
import { isHttp, isEmpty } from "@/utils/validate"
import defAva from '@/assets/images/profile.jpg'

function normalizeAvatar(avatar) {
  let normalized = avatar || ""
  if (!isHttp(normalized)) {
    normalized = isEmpty(normalized) ? defAva : import.meta.env.VITE_APP_BASE_API + normalized
  }
  return normalized
}

const useUserStore = defineStore(
  'user',
  {
    state: () => ({
      token: getToken(),
      refreshToken: getRefreshToken(),
      id: '',
      name: '',
      nickName: '',
      avatar: '',
      roles: [],
      permissions: [],
      // VIP相关
      vipLevel: 0,           // 0=普通用户, 1=月卡, 2=季卡, 3=年卡
      vipExpireTime: '',     // VIP到期时间
      isSeniorUser: false,   // 是否资深用户
      seniorUserExpireTime: '' // 资深用户到期时间
    }),
    actions: {
      // 登录
      login(userInfo) {
        const username = userInfo.username.trim()
        const password = userInfo.password
        const code = userInfo.code
        const uuid = userInfo.uuid
        return new Promise((resolve, reject) => {
          login(username, password, code, uuid).then(res => {
            setToken(res.token)
            setRefreshToken(res.refreshToken)
            this.token = res.token
            this.refreshToken = res.refreshToken
            resolve()
          }).catch(error => {
            reject(error)
          })
        })
      },
      applyProfile(user = {}) {
        if (user.userId !== undefined) {
          this.id = user.userId
        }
        if (user.userName !== undefined) {
          this.name = user.userName
        }
        if (user.nickName !== undefined) {
          this.nickName = user.nickName
        }
        if (user.avatar !== undefined) {
          this.avatar = normalizeAvatar(user.avatar)
        }
      },
      setAvatar(avatar) {
        this.avatar = normalizeAvatar(avatar)
      },
      // 加载VIP状态
      loadVipStatus() {
        return new Promise((resolve) => {
          getVipStatus().then(res => {
            this.vipLevel = res.vipLevel || 0
            this.vipExpireTime = res.vipExpireTime || ''
            this.isSeniorUser = res.isSeniorUser || false
            this.seniorUserExpireTime = res.seniorUserExpireTime || ''
            resolve(res)
          }).catch(() => {
            // 失败时使用默认值
            this.vipLevel = 0
            this.isSeniorUser = false
            resolve(null)
          })
        })
      },
      // 检查是否可以发深度专栏
      canPostDeep() {
        return this.vipLevel > 0 || this.isSeniorUser
      },
      // 获取VIP等级文本
      getVipLevelText() {
        const map = { 0: '', 1: '月卡', 2: '季卡', 3: '年卡' }
        return map[this.vipLevel] || ''
      },
      // 获取用户信息
      getInfo() {
        return new Promise((resolve, reject) => {
          getInfo().then(res => {
            const user = res.user
            if (res.roles && res.roles.length > 0) {
              this.roles = res.roles
              this.permissions = res.permissions
            } else {
              this.roles = ['ROLE_DEFAULT']
            }
            this.applyProfile({
              userId: user.userId,
              userName: user.userName,
              nickName: user.nickName,
              avatar: user.avatar
            })
            /* 初始密码提示 */
            if (res.isDefaultModifyPwd) {
              bsConfirm('您的密码还是初始密码，请修改密码！', { title: '安全提示', confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }).then(() => {
                router.push({ name: 'Profile', params: { activeTab: 'resetPwd' } })
              }).catch(() => {})
            }
            /* 过期密码提示 */
            if (!res.isDefaultModifyPwd && res.isPasswordExpired) {
              bsConfirm('您的密码已过期，请尽快修改密码！', { title: '安全提示', confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }).then(() => {
                router.push({ name: 'Profile', params: { activeTab: 'resetPwd' } })
              }).catch(() => {})
            }
            // 获取VIP状态
            this.loadVipStatus()
            resolve(res)
          }).catch(error => {
            reject(error)
          })
        })
      },
      // 退出系统
      logOut() {
        return new Promise((resolve, reject) => {
          logout(this.token).then(() => {
            this.clearSession()
            resolve()
          }).catch(error => {
            reject(error)
          })
        })
      },
      clearSession() {
        this.token = ''
        this.refreshToken = ''
        this.roles = []
        this.permissions = []
        removeToken()
        removeRefreshToken()
      }
    }
  })

export default useUserStore

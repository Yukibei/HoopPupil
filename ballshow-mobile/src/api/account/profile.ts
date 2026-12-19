import { request, uploadFile, type ApiBasicResponse } from '../http.js'

export interface UserDeptProfile {
  deptName?: string
}

export interface SocialProvider {
  id?: string
  name?: string
  bound?: boolean
  label?: string
}

export interface UserProfileDetail {
  userId?: number | string
  userName?: string
  nickName?: string
  avatar?: string
  phonenumber?: string
  email?: string
  sex?: string
  dept?: UserDeptProfile
  createTime?: string
}

interface ProfileResponse {
  code: number
  msg?: string
  data: UserProfileDetail
  roleGroup?: string
  postGroup?: string
  socialProviders?: SocialProvider[]
}

interface AvatarUploadResponse extends ApiBasicResponse {
  imgUrl?: string
}

export interface UpdateUserProfilePayload {
  nickName: string
  email?: string
  phonenumber?: string
  sex?: string
}

export interface UpdateUserPasswordPayload {
  oldPassword: string
  newPassword: string
}

export const getUserProfile = () =>
  request<ProfileResponse>({
    url: '/system/user/profile',
    method: 'GET'
  })

export const updateUserProfile = (payload: UpdateUserProfilePayload) =>
  request<ApiBasicResponse, UpdateUserProfilePayload>({
    url: '/system/user/profile',
    method: 'PUT',
    data: payload
  })

export const updateUserPassword = (payload: UpdateUserPasswordPayload) =>
  request<ApiBasicResponse, UpdateUserPasswordPayload>({
    url: '/system/user/profile/updatePwd',
    method: 'PUT',
    data: payload
  })

export const uploadUserAvatar = (filePath: string) =>
  uploadFile<AvatarUploadResponse>({
    url: '/system/user/profile/avatar',
    filePath,
    name: 'avatarfile'
  })

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const chatPagePath = path.resolve('src/views/community/chat/index.vue')
const callDialogPath = path.resolve('src/components/community/GlobalChatCallDialog.vue')
const callDialogSource = fs.readFileSync(callDialogPath, 'utf8')
const callCenterPath = path.resolve('src/components/community/chatCallCenter.js')
const callCenterSource = fs.readFileSync(callCenterPath, 'utf8')
const callCenterSupportPath = path.resolve('src/components/community/chatCallCenterSupport.js')
const callCenterSupportSource = fs.readFileSync(callCenterSupportPath, 'utf8')

function rgContains(filePath, text) {
  const result = spawnSync('rg', ['-n', '--fixed-strings', text, filePath], {
    cwd: path.dirname(filePath),
    encoding: 'utf8'
  })
  return result.status === 0
}

test('community chat page should keep key private-message labels readable', () => {
  const expectedTexts = [
    '消息',
    '发起聊天',
    '搜索用户名...',
    '搜索联系人',
    '暂无用户',
    '暂无联系人',
    '聊天记录',
    '语音通话',
    '视频通话',
    '输入消息...',
    '聊天信息',
    '查找聊天内容',
    '置顶聊天',
    '清空聊天记录'
  ]

  expectedTexts.forEach((text) => {
    assert.equal(rgContains(chatPagePath, text), true, `缺少正常文案: ${text}`)
  })
})

test('community chat page should keep preview and upload feedback labels readable', () => {
  const expectedTexts = [
    '请先选择一个联系人',
    '请选择图片文件',
    '图片大小不能超过 10MB',
    '[图片]',
    '[表情]',
    '[视频]',
    '用户'
  ]

  expectedTexts.forEach((text) => {
    assert.equal(rgContains(chatPagePath, text), true, `缺少正常文案: ${text}`)
  })
})

test('global call dialog should keep readable action labels', () => {
  const expectedTexts = [
    '视频通话',
    '语音通话',
    '来电中',
    '正在呼叫',
    '连接中',
    '已接通',
    '已结束',
    '待机中',
    '最小化',
    '接听',
    '拒绝',
    '静音',
    '取消静音',
    '开启摄像头',
    '关闭摄像头',
    '挂断',
    '关闭',
    '恢复通话窗口',
    '用户'
  ]

  expectedTexts.forEach((text) => {
    assert.equal(callDialogSource.includes(text), true, `通话弹窗缺少正常文案: ${text}`)
  })
})

test('global call dialog should not contain mojibake labels', () => {
  const brokenTexts = [
    '閺堚偓鐏忓繐瀵',
    '閹恒儱鎯',
    '閹锋帞绮',
    '閸欐牗绉烽棃娆撶叾',
    '闂堟瑩鐓',
    '閸忔娊妫撮幗鍕剼',
    '閹稿倹鏌',
    '瀹稿弶甯撮柅',
    '瀵板懏婧€'
  ]

  brokenTexts.forEach((text) => {
    assert.equal(callDialogSource.includes(text), false, `通话弹窗仍然存在乱码文案: ${text}`)
  })
})

test('chat call center should keep readable feedback messages', () => {
  const expectedCallCenterTexts = [
    '通话已接通',
    '通话已断开',
    '对方已挂断',
    '通话连接失败，请稍后重试',
    '对方暂时无法接听',
    '未登录，无法发起通话',
    '实时连接超时',
    '请先选择联系人',
    '当前已有进行中的通话',
    '无法访问麦克风或摄像头，请检查权限',
    '接听失败，请检查设备权限',
    '已拒绝来电',
    '对方已拒绝接听',
    '呼叫失败'
  ]

  expectedCallCenterTexts.forEach((text) => {
    assert.equal(callCenterSource.includes(text), true, `通话中心缺少正常文案: ${text}`)
  })

  const expectedSupportTexts = [
    '[视频通话]',
    '[语音通话]',
    '通话时长',
    '已取消'
  ]

  expectedSupportTexts.forEach((text) => {
    assert.equal(callCenterSupportSource.includes(text), true, `通话支撑模块缺少正常文案: ${text}`)
  })
})

import test from 'node:test'
import assert from 'node:assert/strict'

import { shouldRetryRecoverableAsyncComponentLoad } from '../src/utils/async/createRecoverableAsyncComponent.js'

test('可恢复的动态导入错误会在允许次数内触发重试', () => {
  const error = new TypeError('Failed to fetch dynamically imported module: http://localhost/node_modules/.vite/deps/echarts.js')

  assert.equal(shouldRetryRecoverableAsyncComponentLoad(error, 1), true)
  assert.equal(shouldRetryRecoverableAsyncComponentLoad(error, 2), false)
})

test('非可恢复错误不会触发异步组件重试', () => {
  const error = new Error('Unexpected chart exception')

  assert.equal(shouldRetryRecoverableAsyncComponentLoad(error, 1), false)
})

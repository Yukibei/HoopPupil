import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

import {
  SOCIAL_AUTH_SUCCESS,
  SOCIAL_LOGIN_SUCCESS,
  isAllowedSocialOrigin,
  isSocialMessageType,
  parseSocialAllowedOrigins,
  shouldCancelSocialPopup
} from '../src/views/login/socialLoginSupport.js'

const projectRoot = path.resolve(import.meta.dirname, '..')
const envDevelopmentPath = path.join(projectRoot, '.env.development')

test('development social origins should include backend callback origins', () => {
  const envContent = fs.readFileSync(envDevelopmentPath, 'utf8')

  assert.match(envContent, /http:\/\/localhost:8080/)
  assert.match(envContent, /http:\/\/127\.0\.0\.1:8080/)
})

test('should allow backend callback origin when it is configured', () => {
  const allowedOrigins = parseSocialAllowedOrigins(
    "'http://localhost:5173,http://127.0.0.1:5173,http://localhost:8080,http://127.0.0.1:8080'"
  )

  assert.equal(
    isAllowedSocialOrigin('http://localhost:8080', allowedOrigins, 'http://localhost:5173'),
    true
  )
  assert.equal(
    isAllowedSocialOrigin('http://127.0.0.1:8080', allowedOrigins, 'http://localhost:5173'),
    true
  )
})

test('should recognize supported social login message types', () => {
  assert.equal(isSocialMessageType(SOCIAL_LOGIN_SUCCESS), true)
  assert.equal(isSocialMessageType(SOCIAL_AUTH_SUCCESS), true)
  assert.equal(isSocialMessageType('OTHER_EVENT'), false)
})

test('should not treat popup close as cancel after message handling starts', () => {
  assert.equal(
    shouldCancelSocialPopup({ hasPending: true, isFinalizing: false }),
    true
  )
  assert.equal(
    shouldCancelSocialPopup({ hasPending: true, isFinalizing: true }),
    false
  )
  assert.equal(
    shouldCancelSocialPopup({ hasPending: false, isFinalizing: false }),
    false
  )
})

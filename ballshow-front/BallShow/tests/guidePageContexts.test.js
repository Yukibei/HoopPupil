import test from 'node:test'
import assert from 'node:assert/strict'

import { createHomePageContext } from '../src/components/ai-agent/page-contexts/homePageContext.js'
import { createUserProfilePageContext } from '../src/components/ai-agent/page-contexts/userProfilePageContext.js'

test('home page context should resolve stable guide targets', () => {
  const queries = []
  let clicked = 0
  const pageContext = createHomePageContext({
    rootRef: {
      value: {
        querySelector(selector) {
          queries.push(selector)
          if (selector === '[data-agent-key="home-demo-trigger"]') {
            return {
              selector,
              click() {
                clicked += 1
              }
            }
          }
          return { selector }
        }
      }
    }
  })

  const showcase = pageContext.getElement('home-showcase')
  const quickKeys = pageContext.getElement('home-quick-keys')
  const hotPost = pageContext.getElement('home-hot-post-card')
  const demoStage = pageContext.getElement('guide-stage')

  assert.equal(showcase.selector, '[data-agent-key="home-showcase"]')
  assert.equal(quickKeys.selector, '[data-agent-key="home-quick-keys"]')
  assert.equal(hotPost.selector, '[data-agent-key="home-hot-post-card"]')
  assert.equal(demoStage.selector, '[data-agent-key="home-demo-stage"]')
  pageContext.triggerButton('start-demo-button')
  assert.equal(clicked, 1)
  assert.deepEqual(queries, [
    '[data-agent-key="home-showcase"]',
    '[data-agent-key="home-quick-keys"]',
    '[data-agent-key="home-hot-post-card"]',
    '[data-agent-key="home-demo-stage"]',
    '[data-agent-key="home-demo-trigger"]'
  ])
})

test('user profile page context should resolve stable guide targets', () => {
  const queries = []
  const pageContext = createUserProfilePageContext({
    rootRef: {
      value: {
        querySelector(selector) {
          queries.push(selector)
          return { selector }
        }
      }
    }
  })

  const title = pageContext.getElement('profile-title')
  const mainCard = pageContext.getElement('profile-main-card')
  const securityCard = pageContext.getElement('profile-security-card')
  const socialCard = pageContext.getElement('profile-social-card')

  assert.equal(title.selector, '[data-agent-key="profile-title"]')
  assert.equal(mainCard.selector, '[data-agent-key="profile-main-card"]')
  assert.equal(securityCard.selector, '[data-agent-key="profile-security-card"]')
  assert.equal(socialCard.selector, '[data-agent-key="profile-social-card"]')
  assert.deepEqual(queries, [
    '[data-agent-key="profile-title"]',
    '[data-agent-key="profile-main-card"]',
    '[data-agent-key="profile-security-card"]',
    '[data-agent-key="profile-social-card"]'
  ])
})

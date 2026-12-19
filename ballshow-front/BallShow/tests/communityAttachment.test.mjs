import test from 'node:test'
import assert from 'node:assert/strict'

import {
  inferAttachmentType,
  normalizeCommunityAttachments,
  toPostMediaUrlsJson
} from '../src/utils/communityAttachment.js'
import { resolveCommunityAssetUrl } from '../src/utils/communityPostImagePool.js'

test('inferAttachmentType should detect video and image by url', () => {
  assert.equal(inferAttachmentType('https://cdn.example.com/a.mp4'), 'video')
  assert.equal(inferAttachmentType('https://cdn.example.com/b.webp'), 'image')
  assert.equal(inferAttachmentType('https://cdn.example.com/c.unknown'), 'unknown')
})

test('normalizeCommunityAttachments should prefer backend attachments metadata', () => {
  const mediaList = normalizeCommunityAttachments({
    attachments: [
      {
        url: 'https://cdn.example.com/video.mp4',
        thumbnailUrl: 'https://cdn.example.com/video-cover.jpg',
        fileType: 'video',
        fileName: 'video.mp4'
      },
      {
        url: 'https://cdn.example.com/photo.webp',
        thumbnailUrl: '',
        fileType: 'image',
        fileName: 'photo.webp'
      }
    ]
  })

  assert.equal(mediaList.length, 2)
  assert.deepEqual(mediaList[0], {
    url: 'https://cdn.example.com/video.mp4',
    thumbnailUrl: 'https://cdn.example.com/video-cover.jpg',
    name: 'video.mp4',
    type: 'video'
  })
  assert.equal(mediaList[1].thumbnailUrl, 'https://cdn.example.com/photo.webp')
})

test('normalizeCommunityAttachments should fallback to mediaUrls json', () => {
  const mediaList = normalizeCommunityAttachments({
    mediaUrls: JSON.stringify([
      'https://cdn.example.com/1.jpg',
      'https://cdn.example.com/2.mov'
    ])
  })

  assert.equal(mediaList.length, 2)
  assert.equal(mediaList[0].type, 'image')
  assert.equal(mediaList[1].type, 'video')
})

test('normalizeCommunityAttachments should replace nba logo placeholders with post image assets', () => {
  const mediaList = normalizeCommunityAttachments({
    postId: 17,
    mediaUrls: JSON.stringify([
      '/images/nba-logos/Lakers.png'
    ])
  })

  assert.equal(mediaList.length, 1)
  assert.match(mediaList[0].url, /^\/\u5e16\u5b50\u56fe\u7247\//u)
  assert.equal(mediaList[0].thumbnailUrl, mediaList[0].url)
  assert.equal(mediaList[0].type, 'image')
})

test('normalizeCommunityAttachments should replace legacy demo basketball images with post image assets', () => {
  const mediaList = normalizeCommunityAttachments({
    postId: 28,
    mediaUrls: JSON.stringify([
      '/profile/basketball/DM_20260313211557_001.jpg'
    ])
  })

  assert.equal(mediaList.length, 1)
  assert.match(mediaList[0].url, /^\/\u5e16\u5b50\u56fe\u7247\//u)
  assert.equal(mediaList[0].thumbnailUrl, mediaList[0].url)
  assert.equal(mediaList[0].type, 'image')
})

test('resolveCommunityAssetUrl should replace legacy thumbnail paths before base api resolve', () => {
  const resolved = resolveCommunityAssetUrl(
    '/profile/basketball/DM_20260313211557_009.jpg',
    'https://api.example.com'
  )

  assert.match(resolved, /^\/\u5e16\u5b50\u56fe\u7247\//u)
})

test('toPostMediaUrlsJson should keep uploaded order', () => {
  const json = toPostMediaUrlsJson([
    { url: 'https://cdn.example.com/1.webp' },
    { url: 'https://cdn.example.com/2.mp4' }
  ])

  assert.equal(json, JSON.stringify([
    'https://cdn.example.com/1.webp',
    'https://cdn.example.com/2.mp4'
  ]))
})

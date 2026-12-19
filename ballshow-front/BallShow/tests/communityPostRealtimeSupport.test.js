import test from 'node:test'
import assert from 'node:assert/strict'

import {
  applyCommentRealtimeEventToList,
  applyPostRealtimeEventToDetail,
  applyPostRealtimeEventToList,
  shouldReloadCommentsForRealtimeEvent
} from '../src/views/community/post/postRealtimeSupport.js'

test('applyPostRealtimeEventToList should update the matching post counters', () => {
  const result = applyPostRealtimeEventToList([
    { postId: 1, likeCount: 3, commentCount: 2 },
    { postId: 2, likeCount: 8, commentCount: 5 }
  ], {
    type: 'post_like_changed',
    postId: 2,
    likeCount: 9,
    commentCount: 5
  })

  assert.equal(result[0].likeCount, 3)
  assert.equal(result[1].likeCount, 9)
  assert.equal(result[1].commentCount, 5)
})

test('applyPostRealtimeEventToDetail should merge counters for the current post only', () => {
  const current = { postId: 8, likeCount: 10, commentCount: 4 }
  const result = applyPostRealtimeEventToDetail(current, {
    type: 'post_comment_changed',
    postId: 8,
    likeCount: 10,
    commentCount: 5
  })
  const untouched = applyPostRealtimeEventToDetail(current, {
    type: 'post_like_changed',
    postId: 9,
    likeCount: 12
  })

  assert.equal(result.commentCount, 5)
  assert.equal(result.likeCount, 10)
  assert.equal(untouched, current)
})

test('applyCommentRealtimeEventToList should update the matching comment like count', () => {
  const result = applyCommentRealtimeEventToList([
    { commentId: 100, likeCount: 0 },
    { commentId: 200, likeCount: 3 }
  ], {
    type: 'comment_like_changed',
    postId: 8,
    commentId: 200,
    likeCount: 4
  })

  assert.equal(result[0].likeCount, 0)
  assert.equal(result[1].likeCount, 4)
})

test('shouldReloadCommentsForRealtimeEvent should request refresh only for current post comment changes', () => {
  assert.equal(shouldReloadCommentsForRealtimeEvent({
    type: 'post_comment_changed',
    postId: 8
  }, 8), true)

  assert.equal(shouldReloadCommentsForRealtimeEvent({
    type: 'comment_like_changed',
    postId: 8,
    commentId: 200
  }, 8), false)

  assert.equal(shouldReloadCommentsForRealtimeEvent({
    type: 'post_comment_changed',
    postId: 9
  }, 8), false)
})

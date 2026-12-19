import request from '@/utils/request'

/** 获取比赛技术统计（球员得分等） */
export function getGameBoxScore(gameId) {
  return request({
    url: `/community/game/${gameId}/boxscore`,
    method: 'get'
  })
}

/** 提交/更新某球员评分 */
export function submitPlayerRating(gameId, playerId, data) {
  return request({
    url: `/community/game/${gameId}/player/${playerId}/rate`,
    method: 'post',
    data
  })
}

/** 获取当前用户对本场各球员的评分 */
export function getMyPlayerRatings(gameId) {
  return request({
    url: `/community/game/${gameId}/my-player-ratings`,
    method: 'get'
  })
}

/** 获取各球员评分统计（含热门评论） */
export function getPlayerRatingStats(gameId) {
  return request({
    url: `/community/game/${gameId}/player-rating-stats`,
    method: 'get'
  })
}

/** 获取某球员在本场的全部评价 */
export function getPlayerReviews(gameId, playerId) {
  return request({
    url: `/community/game/${gameId}/player/${playerId}/reviews`,
    method: 'get'
  })
}

/** 提交/更新本场整体评分（1-10） */
export function submitGameRating(gameId, data) {
  return request({
    url: `/community/game/${gameId}/rate`,
    method: 'post',
    data
  })
}

/** 获取当前用户对本场的评分 */
export function getMyGameRating(gameId) {
  return request({
    url: `/community/game/${gameId}/my-rating`,
    method: 'get'
  })
}

/** 获取本场评分统计 */
export function getGameRatingStats(gameId) {
  return request({
    url: `/community/game/${gameId}/rating-stats`,
    method: 'get'
  })
}

import assert from 'node:assert/strict'

import { resolveMatchPoster } from './match-poster.js'

assert.equal(
  resolveMatchPoster('LeBron James', ''),
  '/legends/lebron-james.png'
)

assert.equal(
  resolveMatchPoster(' Stephen Curry ', ''),
  '/legends/stephen-curry.png'
)

assert.equal(
  resolveMatchPoster('Magic Johnson', ''),
  ''
)

assert.equal(
  resolveMatchPoster('Kobe Bryant', 'https://cdn.example.com/kobe.png'),
  'https://cdn.example.com/kobe.png'
)

console.log('match-poster tests passed')

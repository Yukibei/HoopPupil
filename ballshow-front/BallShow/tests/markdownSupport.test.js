import test from 'node:test'
import assert from 'node:assert/strict'

import {
  renderChatMarkdown,
  stripMarkdownSyntax
} from '../src/components/ai-chat/support/markdownSupport.js'

test('renderChatMarkdown should render common assistant markdown safely', () => {
  const html = renderChatMarkdown([
    '# 使用说明',
    '',
    '**第一步**：上传你自己的视频。',
    '',
    '- 打开视频检索',
    '- 点击开始分析',
    '',
    '访问 [BallShow](https://ballshow.example.com)',
    '',
    '```js',
    'console.log("demo")',
    '```'
  ].join('\n'))

  assert.match(html, /<h1>使用说明<\/h1>/)
  assert.match(html, /<strong>第一步<\/strong>/)
  assert.match(html, /<ul>/)
  assert.match(html, /<a href="https:\/\/ballshow\.example\.com"/)
  assert.match(html, /<pre><code class="language-js">/)
})

test('renderChatMarkdown should escape unsafe html and javascript links', () => {
  const html = renderChatMarkdown('<script>alert(1)</script>\n\n[危险](javascript:alert(1))')

  assert.doesNotMatch(html, /<script>/)
  assert.doesNotMatch(html, /javascript:alert/)
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
})

test('renderChatMarkdown should render gfm-style tables', () => {
  const html = renderChatMarkdown([
    '| Rank | Name | Confidence |',
    '| --- | --- | --- |',
    '| 1 | 赵继伟 | 0.892 |',
    '| 2 | 王岚嵚 | 0.836 |'
  ].join('\n'))

  assert.match(html, /<table>/)
  assert.match(html, /<th>Rank<\/th>/)
  assert.match(html, /<td>赵继伟<\/td>/)
  assert.match(html, /<td>0\.836<\/td>/)
})

test('stripMarkdownSyntax should convert inline markdown to plain prompt text', () => {
  const text = stripMarkdownSyntax('**指导你用自己的视频实操首步**（我一步步带你从 App 点击到看到第一份报告）')

  assert.equal(text, '指导你用自己的视频实操首步（我一步步带你从 App 点击到看到第一份报告）')
})

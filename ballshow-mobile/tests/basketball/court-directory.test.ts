import { readFileSync } from 'node:fs'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const directoryContent = readFileSync(
    new URL('../../src/pages/basketball/court/court-directory.ts', import.meta.url),
    'utf8'
  )
  const dataContent = readFileSync(
    new URL('../../src/pages/basketball/court/court-data.ts', import.meta.url),
    'utf8'
  )

  assertEqual(
    directoryContent.includes("const toPriceText = (price: number) => `¥${price} 起 / 小时`"),
    true,
    'court directory should format price text with yuan sign'
  )
  assertEqual(
    directoryContent.includes("courtLine: court ? `${court.courtName} / ${court.district} / ${court.area}` : '未选择球场'"),
    true,
    'court directory should expose readable court line'
  )
  assertEqual(
    directoryContent.includes("contactLine: `联系人：${payload.contactName || '待填写'}`"),
    true,
    'court directory should expose readable contact line'
  )
  assertEqual(dataContent.includes("courtName: '星环训练中心'"), true, 'court data should expose readable court names')
  assertEqual(dataContent.includes("district: '浦东新区'"), true, 'court data should expose readable district names')

  console.log('Basketball court directory tests passed.')
}

run()

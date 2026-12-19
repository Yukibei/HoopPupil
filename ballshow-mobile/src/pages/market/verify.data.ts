const verifyHeroImage = 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/market/verify/verify-hero-cinematic.webp'
const verifyCaseImage1 = 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/market/verify/verify-case-panda.webp'
const verifyCaseImage2 = 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/market/verify/verify-case-earth.webp'
const verifyCaseImage3 = 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/market/verify/verify-case-runner.webp'

export interface UploadGuide {
  key: string
  label: string
  hint: string
}

export interface VerifyRecentCase {
  title: string
  code: string
  badge: string
  image: string
}

export { verifyHeroImage }

export const uploadGuides: UploadGuide[] = [
  { key: 'label', label: '鞋标', hint: '核对编码与排版' },
  { key: 'insole', label: '鞋垫', hint: '补齐压印与走线' },
  { key: 'midsole', label: '中底线', hint: '观察模具与胶线' },
  { key: 'upper', label: '鞋面细节', hint: '放大材质与车线' }
]

export const verifyProtocolItems = [
  { title: '原厂工艺', desc: '对比官方流水线核心参数' },
  { title: '材质溯源', desc: '核验皮质纤维与橡胶密度' },
  { title: '芯片对标', desc: '比对 NFC / RFID 加密特征' }
]

export const verifyRecentCases: VerifyRecentCase[] = [
  {
    title: '黑白低帮实拍',
    code: '鉴定编号: 829-102',
    badge: '真',
    image: verifyCaseImage1
  },
  {
    title: '灰织面样本',
    code: '鉴定编号: 829-105',
    badge: '真',
    image: verifyCaseImage2
  },
  {
    title: '蓝白跑鞋样本',
    code: '鉴定编号: 829-112',
    badge: '真',
    image: verifyCaseImage3
  }
]

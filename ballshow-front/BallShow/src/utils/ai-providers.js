/**
 * AI视频服务商配置
 * 支持：可灵(Kling)、即梦(Jimeng)、Runway、Pika
 */

export const AI_VIDEO_PROVIDERS = [
  {
    id: 'jimeng',
    name: '即梦AI',
    nameEn: 'Jimeng',
    logo: '/ai_logo/即梦.png',
    color: '#2563eb',
    description: '字节跳动旗下AI创意工具（视频生成3.0 Pro）',
    features: ['文生视频', '图生视频', '图片生成'],
    maxDuration: 12,
    supportedInputTypes: ['text', 'image'],
    aspectRatios: [
      { value: '16:9', label: '横屏 16:9' },
      { value: '9:16', label: '竖屏 9:16' },
      { value: '1:1', label: '方形 1:1' },
      { value: '4:3', label: '标准 4:3' }
    ],
    styles: [
      { value: 'realistic', label: '写实风格', icon: 'View' },
      { value: 'anime', label: '动漫风格', icon: 'Picture' },
      { value: '3d', label: '3D渲染', icon: 'Box' },
      { value: 'watercolor', label: '水彩风格', icon: 'Brush' }
    ]
  },
  {
    id: 'kling',
    name: '可灵AI',
    nameEn: 'Kling',
    logo: '/ai_logo/可灵.png',
    color: '#6b7280',
    description: '快手旗下AI视频生成工具（需购买额度）',
    features: ['文生视频', '图生视频'],
    maxDuration: 10, // 秒
    supportedInputTypes: ['text', 'image'],
    aspectRatios: [
      { value: '16:9', label: '横屏 16:9' },
      { value: '9:16', label: '竖屏 9:16' },
      { value: '1:1', label: '方形 1:1' }
    ],
    styles: [
      { value: 'realistic', label: '写实风格', icon: 'View' },
      { value: 'cinematic', label: '电影质感', icon: 'Film' },
      { value: 'animation', label: '动画风格', icon: 'MagicStick' }
    ]
  },
  {
    id: 'runway',
    name: 'Runway',
    nameEn: 'Runway',
    logo: '/ai_logo/runway.png',
    color: '#8b5cf6',
    description: '专业AI视频创作平台',
    features: ['文生视频', '图生视频', '视频编辑', '绿幕抠像'],
    maxDuration: 16,
    supportedInputTypes: ['text', 'image', 'video'],
    aspectRatios: [
      { value: '16:9', label: '横屏 16:9' },
      { value: '9:16', label: '竖屏 9:16' },
      { value: '1:1', label: '方形 1:1' },
      { value: '4:3', label: '标准 4:3' },
      { value: '21:9', label: '超宽屏 21:9' }
    ],
    styles: [
      { value: 'cinematic', label: '电影质感', icon: 'Film' },
      { value: 'documentary', label: '纪录片风格', icon: 'VideoPlay' },
      { value: 'anime', label: '动漫风格', icon: 'Picture' },
      { value: 'abstract', label: '抽象艺术', icon: 'MagicStick' }
    ]
  },
  {
    id: 'pika',
    name: 'Pika',
    nameEn: 'Pika Labs',
    logo: '/ai_logo/pika.jpg',
    color: '#10b981',
    description: 'AI视频生成新星',
    features: ['文生视频', '图生视频', '视频扩展'],
    maxDuration: 8,
    supportedInputTypes: ['text', 'image'],
    aspectRatios: [
      { value: '16:9', label: '横屏 16:9' },
      { value: '9:16', label: '竖屏 9:16' },
      { value: '1:1', label: '方形 1:1' }
    ],
    styles: [
      { value: 'realistic', label: '写实风格', icon: 'View' },
      { value: 'anime', label: '动漫风格', icon: 'Picture' },
      { value: '3d', label: '3D动画', icon: 'Box' }
    ]
  }
]

/**
 * 获取服务商配置
 * @param {string} providerId 服务商ID
 * @returns {object|null}
 */
export function getProviderConfig(providerId) {
  return AI_VIDEO_PROVIDERS.find(p => p.id === providerId) || null
}

/**
 * 获取服务商支持的输入类型
 * @param {string} providerId 服务商ID
 * @returns {string[]}
 */
export function getSupportedInputTypes(providerId) {
  const config = getProviderConfig(providerId)
  return config ? config.supportedInputTypes : ['text', 'image']
}

/**
 * 获取服务商支持的宽高比
 * @param {string} providerId 服务商ID
 * @returns {array}
 */
export function getAspectRatios(providerId) {
  const config = getProviderConfig(providerId)
  return config ? config.aspectRatios : [
    { value: '16:9', label: '横屏 16:9' },
    { value: '9:16', label: '竖屏 9:16' },
    { value: '1:1', label: '方形 1:1' }
  ]
}

/**
 * 获取服务商支持的风格
 * @param {string} providerId 服务商ID
 * @returns {array}
 */
export function getStyles(providerId) {
  const config = getProviderConfig(providerId)
  return config ? config.styles : [
    { value: 'realistic', label: '写实风格' },
    { value: 'cinematic', label: '电影质感' }
  ]
}

/**
 * 获取默认服务商
 * @returns {object}
 */
export function getDefaultProvider() {
  return AI_VIDEO_PROVIDERS[0]
}

/**
 * 输入类型配置
 */
export const INPUT_TYPES = [
  {
    id: 'text',
    name: '文字生成',
    icon: 'Edit',
    description: '输入创意描述，AI自动生成视频',
    placeholder: '描述你想要生成的视频内容，如：我和詹姆斯一起打比赛，完成暴扣',
    color: '#ff4d4f'
  },
  {
    id: 'image',
    name: '图生视频',
    icon: 'Picture',
    description: '上传图片，AI生成动态视频',
    placeholder: '描述图片中想要的动态效果，如：篮球运动员扣篮动作',
    color: '#2563eb'
  },
  {
    id: 'video',
    name: '视频合成',
    icon: 'VideoCamera',
    description: '上传视频，AI进行处理/增强',
    placeholder: '描述你想要的视频处理效果，如：慢动作，强调动作',
    color: '#f59e0b'
  }
]

/**
 * 获取输入类型配置
 * @param {string} typeId 输入类型ID
 * @returns {object|null}
 */
export function getInputTypeConfig(typeId) {
  return INPUT_TYPES.find(t => t.id === typeId) || null
}

export default {
  AI_VIDEO_PROVIDERS,
  INPUT_TYPES,
  getProviderConfig,
  getSupportedInputTypes,
  getAspectRatios,
  getStyles,
  getDefaultProvider,
  getInputTypeConfig
}

export const AVATAR_STYLE_OPTIONS = [
  {
    value: 'slam_dunk',
    label: '灌篮高手',
    badge: '经典王牌',
    desc: '井上雄彦手绘画风，粗黑线稿 + 高饱和赛璐璐上色，90 年代热血篮球漫画封面质感',
    promptHint: '保留脸型五官和发型，转为《灌篮高手》手绘漫画封面风格，红白球衣 + 球馆暖光',
    tags: ['经典', '高燃'],
    accent: '#ff7a18',
    gradient: 'linear-gradient(135deg, rgba(255,122,24,0.98) 0%, rgba(255,62,62,0.92) 100%)'
  },
  {
    value: 'kuroko',
    label: '黑子的篮球',
    badge: '速度感',
    desc: '冷色霓虹调、纤细锐利线稿、放射速度线 + 聚光灯光柱，竞技对决的压迫感',
    promptHint: '保留五官发型，转为深蓝冰白冷色调，增加速度线和球场聚光灯效果',
    tags: ['冷感', '锋利'],
    accent: '#53b6ff',
    gradient: 'linear-gradient(135deg, rgba(47,128,237,0.98) 0%, rgba(86,204,242,0.88) 100%)'
  },
  {
    value: 'youth',
    label: '热血青春',
    badge: '校园感',
    desc: '暖色胶片色调 + 柔焦光晕，阳光透窗体育馆场景，青春电影海报既视感',
    promptHint: '保留面部特征，转为暖色胶片风格，白绿校队球服 + 阳光体育馆背景',
    tags: ['清爽', '故事'],
    accent: '#ffd166',
    gradient: 'linear-gradient(135deg, rgba(255,209,102,0.98) 0%, rgba(255,129,98,0.92) 100%)'
  },
  {
    value: 'nba_2k',
    label: 'NBA 2K',
    badge: '潮流大片',
    desc: '专业体育摄影布光 + 金属边缘光，深色背景烟雾效果，AAA 级游戏封面质感',
    promptHint: '保留面部辨识度，提升至商业摄影级质感，深色球衣 + 黑色渐变背景',
    tags: ['质感', '大片'],
    accent: '#7c5cff',
    gradient: 'linear-gradient(135deg, rgba(96,74,255,0.98) 0%, rgba(209,80,255,0.9) 100%)'
  },
  {
    value: 'chibi',
    label: 'Q版球星',
    badge: '轻松社交',
    desc: '2:1 大头身比例、卡通大眼、Q版赛璐璐上色，LINE 贴纸 / 手游角色立绘风格',
    promptHint: '保留发色肤色特征，转为 Q 版大头娃娃比例，篮球球衣 + 明亮配色',
    tags: ['可爱', '头像'],
    accent: '#5eead4',
    gradient: 'linear-gradient(135deg, rgba(94,234,212,0.98) 0%, rgba(59,130,246,0.9) 100%)'
  }
]

export const AVATAR_STYLE_MAP = AVATAR_STYLE_OPTIONS.reduce((acc, item) => {
  acc[item.value] = item
  return acc
}, {})

// 球衣风格映射（用于历史记录中显示球衣任务的风格名）
const JERSEY_TEAM_LABELS = {
  jersey_lakers: '球衣·湖人',
  jersey_celtics: '球衣·凯尔特人',
  jersey_warriors: '球衣·勇士',
  jersey_bulls: '球衣·公牛',
  jersey_nets: '球衣·篮网',
  jersey_heat: '球衣·热火'
}

/** 根据 style 获取显示信息，兼容头像风格和球衣风格 */
export function getStyleLabel(style) {
  if (AVATAR_STYLE_MAP[style]) return AVATAR_STYLE_MAP[style]
  if (JERSEY_TEAM_LABELS[style]) return { label: JERSEY_TEAM_LABELS[style], value: style }
  if (style && style.startsWith('jersey_')) return { label: '球衣定制', value: style }
  return AVATAR_STYLE_OPTIONS[0]
}

export const AVATAR_STATUS_MAP = {
  '0': { label: '处理中', type: 'warning' },
  '1': { label: '已完成', type: 'success' },
  '2': { label: '失败', type: 'danger' }
}

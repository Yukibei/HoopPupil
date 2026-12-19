import type { BasketballCourt } from './court-types.js'
import { basketballCourtLocalCollections } from '../../../utils/media/localGallery'

const createSlot = (
  slotId: string,
  startTime: string,
  endTime: string,
  durationHours: number,
  price: number,
  status: 'available' | 'hot' | 'few' | 'closed',
  remainingText: string
) => ({
  slotId,
  startTime,
  endTime,
  durationHours,
  price,
  status,
  remainingText
})

export const BASKETBALL_COURT_DATA: BasketballCourt[] = [
  {
    courtId: 'court-pudong-starloop',
    courtName: '星环训练中心',
    district: '浦东新区',
    area: '张江',
    surfaceType: 'indoor',
    courtTypeLabel: '室内全场',
    address: '浦东新区张江路 188 号星环体育 3F',
    distanceText: '距你 1.8 km',
    ratingText: '4.9 分',
    openHours: '09:00-23:00',
    priceFrom: 180,
    tagList: ['室内全场', '木地板', '灯光稳定', '可约训练营'],
    amenityList: ['更衣室', '淋浴', '停车券', '自动售货机'],
    parkingText: '停车 3 小时内免费',
    coverImage: basketballCourtLocalCollections[0][0],
    gallery: [
      basketballCourtLocalCollections[0][0],
      basketballCourtLocalCollections[0][1]
    ],
    intro: '适合晚间固定训练和小队包场，灯光、篮板和球架维护都比较稳定。',
    highlightList: ['近地铁 2 号线', '训练营常驻', '适合拍摄训练视频'],
    rules: ['至少提前 2 小时预约', '包场默认 90 分钟起订', '高峰时段需准时退场'],
    datePlans: [
      {
        dateKey: 'today',
        label: '今天',
        slots: [
          createSlot('sl-today-1800', '18:00', '19:30', 1.5, 220, 'few', '剩余 1 场'),
          createSlot('sl-today-2030', '20:30', '22:00', 1.5, 260, 'hot', '热门'),
          createSlot('sl-today-2200', '22:00', '23:00', 1, 180, 'available', '余位充足'),
          createSlot('sl-today-1630', '16:30', '18:00', 1.5, 210, 'closed', '已截止')
        ]
      },
      {
        dateKey: 'tomorrow',
        label: '明天',
        slots: [
          createSlot('sl-tomorrow-1700', '17:00', '18:30', 1.5, 210, 'available', '余位充足'),
          createSlot('sl-tomorrow-1930', '19:30', '21:00', 1.5, 260, 'hot', '热门'),
          createSlot('sl-tomorrow-2130', '21:30', '23:00', 1.5, 200, 'few', '剩余 2 场')
        ]
      },
      {
        dateKey: 'weekend',
        label: '周末',
        slots: [
          createSlot('sl-weekend-1000', '10:00', '12:00', 2, 360, 'available', '适合整队训练'),
          createSlot('sl-weekend-1400', '14:00', '16:00', 2, 380, 'hot', '热门'),
          createSlot('sl-weekend-1900', '19:00', '21:00', 2, 400, 'few', '剩余 1 场')
        ]
      }
    ]
  },
  {
    courtId: 'court-minhang-riverside',
    courtName: '滨江公园联赛场',
    district: '闵行区',
    area: '浦江镇',
    surfaceType: 'outdoor',
    courtTypeLabel: '室外联赛场',
    address: '闵行区江月路 520 号滨江篮球公园',
    distanceText: '距你 6.4 km',
    ratingText: '4.6 分',
    openHours: '07:00-22:30',
    priceFrom: 120,
    tagList: ['室外联赛场', '夜灯', '看台', '适合约战'],
    amenityList: ['储物柜', '饮水点', '停车场'],
    parkingText: '停车 5 元 / 小时',
    coverImage: basketballCourtLocalCollections[1][0],
    gallery: [basketballCourtLocalCollections[1][0]],
    intro: '室外联赛场更适合周末约战和多人轮转，傍晚风比较大。',
    highlightList: ['看台完整', '适合半场赛事', '停车方便'],
    rules: ['遇雨自动关闭', '22:30 后禁止扩音设备'],
    datePlans: [
      {
        dateKey: 'today',
        label: '今天',
        slots: [
          createSlot('mh-today-1730', '17:30', '19:00', 1.5, 140, 'available', '余位充足'),
          createSlot('mh-today-1930', '19:30', '21:00', 1.5, 160, 'few', '剩余 1 场')
        ]
      },
      {
        dateKey: 'tomorrow',
        label: '明天',
        slots: [
          createSlot('mh-tomorrow-1800', '18:00', '19:30', 1.5, 150, 'available', '余位充足'),
          createSlot('mh-tomorrow-2000', '20:00', '21:30', 1.5, 165, 'hot', '热门')
        ]
      },
      {
        dateKey: 'weekend',
        label: '周末',
        slots: [
          createSlot('mh-weekend-0900', '09:00', '11:00', 2, 240, 'available', '适合晨练'),
          createSlot('mh-weekend-1600', '16:00', '18:00', 2, 280, 'hot', '热门')
        ]
      }
    ]
  },
  {
    courtId: 'court-jingan-skydome',
    courtName: '天幕篮球馆',
    district: '静安区',
    area: '大宁',
    surfaceType: 'indoor',
    courtTypeLabel: '室内半场',
    address: '静安区万荣路 899 号天幕运动中心 2F',
    distanceText: '距你 4.2 km',
    ratingText: '4.8 分',
    openHours: '10:00-22:00',
    priceFrom: 150,
    tagList: ['室内半场', '空调', '适合投篮训练'],
    amenityList: ['更衣室', '自动贩卖机'],
    parkingText: '商场停车 8 元 / 小时',
    coverImage: basketballCourtLocalCollections[2][0],
    gallery: [basketballCourtLocalCollections[2][0]],
    intro: '更适合两到六人的定点训练，半场空间紧凑，适合个人和小组课。',
    highlightList: ['商场内交通方便', '安静', '适合个人训练'],
    rules: ['半场以投篮训练优先', '禁止挂框'],
    datePlans: [
      {
        dateKey: 'today',
        label: '今天',
        slots: [
          createSlot('ja-today-1830', '18:30', '20:00', 1.5, 180, 'available', '余位充足'),
          createSlot('ja-today-2030', '20:30', '22:00', 1.5, 190, 'few', '剩余 2 场')
        ]
      },
      {
        dateKey: 'tomorrow',
        label: '明天',
        slots: [
          createSlot('ja-tomorrow-1700', '17:00', '18:30', 1.5, 150, 'available', '适合个人训练'),
          createSlot('ja-tomorrow-1900', '19:00', '20:30', 1.5, 180, 'hot', '热门')
        ]
      },
      {
        dateKey: 'weekend',
        label: '周末',
        slots: [
          createSlot('ja-weekend-1100', '11:00', '12:30', 1.5, 210, 'available', '余位充足'),
          createSlot('ja-weekend-1500', '15:00', '16:30', 1.5, 220, 'few', '剩余 1 场')
        ]
      }
    ]
  }
]

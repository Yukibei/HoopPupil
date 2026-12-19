export const playerShotDuration = 5
export const playerShotPhases = ['0–1', '1–4', `4–${playerShotDuration}`]

export const playerScenes = [
  {
    id: 'intro',
    title: '球员出场',
    detail: '持球入场，边线停步',
    style: 'cinematic',
    camera: '中景，斜后方跟拍',
    beats: [
      '球员单手抱球，从球馆通道走出。',
      '镜头随球员前进，球场边线逐渐进入画面。',
      '球员在边线停下，侧身看向镜头。'
    ],
    noteExample: '例如：深色球衣，球馆顶灯照亮边线。'
  },
  {
    id: 'shooting',
    title: '定点投篮',
    detail: '罚球线站定，一次出手',
    style: 'realistic',
    camera: '侧前方固定全景，球员与篮筐同框',
    beats: [
      '球员在罚球线持球站稳，注视篮筐。',
      '屈膝后向上伸展，一次出手，手腕向下随动。',
      '镜头留在原位，保留篮球飞向篮筐的弧线。'
    ],
    noteExample: '例如：木地板室内馆，使用均匀的白色顶灯。'
  },
  {
    id: 'layup',
    title: '右手上篮',
    detail: '右侧切入，左脚起跳',
    style: 'realistic',
    camera: '侧向跟拍，全身与篮板同框',
    beats: [
      '球员从篮筐右侧运球切入。',
      '收球后右脚、左脚依次踏地，左脚起跳，右手挑篮。',
      '保留球碰板和球员落地的画面。'
    ],
    noteExample: '例如：室内半场，保留木地板反光。'
  },
  {
    id: 'dribble',
    title: '变向运球',
    detail: '右手起步，左手接球加速',
    style: 'realistic',
    camera: '侧前方全身跟拍，脚步和篮球保持入画',
    beats: [
      '球员右手低运球接近训练标志筒。',
      '压低重心，单次体前换手，左手接续运球。',
      '从标志筒左侧加速两步，镜头跟住球员。'
    ],
    noteExample: '例如：室外训练场，傍晚侧光。'
  }
]

export const playerPromptRules = '同一名球员、同一套球衣、一颗篮球。按参考照片保留球员外观。单一连续镜头，动作和篮球轨迹连贯，不加字幕、比分或姓名牌。'

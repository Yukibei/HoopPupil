const showcaseImages = 'https://cdn.21st.dev/assets/mirror'

function imageUrl(hash) {
  return `${showcaseImages}/${hash.slice(0, 2)}/${hash}.png`
}

const showcaseItems = [
  {
    key: 'velocity-flow-2',
    nameLines: ['Velocity', 'Flow 2'],
    collection: '公路竞速',
    description: '透气针织鞋面搭配厚底缓震，鞋身线条从后跟一路收向前掌。',
    image: '12af467e432c2a5136b03b0e1b1ea83b1e367a49d94cda136afd6e6e6ed92978'
  },
  {
    key: 'aerostrike-x1',
    nameLines: ['Aerostrike', 'X1'],
    collection: '速度训练',
    description: '以轻量鞋身和回弹中底为设计重点的速度训练款。',
    image: '9926fcd56d1b8dd31985bf4c9930fdf590b1a2d4cb62d020b02193b6d596e078'
  },
  {
    key: 'superlight-flyline-2',
    nameLines: ['Superlight', 'Flyline 2'],
    collection: '长距离跑步',
    description: '轻量鞋面和流线型中底，呈现长距离跑鞋的轮廓。',
    image: '7a6c83be9001d3e8e4c69cdbd0fc749c285d84817517b24d21c56022dd6654af'
  },
  {
    key: 'hyperglide-pro',
    nameLines: ['Hyperglide', 'Pro'],
    collection: '马拉松竞速',
    description: '鞋底采用前倾轮廓，呼应马拉松竞速鞋的设计取向。',
    image: 'ccff3488c21e3458f458c634affc0eaab6796410d78af14df2a85f2a59f73275'
  },
  {
    key: 'ultraflex-runner',
    nameLines: ['Ultraflex', 'Runner'],
    collection: '日常训练',
    description: '围绕柔韧与稳定设计的日常训练款。',
    image: 'bd0c4a99224576667f31c3ac4425f776421ae0758bfcc845759721665fea4e0d'
  },
  {
    key: 'superlight-redline',
    nameLines: ['Superlight', 'Redline'],
    collection: '竞赛系列',
    description: '鲜红配色搭配立体中底，突出竞赛鞋款的轮廓。',
    image: '8303233191e7e42596e07ca53a8f1e376c685f2f541742f4a5e1768b948b5919'
  }
]

export const homeProductDropSection = {
  title: '球鞋上新',
  actionLabel: '进入商城',
  actionPath: '/market',
  sourceUrl: 'https://21st.dev/@wrapcoders',
  defaultKey: 'velocity-flow-2',
  items: showcaseItems.map(({ image, ...item }) => ({
    ...item,
    name: item.nameLines.join(' '),
    imageSrc: imageUrl(image)
  }))
}

export interface AvatarJerseyPalette {
  primary: string
  accent: string
  trim: string
  surfaceGradient: string
  shadowColor: string
}

export interface AvatarJerseyTeamOption {
  teamId: string
  teamName: string
  cityLabel: string
  badgeText: string
  accentText: string
  storyHint: string
  numberPresets: string[]
  logoUrl: string
  palette: AvatarJerseyPalette
}

export type AvatarJerseyStyleId = 'game-home' | 'city-night' | 'retro-classic'

export interface AvatarJerseyStyleOption {
  styleId: AvatarJerseyStyleId
  label: string
  badgeText: string
  description: string
  finishText: string
  storyPrefix: string
}

export const AVATAR_JERSEY_TEAM_OPTIONS: AvatarJerseyTeamOption[] = [
  {
    teamId: 'lakers',
    teamName: '洛杉矶湖人',
    cityLabel: '洛城主场',
    badgeText: '王朝紫金',
    accentText: '聚光灯下的明星感',
    storyHint: '适合强调高饱和主色和金属描边。',
    numberPresets: ['23', '24', '8', '6', '11', '30'],
    logoUrl: 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/jersey/teams/lakers.svg',
    palette: {
      primary: '#552583',
      accent: '#fdb927',
      trim: '#fff7d6',
      surfaceGradient: 'linear-gradient(135deg, #2d1450 0%, #552583 46%, #8e6ad8 100%)',
      shadowColor: 'rgba(85, 37, 131, 0.28)'
    }
  },
  {
    teamId: 'celtics',
    teamName: '波士顿凯尔特人',
    cityLabel: '经典客场',
    badgeText: '厚重绿白',
    accentText: '老牌强队的整洁秩序',
    storyHint: '适合稳重的高对比条带和硬朗号码。',
    numberPresets: ['0', '7', '9', '34', '5', '12', '42'],
    logoUrl: 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/jersey/teams/celtics.svg',
    palette: {
      primary: '#007a33',
      accent: '#d6efe3',
      trim: '#ffffff',
      surfaceGradient: 'linear-gradient(135deg, #063d20 0%, #007a33 50%, #38a169 100%)',
      shadowColor: 'rgba(0, 122, 51, 0.26)'
    }
  },
  {
    teamId: 'warriors',
    teamName: '金州勇士',
    cityLabel: '湾区快节奏',
    badgeText: '蓝金穿透',
    accentText: '适合做速度感和强烈轮廓',
    storyHint: '适合夜场和复古球馆两种气质切换。',
    numberPresets: ['30', '11', '3', '22', '1', '9', '35'],
    logoUrl: 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/jersey/teams/warriors.svg',
    palette: {
      primary: '#1d428a',
      accent: '#ffc72c',
      trim: '#f7f1d6',
      surfaceGradient: 'linear-gradient(135deg, #0f224c 0%, #1d428a 48%, #4f8de4 100%)',
      shadowColor: 'rgba(29, 66, 138, 0.28)'
    }
  },
  {
    teamId: 'bulls',
    teamName: '芝加哥公牛',
    cityLabel: '城市夜战',
    badgeText: '红黑压迫',
    accentText: '更适合做冲击感和街头气质',
    storyHint: '适合用大面积深色底衬托号码和印字。',
    numberPresets: ['23', '1', '11', '45', '8', '13', '91'],
    logoUrl: 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/jersey/teams/bulls.svg',
    palette: {
      primary: '#ce1141',
      accent: '#111111',
      trim: '#f7d9e1',
      surfaceGradient: 'linear-gradient(135deg, #27070f 0%, #7f102a 38%, #ce1141 100%)',
      shadowColor: 'rgba(206, 17, 65, 0.28)'
    }
  },
  {
    teamId: 'nets',
    teamName: '布鲁克林篮网',
    cityLabel: '冷感黑白',
    badgeText: '极简黑银',
    accentText: '适合冷调街拍和硬边构图',
    storyHint: '适合做极简风和材质感呈现。',
    numberPresets: ['7', '8', '13', '31', '1', '21', '33'],
    logoUrl: 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/jersey/teams/nets.svg',
    palette: {
      primary: '#111111',
      accent: '#b7c0cb',
      trim: '#f8fafc',
      surfaceGradient: 'linear-gradient(135deg, #090909 0%, #1f2937 44%, #4b5563 100%)',
      shadowColor: 'rgba(15, 23, 42, 0.28)'
    }
  },
  {
    teamId: 'heat',
    teamName: '迈阿密热火',
    cityLabel: '南海岸客场',
    badgeText: '热浪霓虹',
    accentText: '适合做夜色和荧光边线',
    storyHint: '适合加强点缀色和球馆灯带氛围。',
    numberPresets: ['3', '22', '7', '14', '1', '13', '40'],
    logoUrl: 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/jersey/teams/heat.svg',
    palette: {
      primary: '#98002e',
      accent: '#f9a01b',
      trim: '#ffe5b7',
      surfaceGradient: 'linear-gradient(135deg, #3b0b1c 0%, #98002e 42%, #f97316 100%)',
      shadowColor: 'rgba(152, 0, 46, 0.3)'
    }
  }
]

export const AVATAR_JERSEY_STYLE_OPTIONS: AvatarJerseyStyleOption[] = [
  {
    styleId: 'game-home',
    label: '比赛主场版',
    badgeText: '主场灯光',
    description: '保留比赛直播里的干净轮廓和正面识别感，适合作为默认成片。',
    finishText: '硬挺面料 / 比赛胸号',
    storyPrefix: '把头像拉回正式比赛环境'
  },
  {
    styleId: 'city-night',
    label: '城市夜场版',
    badgeText: '街头霓虹',
    description: '增加夜场氛围和街区灯带，让头像更像宣传海报而不是普通证件照。',
    finishText: '夜场光泽 / 街头描边',
    storyPrefix: '让头像切换到夜场宣传画'
  },
  {
    styleId: 'retro-classic',
    label: '复古经典版',
    badgeText: '胶片复刻',
    description: '保留球队记忆点，同时把整体材质做成更老派的复古球衣海报质感。',
    finishText: '胶片颗粒 / 复古描边',
    storyPrefix: '把头像压进经典球馆海报'
  }
]

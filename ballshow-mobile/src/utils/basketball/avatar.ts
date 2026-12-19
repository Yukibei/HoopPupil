const AVATAR_TEXT_COLORS = ['#2040b8', '#0f766e', '#8a5a00', '#6d28d9'] as const

const KNOWN_NBA_AVATAR_ENTRIES = [
  ['stephencurry', '201939'],
  ['斯蒂芬库里', '201939'],
  ['lebronjames', '2544'],
  ['勒布朗詹姆斯', '2544'],
  ['kevindurant', '201142'],
  ['凯文杜兰特', '201142'],
  ['giannisantetokounmpo', '203507'],
  ['giannis', '203507'],
  ['扬尼斯安特托昆博', '203507'],
  ['扬尼斯阿德托昆博', '203507'],
  ['nikolajokic', '203999'],
  ['jokic', '203999'],
  ['尼古拉约基奇', '203999'],
  ['lukadoncic', '1629029'],
  ['luka', '1629029'],
  ['卢卡东契奇', '1629029'],
  ['joelembiid', '203954'],
  ['embiid', '203954'],
  ['乔尔恩比德', '203954'],
  ['jaysontatum', '1628369'],
  ['tatum', '1628369'],
  ['杰森塔图姆', '1628369'],
  ['jaylenbrown', '1627759'],
  ['brown', '1627759'],
  ['杰伦布朗', '1627759'],
  ['derrickwhite', '1628401'],
  ['德里克怀特', '1628401'],
  ['jrueholiday', '201950'],
  ['holiday', '201950'],
  ['霍勒迪', '201950'],
  ['kristapsporzingis', '204001'],
  ['porzingis', '204001'],
  ['波尔津吉斯', '204001'],
  ['jamesharden', '201935'],
  ['harden', '201935'],
  ['詹姆斯哈登', '201935'],
  ['chrispaul', '101108'],
  ['cp3', '101108'],
  ['克里斯保罗', '101108'],
  ['kawhileonard', '202695'],
  ['kawhi', '202695'],
  ['科怀伦纳德', '202695'],
  ['anthonydavis', '203076'],
  ['ad', '203076'],
  ['安东尼戴维斯', '203076'],
  ['shaigilgeousalexander', '1628983'],
  ['sga', '1628983'],
  ['谢伊吉尔杰斯亚历山大', '1628983'],
  ['victorwembanyama', '1641705'],
  ['wemby', '1641705'],
  ['维克托文班亚马', '1641705'],
  ['damianlillard', '203081'],
  ['lillard', '203081'],
  ['达米安利拉德', '203081'],
  ['jamalmurray', '1627750'],
  ['贾马尔穆雷', '1627750'],
  ['kyrieirving', '202681'],
  ['kyrie', '202681'],
  ['凯里欧文', '202681'],
  ['devinbooker', '1626164'],
  ['booker', '1626164'],
  ['德文布克', '1626164'],
  ['bradleybeal', '203078'],
  ['beal', '203078'],
  ['布拉德利比尔', '203078'],
  ['jusufnurkic', '203994'],
  ['nurkic', '203994'],
  ['优素福努尔基奇', '203994'],
  ['graysonallen', '1628960'],
  ['allen', '1628960'],
  ['格雷森阿伦', '1628960'],
  ['tyusjones', '1626145'],
  ['tyus', '1626145'],
  ['泰厄斯琼斯', '1626145'],
  ['royceoneale', '1626220'],
  ['oneale', '1626220'],
  ['罗伊斯奥尼尔', '1626220'],
  ['kellyoubrejr', '1626162'],
  ['oubre', '1626162'],
  ['凯利乌布雷', '1626162'],
  ['mikalbridges', '1628969'],
  ['bridges', '1628969'],
  ['米卡尔布里奇斯', '1628969'],
  ['jamorant', '1629630'],
  ['morant', '1629630'],
  ['贾莫兰特', '1629630'],
  ['jarenjacksonjr', '1628991'],
  ['jarenjackson', '1628991'],
  ['小贾伦杰克逊', '1628991'],
  ['desmondbane', '1630217'],
  ['bane', '1630217'],
  ['戴斯蒙德贝恩', '1630217'],
  ['marcussmart', '203935'],
  ['smart', '203935'],
  ['马库斯斯玛特', '203935'],
  ['alperensengun', '1630578'],
  ['sengun', '1630578'],
  ['申京', '1630578'],
  ['jalengreen', '1630224'],
  ['格林', '1630224'],
  ['杰伦格林', '1630224'],
  ['fredvanvleet', '1627832'],
  ['vanvleet', '1627832'],
  ['范弗利特', '1627832'],
  ['amenthompson', '1641708'],
  ['amen', '1641708'],
  ['阿门汤普森', '1641708'],
  ['donovanmitchell', '1628378'],
  ['mitchell', '1628378'],
  ['多诺万米切尔', '1628378'],
  ['dariussgarland', '1629636'],
  ['garland', '1629636'],
  ['加兰', '1629636'],
  ['evanmobley', '1630596'],
  ['mobley', '1630596'],
  ['莫布里', '1630596'],
  ['jarrettallen', '1628386'],
  ['jarrett', '1628386'],
  ['贾勒特阿伦', '1628386'],
  ['traeyoung', '1629027'],
  ['trae', '1629027'],
  ['特雷杨', '1629027'],
  ['dejountemurray', '1627749'],
  ['dejounte', '1627749'],
  ['德章泰穆雷', '1627749'],
  ['jalenjohnson', '1630552'],
  ['约翰逊', '1630552'],
  ['杰伦约翰逊', '1630552'],
  ['onnyekaoekongwu', '1630168'],
  ['okongwu', '1630168'],
  ['奥孔古', '1630168'],
  ['cadecunningham', '1630595'],
  ['cade', '1630595'],
  ['坎宁安', '1630595'],
  ['jadenivey', '1631093'],
  ['ivey', '1631093'],
  ['艾维', '1631093'],
  ['ausarthompson', '1641711'],
  ['ausar', '1641711'],
  ['奥萨尔汤普森', '1641711'],
  ['michaeljordan', '893'],
  ['mj', '893'],
  ['迈克尔乔丹', '893'],
  ['kobebryant', '977'],
  ['kobe', '977'],
  ['科比布莱恩特', '977'],
  ['timduncan', '1495'],
  ['td', '1495'],
  ['蒂姆邓肯', '1495'],
  ['hakeemolajuwon', '165'],
  ['hakeem', '165'],
  ['奥拉朱旺', '165'],
  ['哈基姆奥拉朱旺', '165']
] as const

const KNOWN_NBA_AVATAR_MAP: Map<string, string> = new Map(
  KNOWN_NBA_AVATAR_ENTRIES.map(([name, playerId]) => [
    name,
    `https://cdn.nba.com/headshots/nba/latest/1040x760/${playerId}.png`
  ])
)

const hashAvatarSeed = (seed: string) => {
  let hash = 0

  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 33 + seed.charCodeAt(index)) >>> 0
  }

  return hash
}

const normalizeAvatarNameKey = (playerName: string) =>
  playerName.trim().toLowerCase().replace(/[\s·.'’-]+/g, '')

export const resolveBasketballKnownAvatarUrl = (playerName: string) =>
  KNOWN_NBA_AVATAR_MAP.get(normalizeAvatarNameKey(playerName)) || ''

export const resolveBasketballPlayerAvatarUrl = ({
  playerId,
  playerName,
  avatarUrl
}: {
  playerId: string
  playerName: string
  avatarUrl?: string
}) => {
  const trimmedAvatarUrl = String(avatarUrl || '').trim()
  if (trimmedAvatarUrl) {
    return trimmedAvatarUrl
  }

  const knownAvatarUrl = resolveBasketballKnownAvatarUrl(playerName)
  if (knownAvatarUrl) {
    return knownAvatarUrl
  }

  return /^\d+$/.test(String(playerId || '').trim())
    ? `https://cdn.nba.com/headshots/nba/latest/1040x760/${String(playerId).trim()}.png`
    : ''
}

export interface BasketballAvatarFallbackItem {
  playerId: string
  playerName: string
  teamName: string
}

export const buildBasketballAvatarFallbackModel = ({
  playerName,
  playerId,
  teamName
}: BasketballAvatarFallbackItem) => {
  const seed = `${playerId}-${teamName}-${playerName}`
  const textColor = AVATAR_TEXT_COLORS[hashAvatarSeed(seed) % AVATAR_TEXT_COLORS.length]
  const label = (playerName?.trim().slice(0, 1) || playerId?.trim().slice(0, 1) || '球').toUpperCase()

  return {
    label,
    background: 'transparent',
    textColor
  }
}
